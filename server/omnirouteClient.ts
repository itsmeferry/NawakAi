import { GoogleGenAI } from '@google/genai';
import { OMNIROUTE_MAX_TIMEOUT_MS, serverConfig } from './config.ts';
import { dataStore } from './store.ts';
import { sanitizeComboTier } from './agentRoute.ts';
import { capClientText, sanitizeHistory } from './inputSanitize.ts';
import {
  clearQuotaCooldowns,
  getQuotaCooldownRemainingMs,
  parseRetryAfterMs,
  recordQuotaEvent,
} from './quotaLedger.ts';

/**
 * Pertahanan lapis kedua di pintu LLM: history apa pun yang sampai ke
 * sini disanitasi ulang (role system klien dibuang, null/non-string
 * aman, cap turn/char), prompt/systemInstruction dibatasi, dan
 * comboTier hanya whitelist. Pemanggil internal tetap sah karena
 * instruksi sistem lewat parameter systemInstruction, bukan history.
 */
const MAX_LLM_SYSTEM_CHARS = 32_000;
function safeLlmHistory(raw: unknown, maxTurns = 14) {
  return sanitizeHistory(raw, { maxTurns });
}
function safeLlmPrompt(raw: unknown): string {
  return capClientText(raw, 36_000);
}
function safeLlmSystem(raw: unknown): string {
  return capClientText(raw, MAX_LLM_SYSTEM_CHARS).trim();
}

export interface OmniChatTurn {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/** Gambar lampiran untuk vision; dataBase64 tanpa prefix data:. */
export interface VisionImage {
  name?: string;
  mimeType: string;
  dataBase64: string;
}

export interface SkippedVisionImage {
  name: string;
  reason: string;
}

export const MAX_VISION_IMAGES = 4;
export const MAX_VISION_IMAGE_BYTES = 4 * 1024 * 1024;
const VISION_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export type OpenAiContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface LlmMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string | OpenAiContentPart[];
  /** Panggilan tool dari model (pesan assistant, harness tahap 2). */
  tool_calls?: LlmToolCall[];
  /** Id panggilan yang dijawab pesan tool ini. */
  tool_call_id?: string;
  /** Nama tool untuk pesan tool (dipakai jalur Gemini functionResponse). */
  name?: string;
}

/** Satu panggilan tool yang diminta model (format OpenAI-compatible). */
export interface LlmToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

/** Definisi tool yang ditawarkan ke model untuk function calling. */
export interface LlmFunctionTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

/**
 * Validasi gambar vision dari klien. Yang tidak lolos (format tidak
 * didukung penyedia, >4MB, base64 rusak, melebihi 4 gambar) dilewati
 * dengan alasan jujur — tidak pernah diklaim terlihat model.
 */
export function parseVisionImages(raw: unknown): {
  images: VisionImage[];
  skipped: SkippedVisionImage[];
} {
  const images: VisionImage[] = [];
  const skipped: SkippedVisionImage[] = [];
  if (!Array.isArray(raw)) return { images, skipped };
  for (const item of raw) {
    const name =
      item && typeof item === 'object' && typeof (item as { name?: unknown }).name === 'string'
        ? ((item as { name: string }).name.trim().slice(0, 120) || 'gambar')
        : 'gambar';
    if (images.length >= MAX_VISION_IMAGES) {
      skipped.push({ name, reason: `melebihi batas ${MAX_VISION_IMAGES} gambar per pesan` });
      continue;
    }
    if (!item || typeof item !== 'object') {
      skipped.push({ name, reason: 'data gambar tidak valid' });
      continue;
    }
    const rec = item as { mimeType?: unknown; dataUrl?: unknown; dataBase64?: unknown };
    let mimeType = typeof rec.mimeType === 'string' ? rec.mimeType.toLowerCase().trim() : '';
    let dataBase64 = typeof rec.dataBase64 === 'string' ? rec.dataBase64.trim() : '';
    if (!dataBase64 && typeof rec.dataUrl === 'string') {
      const match = rec.dataUrl.trim().match(/^data:([^;,]+);base64,([A-Za-z0-9+/=\s]+)$/);
      if (match) {
        mimeType = mimeType || match[1].toLowerCase();
        dataBase64 = match[2].replace(/\s/g, '');
      }
    }
    if (mimeType === 'image/jpg') mimeType = 'image/jpeg';
    if (!VISION_MIME_TYPES.has(mimeType)) {
      skipped.push({ name, reason: `format ${mimeType || 'tidak dikenal'} belum didukung untuk dibaca AI` });
      continue;
    }
    if (!dataBase64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(dataBase64) || dataBase64.length % 4 !== 0) {
      skipped.push({ name, reason: 'data gambar rusak' });
      continue;
    }
    const approxBytes = Math.floor((dataBase64.length * 3) / 4);
    if (approxBytes > MAX_VISION_IMAGE_BYTES) {
      skipped.push({ name, reason: 'ukuran gambar melebihi 4 MB' });
      continue;
    }
    images.push({ name, mimeType, dataBase64 });
  }
  return { images, skipped };
}

/** Pesan OpenAI-compatible: gambar ditempel ke pesan user terakhir. */
export function buildVisionMessages(messages: OmniChatTurn[], images: VisionImage[]): LlmMessage[] {
  if (images.length === 0) return messages;
  const out: LlmMessage[] = messages.map((m) => ({ ...m }));
  for (let i = out.length - 1; i >= 0; i -= 1) {
    if (out[i].role === 'user') {
      const currentContent = out[i].content;
      const text = typeof currentContent === 'string' ? currentContent : '';
      out[i] = {
        role: 'user',
        content: [
          { type: 'text', text },
          ...images.map((img) => ({
            type: 'image_url' as const,
            image_url: { url: `data:${img.mimeType};base64,${img.dataBase64}` },
          })),
        ],
      };
      break;
    }
  }
  return out;
}

/** Parts Gemini: teks prompt + inlineData per gambar. */
export function buildGeminiVisionParts(
  prompt: string,
  images: VisionImage[]
): Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> {
  return [
    { text: prompt },
    ...images.map((img) => ({ inlineData: { mimeType: img.mimeType, data: img.dataBase64 } })),
  ];
}

export interface OmniChatResult {
  text: string;
  routeSource:
    | 'groq'
    | 'openrouter'
    | 'cloudflare'
    | 'zai'
    | 'omniroute'
    | 'gemini-fallback'
    | 'openai-fallback'
    | 'local-safe';
  model: string;
  latencyMs: number;
  /** Jumlah gambar yang benar-benar dikirim ke penyedia vision yang menjawab. */
  visionImageCount?: number;
}

export type LlmProvider =
  | 'groq'
  | 'openrouter'
  | 'cloudflare'
  | 'zai'
  | 'omniroute'
  | 'gemini-fallback'
  | 'openai-fallback';

/** Nama provider yang tampil di diagnostics/prioritas router. */
export type LlmRouterProvider = 'groq' | 'gemini' | 'openrouter' | 'cloudflare' | 'zai' | 'openai' | 'omniroute';

const AUTO_PROVIDER_PRIORITY: LlmRouterProvider[] = [
  'groq',
  'gemini',
  'openrouter',
  'cloudflare',
  'zai',
  'openai',
  'omniroute',
];

/**
 * Urutan prioritas aktif. "auto": Groq -> Gemini -> OpenRouter -> Cloudflare -> Z.ai -> OpenAI ->
 * OmniRoute. Provider utama eksplisit naik ke depan, sisanya tetap jadi
 * fallback berurutan. OmniRoute hanya masuk daftar bila diaktifkan
 * (OMNIROUTE_ENABLED=true + base URL terisi); selain itu dilewati total.
 */
export function resolveLlmProviderPriority(): LlmRouterProvider[] {
  const primary = serverConfig.llmPrimaryProvider;
  const ordered =
    primary === 'auto'
      ? [...AUTO_PROVIDER_PRIORITY]
      : [primary, ...AUTO_PROVIDER_PRIORITY.filter((p) => p !== primary)];
  return ordered.filter((p) => p !== 'omniroute' || serverConfig.omniRouteEnabled);
}

export interface LlmDiagnosticSnapshot {
  lastLlmErrorCode: string | null;
  lastLlmErrorProvider: LlmProvider | null;
  lastLlmErrorModel: string | null;
  lastLlmErrorSummary: string | null;
  lastLlmErrorAt: string | null;
  lastOmniRouteErrorCode: string | null;
  lastGeminiErrorCode: string | null;
  lastOpenAiErrorCode: string | null;
  lastGroqErrorCode: string | null;
  lastOpenRouterErrorCode: string | null;
  lastCloudflareErrorCode: string | null;
  lastZaiErrorCode: string | null;
  lastSuccessProvider: LlmProvider | null;
  lastSuccessModel: string | null;
  lastSuccessAt: string | null;
}

