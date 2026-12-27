import { buildAttachmentPromptContext, collectVisionImages } from './attachmentText';
import { downscaleDataUrlForVision } from '../utils/imageEncoding';
import { Capacitor } from '@capacitor/core';
import type {
  ArtifactSummary,
  AttachmentItem,
  CinematicPromptCardData,
  ComboTier,
  ComposerToolMode,
  ResolvedLanguageCode,
  RouteSource,
  RoutingStrategy,
  SettingsState,
  ThinkingStep,
} from '../types/nawakai';
import { buildFallbackCinematicPrompt } from '../data/creativeTemplates';
import { generateLocalAssistantPayload, lightChatMemoryOptions } from './intentRouter';
import { applySmartHistoryWindow } from './smartAgent';
import { refineNgobrolRoute, resolveNgobrolRoute } from './ngobrolRoute';
import {
  BffApiError,
  bffClient,
  resolveBffMediaUrl,
  type BffCitation,
  type BffReasoningPlan,
} from './bffClient';
import {
  classifyMediaIntent,
  extractRequestedAspectRatio,
  mapAspectRatioToDimensions,
  enhanceImageDataUrlHd, reframeImageDataUrlToAspectRatio,
  type ImageAspectRatio,
} from '../utils/mediaIntent';
import type { WorkflowRouteDecision } from './workflowRouter';
import { agentStageLabel } from '../types/nawakai';
import { resolveAgentRoute } from './agentRoute';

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
/** Transport teks NawakNgobrol: satu jalur BFF, tanpa cabang langsung/proxy. */
export const NGOBROL_TEXT_TRANSPORT = 'bff-chat-completions' as const;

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
  mediaAspectRatio?: string;
  mediaOutputFormat?: string;
  cinematicPromptCard?: CinematicPromptCardData;
  citations?: BffCitation[];
  isError?: boolean;
  executionMode?: 'fast_agent' | 'thinking_agent' | 'agentic_full';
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
    hasImageAtt && /\b(edit|sunting|ubah|ganti|hapus|hilangkan|perbaiki|buatkan versi|style|gaya|rasio|ratio|reframe|resize|crop|potong|bingkai|frame|9\s*[:/x]\s*16|16\s*[:/x]\s*9|3\s*[:/x]\s*4|4\s*[:/x]\s*3|1\s*[:/x]\s*1)\b/i.test(promptLower);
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
  const localPayload = generateLocalAssistantPayload({
    prompt: params.prompt.trim(),
    attachments: params.attachments,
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
  activeSkillId?: string | null;
  aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
  outputFormat?: 'image' | 'webp_anim' | 'mp4' | 'webp_clip';
  settings?: Partial<SettingsState>;
  language?: ResolvedLanguageCode;
  nickname?: string;
  themeName?: string;
  signal?: AbortSignal;
  conversationId?: string;
  suggestionId?: string;
  onStepProgress?: (stepIdx: number, customTitle?: string) => void;
}): Promise<OmniRouteChatResult> {
  const stored = loadOmniRouteConfigFromStorage();
  // Transport teks Ngobrol tunggal lewat BFF: konfigurasi gateway klien
  // (omniRouteEnabled/baseUrl/apiKey) tidak lagi dipakai di jalur ini —
  // gateway model kini hanya di sisi server. Pengaturan itu tetap dipakai
  // NawakVoice dan fallback NawakStudio.
  const routingStrategy: RoutingStrategy =
    params.settings?.routingStrategy ?? stored.routingStrategy;
  const personalIntelligence = params.settings?.personalIntelligence ?? true;
  const memoryOptIn = params.settings?.memoryOptIn ?? false;
  const attachments = params.attachments ?? [];

  const cleanPromptForRoute = stripMediaMentionPrefix(params.prompt) || params.prompt.trim();
  const ngobrolRoute = resolveNgobrolRoute({
    prompt: cleanPromptForRoute,
    toolMode: params.toolMode ?? null,
    attachments,
    activeSkillId: params.activeSkillId ?? null,
    memoryOptIn,
    workflowOptions: {
      routingStrategy,
      language: params.language,
      nickname: params.nickname,
      personalIntelligence,
    },
  });
  const decision = ngobrolRoute.decision;
  const skillDispatch = ngobrolRoute.skillDispatch;

  // Vision: kecilkan foto besar lalu pilih yang layak (maks 4, ~4MB).
  // Mode gambar/video memakai foto sebagai referensi media, bukan vision chat.
  const wantsMediaReference =
    params.toolMode === 'image' || params.toolMode === 'video';
  const visionOverrides = new Map<string, string>();
  if (!wantsMediaReference) {
    for (const att of attachments) {
      if (att.type === 'image' && att.previewDataUrl) {
        visionOverrides.set(att.id, await downscaleDataUrlForVision(att.previewDataUrl));
      }
    }
  }
  const vision = wantsMediaReference
    ? { images: [], skipped: [] }
    : collectVisionImages(attachments, visionOverrides);
  const attachmentContext = buildAttachmentPromptContext(attachments, {
    visionIncludedNames: new Set(vision.images.map((img) => img.name)),
    visionSkipped: vision.skipped,
  });
  const enrichedPrompt = `${params.prompt.trim()}${attachmentContext}`;

  const safeHistory = applySmartHistoryWindow(params.history, personalIntelligence);
  const cleanPrompt = cleanPromptForRoute;
  const promptLower = cleanPrompt.toLowerCase();
  const imageAtt = attachments.find((a) => a.type === 'image' && Boolean(a.previewDataUrl));

  // Mode Berpikir (B1): prompt Ngobrol berisyarat analisis mendalam
  // diarahkan ke orchestrator BFF (Planner → Specialist → QA Reviewer
  // + verifier). Chat ringan dan mode tool tetap jalur di bawah.
  // Bila orchestrator gagal, jatuh kembali ke jalur chat yang sudah ada.
  const ngobrolDispatch = ngobrolRoute.dispatch;
  if (ngobrolDispatch.route === 'orchestrator_thinking' && ngobrolDispatch.payload && !params.signal?.aborted) {
    try {
      params.onStepProgress?.(1, 'NawakAgent · Tier 2 Berpikir · menyusun kerangka analisis');
      const orch = await bffClient.runOrchestrator(
        {
          prompt: enrichedPrompt,
          mode: 'ngobrol',
          executionMode: ngobrolDispatch.payload.executionMode,
          intent: ngobrolDispatch.payload.intent,
          conversationHistory: safeHistory,
          activeAgents: ngobrolDispatch.payload.activeAgents,
          requiresApproval: ngobrolDispatch.payload.requiresApproval,
          options: ngobrolDispatch.payload.options,
          route: ngobrolDispatch.payload.route,
          images: vision.images,
        },
        params.signal
      );
      const orchOutput = scrubClientInternalTerms((orch.output || '').trim());
      if (orchOutput && orch.routeSource !== 'local-safe') {
        params.onStepProgress?.(2, 'NawakAgent · Tier 2 Berpikir · memeriksa kesimpulan');
        const traceSteps: ThinkingStep[] = (orch.trace ?? [])
          .filter((step) => step.status !== 'skipped')
          .slice(0, 5)
          .map((step, idx) => ({
            id: `thinking-trace-${idx + 1}`,
            kind: idx === 0 ? 'intent' : step.agent === 'QA Reviewer' ? 'compose' : 'tool',
            title: `${agentStageLabel(step.agent)} · NawakAgent Tier 2 Berpikir`,
            detail: scrubClientInternalTerms(step.action),
          }));
        return {
          content: orchOutput,
          workflow: 'light_task',
          comboTier: 'combo-structured',
          routeSource: orch.routeSource === 'omniroute' ? 'omniroute' : 'gemini-direct',
          routeLabel: orch.route?.label ?? 'NawakAgent · Tier 2 Berpikir · Ngobrol · BFF',
          thinkingSteps:
            traceSteps.length > 0
              ? traceSteps
              : buildRouteThinkingSteps(decision, 'omniroute', attachments),
          thinkingSummary: orch.qaApproved
            ? 'NawakAgent · Tier 2 Berpikir · terverifikasi QA'
            : 'NawakAgent · Tier 2 Berpikir · selesai dengan catatan QA',
          codeBlock: extractFirstCodeBlock(orchOutput),
          citations: orch.citations,
          executionMode: 'thinking_agent',
        };
      }
      // Output kosong/local-safe: lanjut ke jalur chat sebagai fallback jujur.
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted) {
        throw err;
      }
      // Orchestrator tidak terjangkau: fallback ke jalur chat yang sudah ada.
    }
  }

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
          activeSkill: params.toolMode ?? skillDispatch?.reasoningIntent ?? null,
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
    !skillDispatch &&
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

  const refinedRoute = refineNgobrolRoute(
    ngobrolRoute,
    reasoningPlan,
    params.toolMode ?? null
  );
  const effectiveToolMode: ComposerToolMode | null = refinedRoute.effectiveToolMode;
  const effectiveDecision = refinedRoute.decision;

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
    const requestedVideoRatio: '16:9' | '9:16' | '1:1' =
      params.aspectRatio === '16:9' || params.aspectRatio === '1:1' ? params.aspectRatio : '9:16';
    const requestedVideoFormat: 'mp4' | 'webp_clip' =
      params.outputFormat === 'webp_clip' ? 'webp_clip' : 'mp4';

    const createCinematicDirectorFallback = async (unavailableNotice?: string): Promise<OmniRouteChatResult> => {
      params.onStepProgress?.(1, 'Menyusun skrip kamera & pencahayaan 60fps');
      let promptBody = buildFallbackCinematicPrompt(
        cleanVideoPrompt,
        requestedVideoRatio,
        requestedVideoFormat
      );
      try {
        const comp = await bffClient.chatCompletion({
          prompt: `Susun Blueprint Sutradara Video AI siap pakai dalam Bahasa Indonesia untuk konsep: "${cleanVideoPrompt}". Sertakan [SPESIFIKASI FRAME & FORMAT] (${requestedVideoRatio} / 60fps), [ADEGAN UTAMA & GERAK KAMERA], [PENCAHAYAAN & WARNA], dan [AUDIO & RITME] yang ringkas dan praktis.`,
          comboTier: 'combo-structured',
          surface: 'NGOBROL',
          templateSlug: null,
          route: resolveAgentRoute({ surface: 'Ngobrol', gear: 'agentic_full', branch: 'video', endpoint: '/chat/completions' }),
          signal: params.signal,
        });
        if (comp?.text?.trim()) {
          promptBody = scrubClientInternalTerms(comp.text.trim());
        }
      } catch (fallbackErr) {
        if (fallbackErr instanceof Error && fallbackErr.name === 'AbortError' && params.signal?.aborted) {
          throw fallbackErr;
        }
      }
      params.onStepProgress?.(2, 'Menyiapkan kartu prompt sutradara');
      const card: CinematicPromptCardData = {
        title: cleanVideoPrompt.slice(0, 72) || 'Konsep Video Sinematik',
        aspectRatio: requestedVideoRatio,
        fpsSpec: requestedVideoFormat === 'webp_clip' ? '60fps · HD WebP Loop' : '60fps · Ultra-HD MP4',
        promptText: promptBody,
        notes: unavailableNotice || 'Siap disalin ke generator video eksternal atau disimpan ke Pustaka.',
      };
      return {
        content: unavailableNotice
          ? `${unavailableNotice} Sebagai alternatif, konsep sutradara **${card.aspectRatio} / 60fps** untuk "${cleanVideoPrompt.slice(0, 100)}" sudah disiapkan agar bisa langsung disalin atau disimpan.`
          : `Konsep sutradara **${card.aspectRatio} / 60fps** untuk "${cleanVideoPrompt.slice(0, 100)}" sudah siap disalin atau disimpan.`,
        workflow: decision.workflow,
        comboTier: decision.comboTier,
        routeSource: 'gemini-direct',
        routeLabel: `NawakAgent · Tier 3 Agentik · NawakVideo blueprint · ${card.aspectRatio} / 60fps`,
        lightTaskSubtype: decision.lightTaskSubtype,
        thinkingSteps: applyPlanSteps(
          buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'video')
        ),
        thinkingSummary: `Prompt sutradara siap (${card.aspectRatio})`,
        mediaAspectRatio: requestedVideoRatio,
        mediaOutputFormat: requestedVideoFormat,
        cinematicPromptCard: card,
        isError: false,
      };
    };

    try {
      const health = await bffClient.checkHealth();
      if (health.ok && health.videoProviderConfigured === false) {
        return await createCinematicDirectorFallback(
          'Render video otomatis belum aktif di server saat ini.'
        );
      }

      params.onStepProgress?.(1, 'Menjalankan render video AI');
      const created = await bffClient.generateVideo(
        {
          prompt: cleanVideoPrompt,
          durationSec: 5,
          aspectRatio: requestedVideoRatio,
          format: requestedVideoFormat,
          imageBase64: imageAtt?.previewDataUrl,
          route: resolveAgentRoute({ surface: 'Ngobrol', gear: 'agentic_full', branch: 'video' }),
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
          content: `Klip video untuk "${cleanVideoPrompt.slice(0, 120)}" berhasil dibuat.`,
          workflow: decision.workflow,
          comboTier: decision.comboTier,
          routeSource: 'gemini-direct',
          routeLabel: `NawakAgent · Tier 3 Agentik · NawakVideo · BFF · ${completedVideo.sizeLabel}`,
          lightTaskSubtype: decision.lightTaskSubtype,
          thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'video'),
          thinkingSummary: `Video siap (${completedVideo.sizeLabel})`,
          generatedVideoUrl: resolvedVideoUrl,
          generatedVideoDownloadUrl: resolvedVideoDownload,
          generatedVideoPosterUrl: completedVideo.posterUrl
            ? resolveBffMediaUrl(completedVideo.posterUrl)
            : undefined,
          mediaAspectRatio: requestedVideoRatio,
          mediaOutputFormat: requestedVideoFormat,
        };
      }

      return await createCinematicDirectorFallback();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError' && params.signal?.aborted) {
        throw err;
      }
      if (
        err instanceof BffApiError &&
        (err.code === 'VIDEO_PROVIDER_UNCONFIGURED' || err.status === 503)
      ) {
        return await createCinematicDirectorFallback(
          'Render video otomatis belum aktif di server saat ini.'
        );
      }
      return await createCinematicDirectorFallback();
    }
  }

  // 0b. Image Generation / Reframe / Edit Mode (explicit 4-way intent & zero silent fallback)
  if (
    effectiveToolMode === 'image' ||
    (!effectiveToolMode && isImageGenerationIntent(promptLower, Boolean(imageAtt)))
  ) {
    const cleanImagePrompt = stripMediaMentionPrefix(resolvedToolPrompt) || cleanPrompt;
    const hasRefImage = Boolean(imageAtt?.previewDataUrl);
    const mediaIntent = classifyMediaIntent({
      prompt: cleanImagePrompt,
      hasReferenceImage: hasRefImage,
    });
    const promptRatio = extractRequestedAspectRatio(cleanImagePrompt);
    const requestedRatio: ImageAspectRatio =
      mediaIntent === 'reframe_aspect_ratio'
        ? promptRatio || params.aspectRatio || '1:1'
        : params.aspectRatio || promptRatio || '1:1';
    const targetDims = mapAspectRatioToDimensions(requestedRatio);
    const requestedFormat = params.outputFormat === 'webp_anim' ? 'webp_anim' : 'image';
    try {
      // Reframe isi penuh (cover crop tengah) via Canvas, bukan img2img/flux regeneration
      if (mediaIntent === 'reframe_aspect_ratio' && imageAtt?.previewDataUrl) {
        params.onStepProgress?.(1, `Menyesuaikan bingkai ke rasio ${requestedRatio} (${targetDims.size})`);
        const reframed = await reframeImageDataUrlToAspectRatio(
          imageAtt.previewDataUrl,
          requestedRatio,
          'cover'
        );
        params.onStepProgress?.(2, 'Menyiapkan pratinjau & unduhan');
        return {
          content: `Bingkai gambar berhasil disesuaikan ke rasio **${requestedRatio}** (${reframed.width}×${reframed.height}) dengan foto mengisi penuh frame (crop tengah).`,
          workflow: decision.workflow,
          comboTier: decision.comboTier,
          routeSource: 'gemini-direct',
          routeLabel: `Bingkai Ulang · ${requestedRatio} (${reframed.sizeLabel})`,
          lightTaskSubtype: decision.lightTaskSubtype,
          thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'image'),
          thinkingSummary: `Rasio ${requestedRatio} siap (${reframed.width}×${reframed.height})`,
          imagePreviewLabel: `nawak-reframe-${requestedRatio.replace(':', 'x')}.png`,
          generatedImageUrl: reframed.dataUrl,
          generatedImagePreviewDataUrl: reframed.dataUrl,
          generatedImageDownloadUrl: reframed.dataUrl,
          mediaAspectRatio: requestedRatio,
          mediaOutputFormat: requestedFormat,
        };
      }

      params.onStepProgress?.(
        1,
        hasRefImage
          ? 'Menyunting gambar referensi sesuai instruksi'
          : `Merender gambar ${requestedRatio} (${targetDims.size})`
      );
      const { image } = hasRefImage && imageAtt?.previewDataUrl
        ? await bffClient.editImage(
            {
              prompt: cleanImagePrompt,
              imageBase64: imageAtt.previewDataUrl,
              mimeType: imageAtt.mimeType,
              mode: 'edit',
              aspectRatio: requestedRatio,
              format: requestedFormat,
              conversationId: params.conversationId,
              route: resolveAgentRoute({ surface: 'Ngobrol', gear: 'fast_agent', branch: 'image', endpoint: '/images/edit' }),
            },
            params.signal
          )
        : await bffClient.generateImage(
            {
              prompt: cleanImagePrompt,
              mode: 'generate',
              aspectRatio: requestedRatio,
              format: requestedFormat,
              conversationId: params.conversationId,
              route: resolveAgentRoute({ surface: 'Ngobrol', gear: 'fast_agent', branch: 'image' }),
            },
            params.signal
          );

      params.onStepProgress?.(2, 'Menyiapkan pratinjau & unduhan');
      // Rasio & HD nyata: provider (Cloudflare flux) mengabaikan dimensi, jadi
      // hasil di-cover-crop ke rasio persis lalu di-upscale HD di perangkat.
      let processedDataUrl = image.previewDataUrl || '';
      let processedDims = targetDims.size;
      if (processedDataUrl) {
        try {
          const reframed = await reframeImageDataUrlToAspectRatio(processedDataUrl, requestedRatio, 'cover');
          processedDataUrl = reframed.dataUrl; processedDims = `${reframed.width}x${reframed.height}`;
          if (requestedFormat === 'image') {
            const hd = await enhanceImageDataUrlHd(processedDataUrl);
            processedDataUrl = hd.dataUrl; processedDims = `${hd.width}x${hd.height} HD`;
          }
        } catch { /* pratinjau asli tetap dipakai */ }
      }
      const resolvedPreviewUrl = processedDataUrl || resolveBffMediaUrl(image.previewUrl || image.downloadUrl) || '';
      const resolvedDownloadUrl = processedDataUrl || resolveBffMediaUrl(image.downloadUrl || image.previewUrl) || '';
      const contentText = image.notice
        ? image.notice
        : hasRefImage
          ? `Gambar untuk "${cleanImagePrompt.slice(0, 120)}" berhasil diperbarui.`
          : `Gambar **${requestedRatio}** (${processedDims}) untuk "${cleanImagePrompt.slice(0, 120)}" berhasil dibuat.`;
      return {
        content: contentText,
        workflow: decision.workflow,
        comboTier: decision.comboTier,
        routeSource: image.routeSource === 'omniroute' ? 'omniroute' : 'gemini-direct',
        routeLabel:
          image.routeSource === 'reframe-preserve'
            ? `Bingkai Ulang · ${requestedRatio}`
            : `NawakAgent · Tier 1 Cepat · NawakImage · BFF · ${image.sizeLabel}`,
        lightTaskSubtype: decision.lightTaskSubtype,
        thinkingSteps: buildRouteThinkingSteps(decision, 'gemini-direct', attachments, 'image'),
        thinkingSummary: `Gambar siap (${image.sizeLabel})`,
        imagePreviewLabel: image.title,
        generatedImageUrl: resolvedPreviewUrl,
        generatedImagePreviewDataUrl: processedDataUrl || image.previewDataUrl,
        generatedImageDownloadUrl: resolvedDownloadUrl,
        mediaAspectRatio: requestedRatio,
        mediaOutputFormat: requestedFormat,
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
        routeLabel: 'NawakAgent · Tier 1 Cepat · NawakImage · BFF tidak terjangkau',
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
            ? `NawakAgent · Tier 3 Agentik · Riset · BFF · ${research.citations.length} sumber`
            : 'NawakAgent · Tier 3 Agentik · Riset · BFF',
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

  // Transport teks Ngobrol tunggal: BFF /chat/completions (template planner,
  // scrub istilah internal, dan fallback penyedia ditangani server).
  if (!params.signal?.aborted) {
    try {
      const bffRes = await bffClient.chatCompletion({
        prompt: enrichedPrompt,
        systemInstruction: effectiveDecision.systemPrompt,
        history: safeHistory,
        comboTier: effectiveDecision.comboTier,
        suggestionId: params.suggestionId,
        intent: effectiveToolMode ?? skillDispatch?.reasoningIntent ?? reasoningPlan?.intent ?? 'chat',
        // Template sudah dipilih planner; teruskan keputusannya (termasuk
        // null) agar server tidak memilih template kedua kalinya. Bila
        // planner tidak terjangkau, field dikosongkan dan server memilih.
        templateSlug:
          !params.toolMode && skillDispatch?.templateSlug
            ? skillDispatch.templateSlug
            : reasoningPlan
              ? reasoningPlan.suggestedTemplateSlug
              : undefined,
        surface: 'NGOBROL',
        // Chat ringan memakai memori opt-in yang sama dengan Mode Berpikir;
        // tamu/consent mati tetap ditolak di server.
        options: lightChatMemoryOptions(personalIntelligence, memoryOptIn),
        route: resolveAgentRoute({ surface: 'Ngobrol', gear: 'fast_agent', branch: 'chat' }),
        images: vision.images,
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
          routeLabel: `${bffRes.route?.label ?? 'NawakAgent · Tier 1 Cepat · Ngobrol · BFF'} · ${bffRes.latencyMs} ms`,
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
      // BFF tidak terjangkau: jatuh ke fallback lokal jujur di bawah.
    }
  }

  // Fallback lokal jujur bila BFF tidak terjangkau / local-safe
  // (memicu tombol "Coba lagi" di UI).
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
    routeLabel: 'NawakAgent · BFF tidak terjangkau · Mode Lokal',
    lightTaskSubtype: decision.lightTaskSubtype,
    thinkingSteps: buildRouteThinkingSteps(decision, 'local-offline', attachments),
    thinkingSummary: 'Koneksi server AI terganggu',
    isError: true,
    codeBlock: local.codeBlock,
    artifact: local.artifact,
    imagePreviewLabel: local.imagePreviewLabel,
  };
}
