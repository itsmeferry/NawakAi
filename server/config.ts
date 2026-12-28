import crypto from 'node:crypto';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Ephemeral fallback secrets for local/preview ONLY when env vars are unset.
// In production, always set BFF_JWT_SECRET and BFF_SIGNED_URL_SECRET in .env.
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralSignedUrlSecret = crypto.randomBytes(32).toString('hex');

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const VALID_FREE_TIER_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
] as const;

export const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

export type LlmPrimaryProvider =
  | 'auto'
  | 'groq'
  | 'gemini'
  | 'openrouter'
  | 'requesty'
  | 'cloudflare'
  | 'openai'
  | 'omniroute';

export const DEFAULT_GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
export const DEFAULT_GROQ_MODELS = ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b'] as const;
export const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
// Daftar model gratis OpenRouter dapat berubah; urutan ini dapat ditimpa
// kapan pun lewat OPENROUTER_MODELS di server tanpa mengubah kode.
// Terverifikasi di katalog publik OpenRouter 2026-12-27 (pricing 0).
// Model eksplisit dipilih yang route free-nya tidak diketahui melatih
// dari data pengguna; openrouter/free adalah router acak model free
// sehingga kebijakan datanya mengikuti model yang terpilih saat itu.
export const DEFAULT_OPENROUTER_MODELS = [
  'openrouter/free',
  'z-ai/glm-5.3:free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
  'recursive/flint-v1.1:free',
] as const;

export const DEFAULT_REQUESTY_BASE_URL = 'https://router.requesty.ai/v1';
// Requesty free-only: hanya model free yang katalognya menandai TIDAK
// dipakai training yang boleh masuk (terverifikasi 2026-12-26). Tiga
// model free NVIDIA di katalog yang sama berlabel training-permitted,
// jadi sengaja tidak dimasukkan. REQUESTY_MODELS hanya boleh memilih
// dari allowlist ini; nilai lain diabaikan agar tidak diam-diam memakai
// model berbayar atau yang melatih dari data pengguna.
export const SAFE_REQUESTY_MODELS = ['google/gemma-4-31b-it'] as const;

export function resolveRequestyModels(raw?: string): string[] {
  const requested = parseModelList(raw, SAFE_REQUESTY_MODELS);
  const allowed = requested.filter((m) =>
    (SAFE_REQUESTY_MODELS as readonly string[]).includes(m)
  );
  const rejected = requested.filter((m) => !allowed.includes(m));
  if (rejected.length > 0) {
    console.warn(
      '[config] Mengabaikan REQUESTY_MODELS di luar allowlist free-aman: %s',
      rejected.join(',')
    );
  }
  return allowed.length > 0 ? allowed : [...SAFE_REQUESTY_MODELS];
}

// Cloudflare Workers AI teks: cadangan terakhir sebelum OpenAI memakai
// kredensial yang sama dengan NawakImage. Kuota 10.000 Neurons/hari
// berbagi dengan gambar; di Workers Free kuota habis = request gagal
// tanpa tagihan, sedangkan Workers Paid menagih di atas alokasi gratis.
// Allowlist hanya model teks hemat terverifikasi docs resmi Cloudflare
// (Gemma 4 26B A4B $0.10/$0.30 per M token, GLM-4.7-Flash $0.0605/$0.40);
// CLOUDFLARE_TEXT_MODEL di luar allowlist diabaikan agar tidak diam-diam
// memakai model mahal yang menghabiskan Neurons.
export const SAFE_CLOUDFLARE_TEXT_MODELS = [
  '@cf/google/gemma-4-26b-a4b-it',
  '@cf/zai-org/glm-4.7-flash',
] as const;
export const DEFAULT_CLOUDFLARE_TEXT_MODELS = ['@cf/google/gemma-4-26b-a4b-it'] as const;

export function resolveCloudflareTextModels(raw?: string): string[] {
  const requested = parseModelList(raw, DEFAULT_CLOUDFLARE_TEXT_MODELS);
  const allowed = requested.filter((m) =>
    (SAFE_CLOUDFLARE_TEXT_MODELS as readonly string[]).includes(m)
  );
  const rejected = requested.filter((m) => !allowed.includes(m));
  if (rejected.length > 0) {
    console.warn(
      '[config] Mengabaikan CLOUDFLARE_TEXT_MODEL di luar allowlist hemat: %s',
      rejected.join(',')
    );
  }
  return allowed.length > 0 ? allowed : [...DEFAULT_CLOUDFLARE_TEXT_MODELS];
}

