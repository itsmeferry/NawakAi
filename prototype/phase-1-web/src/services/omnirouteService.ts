import { Capacitor } from '@capacitor/core';
import type {
  ArtifactSummary,
  AttachmentItem,
  ComboTier,
  ComposerToolMode,
  ResolvedLanguageCode,
  RouteSource,
  RoutingStrategy,
  SettingsState,
  ThinkingStep,
} from '../types/nawakai';
import { generateLocalAssistantPayload } from './intentRouter';
import {
  BffApiError,
  bffClient,
  resolveBffMediaUrl,
  type BffCitation,
  type BffReasoningPlan,
} from './bffClient';
import { classifyWorkflow, type WorkflowRouteDecision } from './workflowRouter';

export function stripMediaMentionPrefix(raw: string): string {
  return raw
    .replace(
      /(?:^|\s)@(?:risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\b/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export function scrubClientInternalTerms(text: string): string {
  if (!text) return '';
  return text
    .replace(/\bOMNIROUTE_[A-Z0-9_]+\b/g, 'pengaturan layanan AI')
    .replace(/\bGEMINI_API_KEY\b/g, 'layanan Gemini')
    .replace(/\bVIDEO_API_[A-Z0-9_]+\b/g, 'layanan render video')
    .replace(/\bCLOUDFLARE_[A-Z0-9_]+\b/g, 'layanan render gambar')
    .replace(/\b002_prompt_templates\.sql\b/gi, 'pustaka prompt')
    .replace(/\bprompt_templates\b/gi, 'template asisten')
    .replace(/\bagent-itsmefsw\b/gi, 'Smart Routing')
    .replace(/\/a2a\b/gi, 'jalur sinkronisasi')
    .replace(/\bMCP\b/g, 'alat terhubung')
    .replace(/`\.env`|(^|[\s('"])\.env(?=$|[\s'"),.;:!?])/g, '$1konfigurasi server');
}

export const PUBLIC_OMNIROUTE_RAILWAY_URL = 'https://omniroute-app-production-0845945b.up.railway.app/v1';
export const DEFAULT_OMNIROUTE_MODEL = 'nawak-auto';
export const FALLBACK_OMNIROUTE_MODEL = 'gemini/gemini-2.5-flash';

export interface OmniRouteConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  routingStrategy: RoutingStrategy;
  showRouteInfo: boolean;
}

export interface OmniRouteHealthResult {
  status: 'connected' | 'fallback' | 'failed';
  message: string;
  latencyMs: number;
  modelsCount?: number;
  geminiAvailable?: boolean;
}

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface OmniRouteChatResult {
  content: string;
  workflow: WorkflowRouteDecision['workflow'];
  comboTier: ComboTier;
  routeSource: RouteSource;
  routeLabel: string;
  lightTaskSubtype?: WorkflowRouteDecision['lightTaskSubtype'];
  thinkingSteps: ThinkingStep[];
  thinkingSummary: string;
  codeBlock?: { language: string; code: string };
  artifact?: ArtifactSummary;
  imagePreviewLabel?: string;
  generatedImageUrl?: string;
  generatedImagePreviewDataUrl?: string;
  generatedImageDownloadUrl?: string;
  generatedVideoUrl?: string;
  generatedVideoDownloadUrl?: string;
  generatedVideoPosterUrl?: string;
  citations?: BffCitation[];
  isError?: boolean;
}

const DEFAULT_SETTINGS_KEY = 'nawakai_vnext_phase1_v5';
const OMNIROUTE_KEY_INDEX_STORAGE = 'nawakai_omniroute_key_idx_v1';

function isLocalhostUrl(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url.trim());
}

export function getDefaultOmniRouteBaseUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_OMNIROUTE_URL === 'string'
      ? import.meta.env.VITE_OMNIROUTE_URL.trim()
      : '';
  return envUrl || PUBLIC_OMNIROUTE_RAILWAY_URL;
}

export function getDefaultOmniRouteApiKey(): string {
  const envKey =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_OMNIROUTE_API_KEY === 'string'
      ? import.meta.env.VITE_OMNIROUTE_API_KEY.trim()
      : '';
  return envKey;
}

export function loadOmniRouteConfigFromStorage(): OmniRouteConfig {
  const fallbackBase = getDefaultOmniRouteBaseUrl();
  const fallbackKey = getDefaultOmniRouteApiKey();
  try {
    const raw = localStorage.getItem(DEFAULT_SETTINGS_KEY);
    if (!raw) {
      return {
        enabled: true,
        baseUrl: fallbackBase,
        apiKey: fallbackKey,
        routingStrategy: 'auto-combo',
        showRouteInfo: true,
      };
    }
    const parsed = JSON.parse(raw) as { settings?: Partial<SettingsState> };
    const s = parsed.settings ?? {};
    const rawBase = (s.omniRouteBaseUrl ?? '').trim();
    const cleanBase =
      !rawBase || /^https?:\/\/(localhost|127\.0\.0\.1):20128(\/v1)?$/i.test(rawBase)
        ? fallbackBase
        : rawBase;
    return {
      enabled: s.omniRouteEnabled ?? true,
      baseUrl: cleanBase,
      apiKey: (s.omniRouteApiKey ?? '').trim() || fallbackKey,
      routingStrategy: s.routingStrategy ?? 'auto-combo',
      showRouteInfo: s.showRouteInfo ?? true,
    };
  } catch {
    return {
      enabled: true,
      baseUrl: fallbackBase,
      apiKey: fallbackKey,
      routingStrategy: 'auto-combo',
      showRouteInfo: true,
    };
  }
}

export function normalizeOmniRouteEndpoints(rawBaseUrl: string): {
  valid: boolean;
  baseClean: string;
  chatCompletionsUrl: string;
  modelsUrl: string;
  healthUrl: string;
} {
  const trimmed = rawBaseUrl.trim().replace(/\/+$/, '');
  if (!trimmed || !/^https?:\/\/.+/i.test(trimmed)) {
    return {
      valid: false,
      baseClean: trimmed,
      chatCompletionsUrl: '',
      modelsUrl: '',
      healthUrl: '',
    };
  }
  const hasV1 = /\/v1$/i.test(trimmed);
  const rootBase = hasV1 ? trimmed.replace(/\/v1$/i, '') : trimmed;
  const v1Base = hasV1 ? trimmed : `${trimmed}/v1`;
  return {
    valid: true,
    baseClean: v1Base,
    chatCompletionsUrl: `${v1Base}/chat/completions`,
    modelsUrl: `${v1Base}/models`,
    healthUrl: `${rootBase}/health`,
  };
}

function parseApiKeys(rawApiKey: string): string[] {
  return rawApiKey
    .split(/[\n,]+/)
    .map((k) => k.trim())
    .filter(Boolean);
}

function getNextKeyIndex(totalKeys: number): number {
  if (totalKeys <= 1) return 0;
  try {
    const prev = Number(localStorage.getItem(OMNIROUTE_KEY_INDEX_STORAGE) || '0') || 0;
    return prev % totalKeys;
  } catch {
    return 0;
  }
}

function advanceKeyIndex(current: number, totalKeys: number): void {
  if (totalKeys <= 1) return;
  try {
    localStorage.setItem(OMNIROUTE_KEY_INDEX_STORAGE, String((current + 1) % totalKeys));
  } catch {
    // Ignore storage error
  }
}

export function resolveComboModelName(tier: ComboTier): string {
  switch (tier) {
    case 'combo-fast':
      return 'combo-fast';
    case 'combo-structured':
      return 'combo-structured';
    case 'combo-builder':
      return 'combo-builder';
  }
}

function composeTimedSignal(timeoutMs: number, externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
  wasExternalAbort: () => boolean;
} {
  const controller = new AbortController();
  let externalAborted = Boolean(externalSignal?.aborted);
  if (externalAborted) {
    controller.abort(externalSignal?.reason);
  }

  const onExternalAbort = () => {
    externalAborted = true;
    controller.abort(externalSignal?.reason);
  };
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  const timer = window.setTimeout(() => {
    controller.abort(new Error('Request timed out'));
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
    wasExternalAbort: () => externalAborted,
  };
}

function extractFirstCodeBlock(text: string): { language: string; code: string } | undefined {
  const match = text.match(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/);
  if (!match) return undefined;
  const code = match[2].trim();
  if (!code) return undefined;
  return {
    language: match[1] || 'typescript',
    code,
  };
}

function isImageGenerationIntent(promptLower: string, hasImageAtt: boolean): boolean {
  if (
    /\b(website|web|html|aplikasi|app|android|react|kotlin|komponen|kode|script|apa itu|jelaskan|bagaimana cara|tutorial)\b/i.test(
      promptLower
    )
  ) {
    return false;
  }
  const hasAction =
    /\b(buat|buatkan|bikin|bikinkan|gambar|gambarkan|lukis|render|desain|generate|create|edit|ubah|ganti)\b/i.test(
      promptLower
    );
  const hasImageNoun =
    /\b(gambar|foto|ilustrasi|poster|logo|avatar|artwork|image|lukisan|karakter)\b/i.test(
      promptLower
    );
  const hasImageEditVerb =
    hasImageAtt && /\b(edit|ubah|ganti|hapus|perbaiki|buatkan versi|style|gaya)\b/i.test(promptLower);
  return (hasAction && hasImageNoun) || hasImageEditVerb;
}

function isVideoGenerationIntent(promptLower: string): boolean {
  if (
    /\b(website|web|html|aplikasi|app|player|android|react|kotlin|kode|apa itu|jelaskan|bagaimana cara)\b/i.test(
      promptLower
    )
  ) {
    return false;
  }
  return /\b(buat|buatkan|bikin|bikinkan|generate|create|render)\s+(sebuah\s+)?(video|klip|reel|shorts|animasi)\b/i.test(
    promptLower
  );
}

function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function buildRouteThinkingSteps(
  decision: WorkflowRouteDecision,
  routeSource: RouteSource,
  attachments: AttachmentItem[],
  modeOverride?: 'image' | 'video' | 'research'
): ThinkingStep[] {
  if (modeOverride === 'image') {
    return [
      {
        id: 'step-route-1',
        kind: 'intent',
        title: 'Memahami konsep & deskripsi gambar',
        detail: 'Menerjemahkan detail visual, pencahayaan, dan gaya yang kamu minta.',
      },
      {
        id: 'step-route-2',
        kind: 'tool',
        title: 'Merender gambar beresolusi tinggi',
        detail: 'Menghasilkan ilustrasi melalui generator gambar server.',
      },
      {
        id: 'step-route-3',
        kind: 'compose',
        title: 'Menyiapkan pratinjau & unduhan',
        detail: 'Menyimpan berkas gambar agar siap diperbesar atau diunduh.',
      },
    ];
  }

  if (modeOverride === 'video') {
    return [
      {
        id: 'step-route-1',
        kind: 'intent',
        title: 'Memahami skenario & arahan video',
        detail: 'Menerjemahkan prompt gerakan, durasi, dan suasana adegan.',
      },
      {
        id: 'step-route-2',
        kind: 'tool',
        title: 'Menjalankan render video AI',
        detail: 'Memproses frame video secara bertahap di server.',
      },
      {
        id: 'step-route-3',
        kind: 'compose',
        title: 'Menyiapkan klip & pratinjau pemutar',
        detail: 'Menyimpan berkas video agar siap diputar dan diunduh.',
      },
    ];
  }

  if (modeOverride === 'research') {
    return [
      {
        id: 'step-route-1',
        kind: 'intent',
        title: 'Menganalisis pertanyaan riset',
        detail: 'Menentukan kata kunci dan poin pencarian paling relevan.',
      },
      {
        id: 'step-route-2',
        kind: 'tool',
        title: 'Menelusuri referensi terverifikasi',
        detail: 'Mengumpulkan sumber web dan fakta terbaru yang relevan.',
      },
      {
        id: 'step-route-3',
        kind: 'compose',
        title: 'Menyusun ringkasan beserta kutipan',
        detail: 'Merapikan temuan menjadi ringkasan jelas dengan tautan sumber.',
      },
    ];
  }

  const steps: ThinkingStep[] = [
    {
      id: 'step-route-1',
      kind: 'intent',
      title: 'Memahami permintaan',
      detail: decision.reason,
    },
    {
      id: 'step-route-2',
      kind: 'tool',
      title:
        routeSource === 'local-offline'
          ? 'Menyusun respons terstruktur secara lokal'
          : 'Menalar & memeriksa konteks',
      detail:
        routeSource === 'local-offline'
          ? 'Koneksi server belum tersedia; menyusun jawaban ringkas secara lokal.'
          : 'Mengevaluasi konteks percakapan dan menyusun poin utama.',
    },
  ];

  if (attachments.length > 0) {
    steps.push({
      id: 'step-route-att',
      kind: 'context',
      title: `Memeriksa ${attachments.length} lampiran`,
      detail: attachments.map((a) => `${a.name} (${a.sizeLabel})`).join(', '),
    });
  }

  steps.push({
    id: 'step-route-3',
    kind: 'compose',
    title: 'Menyusun jawaban',
    detail:
      decision.outputFormat === 'checklist'
        ? 'Menyusun checklist interaktif agar tugas bisa langsung dicentang.'
        : decision.outputFormat === 'builder_spec'
          ? 'Menyiapkan struktur kode & opsi lanjutan ke NawakStudio.'
          : 'Merapikan jawaban agar jelas, akurat, dan mudah dibaca.',
  });

  return steps;
}

function buildWorkflowLocalFallback(params: {
  prompt: string;
  decision: WorkflowRouteDecision;
  attachments: AttachmentItem[];
  toolMode?: ComposerToolMode | null;
  personalIntelligence?: boolean;
  nickname?: string;
  themeName?: string;
}): {
  content: string;
  codeBlock?: { language: string; code: string };
  artifact?: ArtifactSummary;
  imagePreviewLabel?: string;
} {
  const clean = params.prompt.trim();
  const { decision, attachments } = params;

  if (decision.workflow === 'light_task') {
    const attNote =
      attachments.length > 0
        ? `\n\nLampiran: ${attachments.map((a) => `\`${a.name}\` (${a.sizeLabel})`).join(', ')}`
        : '';

    if (decision.lightTaskSubtype === 'todo_list') {
      const topic = clean.replace(/^(buat|bikinkan|susun)\s+(to-?do|checklist|daftar tugas)\s*(untuk|tentang)?\s*/i, '').trim() || clean;
      const content = `Berikut daftar to-do terstruktur untuk **${topic}**:${attNote}\n\n- [ ] Tentukan target utama dan batas waktu penyelesaian\n- [ ] Pecah pekerjaan **${topic.slice(0, 48)}** menjadi 3 bagian prioritas\n- [ ] Kerjakan langkah pertama selama 25 menit fokus tanpa distraksi\n- [ ] Tinjau hasil sementara dan catat poin yang perlu diperbaiki\n- [ ] Tandai tugas selesai dan rapikan catatan tindak lanjut`;
      return {
        content,
        artifact: {
          id: `art-${Date.now()}`,
          title: 'Checklist-Tugas.md',
          kind: 'plan',
          summary: 'Daftar tugas interaktif siap centang.',
          previewContent: content,
        },
      };
    }

    if (decision.lightTaskSubtype === 'draft_copy') {
      const content = `Berikut draf pesan yang siap Anda salin dan sesuaikan:${attNote}\n\n**Draf Utama:**\nHalo, izin menyampaikan pembaruan terkait **${clean.slice(0, 80)}**. Saat ini progres berjalan baik dan kami siap melangkah ke tahap berikutnya. Kabari jika ada bagian yang ingin disesuaikan ya, terima kasih!\n\n**Alternatif Singkat:**\nHalo! Terkait ${clean.slice(0, 60)}, semuanya sudah siap ditinjau. Mohon konfirmasinya jika sudah sesuai.`;
      return {
        content,
        artifact: {
          id: `art-${Date.now()}`,
          title: 'Draf-Pesan.md',
          kind: 'document',
          summary: 'Draf pesan siap kirim + variasi singkat.',
          previewContent: content,
        },
      };
    }

    if (decision.lightTaskSubtype === 'translate_polish') {
      const content = `Berikut hasil perapian & terjemahan cepat untuk teks Anda:${attNote}\n\n• **Versi Rapi & Natural**: "${clean.replace(/^(terjemahkan|translate|rapikan|perbaiki)\s*/i, '').trim() || clean}"\n• **Catatan Gaya**: Struktur kalimat dibuat lebih lugas, konsisten, dan siap dipakai untuk komunikasi formal maupun santai.`;
      return { content };
    }

    if (decision.lightTaskSubtype === 'brainstorm') {
      const topic = clean.replace(/^(beri|cari|buat)\s+(ide|brainstorm|gagasan)\s*(tentang|untuk)?\s*/i, '').trim() || clean;
      const content = `Ini beberapa ide segar yang bisa langsung dieksekusi untuk **${topic}**:${attNote}\n\n1. **Mulai dari Masalah Terbesar**: Fokus pada 1 hambatan paling sering dialami pengguna, lalu buat solusi tercepatnya.\n2. **Format Ringkas 3 Langkah**: Kemas alur utama menjadi 3 langkah yang selesai di bawah 2 menit.\n3. **Sentuhan Personal**: Tambahkan template siap pakai agar pengguna langsung merasakan hasilnya di percobaan pertama.\n4. **Uji Coba Cepat**: Validasi ke 3–5 orang terdekat sebelum memperluas fitur.`;
      return { content };
    }

    // summarize
    const content = `Ringkasan terstruktur siap ditinjau:${attNote}\n\n• **Intisari**: Fokus utama dari "${clean.slice(0, 72)}" adalah menyaring informasi terpenting menjadi poin yang langsung bisa ditindaklanjuti.\n• **Poin Kunci**: Prioritaskan informasi inti, catat keputusan utama, dan pisahkan tugas lanjutan agar mudah dicek ulang.\n• **Tindak Lanjut**: Gunakan tombol **Salin** untuk memindahkan ringkasan ini ke catatan Anda.`;
    return {
      content,
      artifact: {
        id: `art-${Date.now()}`,
        title: 'Ringkasan-Cepat.md',
        kind: 'document',
        summary: 'Intisari & poin utama siap salin.',
        previewContent: content,
      },
    };
  }

  const localPayload = generateLocalAssistantPayload({
    prompt: clean,
    attachments,
    toolMode: params.toolMode,
    personalIntelligence: params.personalIntelligence,
    nickname: params.nickname,
    themeName: params.themeName,
  });

  return {
    content: localPayload.content,
    codeBlock: localPayload.codeBlock,
    artifact: localPayload.artifact,
    imagePreviewLabel: localPayload.imagePreviewLabel,
  };
}

export async function testOmniRouteConnection(
  baseUrlOverride?: string,
  apiKeyOverride?: string
): Promise<OmniRouteHealthResult> {
  const stored = loadOmniRouteConfigFromStorage();
  const baseUrl = (baseUrlOverride ?? stored.baseUrl).trim();
  const apiKey = apiKeyOverride ?? stored.apiKey;
  const endpoints = normalizeOmniRouteEndpoints(baseUrl);
  const keys = parseApiKeys(apiKey);
  const firstKey = keys[0];

  const geminiHealthPromise = (async (): Promise<boolean> => {
    const timed = composeTimedSignal(4000);
    try {
      const res = await fetch(`${bffClient.resolveServerRootUrl()}/api/gemini/health`, { signal: timed.signal });
      if (!res.ok) return false;
      const json = (await res.json()) as { configured?: boolean };
      return Boolean(json.configured);
    } catch {
      return false;
    } finally {
      timed.cleanup();
    }
  })();

  const start = performance.now();

  if (endpoints.valid) {
    const timed = composeTimedSignal(5500);
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (firstKey) headers.Authorization = `Bearer ${firstKey}`;

      let res = await fetch(endpoints.modelsUrl, { headers, signal: timed.signal });
      if (!res.ok && res.status !== 401 && res.status !== 403) {
        res = await fetch(endpoints.healthUrl, { headers, signal: timed.signal });
      }
      const latencyMs = Math.max(1, Math.round(performance.now() - start));

      if (res.ok) {
        let modelsCount: number | undefined;
        try {
          const data = (await res.json()) as { data?: unknown[]; models?: unknown[] };
          if (Array.isArray(data.data)) modelsCount = data.data.length;
          else if (Array.isArray(data.models)) modelsCount = data.models.length;
        } catch {
          // Non-JSON health response is still valid
        }
        const geminiAvailable = await geminiHealthPromise;
        return {
          status: 'connected',
          latencyMs,
          modelsCount,
          geminiAvailable,
          message:
            modelsCount !== undefined
              ? `Terhubung ke Smart Routing (${modelsCount} model · ${latencyMs} ms)`
              : `Terhubung ke Smart Routing (${latencyMs} ms)`,
        };
      }
    } catch {
      // Fall through to Gemini fallback check
    } finally {
      timed.cleanup();
    }
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - start));
  const geminiAvailable = await geminiHealthPromise;
  if (geminiAvailable) {
    return {
      status: 'fallback',
      latencyMs,
      geminiAvailable: true,
      message: endpoints.valid
        ? 'Server utama siap · Jalur cadangan aktif'
        : 'Menggunakan jalur cadangan otomatis',
    };
  }

  return {
    status: 'failed',
    latencyMs,
    geminiAvailable: false,
    message: endpoints.valid
      ? 'Server AI belum terjangkau (mode lokal tetap berjalan).'
      : 'Konfigurasi server belum tersedia.',
  };
}

export async function requestOmniRouteChatCompletions(params: {
  baseUrl?: string;
  apiKey?: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  temperature?: number;
  models?: string[];
  signal?: AbortSignal;
}): Promise<{ replyText: string; modelUsed: string; endpointUsed: string } | null> {
  const isNativePlatform =
    typeof Capacitor !== 'undefined' &&
    typeof Capacitor.isNativePlatform === 'function' &&
    Capacitor.isNativePlatform();

  const stored = loadOmniRouteConfigFromStorage();
  const primaryBase = (params.baseUrl ?? stored.baseUrl).trim();
  const rawKeys = parseApiKeys((params.apiKey ?? stored.apiKey).trim() || getDefaultOmniRouteApiKey());
  const keys = rawKeys.length > 0 ? rawKeys : [''];

  const candidateBases: string[] = [];
  if (primaryBase && !(isNativePlatform && isLocalhostUrl(primaryBase))) {
    candidateBases.push(primaryBase);
  }
  if (!candidateBases.some((b) => b.replace(/\/+$/, '') === PUBLIC_OMNIROUTE_RAILWAY_URL)) {
    candidateBases.push(PUBLIC_OMNIROUTE_RAILWAY_URL);
  }

  const candidateModels =
    params.models && params.models.length > 0
      ? params.models
      : [DEFAULT_OMNIROUTE_MODEL, FALLBACK_OMNIROUTE_MODEL];

  for (const base of candidateBases) {
    const endpoints = normalizeOmniRouteEndpoints(base);
    if (!endpoints.valid) continue;

    for (const model of candidateModels) {
      const startIdx = getNextKeyIndex(keys.length);
      const maxAttempts = Math.max(2, Math.min(keys.length, 3));

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (params.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        const keyIdx = (startIdx + attempt) % keys.length;
        const activeKey = keys[keyIdx];
        const timed = composeTimedSignal(45000, params.signal);

        try {
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
          };
          if (activeKey) {
            headers.Authorization = `Bearer ${activeKey}`;
          }

          const res = await fetch(endpoints.chatCompletionsUrl, {
            method: 'POST',
            headers,
            signal: timed.signal,
            body: JSON.stringify({
              model,
              temperature: params.temperature ?? 0.55,
              messages: params.messages,
            }),
          });

          if (res.ok) {
            const data = (await res.json()) as {
              model?: string;
              choices?: Array<{ message?: { content?: string }; text?: string }>;
            };
            const replyText = (
              data.choices?.[0]?.message?.content ??
              data.choices?.[0]?.text ??
              ''
            ).trim();

            if (replyText) {
              if (keys.length > 1) advanceKeyIndex(keyIdx, keys.length);
              return {
                replyText,
                modelUsed: data.model || model,
                endpointUsed: endpoints.chatCompletionsUrl,
              };
            }
          }

          // Model not found / bad model payload -> skip retries and test fallback model immediately
          if (res.status === 400 || res.status === 404) {
            break;
          }

          // Unauthorized -> only retry if another key is available; otherwise try next endpoint
          if (res.status === 401 || res.status === 403) {
            if (keys.length > 1 && attempt + 1 < maxAttempts) {
              await new Promise((resolve) => globalThis.setTimeout(resolve, 400));
              continue;
            }
            break;
          }

          if (
            (res.status === 408 ||
              res.status === 429 ||
              res.status === 502 ||
              res.status === 503 ||
              res.status === 504) &&
            attempt + 1 < maxAttempts
          ) {
            await new Promise((resolve) => globalThis.setTimeout(resolve, 800));
            continue;
          }
          break;
        } catch (err) {
          if (
            timed.wasExternalAbort() ||
            (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted)
          ) {
            throw err;
          }
          if (attempt + 1 < maxAttempts) {
            await new Promise((resolve) => globalThis.setTimeout(resolve, 800));
            continue;
          }
        } finally {
          timed.cleanup();
        }
      }
    }
  }

  return null;
}

export async function sendChatViaOmniRoute(params: {
  prompt: string;
  history?: ChatTurnMessage[];
  attachments?: AttachmentItem[];
  toolMode?: ComposerToolMode | null;
  settings?: Partial<SettingsState>;
  language?: ResolvedLanguageCode;
  nickname?: string;
  themeName?: string;
  signal?: AbortSignal;
  suggestionId?: string;
  onStepProgress?: (stepIdx: number, customTitle?: string) => void;
}): Promise<OmniRouteChatResult> {
  const stored = loadOmniRouteConfigFromStorage();
  const omniRouteEnabled = params.settings?.omniRouteEnabled ?? stored.enabled;
  const baseUrl = (params.settings?.omniRouteBaseUrl ?? stored.baseUrl).trim();
  const apiKey = params.settings?.omniRouteApiKey ?? stored.apiKey;
  const routingStrategy: RoutingStrategy =
    params.settings?.routingStrategy ?? stored.routingStrategy;
  const personalIntelligence = params.settings?.personalIntelligence ?? true;
  const attachments = params.attachments ?? [];

  const decision = classifyWorkflow(params.prompt, {
    toolMode: params.toolMode,
    attachments,
    routingStrategy,
    language: params.language,
    nickname: params.nickname,
    personalIntelligence,
  });

  const attachmentContext =
    attachments.length > 0
      ? `\n\n[Lampiran tersemat: ${attachments
          .map((a) => `${a.name} (${a.type}, ${a.sizeLabel}): ${a.previewSummary}`)
          .join('; ')}]`
      : '';
  const enrichedPrompt = `${params.prompt.trim()}${attachmentContext}`;

  const safeHistory = (params.history ?? []).slice(-6);
  const cleanPrompt = stripMediaMentionPrefix(params.prompt) || params.prompt.trim();
  const promptLower = cleanPrompt.toLowerCase();
  const imageAtt = attachments.find((a) => a.type === 'image' && Boolean(a.previewDataUrl));

  // Layer 1: Fast Structured Reasoning Planner (<=2.6s timeout, graceful fallback to Layer 2 regex/heuristic)
  let reasoningPlan: BffReasoningPlan | null = null;
  if (!params.signal?.aborted) {
    try {
      const planned = await bffClient.planReasoning(
        {
          prompt: cleanPrompt,
          history: safeHistory,
          attachments: attachments.map((a) => ({
            name: a.name,
            type: a.type,
            previewSummary: a.previewSummary,
          })),
          activeSkill: params.toolMode ?? null,
          surface: 'NGOBROL',
        },
        params.signal
      );
      reasoningPlan = planned.plan ?? null;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted) {
        throw err;
      }
      reasoningPlan = null;
    }
  }

  // Ask 1 concise natural question when prompt is genuinely ambiguous and no explicit skill/attachment is set
  if (
    reasoningPlan?.clarificationNeeded &&
    reasoningPlan.clarificationQuestion &&
    !params.toolMode &&
    attachments.length === 0
  ) {
    const clarifySteps: ThinkingStep[] = (
      reasoningPlan.thinkingPlan.length > 0
        ? reasoningPlan.thinkingPlan
        : ['Memeriksa kejelasan maksud permintaan']
    )
      .slice(0, 2)
      .map((title, idx) => ({
        id: `clarify-${idx + 1}`,
        kind: idx === 0 ? 'intent' : 'compose',
        title,
        detail: title,
      }));
    return {
      content: scrubClientInternalTerms(reasoningPlan.clarificationQuestion),
      workflow: 'casual_chat',
      comboTier: 'combo-fast',
      routeSource: 'omniroute',
      routeLabel: 'Klarifikasi Singkat',
      thinkingSteps: clarifySteps,
      thinkingSummary: 'Meminta detail singkat',
    };
  }

  const effectiveToolMode: ComposerToolMode | null =
    params.toolMode ??
    (reasoningPlan &&
    ['research', 'image', 'video', 'pdf', 'summarize', 'task_plan', 'studio'].includes(
      reasoningPlan.intent
    )
      ? (reasoningPlan.intent as ComposerToolMode)
      : null);

  const effectiveDecision = classifyWorkflow(reasoningPlan?.normalizedPrompt || cleanPrompt, {
    toolMode: effectiveToolMode,
    attachments,
    routingStrategy,
    language: params.language,
    nickname: params.nickname,
    personalIntelligence,
  });

  const resolvedToolPrompt = (reasoningPlan?.toolPrompt || cleanPrompt).trim();
  const applyPlanSteps = (fallbackSteps: ThinkingStep[]): ThinkingStep[] => {
    if (!reasoningPlan?.thinkingPlan?.length) return fallbackSteps;
    return reasoningPlan.thinkingPlan.slice(0, 4).map((title, idx, arr) => ({
      id: `plan-step-${idx + 1}`,
      kind: idx === 0 ? 'intent' : idx === arr.length - 1 ? 'compose' : 'tool',
      title,
      detail: title,
    }));
  };

  // 0a. Video Generation Mode (Explicit toolMode === 'video' OR Layer 1/2 video intent)
  if (
    effectiveToolMode === 'video' ||
    (!effectiveToolMode && isVideoGenerationIntent(promptLower))
  ) {
    const cleanVideoPrompt = stripMediaMentionPrefix(resolvedToolPrompt) || cleanPrompt;
    try {
      params.onStepProgress?.(1, 'Menjalankan render video AI');
      const created = await bffClient.generateVideo(
        {
          prompt: cleanVideoPrompt,
          imageBase64: imageAtt?.previewDataUrl,
        },
        params.signal
      );

      let completedVideo = null as null | {
        videoUrl: string;
        downloadUrl: string;
        posterUrl?: string;
        sizeLabel: string;
        title: string;
      };
      let failureMessage = '';

      for (let poll = 0; poll < 55; poll += 1) {
        if (params.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        await sleepAbortable(2200, params.signal);
        const status = await bffClient.getVideoStatus(created.job.id, params.signal);
        if (status.job.progress >= 65) {
          params.onStepProgress?.(2, 'Menyiapkan klip & pratinjau pemutar');
        }
        if (status.job.status === 'completed' && status.video) {
          completedVideo = status.video;
          break;
        }
        if (status.job.status === 'failed' || status.job.status === 'cancelled') {
          failureMessage =
            status.job.error_message ||
            'Pembuatan video gagal di server. Coba ubah deskripsi lalu ulangi.';
          break;
        }
      }

      if (completedVideo) {
        params.onStepProgress?.(2, 'Menyiapkan klip & pratinjau pemutar');
        const resolvedVideoUrl = resolveBffMediaUrl(
          completedVideo.videoUrl || completedVideo.downloadUrl
        );
        const resolvedVideoDownload = resolveBffMediaUrl(
          completedVideo.downloadUrl || completedVideo.videoUrl
        );
        return {
          content: `Video untuk "${cleanVideoPrompt.slice(0, 120)}" berhasil dibuat.`,
          workflow: decision.workflow,
          comboTier: decision.comboTier,
          routeSource: 'gemini-direct',
          routeLabel: `Studio Video · ${completedVideo.sizeLabel}`,
          lightTaskSubtype: decision.lightTaskSubtype,
          thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'video'),
          thinkingSummary: `Video siap (${completedVideo.sizeLabel})`,
          generatedVideoUrl: resolvedVideoUrl,
          generatedVideoDownloadUrl: resolvedVideoDownload,
          generatedVideoPosterUrl: completedVideo.posterUrl
            ? resolveBffMediaUrl(completedVideo.posterUrl)
            : undefined,
        };
      }

      return {
        content:
          failureMessage ||
          'Waktu tunggu pembuatan video habis. Coba ulangi dengan prompt yang lebih ringkas.',
        workflow: decision.workflow,
        comboTier: decision.comboTier,
        routeSource: 'gemini-direct',
        routeLabel: 'Layanan Video',
        lightTaskSubtype: decision.lightTaskSubtype,
        thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'video'),
        thinkingSummary: 'Pembuatan video belum selesai',
        isError: true,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted) {
        throw err;
      }
      const message =
        err instanceof BffApiError
          ? err.message
          : err instanceof Error && err.message
            ? err.message
            : 'Layanan pembuatan video belum dapat dijangkau saat ini.';
      return {
        content: message,
        workflow: decision.workflow,
        comboTier: decision.comboTier,
        routeSource: 'gemini-direct',
        routeLabel: 'Layanan Video',
        lightTaskSubtype: decision.lightTaskSubtype,
        thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'video'),
        thinkingSummary: 'Gagal membuat video',
        isError: true,
      };
    }
  }

  // 0b. Image Generation / Edit Mode via BFF (no fake SVG fallback)
  if (
    effectiveToolMode === 'image' ||
    (!effectiveToolMode && isImageGenerationIntent(promptLower, Boolean(imageAtt)))
  ) {
    const cleanImagePrompt = stripMediaMentionPrefix(resolvedToolPrompt) || cleanPrompt;
    try {
      params.onStepProgress?.(1, 'Merender gambar beresolusi tinggi');
      const { image } = imageAtt?.previewDataUrl
        ? await bffClient.editImage(
            {
              prompt: cleanImagePrompt,
              imageBase64: imageAtt.previewDataUrl,
              mimeType: imageAtt.mimeType,
            },
            params.signal
          )
        : await bffClient.generateImage({ prompt: cleanImagePrompt }, params.signal);

      params.onStepProgress?.(2, 'Menyiapkan pratinjau & unduhan');
      const resolvedPreviewUrl =
        resolveBffMediaUrl(image.previewUrl || image.downloadUrl) || image.previewDataUrl || '';
      const resolvedDownloadUrl =
        resolveBffMediaUrl(image.downloadUrl || image.previewUrl) || image.previewDataUrl || '';
      return {
        content: imageAtt?.previewDataUrl
          ? `Gambar untuk "${cleanImagePrompt.slice(0, 120)}" berhasil diperbarui.`
          : `Gambar untuk "${cleanImagePrompt.slice(0, 120)}" berhasil dibuat.`,
        workflow: decision.workflow,
        comboTier: decision.comboTier,
        routeSource: image.routeSource === 'omniroute' ? 'omniroute' : 'gemini-direct',
        routeLabel: `Studio Gambar · ${image.sizeLabel}`,
        lightTaskSubtype: decision.lightTaskSubtype,
        thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'image'),
        thinkingSummary: `Gambar siap (${image.sizeLabel})`,
        imagePreviewLabel: image.title,
        generatedImageUrl: resolvedPreviewUrl,
        generatedImagePreviewDataUrl: image.previewDataUrl,
        generatedImageDownloadUrl: resolvedDownloadUrl,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted) {
        throw err;
      }
      const message =
        err instanceof BffApiError
          ? err.message
          : err instanceof Error && err.message
            ? err.message
            : 'Gagal membuat gambar di server. Periksa konfigurasi atau coba lagi sebentar lagi.';
      return {
        content: scrubClientInternalTerms(message),
        workflow: effectiveDecision.workflow,
        comboTier: effectiveDecision.comboTier,
        routeSource: 'gemini-direct',
        routeLabel: 'Layanan Gambar',
        lightTaskSubtype: effectiveDecision.lightTaskSubtype,
        thinkingSteps: applyPlanSteps(
          buildRouteThinkingSteps(effectiveDecision, 'gemini-direct', attachments, 'image')
        ),
        thinkingSummary: 'Gagal membuat gambar',
        isError: true,
      };
    }
  }

  // 0c. Live Web Search & Verified Citations via BFF
  if (effectiveToolMode === 'research') {
    try {
      params.onStepProgress?.(1, 'Menelusuri referensi terverifikasi');
      const research = await bffClient.researchSearch(resolvedToolPrompt || cleanPrompt);
      params.onStepProgress?.(2, 'Menyusun ringkasan beserta kutipan');
      return {
        content: scrubClientInternalTerms(research.summary),
        workflow: effectiveDecision.workflow,
        comboTier: effectiveDecision.comboTier,
        routeSource: research.routeSource === 'omniroute' ? 'omniroute' : 'gemini-direct',
        routeLabel:
          research.citations.length > 0
            ? `Riset Web · ${research.citations.length} sumber terverifikasi`
            : 'Riset Mendalam',
        lightTaskSubtype: effectiveDecision.lightTaskSubtype,
        thinkingSteps: applyPlanSteps(
          buildRouteThinkingSteps(effectiveDecision, 'gemini-direct', attachments, 'research')
        ),
        thinkingSummary: `Riset selesai (${research.citations.length} sumber)`,
        citations: research.citations,
      };
    } catch {
      // Fall through to standard flow
    }
  }

  const isNativePlatform =
    typeof Capacitor !== 'undefined' &&
    typeof Capacitor.isNativePlatform === 'function' &&
    Capacitor.isNativePlatform();

  // Helper: call OmniRoute Railway / configured endpoint with 'nawak-auto' -> 'gemini/gemini-2.5-flash' fallback,
  // 45s timeout per request, and at least 1x automatic retry before giving up.
  const tryDirectOmniRoute = async (): Promise<OmniRouteChatResult | null> => {
    const directRes = await requestOmniRouteChatCompletions({
      baseUrl,
      apiKey,
      messages: [
        { role: 'system', content: decision.systemPrompt },
        ...safeHistory.map((h) => ({ role: h.role, content: h.content })),
        { role: 'user', content: enrichedPrompt },
      ],
      temperature:
        decision.comboTier === 'combo-builder'
          ? 0.35
          : decision.comboTier === 'combo-structured'
            ? 0.45
            : 0.7,
      signal: params.signal,
    });
    if (!directRes?.replyText) return null;
    const codeBlock = extractFirstCodeBlock(directRes.replyText);
    return {
      content: directRes.replyText,
      workflow: decision.workflow,
      comboTier: decision.comboTier,
      routeSource: 'omniroute',
      routeLabel: `${decision.label} · ${directRes.modelUsed}`,
      lightTaskSubtype: decision.lightTaskSubtype,
      thinkingSteps: buildRouteThinkingSteps(decision, 'omniroute', attachments),
      thinkingSummary: `${decision.label}`,
      codeBlock,
    };
  };

  // On Capacitor Android APK, prioritize direct public Railway OmniRoute first (no local /api proxy)
  if (isNativePlatform && omniRouteEnabled && !params.signal?.aborted) {
    const directNativeResult = await tryDirectOmniRoute();
    if (directNativeResult) {
      return directNativeResult;
    }
  }

  // 0d. Wave 1/2 — BFF Control Plane Chat (with auto prompts.chat enrichment + PDF/Summarize artifacts)
  if (!params.signal?.aborted) {
    try {
      const bffRes = await bffClient.chatCompletion({
        prompt: enrichedPrompt,
        systemInstruction: effectiveDecision.systemPrompt,
        history: safeHistory,
        comboTier: effectiveDecision.comboTier,
        suggestionId: params.suggestionId,
        intent: effectiveToolMode ?? reasoningPlan?.intent ?? 'chat',
        surface: 'NGOBROL',
        signal: params.signal,
      });
      if (bffRes.text && bffRes.routeSource !== 'local-safe') {
        const cleanReply = scrubClientInternalTerms(bffRes.text);
        const codeBlock = extractFirstCodeBlock(cleanReply);
        let artifact: ArtifactSummary | undefined;

        const docMatch = promptLower.match(/\b(pdf|docx|xlsx|csv)\b/);
        const wantsPdfTool = effectiveToolMode === 'pdf';
        if (
          wantsPdfTool ||
          (docMatch && /(buat|ekspor|export|generate|unduh|download|jadikan|simpan)/.test(promptLower))
        ) {
          const fmt = wantsPdfTool
            ? 'pdf'
            : (docMatch?.[1] as 'pdf' | 'docx' | 'xlsx' | 'csv');
          try {
            const docRes = await bffClient.generateDocument({
              title: (resolvedToolPrompt || cleanPrompt).slice(0, 48),
              content: cleanReply,
              format: fmt,
            });
            artifact = {
              id: docRes.artifact.id,
              title: docRes.artifact.title,
              kind: 'document',
              summary: docRes.artifact.summary,
              previewContent: cleanReply,
              format: fmt,
              downloadUrl: bffClient.resolveDownloadUrl(docRes.artifact.downloadUrl),
              sizeLabel: docRes.artifact.sizeLabel,
              mimeType: docRes.artifact.mimeType,
            };
          } catch {
            // Optional doc generation error must not block text reply
          }
        } else if (effectiveToolMode === 'summarize') {
          artifact = {
            id: `art-sum-${Date.now()}`,
            title: `Ringkasan-${(resolvedToolPrompt || cleanPrompt).slice(0, 24).replace(/\s+/g, '-')}.md`,
            kind: 'document',
            summary: 'Ringkasan terstruktur otomatis dari NawakAi.',
            previewContent: cleanReply,
            format: 'md',
          };
        }

        return {
          content: cleanReply,
          workflow: effectiveDecision.workflow,
          comboTier: effectiveDecision.comboTier,
          routeSource: bffRes.routeSource === 'omniroute' ? 'omniroute' : 'gemini-direct',
          routeLabel: `${effectiveDecision.label} · ${bffRes.latencyMs} ms`,
          lightTaskSubtype: effectiveDecision.lightTaskSubtype,
          thinkingSteps: applyPlanSteps(
            buildRouteThinkingSteps(
              effectiveDecision,
              bffRes.routeSource === 'omniroute' ? 'omniroute' : 'gemini-direct',
              attachments
            )
          ),
          thinkingSummary: `${effectiveDecision.label} · Selesai (${bffRes.latencyMs} ms)`,
          codeBlock,
          artifact,
        };
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted) {
        throw err;
      }
      // Fall through to direct OmniRoute / Gemini proxy / offline fallback
    }
  }

  // 1. Direct OmniRoute Gateway (Web fallback when local BFF returns local-safe or offline)
  if (!isNativePlatform && omniRouteEnabled && !params.signal?.aborted) {
    const directWebResult = await tryDirectOmniRoute();
    if (directWebResult) {
      return directWebResult;
    }
  }

  // 2. Secondary Fallback: Server-Side Gemini Proxy (/api/gemini/generate) — 45s timeout + 1x retry
  for (let geminiAttempt = 0; geminiAttempt < 2; geminiAttempt++) {
    if (params.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const serverRoot = bffClient.resolveServerRootUrl();
    if (isNativePlatform && !serverRoot) break;
    const geminiTimed = composeTimedSignal(45000, params.signal);
    try {
      const res = await fetch(`${serverRoot}/api/gemini/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: geminiTimed.signal,
        body: JSON.stringify({
          prompt: enrichedPrompt,
          systemInstruction: decision.systemPrompt,
          history: safeHistory,
          comboTier: decision.comboTier,
          suggestionId: params.suggestionId,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { text?: string; model?: string };
        const replyText = (data.text ?? '').trim();
        if (replyText) {
          const codeBlock = extractFirstCodeBlock(replyText);
          return {
            content: replyText,
            workflow: decision.workflow,
            comboTier: decision.comboTier,
            routeSource: 'gemini-direct',
            routeLabel: `Jalur Cadangan · (${decision.workflow})`,
            lightTaskSubtype: decision.lightTaskSubtype,
            thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments),
            thinkingSummary: `Jalur Cadangan · ${decision.label}`,
            codeBlock,
          };
        }
      }

      const retryableGeminiStatus =
        res.status === 408 ||
        res.status === 429 ||
        res.status === 502 ||
        res.status === 503 ||
        res.status === 504;
      if (retryableGeminiStatus && geminiAttempt === 0) {
        await new Promise((resolve) => globalThis.setTimeout(resolve, 800));
        continue;
      }
      break;
    } catch (err) {
      if (geminiTimed.wasExternalAbort() || (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted)) {
        throw err;
      }
      if (geminiAttempt === 0) {
        await new Promise((resolve) => globalThis.setTimeout(resolve, 800));
        continue;
      }
    } finally {
      geminiTimed.cleanup();
    }
  }

  // 3. Tertiary Safe Offline / Local Fallback (Capacitor APK or Preview without keys)
  const local = buildWorkflowLocalFallback({
    prompt: params.prompt,
    decision,
    attachments,
    toolMode: params.toolMode,
    personalIntelligence,
    nickname: params.nickname,
    themeName: params.themeName,
  });

  return {
    content: local.content,
    workflow: decision.workflow,
    comboTier: decision.comboTier,
    routeSource: 'local-offline',
    routeLabel: `Fallback • Mode Lokal (${decision.workflow})`,
    lightTaskSubtype: decision.lightTaskSubtype,
    thinkingSteps: buildRouteThinkingSteps(decision, 'local-offline', attachments),
    thinkingSummary: `Mode Lokal · ${decision.label}`,
    codeBlock: local.codeBlock,
    artifact: local.artifact,
    imagePreviewLabel: local.imagePreviewLabel,
  };
}