const llmDiagnostics: LlmDiagnosticSnapshot = {
  lastLlmErrorCode: null,
  lastLlmErrorProvider: null,
  lastLlmErrorModel: null,
  lastLlmErrorSummary: null,
  lastLlmErrorAt: null,
  lastOmniRouteErrorCode: null,
  lastGeminiErrorCode: null,
  lastOpenAiErrorCode: null,
  lastGroqErrorCode: null,
  lastOpenRouterErrorCode: null,
  lastCloudflareErrorCode: null,
  lastZaiErrorCode: null,
  lastSuccessProvider: null,
  lastSuccessModel: null,
  lastSuccessAt: null,
};

export function getLlmDiagnostics(): LlmDiagnosticSnapshot {
  return { ...llmDiagnostics };
}

export function resetLlmDiagnostics(): void {
  llmDiagnostics.lastLlmErrorCode = null;
  llmDiagnostics.lastLlmErrorProvider = null;
  llmDiagnostics.lastLlmErrorModel = null;
  llmDiagnostics.lastLlmErrorSummary = null;
  llmDiagnostics.lastLlmErrorAt = null;
  llmDiagnostics.lastOmniRouteErrorCode = null;
  llmDiagnostics.lastGeminiErrorCode = null;
  llmDiagnostics.lastOpenAiErrorCode = null;
  llmDiagnostics.lastGroqErrorCode = null;
  llmDiagnostics.lastOpenRouterErrorCode = null;
  llmDiagnostics.lastCloudflareErrorCode = null;
  llmDiagnostics.lastZaiErrorCode = null;
  resetProviderCircuitBreakers();
  llmDiagnostics.lastSuccessProvider = null;
  llmDiagnostics.lastSuccessModel = null;
  llmDiagnostics.lastSuccessAt = null;
}

// ---------------------------------------------------------------------------
// Circuit breaker + skor kesehatan per provider+model (in-memory).
//
// Aturan routing model di dalam satu provider:
// - Urutan konfigurasi adalah basis dan tidak diubah oleh satu sampel.
// - Model yang gagal 429/5xx/timeout/404 (model_not_found) masuk cooldown
//   sendiri 60 detik dan dilewati sementara; model lain di provider yang
//   sama tetap dicoba pada request yang sama (kecuali timeout/network yang
//   menghentikan loop model karena host yang sama, model berikutnya lalu
//   dicoba pada request berikutnya).
// - 401/403 adalah masalah kredensial provider: seluruh provider cooldown
//   5 menit.
// - Sukses membersihkan cooldown model (dan provider) itu serta mereset
//   kegagalan beruntunnya.
// - Penyesuaian urutan bersifat konservatif anti-flapping: model hanya
//   digeser ke belakang bila sudah punya >= 3 sampel DAN (gagal beruntun
//   >= 2, atau latensi EWMA-nya >= 2x model pembanding yang juga punya
//   >= 3 sampel dengan tingkat kegagalan lebih rendah). Urutan relatif
//   di dalam kelompok yang sama tetap urutan konfigurasi.
// Skor kesehatan hilang saat proses restart, tetapi buku kuota F1
// (quotaLedger.ts) memulihkan pemakaian + cooldown dari Supabase.
// ---------------------------------------------------------------------------

export const PROVIDER_COOLDOWN_MS = 60_000;
export const PROVIDER_AUTH_COOLDOWN_MS = 5 * 60_000;
export const MODEL_COOLDOWN_MS = 60_000;
export const MODEL_HEALTH_MIN_SAMPLES = 3;

interface ProviderCooldown {
  until: number;
  errorCode: string;
  lastFailureAt: string;
}

const providerCooldowns = new Map<LlmProvider, ProviderCooldown>();

export function cooldownMsForFailure(status: number | null, errorCode: string): number {
  if (status === 401 || status === 403 || errorCode === 'HTTP_401' || errorCode === 'HTTP_403') {
    return PROVIDER_AUTH_COOLDOWN_MS;
  }
  if (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    errorCode === 'TIMEOUT' ||
    errorCode === 'HTTP_429' ||
    errorCode === 'HTTP_500' ||
    errorCode === 'HTTP_502' ||
    errorCode === 'HTTP_503' ||
    errorCode === 'HTTP_504'
  ) {
    return PROVIDER_COOLDOWN_MS;
  }
  return 0;
}

/** Cooldown per model: seperti provider, ditambah 404 model_not_found. */
export function modelCooldownMsForFailure(status: number | null, errorCode: string): number {
  if (status === 404 || errorCode === 'HTTP_404') return MODEL_COOLDOWN_MS;
  const providerMs = cooldownMsForFailure(status, errorCode);
  return providerMs === PROVIDER_AUTH_COOLDOWN_MS ? providerMs : providerMs > 0 ? MODEL_COOLDOWN_MS : 0;
}

export function recordProviderFailure(
  provider: LlmProvider,
  status: number | null,
  errorCode: string,
  now: number = Date.now()
): void {
  const cooldownMs = cooldownMsForFailure(status, errorCode);
  if (cooldownMs <= 0) return;
  providerCooldowns.set(provider, {
    until: now + cooldownMs,
    errorCode,
    lastFailureAt: new Date(now).toISOString(),
  });
  // F1: cooldown tingkat provider masuk buku kuota persisten.
  recordQuotaEvent({ provider, ok: false, status, errorCode, cooldownMs, now });
}

export function clearProviderCooldown(provider: LlmProvider): void {
  providerCooldowns.delete(provider);
}

export function getProviderCooldownRemainingMs(
  provider: LlmProvider,
  now: number = Date.now()
): number {
  const entry = providerCooldowns.get(provider);
  const memoryRemaining = entry ? entry.until - now : 0;
  if (entry && memoryRemaining <= 0) providerCooldowns.delete(provider);
  // F1: cooldown persisten buku kuota bertahan setelah restart.
  return Math.max(memoryRemaining, getQuotaCooldownRemainingMs(provider, null, now));
}

export interface ProviderCooldownStatus {
  coolingDown: boolean;
  cooldownRemainingMs: number;
  cooldownUntil: string | null;
  lastErrorCode: string | null;
  lastFailureAt: string | null;
}

/** Status cooldown semua provider untuk diagnostics (tanpa nilai key). */
export function getProviderCooldowns(
  now: number = Date.now()
): Record<LlmRouterProvider, ProviderCooldownStatus> {
  const byRouter: Record<LlmRouterProvider, LlmProvider> = {
    groq: 'groq',
    gemini: 'gemini-fallback',
    openrouter: 'openrouter',
    cloudflare: 'cloudflare',
    zai: 'zai',
    openai: 'openai-fallback',
    omniroute: 'omniroute',
  };
  const out = {} as Record<LlmRouterProvider, ProviderCooldownStatus>;
  for (const [routerName, provider] of Object.entries(byRouter) as Array<
    [LlmRouterProvider, LlmProvider]
  >) {
    const remaining = getProviderCooldownRemainingMs(provider, now);
    const entry = providerCooldowns.get(provider);
    out[routerName] = {
      coolingDown: remaining > 0,
      cooldownRemainingMs: remaining,
      cooldownUntil: remaining > 0 && entry ? new Date(entry.until).toISOString() : null,
      lastErrorCode: entry?.errorCode ?? null,
      lastFailureAt: entry?.lastFailureAt ?? null,
    };
  }
  return out;
}

interface ModelHealth {
  successes: number;
  failures: number;
  consecutiveFailures: number;
  ewmaLatencyMs: number | null;
  cooldownUntil: number;
  lastErrorCode: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
}

const modelHealth = new Map<string, ModelHealth>();

function modelHealthKey(provider: LlmProvider, model: string): string {
  return `${provider}:${model}`;
}

function ensureModelHealth(provider: LlmProvider, model: string): ModelHealth {
  const key = modelHealthKey(provider, model);
  let entry = modelHealth.get(key);
  if (!entry) {
    entry = {
      successes: 0,
      failures: 0,
      consecutiveFailures: 0,
      ewmaLatencyMs: null,
      cooldownUntil: 0,
      lastErrorCode: null,
      lastSuccessAt: null,
      lastFailureAt: null,
    };
    modelHealth.set(key, entry);
  }
  return entry;
}

function updateEwma(entry: ModelHealth, latencyMs: number | undefined): void {
  if (typeof latencyMs !== 'number' || !Number.isFinite(latencyMs) || latencyMs < 0) return;
  entry.ewmaLatencyMs =
    entry.ewmaLatencyMs === null ? latencyMs : entry.ewmaLatencyMs * 0.7 + latencyMs * 0.3;
}

export function recordModelSuccess(
  provider: LlmProvider,
  model: string,
  latencyMs?: number,
  now: number = Date.now()
): void {
  const entry = ensureModelHealth(provider, model);
  entry.successes += 1;
  entry.consecutiveFailures = 0;
  entry.cooldownUntil = 0;
  entry.lastSuccessAt = new Date(now).toISOString();
  updateEwma(entry, latencyMs);
  recordQuotaEvent({ provider, model, ok: true, now });
}