export function resolveLlmPrimaryProvider(raw?: string): LlmPrimaryProvider {
  const candidate = (raw ?? '').trim().toLowerCase();
  return candidate === 'groq' ||
    candidate === 'gemini' ||
    candidate === 'openrouter' ||
    candidate === 'requesty' ||
    candidate === 'cloudflare' ||
    candidate === 'openai' ||
    candidate === 'omniroute'
    ? candidate
    : 'auto';
}

/**
 * OmniRoute hanya aktif bila OMNIROUTE_ENABLED persis "true" DAN base URL
 * terisi. Kosong/tidak diset = nonaktif, sehingga router melewatinya
 * sepenuhnya (0 ms) alih-alih menunggu timeout/503 upstream.
 */
export function resolveOmniRouteEnabled(rawEnabled?: string, rawBaseUrl?: string): boolean {
  return (rawEnabled ?? '').trim().toLowerCase() === 'true' && Boolean((rawBaseUrl ?? '').trim());
}

export function parseModelList(raw: string | undefined, defaults: readonly string[]): string[] {
  const parsed = (raw ?? '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  return Array.from(new Set(parsed.length > 0 ? parsed : [...defaults]));
}

export const VERIFIED_OMNIROUTE_MODELS = [
  'nawak-auto',
  'groq/openai/gpt-oss-120b',
  'groq/qwen/qwen3-32b',
  'groq/meta-llama/llama-4-maverick-17b-128e-instruct',
] as const;

export const OMNIROUTE_MIN_TIMEOUT_MS = 2000;
export const OMNIROUTE_DEFAULT_TIMEOUT_MS = 4500;
export const OMNIROUTE_MAX_TIMEOUT_MS = 5000;

const INVALID_GEMINI_MODEL_ALIASES = new Set([
  'gemini-4-hydrogen',
  'models/gemini-4-hydrogen',
  'gemini/gemini-2.5-flash',
]);

export function getEnv(name: string, fallback = ''): string {
  const val = process.env[name]?.trim();
  return val || fallback;
}

export function resolveOmniRouteTimeoutMs(raw?: string | number): number {
  const parsed = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return OMNIROUTE_DEFAULT_TIMEOUT_MS;
  }
  return Math.min(OMNIROUTE_MAX_TIMEOUT_MS, Math.max(OMNIROUTE_MIN_TIMEOUT_MS, Math.round(parsed)));
}