export function recordModelFailure(
  provider: LlmProvider,
  model: string,
  status: number | null,
  errorCode: string,
  latencyMs?: number,
  now: number = Date.now(),
  retryAfterMs?: number | null
): void {
  const entry = ensureModelHealth(provider, model);
  entry.failures += 1;
  entry.consecutiveFailures += 1;
  entry.lastErrorCode = errorCode;
  entry.lastFailureAt = new Date(now).toISOString();
  updateEwma(entry, latencyMs);
  const cooldownMs = Math.max(
    modelCooldownMsForFailure(status, errorCode),
    retryAfterMs != null && retryAfterMs > 0 ? retryAfterMs : 0
  );
  if (cooldownMs > 0) {
    entry.cooldownUntil = now + cooldownMs;
  }
  recordQuotaEvent({ provider, model, ok: false, status, errorCode, retryAfterMs, cooldownMs, now });
  // Kredensial bermasalah mengenai seluruh provider, bukan satu model.
  if (status === 401 || status === 403 || errorCode === 'HTTP_401' || errorCode === 'HTTP_403') {
    recordProviderFailure(provider, status, errorCode, now);
  }
}

export function getModelCooldownRemainingMs(
  provider: LlmProvider,
  model: string,
  now: number = Date.now()
): number {
  const entry = modelHealth.get(modelHealthKey(provider, model));
  const memoryRemaining = entry ? entry.cooldownUntil - now : 0;
  return Math.max(memoryRemaining, getQuotaCooldownRemainingMs(provider, model, now));
}

/**
 * Kandidat model yang boleh dicoba sekarang, terurut konservatif
 * (lihat aturan di kepala bagian ini). Model cooldown dilewati;
 * bila semua cooldown hasilnya kosong dan pemanggil melewati provider.
 */
export function orderModelsByHealth(
  provider: LlmProvider,
  models: string[],
  now: number = Date.now()
): string[] {
  const available = models.filter((m) => getModelCooldownRemainingMs(provider, m, now) <= 0);
  if (available.length < 2) return available;
  const healthOf = (m: string) => modelHealth.get(modelHealthKey(provider, m));
  const samplesOf = (m: string) => {
    const h = healthOf(m);
    return h ? h.successes + h.failures : 0;
  };
  const failureRateOf = (m: string) => {
    const h = healthOf(m);
    const samples = samplesOf(m);
    return h && samples > 0 ? h.failures / samples : 0;
  };
  const demoted = new Set<string>();
  for (const model of available) {
    const h = healthOf(model);
    if (!h || samplesOf(model) < MODEL_HEALTH_MIN_SAMPLES) continue;
    if (h.consecutiveFailures >= 2) {
      demoted.add(model);
      continue;
    }
    if (h.ewmaLatencyMs !== null) {
      const hasMuchFasterPeer = available.some((peer) => {
        if (peer === model || samplesOf(peer) < MODEL_HEALTH_MIN_SAMPLES) return false;
        const peerHealth = healthOf(peer);
        return (
          peerHealth?.ewmaLatencyMs !== null &&
          peerHealth?.ewmaLatencyMs !== undefined &&
          peerHealth.ewmaLatencyMs * 2 <= (h.ewmaLatencyMs as number) &&
          failureRateOf(peer) < failureRateOf(model)
        );
      });
      if (hasMuchFasterPeer) demoted.add(model);
    }
  }
  if (demoted.size === 0 || demoted.size === available.length) return available;
  return [
    ...available.filter((m) => !demoted.has(m)),
    ...available.filter((m) => demoted.has(m)),
  ];
}

export interface ModelHealthStatus {
  provider: LlmRouterProvider;
  model: string;
  coolingDown: boolean;
  cooldownRemainingMs: number;
  cooldownUntil: string | null;
  avgLatencyMs: number | null;
  successes: number;
  failures: number;
  consecutiveFailures: number;
  lastErrorCode: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
}

/**
 * Status kesehatan semua model terkonfigurasi untuk diagnostics
 * terproteksi (tanpa nilai key). Model yang belum pernah dicoba
 * tampil dengan hitungan nol.
 */
export function getModelHealthStatuses(now: number = Date.now()): ModelHealthStatus[] {
  const groups: Array<[LlmRouterProvider, LlmProvider, string[]]> = [
    ['groq', 'groq', serverConfig.groqModels],
    ['gemini', 'gemini-fallback', serverConfig.geminiFallbackModels],
    ['openrouter', 'openrouter', serverConfig.openRouterModels],
    ['cloudflare', 'cloudflare', serverConfig.cloudflareTextModels],
    ['zai', 'zai', serverConfig.zaiModels],
    ['openai', 'openai-fallback', serverConfig.openaiFallbackModels],
  ];
  if (serverConfig.omniRouteEnabled) {
    groups.push(['omniroute', 'omniroute', serverConfig.omniRouteFallbackModels]);
  }
  const out: ModelHealthStatus[] = [];
  for (const [routerName, provider, models] of groups) {
    for (const model of models) {
      const entry = modelHealth.get(modelHealthKey(provider, model));
      const remaining = getModelCooldownRemainingMs(provider, model, now);
      out.push({
        provider: routerName,
        model,
        coolingDown: remaining > 0,
        cooldownRemainingMs: remaining,
        cooldownUntil: remaining > 0 && entry ? new Date(entry.cooldownUntil).toISOString() : null,
        avgLatencyMs:
          entry?.ewmaLatencyMs === null || entry?.ewmaLatencyMs === undefined
            ? null
            : Math.round(entry.ewmaLatencyMs),
        successes: entry?.successes ?? 0,
        failures: entry?.failures ?? 0,
        consecutiveFailures: entry?.consecutiveFailures ?? 0,
        lastErrorCode: entry?.lastErrorCode ?? null,
        lastSuccessAt: entry?.lastSuccessAt ?? null,
        lastFailureAt: entry?.lastFailureAt ?? null,
      });
    }
  }
  return out;
}

export function resetProviderCircuitBreakers(): void {
  providerCooldowns.clear();
  modelHealth.clear();
  clearQuotaCooldowns();
}

export function sanitizeLogError(err: unknown): string {
  const raw =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === 'string'
        ? err
        : 'UNKNOWN_ERROR';
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/gsk_[A-Za-z0-9_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/ghp_[A-Za-z0-9_-]{16,}/g, '[REDACTED_TOKEN]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(x-goog-api-key\s*[:=]\s*)[^\s,;]+/gi, '$1[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

export function extractHttpStatus(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
  if (typeof anyErr.status === 'number' && anyErr.status >= 100 && anyErr.status < 600) {
    return anyErr.status;
  }
  if (typeof anyErr.code === 'number' && anyErr.code >= 100 && anyErr.code < 600) {
    return anyErr.code;
  }
  const msg = typeof anyErr.message === 'string' ? anyErr.message : '';
  const match = msg.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

export function classifyLlmErrorCode(status: number | null, err: unknown): string {
  const summary = sanitizeLogError(err);
  if (
    (err instanceof Error && err.name === 'AbortError') ||
    /\b(AbortError|TIMEOUT|timed out|aborted|ETIMEDOUT)\b/i.test(summary)
  ) {
    return 'TIMEOUT';
  }
  if (typeof status === 'number') {
    return `HTTP_${status}`;
  }
  if (/(ECONNREFUSED|ENOTFOUND|EAI_AGAIN|fetch failed|network|socket)/i.test(summary)) {
    return 'NETWORK_ERROR';
  }
  if (/(EMPTY_RESPONSE|non-JSON|INVALID_JSON)/i.test(summary)) {
    return 'INVALID_RESPONSE';
  }
  return 'REQUEST_FAILED';
}

export function recordLlmDiagnosticError(
  provider: LlmProvider,
  model: string | null,
  status: number | null,
  err: unknown
): string {
  const code = classifyLlmErrorCode(status, err);
  const summary = sanitizeLogError(err);
  const now = new Date().toISOString();
  llmDiagnostics.lastLlmErrorCode = code;
  llmDiagnostics.lastLlmErrorProvider = provider;
  llmDiagnostics.lastLlmErrorModel = model;
  llmDiagnostics.lastLlmErrorSummary = summary;
  llmDiagnostics.lastLlmErrorAt = now;
  if (provider === 'omniroute') {
    llmDiagnostics.lastOmniRouteErrorCode = code;
  } else if (provider === 'gemini-fallback') {
    llmDiagnostics.lastGeminiErrorCode = code;
  } else if (provider === 'groq') {
    llmDiagnostics.lastGroqErrorCode = code;
  } else if (provider === 'openrouter') {
    llmDiagnostics.lastOpenRouterErrorCode = code;
  } else if (provider === 'cloudflare') {
    llmDiagnostics.lastCloudflareErrorCode = code;
  } else if (provider === 'zai') {
    llmDiagnostics.lastZaiErrorCode = code;
  } else {
    llmDiagnostics.lastOpenAiErrorCode = code;
  }
  return code;
}

export function recordLlmDiagnosticSuccess(
  provider: LlmProvider,
  model: string,
  opts?: { latencyMs?: number; healthModel?: string }
): void {
  clearProviderCooldown(provider);
  // Skor kesehatan dicatat ke model kandidat yang diminta (healthModel),
  // karena provider bisa melaporkan nama model turunan (mis. router free).
  recordModelSuccess(provider, opts?.healthModel ?? model, opts?.latencyMs);
  llmDiagnostics.lastSuccessProvider = provider;
  llmDiagnostics.lastSuccessModel = model;
  llmDiagnostics.lastSuccessAt = new Date().toISOString();
}

/**
 * Konversi riwayat pesan tool-aware ke contents Gemini: pesan system
 * dibuang (lewat systemInstruction), assistant+tool_calls menjadi part
 * functionCall, pesan tool menjadi part functionResponse.
 */
export function buildGeminiToolContents(messages: LlmMessage[]): Array<{
  role: string;
  parts: Array<Record<string, unknown>>;
}> {
  const contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];
  for (const message of messages) {
    if (message.role === 'system') continue;
    const text = typeof message.content === 'string' ? message.content : '';
    if (message.role === 'tool') {
      let response: Record<string, unknown>;
      try {
        const parsed = JSON.parse(text) as unknown;
        response =
          parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : { result: parsed };
      } catch {
        response = { result: text.slice(0, 12000) };
      }
      contents.push({
        role: 'user',
        parts: [
          {
            functionResponse: {
              name: message.name || 'tool',
              ...(message.tool_call_id ? { id: message.tool_call_id } : {}),
              response,
            },
          },
        ],
      });
      continue;
    }
    if (message.role === 'assistant' && message.tool_calls?.length) {
      const parts: Array<Record<string, unknown>> = [];
      if (text.trim()) parts.push({ text: text.slice(0, 8000) });
      for (const call of message.tool_calls) {
        let args: Record<string, unknown> = {};
        try {
          const parsed = JSON.parse(call.function.arguments || '{}') as unknown;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            args = parsed as Record<string, unknown>;
          }
        } catch {
          args = {};
        }
        parts.push({
          functionCall: { name: call.function.name, args, ...(call.id ? { id: call.id } : {}) },
        });
      }
      contents.push({ role: 'model', parts });
      continue;
    }
    contents.push({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: text.slice(0, 36000) }],
    });
  }
  return contents;
}

export async function callGeminiTextWithFallback(params: {
  apiKey: string;
  prompt: string;
  systemInstruction?: string;
  history?: OmniChatTurn[];
  temperature?: number;
  responseMimeType?: string;
  signal?: AbortSignal;
  perModelTimeoutMs?: number;
  images?: VisionImage[];
  /** Harness tahap 2: tool yang ditawarkan ke model (function calling). */
  tools?: LlmFunctionTool[];
  /**
   * Riwayat pesan lengkap termasuk tool_calls/tool result. Bila ada,
   * ini yang dipakai membangun contents (prompt/history diabaikan).
   */
  toolMessages?: LlmMessage[];
}): Promise<{ text: string; model: string; toolCalls?: LlmToolCall[] }> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const safeHistory = safeLlmHistory(params.history);
  let lastAssistantIdx = -1;
  for (let i = safeHistory.length - 1; i >= 0; i -= 1) {
    if (safeHistory[i].role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }
  const contents = params.toolMessages
    ? buildGeminiToolContents(params.toolMessages)
    : [
        ...safeHistory.map((turn, idx) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content.slice(0, idx === lastAssistantIdx ? 24000 : 8000) }],
        })),
        {
          role: 'user',
          parts: buildGeminiVisionParts(params.prompt.slice(0, 36000), params.images ?? []),
        },
      ];

  const perModelTimeoutMs = Math.max(1500, Math.min(20000, params.perModelTimeoutMs ?? 12000));
  let primaryError: unknown = null;
  let primaryErrorCode: string | null = null;

  const recordPrimaryGeminiError = (
    model: string,
    status: number | null,
    errForDiag: unknown,
    code: string
  ) => {
    if (!primaryErrorCode || (primaryErrorCode === 'HTTP_404' && code !== 'HTTP_404')) {
      primaryError = errForDiag;
      primaryErrorCode = code;
      recordLlmDiagnosticError('gemini-fallback', model, status, errForDiag);
    }
  };

  const geminiModels = orderModelsByHealth('gemini-fallback', serverConfig.geminiFallbackModels);
  if (geminiModels.length === 0) {
    throw new Error('COOLDOWN: semua model Gemini sedang cooldown');
  }
  for (const model of geminiModels) {
    if (params.signal?.aborted) {
      throw primaryError instanceof Error
        ? primaryError
        : new DOMException('Aborted', 'AbortError');
    }

    const attemptStartedAt = Date.now();
    const modelCtrl = new AbortController();
    const modelTimer = setTimeout(() => modelCtrl.abort(), perModelTimeoutMs);
    const onOuterAbort = () => modelCtrl.abort();
    params.signal?.addEventListener('abort', onOuterAbort, { once: true });

    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          ...(safeLlmSystem(params.systemInstruction) ? { systemInstruction: safeLlmSystem(params.systemInstruction) } : {}),
          ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
          ...(typeof params.temperature === 'number' ? { temperature: params.temperature } : {}),
          ...(params.tools?.length
            ? {
                tools: [
                  {
                    functionDeclarations: params.tools.map((tool) => ({
                      name: tool.function.name,
                      description: tool.function.description,
                      parametersJsonSchema: tool.function.parameters,
                    })),
                  },
                ],
              }
            : {}),
          abortSignal: modelCtrl.signal,
        },
      });
      const text = (response.text ?? '').trim();
      const toolCalls: LlmToolCall[] = (response.functionCalls ?? [])
        .filter((call) => typeof call.name === 'string' && call.name.length > 0)
        .map((call, idx) => ({
          id: call.id || `gemini-tool-${idx + 1}`,
          type: 'function' as const,
          function: {
            name: call.name as string,
            arguments: JSON.stringify(call.args ?? {}),
          },
        }));
      if (text || toolCalls.length > 0) {
        recordLlmDiagnosticSuccess('gemini-fallback', model, {
          latencyMs: Date.now() - attemptStartedAt,
        });
        return { text, model, ...(toolCalls.length > 0 ? { toolCalls } : {}) };
      }
      recordModelFailure('gemini-fallback', model, null, 'INVALID_RESPONSE', Date.now() - attemptStartedAt);
      console.warn('[gemini] empty text response model=%s', model);
      recordPrimaryGeminiError(model, null, new Error('EMPTY_RESPONSE'), 'INVALID_RESPONSE');
    } catch (genErr) {
      const status = extractHttpStatus(genErr);
      const isOuterAborted = Boolean(params.signal?.aborted);
      const isModelTimeout = !isOuterAborted && modelCtrl.signal.aborted;
      const errForDiag = isModelTimeout ? new Error(`TIMEOUT after ${perModelTimeoutMs}ms`) : genErr;
      const code = classifyLlmErrorCode(status, errForDiag);

      recordPrimaryGeminiError(model, status, errForDiag, code);
      if (!isOuterAborted) {
        recordModelFailure('gemini-fallback', model, status, code, Date.now() - attemptStartedAt);
      }

      console.warn(
        '[gemini] generateContent failed model=%s code=%s status=%s timeoutMs=%d reason=%s',
        model,
        code,
        status ?? '-',
        perModelTimeoutMs,
        sanitizeLogError(errForDiag)
      );

      if (isOuterAborted) {
        throw primaryError instanceof Error ? primaryError : genErr;
      }
      // Abort remaining models on auth/permission error (401/403), continue on 404/429/5xx/timeout
      if (status === 401 || status === 403) {
        throw primaryError instanceof Error ? primaryError : genErr;
      }
    } finally {
      clearTimeout(modelTimer);
      params.signal?.removeEventListener('abort', onOuterAbort);
    }
  }

  throw primaryError instanceof Error ? primaryError : new Error('All Gemini fallback models failed');
}

export interface LlmAttemptResult {
  ok: boolean;
  text?: string;
  model?: string;
  /** Panggilan tool yang diminta model (harness tahap 2), bila ada. */
  toolCalls?: LlmToolCall[];
  errorCode?: string;
  errorSummary?: string;
}

export type OmniRouteAttemptResult = LlmAttemptResult;

interface OpenAiCompatibleParams {
  provider: LlmProvider;
  /** Label pendek untuk log/errorSummary, mis. 'groq', 'openai', 'omniroute'. */
  label: string;
  baseUrl: string;
  apiKey: string | null;
  models: string[];
  messages: LlmMessage[];
  temperature: number;
  timeoutMs: number;
  signal?: AbortSignal;
  responseFormatJson?: boolean;
  /** Tool function calling yang ditawarkan ke model (harness tahap 2). */
  tools?: LlmFunctionTool[];
  extraHeaders?: Record<string, string>;
  /** Field body tambahan per model, mis. matikan thinking Gemma di Cloudflare. */
  extraBodyForModel?: (model: string) => Record<string, unknown> | undefined;
}

/**
 * Adapter OpenAI-compatible bersama untuk Groq, OpenRouter, Cloudflare, OpenAI, dan
 * OmniRoute. Menghormati circuit breaker per provider+model: provider
 * cooldown (kredensial) atau semua model cooldown = dilewati tanpa fetch;
 * model yang gagal cooldown sendiri, model berikutnya tetap dicoba.
 */