export function resolveGeminiModel(raw?: string): string {
  const candidate = (raw ?? '').trim().replace(/^models\//i, '');
  if (!candidate || INVALID_GEMINI_MODEL_ALIASES.has(candidate.toLowerCase())) {
    if (candidate && INVALID_GEMINI_MODEL_ALIASES.has(candidate.toLowerCase())) {
      console.warn(
        '[config] Ignoring invalid/unsupported GEMINI_MODEL=%s; using default %s',
        candidate,
        DEFAULT_GEMINI_MODEL
      );
    }
    return DEFAULT_GEMINI_MODEL;
  }
  return candidate;
}

export function resolveGeminiFallbackModels(primaryModel?: string): string[] {
  const primary = resolveGeminiModel(primaryModel);
  return Array.from(new Set([primary, ...VALID_FREE_TIER_GEMINI_MODELS]));
}

export function resolveOmniRouteFallbackModels(primaryModel?: string): string[] {
  const candidate = (primaryModel ?? '').trim();
  const deprecatedOmniModels = new Set([
    'gemini/gemini-2.5-flash',
    'groq/llama-3.3-70b-versatile',
  ]);
  if (candidate && deprecatedOmniModels.has(candidate)) {
    console.warn(
      '[config] Ignoring deprecated/unavailable OMNIROUTE_MODEL=%s; using nawak-auto',
      candidate
    );
  }
  const safePrimary =
    candidate && !deprecatedOmniModels.has(candidate) ? candidate : 'nawak-auto';
  return Array.from(new Set([safePrimary, 'nawak-auto', 'groq/openai/gpt-oss-120b']));
}

export function resolveOpenAiModel(raw?: string): string {
  const candidate = (raw ?? '').trim();
  return candidate || DEFAULT_OPENAI_MODEL;
}

export const serverConfig = {
  port: Number(process.env.APP_PORT) || 3000,
  nodeEnv: getEnv('NODE_ENV', 'development'),
  appUrl: getEnv('APP_URL', 'http://localhost:3000'),

  jwtSecret: getEnv('BFF_JWT_SECRET', ephemeralJwtSecret),
  accessTtlSeconds: Math.max(300, Number(process.env.BFF_ACCESS_TTL_SECONDS) || 900),
  refreshTtlSeconds: Math.max(3600, Number(process.env.BFF_REFRESH_TTL_SECONDS) || 604800),
  signedUrlSecret: getEnv('BFF_SIGNED_URL_SECRET', ephemeralSignedUrlSecret),

  get llmPrimaryProvider(): LlmPrimaryProvider {
    return resolveLlmPrimaryProvider(process.env.LLM_PRIMARY_PROVIDER);
  },
  get omniRouteEnabled(): boolean {
    return resolveOmniRouteEnabled(process.env.OMNIROUTE_ENABLED, process.env.OMNIROUTE_BASE_URL);
  },
  get omniRouteBaseUrl(): string {
    return getEnv('OMNIROUTE_BASE_URL', '').replace(/\/+$/, '');
  },
  get omniRouteA2aUrl(): string {
    return getEnv('OMNIROUTE_A2A_URL', 'https://omniroute-app-production-0845945b.up.railway.app/a2a').replace(/\/+$/, '');
  },
  get omniRouteApiKey(): string {
    return getEnv('OMNIROUTE_API_KEY', '');
  },
  get omniRouteAgentId(): string {
    return getEnv('OMNIROUTE_AGENT_ID', 'agent-itsmefsw');
  },
  get omniRouteTimeoutMs(): number {
    return resolveOmniRouteTimeoutMs(process.env.OMNIROUTE_TIMEOUT_MS);
  },
  get omniRouteModel(): string {
    return resolveOmniRouteFallbackModels(process.env.OMNIROUTE_MODEL)[0];
  },
  get omniRouteFallbackModels(): string[] {
    return resolveOmniRouteFallbackModels(process.env.OMNIROUTE_MODEL);
  },
  get omniRouteImageModel(): string {
    return getEnv('OMNIROUTE_IMAGE_MODEL', '');
  },

  get geminiFallbackModel(): string {
    return resolveGeminiModel(process.env.GEMINI_MODEL);
  },
  get geminiFallbackModels(): string[] {
    return resolveGeminiFallbackModels(process.env.GEMINI_MODEL);
  },
  get geminiImageModel(): string {
    return getEnv('GEMINI_IMAGE_MODEL', 'gemini-2.5-flash-image');
  },
  get geminiApiKey(): string | null {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key || key === 'MY_GEMINI_API_KEY') return null;
    return key;
  },

  get tavilyApiKey(): string | null {
    const key = process.env.TAVILY_API_KEY?.trim();
    if (!key || key === 'MY_TAVILY_API_KEY') return null;
    return key;
  },

  get jinaApiKey(): string | null {
    const key = process.env.JINA_API_KEY?.trim();
    if (!key || key === 'MY_JINA_API_KEY') return null;
    return key;
  },

  get openaiApiKey(): string | null {
    const key = process.env.OPENAI_API_KEY?.trim();
    if (!key || key === 'MY_OPENAI_API_KEY') return null;
    return key;
  },
  get openaiBaseUrl(): string {
    return getEnv('OPENAI_BASE_URL', 'https://api.openai.com/v1').replace(/\/+$/, '');
  },
  get openaiImageModel(): string {
    return getEnv('OPENAI_IMAGE_MODEL', 'gpt-image-1');
  },
  get openaiFallbackModel(): string {
    return resolveOpenAiModel(process.env.OPENAI_MODEL);
  },
  get openaiFallbackModels(): string[] {
    return Array.from(new Set([resolveOpenAiModel(process.env.OPENAI_MODEL), DEFAULT_OPENAI_MODEL]));
  },

  // Kunci Groq/OpenRouter hanya dibaca di server; tidak pernah dikirim ke
  // client maupun diagnostics (diagnostics hanya menampilkan boolean).
  get groqApiKey(): string | null {
    const key = process.env.GROQ_API_KEY?.trim();
    return key ? key : null;
  },
  get groqBaseUrl(): string {
    return getEnv('GROQ_BASE_URL', DEFAULT_GROQ_BASE_URL).replace(/\/+$/, '');
  },
  get groqModels(): string[] {
    return parseModelList(process.env.GROQ_MODELS, DEFAULT_GROQ_MODELS);
  },
  get openRouterApiKey(): string | null {
    const key = process.env.OPENROUTER_API_KEY?.trim();
    return key ? key : null;
  },
  get openRouterBaseUrl(): string {
    return getEnv('OPENROUTER_BASE_URL', DEFAULT_OPENROUTER_BASE_URL).replace(/\/+$/, '');
  },
  get openRouterModels(): string[] {
    return parseModelList(process.env.OPENROUTER_MODELS, DEFAULT_OPENROUTER_MODELS);
  },
  // Kunci Requesty hanya dibaca di server; tanpa kunci provider ini
  // nonaktif dan dilewati router (belum live sampai owner mengisinya).
  get requestyApiKey(): string | null {
    const key = process.env.REQUESTY_API_KEY?.trim();
    return key ? key : null;
  },
  get requestyBaseUrl(): string {
    return getEnv('REQUESTY_BASE_URL', DEFAULT_REQUESTY_BASE_URL).replace(/\/+$/, '');
  },
  get requestyModels(): string[] {
    return resolveRequestyModels(process.env.REQUESTY_MODELS);
  },

  supabaseUrl: getEnv('SUPABASE_URL', '').replace(/\/+$/, ''),
  supabaseServiceRoleKey: getEnv('SUPABASE_SERVICE_ROLE_KEY', ''),
  supabaseStorageBucket: getEnv('SUPABASE_STORAGE_BUCKET', 'nawakai-artifacts'),

  get supabaseEnabled(): boolean {
    return Boolean(this.supabaseUrl && this.supabaseServiceRoleKey);
  },

  storageProvider: getEnv('STORAGE_PROVIDER', 'auto') as 'auto' | 'supabase' | 's3' | 'r2' | 'local',
  s3Endpoint: getEnv('S3_ENDPOINT', '').replace(/\/+$/, ''),
  s3Region: getEnv('S3_REGION', 'auto'),
  s3Bucket: getEnv('S3_BUCKET', 'nawakai-artifacts'),
  s3AccessKeyId: getEnv('S3_ACCESS_KEY_ID', ''),
  s3SecretAccessKey: getEnv('S3_SECRET_ACCESS_KEY', ''),

  // Kredensial Cloudflare hanya dibaca di server (gambar + teks);
  // diagnostics hanya menampilkan boolean, tidak pernah nilai/token.
  get cloudflareAccountId(): string {
    return getEnv('CLOUDFLARE_ACCOUNT_ID', '');
  },
  get cloudflareApiToken(): string {
    return getEnv('CLOUDFLARE_API_TOKEN', '');
  },
  get cloudflareImageModel(): string {
    return getEnv('CLOUDFLARE_IMAGE_MODEL', '@cf/black-forest-labs/flux-1-schnell');
  },
  get cloudflareTextModels(): string[] {
    return resolveCloudflareTextModels(process.env.CLOUDFLARE_TEXT_MODEL);
  },
  /** Base OpenAI-compatible Workers AI; kosong bila account id belum diisi. */
  get cloudflareTextBaseUrl(): string {
    const accountId = this.cloudflareAccountId;
    return accountId
      ? `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`
      : '';
  },

  videoProvider: getEnv('VIDEO_PROVIDER', 'generic').toLowerCase(),
  videoApiBaseUrl: getEnv('VIDEO_API_BASE_URL', '').replace(/\/+$/, ''),
  videoApiKey: getEnv('VIDEO_API_KEY', ''),
  videoModel: getEnv('VIDEO_MODEL', ''),

  rateLimitPerMinute: Math.max(5, Number(process.env.RATE_LIMIT_PER_MINUTE) || 30),
  dailyChatQuota: Math.max(10, Number(process.env.DAILY_CHAT_QUOTA) || 200),
  dailyImageQuota: Math.max(5, Number(process.env.DAILY_IMAGE_QUOTA) || 25),
  dailyVideoQuota: Math.max(1, Number(process.env.DAILY_VIDEO_QUOTA) || 10),
  dailyDocQuota: Math.max(5, Number(process.env.DAILY_DOC_QUOTA) || 40),
  dailyResearchQuota: Math.max(5, Number(process.env.DAILY_RESEARCH_QUOTA) || 50),
  maxUploadBytes: Math.max(1024 * 1024, Number(process.env.MAX_UPLOAD_BYTES) || 15 * 1024 * 1024),
};


export function hasGroqConfig(): boolean {
  return Boolean(serverConfig.groqApiKey);
}

export function hasOpenRouterConfig(): boolean {
  return Boolean(serverConfig.openRouterApiKey);
}

export function hasRequestyConfig(): boolean {
  return Boolean(serverConfig.requestyApiKey);
}

export function hasOpenAiFallbackConfig(): boolean {
  return Boolean(serverConfig.openaiApiKey);
}

export function hasCloudflareImageConfig(): boolean {
  return Boolean(serverConfig.cloudflareAccountId && serverConfig.cloudflareApiToken);
}

export function hasCloudflareTextConfig(): boolean {
  return Boolean(serverConfig.cloudflareAccountId && serverConfig.cloudflareApiToken);
}

export function hasVideoProviderConfig(): boolean {
  // fal/replicate: base URL punya default resmi, cukup kunci + model.
  if (serverConfig.videoProvider === 'fal' || serverConfig.videoProvider === 'replicate') {
    return Boolean(serverConfig.videoApiKey && serverConfig.videoModel);
  }
  return Boolean(serverConfig.videoApiBaseUrl && serverConfig.videoApiKey);
}