/**
 * Parse tool_calls dari respons OpenAI-compatible secara defensif:
 * entri tanpa nama fungsi dibuang, arguments non-string diserialkan,
 * id kosong diganti id lokal berurutan.
 */
export function parseLlmToolCalls(raw: unknown): LlmToolCall[] {
  if (!Array.isArray(raw)) return [];
  const calls: LlmToolCall[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as {
      id?: unknown;
      function?: { name?: unknown; arguments?: unknown };
    };
    const name = typeof rec.function?.name === 'string' ? rec.function.name.trim() : '';
    if (!name) continue;
    const rawArgs = rec.function?.arguments;
    const args =
      typeof rawArgs === 'string'
        ? rawArgs
        : rawArgs && typeof rawArgs === 'object'
          ? JSON.stringify(rawArgs)
          : '{}';
    calls.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id : `tool-call-${calls.length + 1}`,
      type: 'function',
      function: { name, arguments: args },
    });
  }
  return calls;
}

export async function callOpenAiCompatibleChatCompletion(
  params: OpenAiCompatibleParams
): Promise<LlmAttemptResult> {
  const { provider, label } = params;
  if (!params.baseUrl || !params.apiKey) {
    console.warn('[%s] skipped request: API key/base URL not configured', label);
    return { ok: false, errorCode: 'NOT_CONFIGURED', errorSummary: `${label}:NOT_CONFIGURED` };
  }
  const cooldownRemainingMs = getProviderCooldownRemainingMs(provider);
  if (cooldownRemainingMs > 0) {
    console.warn(
      '[%s] skipped request: circuit breaker cooldown %dms remaining',
      label,
      cooldownRemainingMs
    );
    return { ok: false, errorCode: 'COOLDOWN', errorSummary: `${label}:COOLDOWN` };
  }

  let primaryErrorCode: string | null = null;
  let primaryErrorSummary: string | null = null;
  const recordPrimaryError = (
    model: string,
    status: number | null,
    errOrReason: unknown,
    code: string
  ) => {
    if (!primaryErrorCode || (primaryErrorCode === 'HTTP_404' && code !== 'HTTP_404')) {
      primaryErrorCode = code;
      primaryErrorSummary = `${label}:${code}`;
      recordLlmDiagnosticError(provider, model, status, errOrReason);
    }
  };

  const candidateModels = orderModelsByHealth(provider, params.models);
  if (candidateModels.length === 0) {
    console.warn('[%s] skipped request: semua model sedang cooldown', label);
    return { ok: false, errorCode: 'COOLDOWN', errorSummary: `${label}:COOLDOWN` };
  }

  for (const model of candidateModels) {
    if (params.signal?.aborted) {
      return { ok: false, errorCode: 'TIMEOUT', errorSummary: `${label}:TIMEOUT` };
    }

    const attemptStartedAt = Date.now();
    let stopModelLoop = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs);
    const onOuterAbort = () => controller.abort();
    params.signal?.addEventListener('abort', onOuterAbort, { once: true });

    try {
      const res = await fetch(`${params.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.apiKey}`,
          ...(params.extraHeaders ?? {}),
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: params.temperature,
          messages: params.messages,
          ...(params.tools?.length
            ? { tools: params.tools, tool_choice: 'auto' }
            : {}),
          ...(params.responseFormatJson ? { response_format: { type: 'json_object' } } : {}),
          ...(params.extraBodyForModel?.(model) ?? {}),
        }),
      });

      if (res.ok) {
        let data: {
          model?: string;
          choices?: Array<{
            message?: { content?: string | null; tool_calls?: unknown };
            text?: string;
          }>;
        } | null = null;
        try {
          data = (await res.json()) as typeof data;
        } catch (jsonErr) {
          const code = classifyLlmErrorCode(res.status, jsonErr);
          recordPrimaryError(model, res.status, jsonErr, code);
          recordModelFailure(provider, model, res.status, code, Date.now() - attemptStartedAt);
          console.warn(
            '[%s] invalid JSON response model=%s status=%d reason=%s',
            label,
            model,
            res.status,
            sanitizeLogError(jsonErr)
          );
          continue;
        }

        const usedModel = data?.model || model;
        const text = (data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '').trim();
        const toolCalls = parseLlmToolCalls(data?.choices?.[0]?.message?.tool_calls);
        if (text || toolCalls.length > 0) {
          recordLlmDiagnosticSuccess(provider, usedModel, {
            latencyMs: Date.now() - attemptStartedAt,
            healthModel: model,
          });
          return {
            ok: true,
            text,
            model: usedModel,
            ...(toolCalls.length > 0 ? { toolCalls } : {}),
          };
        }

        const code = classifyLlmErrorCode(res.status, 'EMPTY_RESPONSE');
        recordPrimaryError(model, res.status, 'EMPTY_RESPONSE', code);
        recordModelFailure(provider, model, res.status, code, Date.now() - attemptStartedAt);
        console.warn('[%s] empty completion model=%s status=%d', label, model, res.status);
      } else {
        const errSnippet = await res.text().catch((readErr) => {
          console.warn(
            '[%s] failed reading error body model=%s status=%d reason=%s',
            label,
            model,
            res.status,
            sanitizeLogError(readErr)
          );
          return '';
        });
        const reason = sanitizeLogError(errSnippet || res.statusText || `HTTP_${res.status}`);
        const code = classifyLlmErrorCode(res.status, reason);
        recordPrimaryError(model, res.status, reason, code);
        recordModelFailure(
          provider, model, res.status, code, Date.now() - attemptStartedAt, Date.now(),
          parseRetryAfterMs(res.headers.get('retry-after'))
        );
        console.warn(
          '[%s] http failure model=%s status=%d code=%s reason=%s',
          label,
          model,
          res.status,
          code,
          reason
        );
        if (res.status === 401 || res.status === 403) {
          stopModelLoop = true;
        }
      }
    } catch (err) {
      const status = extractHttpStatus(err);
      const isTimeout = controller.signal.aborted && !params.signal?.aborted;
      const errForDiag = isTimeout ? new Error(`TIMEOUT after ${params.timeoutMs}ms`) : err;
      const code = classifyLlmErrorCode(status, errForDiag);
      recordPrimaryError(model, status, errForDiag, code);
      if (!params.signal?.aborted) {
        recordModelFailure(provider, model, status, code, Date.now() - attemptStartedAt);
      }
      console.warn(
        '[%s] request error model=%s code=%s status=%s timeoutMs=%d reason=%s',
        label,
        model,
        code,
        status ?? '-',
        params.timeoutMs,
        sanitizeLogError(errForDiag)
      );
      // Timeout/koneksi putus mengenai host yang sama — berhenti mencoba model lain.
      stopModelLoop = true;
    } finally {
      clearTimeout(timer);
      params.signal?.removeEventListener('abort', onOuterAbort);
    }

    if (stopModelLoop) {
      break;
    }
  }

  const finalCode = primaryErrorCode ?? 'REQUEST_FAILED';
  // Kegagalan model sudah dicatat per model; cooldown provider hanya
  // untuk kredensial (401/403) yang ditangani recordModelFailure.
  return {
    ok: false,
    errorCode: finalCode,
    errorSummary: primaryErrorSummary ?? `${label}:REQUEST_FAILED`,
  };
}

export async function callGroqChatCompletion(params: {
  messages: LlmMessage[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  responseFormatJson?: boolean;
  tools?: LlmFunctionTool[];
}): Promise<LlmAttemptResult> {
  return callOpenAiCompatibleChatCompletion({
    provider: 'groq',
    label: 'groq',
    baseUrl: serverConfig.groqBaseUrl,
    apiKey: serverConfig.groqApiKey,
    models: serverConfig.groqModels,
    messages: params.messages,
    temperature: params.temperature,
    timeoutMs: Math.max(2000, Math.min(30000, params.timeoutMs ?? 10000)),
    signal: params.signal,
    responseFormatJson: params.responseFormatJson,
    tools: params.tools,
  });
}

export async function callOpenRouterChatCompletion(params: {
  messages: LlmMessage[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  responseFormatJson?: boolean;
  tools?: LlmFunctionTool[];
}): Promise<LlmAttemptResult> {
  return callOpenAiCompatibleChatCompletion({
    provider: 'openrouter',
    label: 'openrouter',
    baseUrl: serverConfig.openRouterBaseUrl,
    apiKey: serverConfig.openRouterApiKey,
    models: serverConfig.openRouterModels,
    messages: params.messages,
    temperature: params.temperature,
    timeoutMs: Math.max(2000, Math.min(30000, params.timeoutMs ?? 12000)),
    signal: params.signal,
    responseFormatJson: params.responseFormatJson,
    tools: params.tools,
    extraHeaders: {
      'HTTP-Referer': serverConfig.appUrl,
      'X-Title': 'NawakAi',
    },
  });
}

export async function callCloudflareChatCompletion(params: {
  messages: LlmMessage[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  responseFormatJson?: boolean;
  tools?: LlmFunctionTool[];
}): Promise<LlmAttemptResult> {
  // Cadangan terakhir sebelum OpenAI: kredensial sama dengan NawakImage,
  // kuota Neurons berbagi dengan gambar. Tanpa account id/token adapter
  // bersama mengembalikan NOT_CONFIGURED tanpa fetch. Thinking Gemma
  // dimatikan agar jawaban cepat dan hemat Neurons.
  return callOpenAiCompatibleChatCompletion({
    provider: 'cloudflare',
    label: 'cloudflare',
    baseUrl: serverConfig.cloudflareTextBaseUrl,
    apiKey: serverConfig.cloudflareApiToken || null,
    models: serverConfig.cloudflareTextModels,
    messages: params.messages,
    temperature: params.temperature,
    timeoutMs: Math.max(2000, Math.min(30000, params.timeoutMs ?? 12000)),
    signal: params.signal,
    responseFormatJson: params.responseFormatJson,
    tools: params.tools,
    extraBodyForModel: (model) =>
      model.includes('gemma-4')
        ? { chat_template_kwargs: { enable_thinking: false } }
        : undefined,
  });
}

export async function callZaiChatCompletion(params: {
  messages: LlmMessage[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  responseFormatJson?: boolean;
  tools?: LlmFunctionTool[];
}): Promise<LlmAttemptResult> {
  // Fallback gratis setelah Cloudflare: hanya glm-4.7-flash/glm-4.5-flash
  // (allowlist config). Tanpa ZAI_API_KEY adapter bersama mengembalikan
  // NOT_CONFIGURED tanpa fetch, router lanjut ke OpenAI.
  return callOpenAiCompatibleChatCompletion({
    provider: 'zai',
    label: 'zai',
    baseUrl: serverConfig.zaiBaseUrl,
    apiKey: serverConfig.zaiApiKey,
    models: serverConfig.zaiModels,
    messages: params.messages,
    temperature: params.temperature,
    timeoutMs: Math.max(2000, Math.min(30000, params.timeoutMs ?? 12000)),
    signal: params.signal,
    responseFormatJson: params.responseFormatJson,
    tools: params.tools,
  });
}

export async function callOmniRouteChatCompletion(params: {
  messages: LlmMessage[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<LlmAttemptResult> {
  // Nonaktif (default) = dilewati sepenuhnya, 0 ms, tanpa fetch.
  if (!serverConfig.omniRouteEnabled) {
    return { ok: false, errorCode: 'DISABLED', errorSummary: 'omniroute:DISABLED' };
  }
  return callOpenAiCompatibleChatCompletion({
    provider: 'omniroute',
    label: 'omniroute',
    baseUrl: serverConfig.omniRouteBaseUrl,
    apiKey: serverConfig.omniRouteApiKey || null,
    models: serverConfig.omniRouteFallbackModels,
    messages: params.messages,
    temperature: params.temperature,
    timeoutMs: Math.min(
      OMNIROUTE_MAX_TIMEOUT_MS,
      Math.max(1500, params.timeoutMs ?? serverConfig.omniRouteTimeoutMs)
    ),
    signal: params.signal,
    extraHeaders: { 'X-Nawak-Agent': serverConfig.omniRouteAgentId },
  });
}

export async function callOpenAiChatCompletion(params: {
  messages: LlmMessage[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  responseFormatJson?: boolean;
  tools?: LlmFunctionTool[];
}): Promise<LlmAttemptResult> {
  return callOpenAiCompatibleChatCompletion({
    provider: 'openai-fallback',
    label: 'openai',
    baseUrl: serverConfig.openaiBaseUrl,
    apiKey: serverConfig.openaiApiKey,
    models: serverConfig.openaiFallbackModels,
    messages: params.messages,
    temperature: params.temperature,
    timeoutMs: Math.max(2000, Math.min(30000, params.timeoutMs ?? 8000)),
    signal: params.signal,
    responseFormatJson: params.responseFormatJson,
    tools: params.tools,
  });
}

export async function generateChatCompletion(params: {
  userId?: string;
  jobId?: string;
  prompt: string;
  systemInstruction?: string;
  history?: OmniChatTurn[];
  comboTier?: string;
  templateSlug?: string | null;
  /** Gambar lampiran tervalidasi; bila ada, jalur vision didahulukan. */
  images?: VisionImage[];
}): Promise<OmniChatResult> {
  const start = Date.now();
  const comboTier = sanitizeComboTier(params.comboTier);
  const temperature =
    comboTier === 'combo-builder' ? 0.35 : comboTier === 'combo-structured' ? 0.45 : 0.68;
  const images = (params.images ?? []).slice(0, MAX_VISION_IMAGES);
  const hasVision = images.length > 0;

  const messages: OmniChatTurn[] = [];
  const safeSystem = safeLlmSystem(params.systemInstruction);
  if (safeSystem) {
    messages.push({ role: 'system', content: safeSystem });
  }
  for (const h of safeLlmHistory(params.history)) {
    messages.push({ role: h.role, content: h.content });
  }
  const safePrompt = safeLlmPrompt(params.prompt);
  messages.push({ role: 'user', content: safePrompt });
  const visionMessages = buildVisionMessages(messages, images);

  const audit = async (
    routeSource: LlmProvider,
    model: string,
    status: 'ok' | 'fallback' | 'error',
    errorCode: string | null
  ) => {
    await dataStore.addAuditLog({
      user_id: params.userId ?? null,
      job_id: params.jobId ?? null,
      operation: hasVision ? 'chat.completion.vision' : 'chat.completion',
      route_source: routeSource,
      model_name: model,
      latency_ms: Date.now() - start,
      status,
      error_code: errorCode,
      template_slug: params.templateSlug ?? null,
    });
  };
  const done = (
    text: string,
    routeSource: OmniChatResult['routeSource'],
    model: string
  ): OmniChatResult => ({
    text,
    routeSource,
    model,
    latencyMs: Date.now() - start,
    ...(hasVision ? { visionImageCount: images.length } : {}),
  });

  const tryOmniRoute = async (): Promise<OmniChatResult | null> => {
    const omniOut = await callOmniRouteChatCompletion({
      messages: visionMessages,
      temperature,
      timeoutMs: serverConfig.omniRouteTimeoutMs,
    });
    if (omniOut.ok && omniOut.text) {
      await audit('omniroute', omniOut.model || serverConfig.omniRouteModel, 'ok', null);
      return done(omniOut.text, 'omniroute', omniOut.model || serverConfig.omniRouteModel);
    }
    console.warn(
      '[llm-router] OmniRoute chat gagal (code=%s)',
      omniOut.errorCode || 'FAILED'
    );
    return null;
  };

  const tryGemini = async (): Promise<OmniChatResult | null> => {
    if (getProviderCooldownRemainingMs('gemini-fallback') > 0) {
      console.warn('[llm-router] Gemini dilewati (circuit breaker cooldown)');
      return null;
    }
    const geminiKey = serverConfig.geminiApiKey;
    if (!geminiKey) {
      console.warn('[llm-router] Gemini fallback dilewati (NOT_CONFIGURED)');
      return null;
    }
    // Jawaban terstruktur/panjang (Berpikir, Belajar, Kanvas, Studio)
    // dan vision butuh waktu generate lebih lama; budget 12-15 dtk lama
    // membuat Gemini timeout di tengah jawaban lalu jatuh ke local-safe.
    const structured = comboTier !== 'combo-fast' || hasVision;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), structured ? 32000 : 15000);
    try {
      const geminiResult = await callGeminiTextWithFallback({
        apiKey: geminiKey,
        prompt: safePrompt,
        systemInstruction: safeSystem || undefined,
        history: safeLlmHistory(params.history),
        temperature,
        signal: controller.signal,
        perModelTimeoutMs: structured ? 28000 : 12000,
        images,
      });
      await audit('gemini-fallback', geminiResult.model, 'fallback', null);
      return done(geminiResult.text, 'gemini-fallback', geminiResult.model);
    } catch (err) {
      const status = extractHttpStatus(err);
      const code = classifyLlmErrorCode(status, err);
      console.warn(
        '[llm-router] Gemini fallback gagal (code=%s status=%s reason=%s)',
        code,
        status ?? '-',
        sanitizeLogError(err)
      );
      if (status === 401 || status === 403) {
        recordProviderFailure('gemini-fallback', status, code);
      }
      await audit('gemini-fallback', serverConfig.geminiFallbackModel, 'error', code);
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  const tryOpenAiCompatible = (
    provider: 'groq' | 'openrouter' | 'cloudflare' | 'zai' | 'openai-fallback',
    label: string,
    call: () => Promise<LlmAttemptResult>,
    configured: boolean,
    fallbackModel: string
  ) => async (): Promise<OmniChatResult | null> => {
    const out = await call();
    if (out.ok && out.text) {
      await audit(provider, out.model || fallbackModel, 'fallback', null);
      return done(out.text, provider, out.model || fallbackModel);
    }
    console.warn('[llm-router] %s gagal (code=%s)', label, out.errorCode || 'FAILED');
    if (configured && out.errorCode !== 'COOLDOWN') {
      await audit(provider, fallbackModel, 'error', out.errorCode || 'FAILED');
    }
    return null;
  };

  const structured = comboTier !== 'combo-fast';
  const attempts: Record<LlmRouterProvider, () => Promise<OmniChatResult | null>> = {
    groq: tryOpenAiCompatible(
      'groq',
      'Groq',
      () =>
        callGroqChatCompletion({
          messages,
          temperature,
          timeoutMs: structured ? 20000 : 10000,
        }),
      Boolean(serverConfig.groqApiKey),
      serverConfig.groqModels[0]
    ),
    gemini: tryGemini,
    openrouter: tryOpenAiCompatible(
      'openrouter',
      'OpenRouter',
      () =>
        callOpenRouterChatCompletion({
          messages,
          temperature,
          timeoutMs: structured ? 24000 : 12000,
        }),
      Boolean(serverConfig.openRouterApiKey),
      serverConfig.openRouterModels[0]
    ),
    cloudflare: tryOpenAiCompatible(
      'cloudflare',
      'Cloudflare',
      () =>
        callCloudflareChatCompletion({
          messages,
          temperature,
          timeoutMs: structured ? 24000 : 12000,
        }),
      Boolean(serverConfig.cloudflareAccountId && serverConfig.cloudflareApiToken),
      serverConfig.cloudflareTextModels[0]
    ),
    zai: tryOpenAiCompatible(
      'zai',
      'Z.ai',
      () =>
        callZaiChatCompletion({
          messages,
          temperature,
          timeoutMs: structured ? 24000 : 12000,
        }),
      Boolean(serverConfig.zaiApiKey),
      serverConfig.zaiModels[0]
    ),
    openai: tryOpenAiCompatible(
      'openai-fallback',
      'OpenAI',
      () =>
        callOpenAiChatCompletion({
          messages: visionMessages,
          temperature,
          timeoutMs: hasVision ? 20000 : 8000,
        }),
      Boolean(serverConfig.openaiApiKey),
      serverConfig.openaiFallbackModel
    ),
    omniroute: tryOmniRoute,
  };

  // Teks saja: urutan prioritas router (auto: Groq -> Gemini -> OpenRouter
  // -> Cloudflare -> Z.ai -> OpenAI -> OmniRoute hanya bila diaktifkan). Groq/OpenRouter/Cloudflare/Z.ai menerima
  // pesan teks saja.
  // Dengan gambar: Gemini (vision terbukti) -> OpenAI (image_url) ->
  // OmniRoute (content parts, hanya bila diaktifkan) terakhir, agar model
  // teks-saja tidak menjawab seolah melihat gambar.
  const order = hasVision
    ? [attempts.gemini, attempts.openai, attempts.omniroute]
    : resolveLlmProviderPriority().map((p) => attempts[p]);
  for (const attempt of order) {
    const result = await attempt();
    if (result) return result;
  }

  // Honest service-unavailable status (no fake template answer boilerplate).
  // Untuk vision, tegaskan gambar belum terbaca — jangan mengarang isinya.
  return {
    text: hasVision
      ? 'Maaf, gambar lampiranmu belum bisa dibaca saat ini karena layanan AI yang dapat melihat gambar sedang tidak terjangkau. Saya tidak akan menebak isinya. Periksa koneksi internet Anda lalu tekan "Coba lagi".'
      : 'Maaf, koneksi ke server AI NawakAi belum dapat dijangkau saat ini. Periksa koneksi internet Anda lalu tekan "Coba lagi".',
    routeSource: 'local-safe',
    model: 'offline-safe',
    latencyMs: Date.now() - start,
    ...(hasVision ? { visionImageCount: 0 } : {}),
  };
}

export interface ToolAwareCompletionResult {
  ok: boolean;
  text: string;
  toolCalls: LlmToolCall[];
  routeSource: OmniChatResult['routeSource'];
  model: string;
  latencyMs: number;
  errorCode?: string;
}

/**
 * Satu panggilan model tool-aware (harness tahap 2) mengikuti prioritas
 * router yang sama dengan chat biasa. Provider yang gagal/tidak
 * mendukung tool calling dilewati ke provider berikutnya; hasil akhir
 * ok=false berarti tidak ada provider yang menjawab, pemanggil wajib
 * fallback ke perilaku deterministik lama. OmniRoute tidak ikut jalur
 * tool sampai terbukti mendukung tool_calls.
 */
export async function generateToolAwareCompletion(params: {
  messages: LlmMessage[];
  tools: LlmFunctionTool[];
  temperature?: number;
  timeoutMs?: number;
}): Promise<ToolAwareCompletionResult> {
  const start = Date.now();
  const temperature = params.temperature ?? 0.35;
  const timeoutMs = params.timeoutMs ?? 24000;
  const systemInstruction =
    params.messages.find((m) => m.role === 'system')?.content;
  const attempts: Record<
    Exclude<LlmRouterProvider, 'omniroute'>,
    () => Promise<ToolAwareCompletionResult | null>
  > = {
    groq: async () => {
      const out = await callGroqChatCompletion({
        messages: params.messages,
        temperature,
        timeoutMs,
        tools: params.tools,
      });
      return out.ok
        ? {
            ok: true,
            text: out.text ?? '',
            toolCalls: out.toolCalls ?? [],
            routeSource: 'groq',
            model: out.model || serverConfig.groqModels[0],
            latencyMs: Date.now() - start,
          }
        : null;
    },
    gemini: async () => {
      if (getProviderCooldownRemainingMs('gemini-fallback') > 0) return null;
      const geminiKey = serverConfig.geminiApiKey;
      if (!geminiKey) return null;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs + 8000);
      try {
        const result = await callGeminiTextWithFallback({
          apiKey: geminiKey,
          prompt: '',
          systemInstruction:
            typeof systemInstruction === 'string' ? systemInstruction : undefined,
          temperature,
          signal: controller.signal,
          perModelTimeoutMs: Math.min(28000, timeoutMs),
          tools: params.tools,
          toolMessages: params.messages,
        });
        return {
          ok: true,
          text: result.text,
          toolCalls: result.toolCalls ?? [],
          routeSource: 'gemini-fallback',
          model: result.model,
          latencyMs: Date.now() - start,
        };
      } catch (err) {
        const status = extractHttpStatus(err);
        const code = classifyLlmErrorCode(status, err);
        console.warn(
          '[llm-router] Gemini tool-aware gagal (code=%s status=%s)',
          code,
          status ?? '-'
        );
        if (status === 401 || status === 403) {
          recordProviderFailure('gemini-fallback', status, code);
        }
        return null;
      } finally {
        clearTimeout(timer);
      }
    },
    openrouter: async () => {
      const out = await callOpenRouterChatCompletion({
        messages: params.messages,
        temperature,
        timeoutMs,
        tools: params.tools,
      });
      return out.ok
        ? {
            ok: true,
            text: out.text ?? '',
            toolCalls: out.toolCalls ?? [],
            routeSource: 'openrouter',
            model: out.model || serverConfig.openRouterModels[0],
            latencyMs: Date.now() - start,
          }
        : null;
    },
    cloudflare: async () => {
      const out = await callCloudflareChatCompletion({
        messages: params.messages,
        temperature,
        timeoutMs,
        tools: params.tools,
      });
      return out.ok
        ? {
            ok: true,
            text: out.text ?? '',
            toolCalls: out.toolCalls ?? [],
            routeSource: 'cloudflare',
            model: out.model || serverConfig.cloudflareTextModels[0],
            latencyMs: Date.now() - start,
          }
        : null;
    },
    zai: async () => {
      const out = await callZaiChatCompletion({
        messages: params.messages,
        temperature,
        timeoutMs,
        tools: params.tools,
      });
      return out.ok
        ? {
            ok: true,
            text: out.text ?? '',
            toolCalls: out.toolCalls ?? [],
            routeSource: 'zai',
            model: out.model || serverConfig.zaiModels[0],
            latencyMs: Date.now() - start,
          }
        : null;
    },
    openai: async () => {
      const out = await callOpenAiChatCompletion({
        messages: params.messages,
        temperature,
        timeoutMs: Math.min(timeoutMs, 20000),
        tools: params.tools,
      });
      return out.ok
        ? {
            ok: true,
            text: out.text ?? '',
            toolCalls: out.toolCalls ?? [],
            routeSource: 'openai-fallback',
            model: out.model || serverConfig.openaiFallbackModel,
            latencyMs: Date.now() - start,
          }
        : null;
    },
  };

  for (const provider of resolveLlmProviderPriority()) {
    if (provider === 'omniroute') continue;
    const result = await attempts[provider]();
    if (result) return result;
  }
  return {
    ok: false,
    text: '',
    toolCalls: [],
    routeSource: 'local-safe',
    model: 'offline-safe',
    latencyMs: Date.now() - start,
    errorCode: 'NO_PROVIDER_ANSWERED',
  };
}

/**
 * Streaming delta nyata mengikuti prioritas router yang sama
 * (auto: Groq -> Gemini -> OpenRouter -> Cloudflare -> Z.ai -> OpenAI -> OmniRoute bila aktif).
 * Provider pertama yang mengirim delta menang; kegagalan sebelum delta
 * pertama jatuh ke provider berikutnya, kegagalan di tengah stream
 * menghentikan (tidak mengulang jawaban dari awal). Dipakai NawakVoice
 * agar kalimat pertama bisa di-TTS selagi LLM masih menulis.
 */
export async function generateChatCompletionStream(
  params: {
    prompt: string;
    systemInstruction?: string;
    history?: OmniChatTurn[];
    temperature?: number;
    signal?: AbortSignal;
  },
  onDelta: (delta: string) => void
): Promise<{ text: string; routeSource: LlmProvider | 'local-safe'; model: string; latencyMs: number }> {
  const start = Date.now();
  const temperature = params.temperature ?? 0.68;
  const messages: LlmMessage[] = [];
  const safeSystem = safeLlmSystem(params.systemInstruction);
  if (safeSystem) messages.push({ role: 'system', content: safeSystem });
  for (const h of safeLlmHistory(params.history, 6)) {
    messages.push({ role: h.role, content: h.content });
  }
  const safePrompt = safeLlmPrompt(params.prompt);
  messages.push({ role: 'user', content: safePrompt });

  const streamOpenAiCompatible = async (cfg: {
    provider: LlmProvider; label: string; baseUrl: string; apiKey: string | null;
    models: string[]; extraHeaders?: Record<string, string>;
    extraBodyForModel?: (model: string) => Record<string, unknown> | undefined;
  }): Promise<{ text: string; model: string } | null> => {
    if (!cfg.baseUrl || !cfg.apiKey) return null;
    if (getProviderCooldownRemainingMs(cfg.provider) > 0) return null;
    for (const model of orderModelsByHealth(cfg.provider, cfg.models)) {
      if (params.signal?.aborted) return null;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const onOuter = () => controller.abort();
      params.signal?.addEventListener('abort', onOuter, { once: true });
      let emitted = '';
      const attemptStartedAt = Date.now();
      try {
        const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}`, Accept: 'text/event-stream', ...(cfg.extraHeaders ?? {}) },
          signal: controller.signal,
          body: JSON.stringify({ model, temperature, stream: true, messages, ...(cfg.extraBodyForModel?.(model) ?? {}) }),
        });
        if (!res.ok || !res.body) {
          const code = classifyLlmErrorCode(res.status, `HTTP_${res.status}`);
          recordLlmDiagnosticError(cfg.provider, model, res.status, new Error(code));
          recordModelFailure(
            cfg.provider, model, res.status, code, Date.now() - attemptStartedAt, Date.now(),
            parseRetryAfterMs(res.headers.get('retry-after'))
          );
          if (res.status === 401 || res.status === 403) return null;
          continue;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split(/\r?\n/);
          buf = lines.pop() ?? '';
          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith('data:')) continue;
            const payload = t.slice(5).trim();
            if (payload === '[DONE]') continue;
            try {
              const parsed = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string }; text?: string }> };
              const delta = parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.text ?? '';
              if (delta) { emitted += delta; onDelta(delta); }
            } catch { /* baris parsial */ }
          }
        }
        if (emitted.trim()) {
          recordLlmDiagnosticSuccess(cfg.provider, model, { latencyMs: Date.now() - attemptStartedAt });
          return { text: emitted.trim(), model };
        }
        recordModelFailure(cfg.provider, model, null, 'INVALID_RESPONSE', Date.now() - attemptStartedAt);
      } catch (err) {
        if (emitted.trim()) {
          recordLlmDiagnosticSuccess(cfg.provider, model, { latencyMs: Date.now() - attemptStartedAt });
          return { text: emitted.trim(), model };
        }
        const status = extractHttpStatus(err);
        const code = classifyLlmErrorCode(status, err);
        recordLlmDiagnosticError(cfg.provider, model, status, err);
        if (!params.signal?.aborted) {
          recordModelFailure(cfg.provider, model, status, code, Date.now() - attemptStartedAt);
        }
        return null;
      } finally {
        clearTimeout(timer);
        params.signal?.removeEventListener('abort', onOuter);
      }
    }
    return null;
  };

  const streamGemini = async (): Promise<{ text: string; model: string } | null> => {
    const apiKey = serverConfig.geminiApiKey;
    if (!apiKey || getProviderCooldownRemainingMs('gemini-fallback') > 0) return null;
    const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
    const contents = [
      ...safeLlmHistory(params.history, 6).map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })),
      { role: 'user', parts: [{ text: safePrompt }] },
    ];
    for (const model of orderModelsByHealth('gemini-fallback', serverConfig.geminiFallbackModels)) {
      let emitted = '';
      const attemptStartedAt = Date.now();
      try {
        const stream = await ai.models.generateContentStream({
          model, contents,
          config: { ...(safeSystem ? { systemInstruction: safeSystem } : {}), temperature, abortSignal: params.signal },
        });
        for await (const chunk of stream) {
          const delta = chunk.text ?? '';
          if (delta) { emitted += delta; onDelta(delta); }
        }
        if (emitted.trim()) { recordLlmDiagnosticSuccess('gemini-fallback', model, { latencyMs: Date.now() - attemptStartedAt }); return { text: emitted.trim(), model }; }
        recordModelFailure('gemini-fallback', model, null, 'INVALID_RESPONSE', Date.now() - attemptStartedAt);
      } catch (err) {
        if (emitted.trim()) { recordLlmDiagnosticSuccess('gemini-fallback', model, { latencyMs: Date.now() - attemptStartedAt }); return { text: emitted.trim(), model }; }
        const status = extractHttpStatus(err);
        recordLlmDiagnosticError('gemini-fallback', model, status, err);
        if (!params.signal?.aborted) {
          recordModelFailure('gemini-fallback', model, status, classifyLlmErrorCode(status, err), Date.now() - attemptStartedAt);
        }
        return null;
      }
    }
    return null;
  };

  const attempts: Record<LlmRouterProvider, () => Promise<{ text: string; model: string; routeSource: LlmProvider } | null>> = {
    // Jalur stream ini khusus NawakVoice: gpt-oss adalah reasoning
    // model, effort rendah memangkas waktu token pertama (live terukur
    // 3,49 dtk untuk jawaban satu kata) tanpa mengganti model/suara.
    groq: async () => { const r = await streamOpenAiCompatible({ provider: 'groq', label: 'groq', baseUrl: serverConfig.groqBaseUrl, apiKey: serverConfig.groqApiKey, models: serverConfig.groqModels, extraBodyForModel: (model) => model.includes('gpt-oss') ? { reasoning_effort: 'low' } : undefined }); return r && { ...r, routeSource: 'groq' as const }; },
    gemini: async () => { const r = await streamGemini(); return r && { ...r, routeSource: 'gemini-fallback' as const }; },
    openrouter: async () => { const r = await streamOpenAiCompatible({ provider: 'openrouter', label: 'openrouter', baseUrl: serverConfig.openRouterBaseUrl, apiKey: serverConfig.openRouterApiKey, models: serverConfig.openRouterModels, extraHeaders: { 'HTTP-Referer': serverConfig.appUrl, 'X-Title': 'NawakAi' } }); return r && { ...r, routeSource: 'openrouter' as const }; },
    cloudflare: async () => { const r = await streamOpenAiCompatible({ provider: 'cloudflare', label: 'cloudflare', baseUrl: serverConfig.cloudflareTextBaseUrl, apiKey: serverConfig.cloudflareApiToken || null, models: serverConfig.cloudflareTextModels, extraBodyForModel: (model) => model.includes('gemma-4') ? { chat_template_kwargs: { enable_thinking: false } } : undefined }); return r && { ...r, routeSource: 'cloudflare' as const }; },
    zai: async () => { const r = await streamOpenAiCompatible({ provider: 'zai', label: 'zai', baseUrl: serverConfig.zaiBaseUrl, apiKey: serverConfig.zaiApiKey, models: serverConfig.zaiModels }); return r && { ...r, routeSource: 'zai' as const }; },
    openai: async () => { const r = await streamOpenAiCompatible({ provider: 'openai-fallback', label: 'openai', baseUrl: serverConfig.openaiBaseUrl, apiKey: serverConfig.openaiApiKey, models: serverConfig.openaiFallbackModels }); return r && { ...r, routeSource: 'openai-fallback' as const }; },
    omniroute: async () => {
      if (!serverConfig.omniRouteEnabled) return null;
      const r = await streamOpenAiCompatible({ provider: 'omniroute', label: 'omniroute', baseUrl: serverConfig.omniRouteBaseUrl, apiKey: serverConfig.omniRouteApiKey, models: serverConfig.omniRouteFallbackModels, extraHeaders: { 'X-Nawak-Agent': serverConfig.omniRouteAgentId } });
      return r && { ...r, routeSource: 'omniroute' as const };
    },
  };

  for (const provider of resolveLlmProviderPriority()) {
    if (params.signal?.aborted) break;
    const result = await attempts[provider]();
    if (result) return { ...result, latencyMs: Date.now() - start };
  }
  return { text: '', routeSource: 'local-safe', model: 'offline-safe', latencyMs: Date.now() - start };
}
