import { Capacitor } from '@capacitor/core';
import {
  normalizeExecutionMode,
  resolveAgentRoute,
  type AgentRouteMeta,
  type AgentSurface,
} from './agentRoute';

export interface BffUser {
  id: string;
  email: string | null;
  displayName: string;
  role: 'member' | 'guest' | 'admin';
  isGuest: boolean;
}

export interface BffSessionResponse {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  user: BffUser;
}

export interface BffCitation {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  verified: boolean;
}

export interface PersonalSkillRecord {
  id: string; handle: string; name: string; description: string;
  category: string; instruction: string; enabled: boolean;
  createdAt: string; updatedAt: string;
}
export interface ScheduledTaskRecord {
  id: string; title: string; prompt: string;
  recurrence: 'once' | 'daily' | 'weekly'; timezone: string;
  nextRunAt: string | null; enabled: boolean;
  lastRunAt: string | null;
  lastStatus: 'never' | 'running' | 'completed' | 'failed';
  lastResult: string; runCount: number;
  createdAt: string; updatedAt: string;
}
export interface TaskPlanStep { id: string; title: string; detail: string; }

export interface DeepResearchStep {
  id: string;
  title: string;
  query: string;
}

export interface DeepResearchReport {
  topic: string;
  filename: string;
  markdown: string;
  citations: BffCitation[];
  stepsRun: number;
  stepsFailed: number;
}

export interface BffDocArtifact {
  id: string;
  title: string;
  format: 'pdf' | 'docx' | 'csv' | 'xlsx';
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  summary: string;
}

export interface BffImageArtifact {
  id: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  previewUrl: string;
  previewDataUrl?: string;
  routeSource: 'cloudflare-workers-ai' | 'omniroute' | 'gemini-image' | 'openai-image' | 'reframe-preserve';
  modeUsed?: 'generate' | 'edit' | 'reframe_aspect_ratio';
  targetDimensions?: { width: number; height: number };
  notice?: string;
  animated?: boolean;
  prompt: string;
  aspectRatio?: '1:1' | '9:16' | '3:4' | '4:3' | '16:9';
  format?: 'image' | 'webp_anim';
}

export interface BffVideoArtifact {
  id: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  videoUrl: string;
  downloadUrl: string;
  posterUrl?: string;
  durationSec?: number;
  aspectRatio?: '16:9' | '9:16' | '1:1';
  routeSource: 'video-api' | 'omniroute';
  prompt: string;
}

export interface BffReasoningPlan {
  normalizedPrompt: string;
  intent:
    | 'chat'
    | 'research'
    | 'image'
    | 'video'
    | 'pdf'
    | 'summarize'
    | 'studio'
    | 'task_plan'
    | 'canvas'
    | 'learning';
  confidence: number;
  toolPrompt: string;
  clarificationNeeded: boolean;
  clarificationQuestion: string;
  thinkingPlan: string[];
  suggestedTemplateSlug: string | null;
  source: 'llm-planner' | 'heuristic';
  plannerSkipped?: boolean;
  plannerDecisionReason?: string;
}

export interface BffOrchestratorResult {
  runId: string;
  executionMode: string;
  requestedExecutionMode?: string;
  maxAgentLoops: number;
  loopsUsed: number;
  qaApproved: boolean;
  qaStatus?: 'approved' | 'degraded' | 'blocked';
  qaNotes: string[];
  output: string;
  citations?: BffCitation[];
  routeSource: string;
  usedMemoryCount: number;
  visionImageCount?: number;
  appliedTemplateSlug?: string | null;
  requiresApproval?: boolean;
  activeAgents?: string[];
  trace?: Array<{ agent: string; action: string; status: string; durationMs: number }>;
  thinkingSummary?: { summary: string; steps: Array<{ title: string; detail: string; kind: 'intent' | 'context' | 'tool' | 'compose' }> };
  steps?: string[];
  route?: AgentRouteMeta;
}

export interface BffJob {
  id: string;
  type: 'chat' | 'document' | 'image' | 'video' | 'research' | 'studio_build';
  title: string;
  prompt: string;
  origin_surface: 'Voice' | 'Ngobrol' | 'Studio';
  status: 'queued' | 'running' | 'validating' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface BffQuotaSummary {
  chat_count: number;
  document_count: number;
  image_count: number;
  video_count?: number;
  research_count: number;
  upload_bytes: number;
  limits: {
    chat: number;
    document: number;
    image: number;
    video?: number;
    ratePerMinute: number;
    maxUploadBytes?: number;
  };
}

export class BffApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'BffApiError';
    this.status = status;
    this.code = code;
  }
}

const SESSION_STORAGE_KEY = 'nawakai_bff_session_v1';
const BFF_SERVER_URL_KEY = 'nawakai_bff_base_url_override_v1';
export const DEFAULT_NATIVE_BFF_URL = 'https://nawakai.onrender.com';

export function getBffServerRootOverride(): string {
  try {
    return (localStorage.getItem(BFF_SERVER_URL_KEY) || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}


export function getBffServerRoot(): string {
  const override = getBffServerRootOverride();
  if (override && /^https?:\/\/.+/i.test(override)) {
    return override;
  }
  const configured =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_BFF_BASE_URL === 'string'
      ? import.meta.env.VITE_BFF_BASE_URL.trim().replace(/\/+$/, '').replace(/\/api\/bff\/v1$/i, '')
      : '';
  if (configured && /^https?:\/\/.+/i.test(configured)) {
    return configured;
  }
  if (Capacitor.isNativePlatform()) {
    return DEFAULT_NATIVE_BFF_URL;
  }
  return '';
}

export function getBffBaseUrl(): string {
  const root = getBffServerRoot();
  if (root) return `${root}/api/bff/v1`;
  return '/api/bff/v1';
}

export function resolveBffMediaUrl(url?: string | null): string {
  const raw = typeof url === 'string' ? url.trim() : '';
  if (!raw) return '';
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  const root = getBffServerRoot();
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return root ? `${root}${normalizedPath}` : normalizedPath;
}

interface StoredTokens {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  user: BffUser;
}

export function loadStoredBffSession(): StoredTokens | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    if (!parsed?.accessToken || !parsed?.refreshToken || !parsed?.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export type MemoryStorageMode = 'supabase' | 'memory';

export interface MemoryItem {
  id: string;
  content: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryStatus {
  enabled: boolean;
  storage: MemoryStorageMode;
  items: MemoryItem[];
  semantic?: {
    enabled: boolean;
    provider: 'openai' | 'gemini' | null;
    model: string | null;
    costNote: string;
  };
}

// P1 Berkas Proyek: workspace persisten NawakStudio (C1-C3b).
// Semua route wajib akun terdaftar; tamu ditolak server.
export interface StudioWorkspaceFile {
  path: string;
  language: string;
  content: string;
}

export interface StudioWorkspaceRecord {
  id: string;
  userId: string;
  name: string;
  template: string;
  files: StudioWorkspaceFile[];
  createdAt: string;
  updatedAt: string;
}

export interface StudioWorkspaceSnapshot {
  id: string;
  workspaceId: string;
  label: string;
  files: StudioWorkspaceFile[];
  createdAt: string;
}

export interface StudioFileDiff {
  added: string[];
  removed: string[];
  changed: string[];
}

export interface CodingQuotaStatus {
  used: number;
  limit: number;
  resetAt: string;
}

export interface StructuredPatchInput {
  summary: string;
  files: Array<{
    path: string;
    action: 'patch' | 'create' | 'delete';
    find?: string;
    replace?: string;
    content?: string;
    language?: string;
  }>;
  commands?: string[];
  notes?: string;
}

export type StudioJobStatus =
  | 'waiting_worker'
  | 'queued'
  | 'running'
  | 'checking'
  | 'building'
  | 'previewing'
  | 'repairing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface StudioJobEvent {
  seq: number;
  ts: string;
  status: StudioJobStatus;
  step: string | null;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

export interface StudioJobRecord {
  id: string;
  userId: string;
  workspaceId: string;
  status: StudioJobStatus;
  steps: string[];
  workerId: string | null;
  errorCode: string | null;
  previewUrl: string | null;
  screenshotRef: string | null;
  events: StudioJobEvent[];
  createdAt: string;
  updatedAt: string;
  claimedAt: string | null;
  completedAt: string | null;
}

/**
 * Sesi tamu TIDAK memenuhi syarat memori pribadi: identitas tamu bersifat
 * sementara (ephemeral), jadi memori yang terikat padanya bisa hilang atau
 * tercampur saat sesi berganti. Hanya akun terdaftar yang boleh opt-in.
 */
export function isMemoryEligibleSession(
  session: { user: BffUser } | null | undefined
): boolean {
  if (!session?.user?.id) return false;
  return !session.user.isGuest && session.user.role !== 'guest';
}

/** True bila ada sesi akun terdaftar (bukan tamu) tersimpan di perangkat. */
export function hasBffAuthSession(): boolean {
  return isMemoryEligibleSession(loadStoredBffSession());
}

export function saveStoredBffSession(session: BffSessionResponse | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    const payload: StoredTokens = {
      accessToken: session.accessToken,
      accessExpiresAt: session.accessExpiresAt,
      refreshToken: session.refreshToken,
      user: session.user,
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export const AI_REQUEST_TIMEOUT_MS = 45_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000;
const HEALTH_PING_TIMEOUT_MS = 12_000;
const WARMUP_COOLDOWN_MS = 15_000;
let lastWarmupAt = 0;
let warmupInFlight: Promise<void> | null = null;

interface RawFetchOptions {
  timeoutMs?: number;
  /** Base BFF tepercaya eksplisit (sudah divalidasi pemanggil internal). */
  baseUrl?: string;
}

/** Refresh proaktif bila access token kedaluwarsa dalam jendela ini. */
export const ACCESS_TOKEN_REFRESH_SKEW_MS = 60_000;

/**
 * Base URL yang boleh menerima header Authorization: base aktif hasil
 * konfigurasi/override/native, atau host native resmi sebagai fallback
 * eksplisit (mis. Studio di web yang jatuh ke server native). Base lain
 * ditolak agar token tidak bocor ke host sembarang.
 */
export function isTrustedBffBaseUrl(baseUrl: string): boolean {
  const normalized = baseUrl.trim().replace(/\/+$/, '');
  return (
    normalized === getBffBaseUrl() ||
    normalized === `${DEFAULT_NATIVE_BFF_URL}/api/bff/v1`
  );
}

function normalizeTrustedBffBaseUrl(baseUrl?: string): string {
  if (baseUrl === undefined) return getBffBaseUrl();
  const normalized = baseUrl.trim().replace(/\/+$/, '');
  if (!isTrustedBffBaseUrl(normalized)) {
    throw new Error('UNTRUSTED_BFF_BASE_URL');
  }
  return normalized;
}

interface BffRequestOptions {
  requireToken?: boolean;
  timeoutMs?: number;
  retries?: number;
}

let coldStartStatusListener: ((message: string | null) => void) | null = null;

export const RENDER_COLD_START_RETRY_MESSAGE =
  'Server sedang bangun dari mode hemat daya, mencoba ulang...';

export function setBffColdStartListener(
  listener: ((message: string | null) => void) | null
): void {
  coldStartStatusListener = listener;
}

function isColdStartStatus(status: number): boolean {
  return status === 502 || status === 503;
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 502 || status === 503 || status === 504;
}

function isRetryableError(err: unknown, externalSignal?: AbortSignal): boolean {
  if (externalSignal?.aborted) return false;
  if (err instanceof Error) {
    if (err.name === 'TimeoutError') return true;
    if (err.name === 'AbortError') return !externalSignal?.aborted;
    if (err.name === 'TypeError') return true;
  }
  return true;
}

function waitMs(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const tid = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      globalThis.clearTimeout(tid);
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function rawFetch(
  path: string,
  init: RequestInit = {},
  token?: string,
  options: RawFetchOptions = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;
  const externalSignal = init.signal ?? undefined;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timerId = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(`${options.baseUrl ?? getBffBaseUrl()}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut && !externalSignal?.aborted) {
      const timeoutErr = new Error(`Request timeout after ${timeoutMs}ms`);
      timeoutErr.name = 'TimeoutError';
      throw timeoutErr;
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timerId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

async function silentPingUrl(url: string): Promise<void> {
  const controller = new AbortController();
  const tid = globalThis.setTimeout(() => controller.abort(), HEALTH_PING_TIMEOUT_MS);
  try {
    await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch {
    // Silent warm-up: ignore offline or wake-up errors
  } finally {
    globalThis.clearTimeout(tid);
  }
}

export async function warmUpServer(force = false): Promise<void> {
  if (warmupInFlight) {
    return warmupInFlight;
  }
  const now = Date.now();
  if (!force && now - lastWarmupAt < WARMUP_COOLDOWN_MS) {
    return;
  }
  lastWarmupAt = now;

  warmupInFlight = (async () => {
    const bffRoot = getBffServerRoot();
    // /warmup ikut diping: endpoint itu memuat cache sapaan ke memori
    // proses server (tanpa generate, tanpa kuota) selagi proses bangun
    // dari cold start, jadi sapaan pertama tidak menunggu cache dingin.
    const targets = new Set<string>([
      `${getBffBaseUrl()}/health`,
      `${getBffBaseUrl()}/warmup`,
    ]);

    if (bffRoot) {
      targets.add(`${bffRoot}/api/health`);
    } else {
      targets.add('/api/health');
      // Also quietly wake Render Studio backend when running on web
      targets.add(`${DEFAULT_NATIVE_BFF_URL}/api/bff/v1/health`);
    }

    await Promise.allSettled(Array.from(targets).map((url) => silentPingUrl(url)));
  })().finally(() => {
    warmupInFlight = null;
  });

  return warmupInFlight;
}

/**
 * Refresh sesi single-flight: pemanggil konkuren dengan refresh token yang
 * sama berbagi satu request rotasi, sehingga yang kalah tidak menembak
 * token lama yang sudah dirotasi pemenang lalu menghapus sesi pemenang.
 *
 * Aturan penghapusan sesi (jujur & aman):
 * - Jaringan putus / timeout / 5xx / 429 / 404: sesi TIDAK dihapus; server
 *   belum menyatakan token tidak valid, percobaan berikutnya masih bisa.
 * - Penolakan definitif (400/401/403) hanya menghapus sesi bila token
 *   tersimpan masih token yang kita coba. Bila tersimpan sudah berubah
 *   (rotasi pemenang dari tab/proses lain, atau login baru), sesi baru itu
 *   dipertahankan dan access token-nya yang dipakai.
 * - Penolakan dari host fallback non-otoritatif tidak menghapus sesi:
 *   sesi diterbitkan host utama, host fallback bukan hakimnya.
 * - Rotasi sukses tidak menimpa sesi yang berubah selama request berjalan
 *   (logout/login lain/rotasi pemenang), agar sesi tidak bangkit lagi.
 */
let refreshInFlight: Promise<string | null> | null = null;
let refreshInFlightFor: string | null = null;

async function refreshSessionIfPossible(baseUrl?: string): Promise<string | null> {
  const current = loadStoredBffSession();
  if (!current?.refreshToken) return null;
  const attemptedRefreshToken = current.refreshToken;

  if (refreshInFlight) {
    if (refreshInFlightFor === attemptedRefreshToken) {
      return refreshInFlight;
    }
    // Sesi berubah selagi refresh lama berjalan: tunggu selesai, lalu
    // nilai ulang dari sesi tersimpan terbaru (jangan pakai hasil lama).
    // Bila sesi pemenang masih segar, pakai langsung tanpa rotasi ulang.
    const reevaluate = (): Promise<string | null> => {
      const latest = loadStoredBffSession();
      const expiresAtMs = Date.parse(latest?.accessExpiresAt ?? '');
      if (
        latest?.accessToken &&
        Number.isFinite(expiresAtMs) &&
        expiresAtMs - Date.now() > ACCESS_TOKEN_REFRESH_SKEW_MS
      ) {
        return Promise.resolve(latest.accessToken);
      }
      return refreshSessionIfPossible(baseUrl);
    };
    return refreshInFlight.then(reevaluate, reevaluate);
  }

  const authoritative = baseUrl === undefined || baseUrl === getBffBaseUrl();
  const run = (async (): Promise<string | null> => {
    try {
      const res = await rawFetch(
        '/auth/refresh',
        {
          method: 'POST',
          body: JSON.stringify({ refreshToken: attemptedRefreshToken }),
        },
        undefined,
        { baseUrl }
      );
      if (!res.ok) {
        const definitive = res.status === 400 || res.status === 401 || res.status === 403;
        const latest = loadStoredBffSession();
        if (latest && latest.refreshToken !== attemptedRefreshToken) {
          // Rotasi pemenang / login baru sudah tersimpan: jangan hapus.
          return latest.accessToken;
        }
        if (definitive && authoritative && latest?.refreshToken === attemptedRefreshToken) {
          saveStoredBffSession(null);
        }
        return null;
      }
      const next = (await res.json().catch(() => null)) as BffSessionResponse | null;
      if (!next?.accessToken || !next?.refreshToken || !next?.user?.id) {
        // Respons rusak bukan bukti sesi tidak valid: jangan hapus sesi.
        return null;
      }
      const latest = loadStoredBffSession();
      if (!latest || latest.refreshToken !== attemptedRefreshToken) {
        // Sesi berubah selama refresh (logout/login/rotasi pemenang):
        // jangan timpa/bangkitkan; pakai sesi tersimpan saat ini.
        return latest?.accessToken ?? null;
      }
      saveStoredBffSession(next);
      return next.accessToken;
    } catch {
      // Jaringan/timeout: sesi dipertahankan untuk percobaan berikutnya.
      return null;
    }
  })();

  refreshInFlight = run;
  refreshInFlightFor = attemptedRefreshToken;
  try {
    return await run;
  } finally {
    if (refreshInFlight === run) {
      refreshInFlight = null;
      refreshInFlightFor = null;
    }
  }
}

/**
 * Access token yang masih segar untuk request berikutnya. Bila token
 * kedaluwarsa (atau akan kedaluwarsa dalam skew 60 detik, atau waktu
 * kedaluwarsanya tidak diketahui) refresh dilakukan proaktif lebih dulu
 * — single-flight — sebelum request utama menabrak 401.
 *
 * Bila refresh gagal karena jaringan/5xx, access token lama tetap
 * dikembalikan (mungkin masih diterima server). Bila refresh ditolak
 * definitif dan sesi dibersihkan, hasilnya undefined. Tanpa sesi,
 * hasilnya undefined (request anonim tetap boleh jalan di endpoint
 * optional-auth).
 */
export async function ensureFreshAccessToken(options: { baseUrl?: string } = {}): Promise<string | undefined> {
  const baseUrl =
    options.baseUrl === undefined ? undefined : normalizeTrustedBffBaseUrl(options.baseUrl);
  const stored = loadStoredBffSession();
  if (!stored?.accessToken) return undefined;
  const expiresAtMs = Date.parse(stored.accessExpiresAt ?? '');
  const stillFresh =
    Number.isFinite(expiresAtMs) && expiresAtMs - Date.now() > ACCESS_TOKEN_REFRESH_SKEW_MS;
  if (stillFresh || !stored.refreshToken) {
    return stored.accessToken;
  }
  const refreshed = await refreshSessionIfPossible(baseUrl);
  if (refreshed) return refreshed;
  // Gagal jaringan/5xx: sesi lama masih tersimpan, pakai token lamanya.
  // Ditolak definitif: sesi sudah dibersihkan, jangan pakai token mati.
  return loadStoredBffSession()?.accessToken;
}

async function bffRequest<T>(
  path: string,
  init: RequestInit = {},
  requireTokenOrOptions: boolean | BffRequestOptions = false
): Promise<T> {
  const opts: BffRequestOptions =
    typeof requireTokenOrOptions === 'boolean'
      ? { requireToken: requireTokenOrOptions }
      : requireTokenOrOptions;
  const requireToken = Boolean(opts.requireToken);
  const timeoutMs = opts.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const maxRetries = Math.max(opts.retries ?? 0, 1);
  const externalSignal = init.signal ?? undefined;

  // Endpoint penerbit kredensial tidak perlu (dan tidak boleh menunggu)
  // refresh sesi lama; endpoint lain refresh proaktif sebelum 401.
  const issuesCredentials =
    path === '/auth/login' ||
    path === '/auth/register' ||
    path === '/auth/guest' ||
    path === '/auth/refresh' ||
    path === '/auth/logout';
  let token = issuesCredentials
    ? loadStoredBffSession()?.accessToken
    : await ensureFreshAccessToken();

  if (requireToken && !token) {
    throw new Error('AUTH_REQUIRED');
  }

  let lastError: unknown = null;
  let coldStartNotified = false;

  try {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (externalSignal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      try {
        let res = await rawFetch(path, init, token, { timeoutMs });
        if (res.status === 401 && loadStoredBffSession()?.refreshToken) {
          const refreshed = await refreshSessionIfPossible();
          if (refreshed && refreshed !== token) {
            token = refreshed;
            res = await rawFetch(path, init, token, { timeoutMs });
          }
        }

        if (res.ok) {
          return (await res.json()) as T;
        }

        if (isRetryableStatus(res.status) && attempt < maxRetries) {
          // Only automatically retry cold-start 502/503 when caller had retries: 0
          const allowAttempt =
            (opts.retries ?? 0) > 0 || isColdStartStatus(res.status);
          if (allowAttempt) {
            if (isColdStartStatus(res.status)) {
              coldStartNotified = true;
              coldStartStatusListener?.(RENDER_COLD_START_RETRY_MESSAGE);
            }
            await waitMs(isColdStartStatus(res.status) ? 1400 : 800, externalSignal);
            continue;
          }
        }

        const body = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
        const fallbackMessage = isColdStartStatus(res.status)
          ? 'Server sedang bangun dari mode hemat daya. Silakan coba lagi sebentar lagi.'
          : res.status === 404
            ? path.startsWith('/images/')
              ? 'Endpoint pembuatan gambar belum tersedia di server aktif saat ini. Silakan coba lagi beberapa saat lagi.'
              : 'Layanan yang diminta belum tersedia di server aktif saat ini (HTTP 404). Silakan coba lagi.'
            : `HTTP_${res.status}`;
        throw new BffApiError(body.message || body.error || fallbackMessage, res.status, body.error);
      } catch (err) {
        lastError = err;
        if (externalSignal?.aborted) {
          throw err;
        }
        if (attempt < (opts.retries ?? 0) && isRetryableError(err, externalSignal)) {
          await waitMs(800, externalSignal);
          continue;
        }
        throw err;
      }
    }

    throw lastError instanceof Error ? lastError : new Error('BFF_REQUEST_FAILED');
  } finally {
    if (coldStartNotified) {
      coldStartStatusListener?.(null);
    }
  }
}

export interface FetchBffStreamOptions {
  /**
   * Base BFF tepercaya eksplisit, mis. fallback host native resmi saat
   * base utama relatif di web. Hanya base aktif atau host native resmi
   * yang diterima (lihat isTrustedBffBaseUrl); selain itu ditolak agar
   * Authorization tidak terkirim ke host sembarang.
   */
  baseUrl?: string;
  timeoutMs?: number;
}

/**
 * Fetch streaming ber-auth ke BFF: access token disegarkan proaktif
 * (skew 60 detik, single-flight), dan 401 diulang sekali dengan token
 * hasil rotasi. Dipakai jalur stream Voice/Studio termasuk fallback
 * host native — tidak ada lagi fetch mentah tanpa Authorization.
 */
export async function fetchBffStream(
  path: string,
  init: RequestInit = {},
  options: FetchBffStreamOptions = {}
): Promise<Response> {
  const baseUrl = normalizeTrustedBffBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? 120_000;
  const token = await ensureFreshAccessToken({ baseUrl });
  let res = await rawFetch(path, init, token, { timeoutMs, baseUrl });
  if (res.status === 401 && loadStoredBffSession()?.refreshToken) {
    const refreshed = await refreshSessionIfPossible(baseUrl);
    if (refreshed && refreshed !== token) {
      res = await rawFetch(path, init, refreshed, { timeoutMs, baseUrl });
    }
  }
  return res;
}

export const bffClient = {
  resolveServerRootUrl(): string {
    return getBffServerRoot();
  },

  resolveDownloadUrl(relativeOrAbs: string): string {
    return resolveBffMediaUrl(relativeOrAbs);
  },

  async checkHealth(): Promise<{
    ok: boolean;
    storeMode?: string;
    omniRouteConfigured?: boolean;
    geminiFallbackConfigured?: boolean;
    cloudflareImageConfigured?: boolean;
    videoProviderConfigured?: boolean;
  }> {
    try {
      return await bffRequest('/health');
    } catch {
      return { ok: false };
    }
  },

  // Auth (Task #2)
  async register(email: string, password: string, displayName?: string): Promise<BffSessionResponse> {
    const session = await bffRequest<BffSessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        displayName,
        deviceLabel: Capacitor.isNativePlatform() ? 'android-apk' : 'web-pwa',
      }),
    });
    saveStoredBffSession(session);
    return session;
  },

  async login(email: string, password: string): Promise<BffSessionResponse> {
    const session = await bffRequest<BffSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        deviceLabel: Capacitor.isNativePlatform() ? 'android-apk' : 'web-pwa',
      }),
    });
    saveStoredBffSession(session);
    return session;
  },

  async startGuest(displayName?: string): Promise<BffSessionResponse> {
    const session = await bffRequest<BffSessionResponse>('/auth/guest', {
      method: 'POST',
      body: JSON.stringify({
        displayName,
        deviceLabel: Capacitor.isNativePlatform() ? 'guest-android' : 'guest-web',
      }),
    });
    saveStoredBffSession(session);
    return session;
  },

  async logout(): Promise<void> {
    const current = loadStoredBffSession();
    if (current?.refreshToken) {
      await rawFetch('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      }).catch(() => {});
    }
    saveStoredBffSession(null);
  },

  async getMe(): Promise<{ user: BffUser; quota: BffQuotaSummary }> {
    return bffRequest('/auth/me', {}, true);
  },

  // P1 Berkas Proyek (C1-C3b): workspace, snapshot, patch, job worker.
  async listStudioWorkspaces(): Promise<{
    workspaces: StudioWorkspaceRecord[];
    storage: MemoryStorageMode;
    quota: CodingQuotaStatus;
  }> {
    return bffRequest('/studio/workspaces', {}, true);
  },

  async importStudioWorkspace(payload: {
    name: string;
    files: StudioWorkspaceFile[];
  }): Promise<{
    workspace: StudioWorkspaceRecord;
    snapshot: StudioWorkspaceSnapshot;
    quota: CodingQuotaStatus;
    storage: MemoryStorageMode;
  }> {
    return bffRequest(
      '/studio/workspaces/import',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  },

  async getStudioWorkspace(id: string): Promise<{
    workspace: StudioWorkspaceRecord;
    quota: CodingQuotaStatus;
  }> {
    return bffRequest(`/studio/workspaces/${encodeURIComponent(id)}`, {}, true);
  },

  async saveStudioWorkspaceRevision(
    id: string,
    payload: { files: StudioWorkspaceFile[]; label?: string }
  ): Promise<{
    workspace: StudioWorkspaceRecord;
    snapshot: StudioWorkspaceSnapshot;
    diff: StudioFileDiff;
    storage: MemoryStorageMode;
  }> {
    return bffRequest(
      `/studio/workspaces/${encodeURIComponent(id)}/files`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    );
  },

  async listStudioWorkspaceSnapshots(
    id: string
  ): Promise<{ snapshots: StudioWorkspaceSnapshot[] }> {
    return bffRequest(`/studio/workspaces/${encodeURIComponent(id)}/snapshots`, {}, true);
  },

  async rollbackStudioWorkspace(
    id: string,
    snapshotId: string
  ): Promise<{
    workspace: StudioWorkspaceRecord;
    snapshot: StudioWorkspaceSnapshot;
    storage: MemoryStorageMode;
  }> {
    return bffRequest(
      `/studio/workspaces/${encodeURIComponent(id)}/snapshots/${encodeURIComponent(snapshotId)}/rollback`,
      { method: 'POST', body: JSON.stringify({}) },
      true
    );
  },

  async searchStudioWorkspace(
    id: string,
    query: string
  ): Promise<{ query: string; hits: Array<{ path: string; line: number; text: string }> }> {
    return bffRequest(
      `/studio/workspaces/${encodeURIComponent(id)}/search?q=${encodeURIComponent(query)}`,
      {},
      true
    );
  },

  async previewStudioPatch(
    id: string,
    patch: StructuredPatchInput
  ): Promise<{
    summary: string;
    diff: StudioFileDiff;
    commands: string[];
    notes: string;
    commandsExecuted: boolean;
  }> {
    return bffRequest(
      `/studio/workspaces/${encodeURIComponent(id)}/patch/preview`,
      { method: 'POST', body: JSON.stringify({ patch }) },
      true
    );
  },

  async applyStudioPatch(
    id: string,
    patch: StructuredPatchInput
  ): Promise<{
    workspace: StudioWorkspaceRecord;
    snapshot: StudioWorkspaceSnapshot;
    diff: StudioFileDiff;
    storage: MemoryStorageMode;
    commands: string[];
    commandsExecuted: boolean;
  }> {
    return bffRequest(
      `/studio/workspaces/${encodeURIComponent(id)}/patch`,
      { method: 'POST', body: JSON.stringify({ patch }) },
      true
    );
  },

  async enqueueStudioJob(
    workspaceId: string,
    steps?: string[]
  ): Promise<{
    job: StudioJobRecord;
    charged: boolean;
    workerConfigured: boolean;
    commands: Record<string, string>;
  }> {
    return bffRequest(
      `/studio/workspaces/${encodeURIComponent(workspaceId)}/jobs`,
      { method: 'POST', body: JSON.stringify({ steps }) },
      true
    );
  },

  async listStudioJobs(): Promise<{ jobs: StudioJobRecord[]; workerConfigured: boolean }> {
    return bffRequest('/studio/jobs', {}, true);
  },

  async getStudioJob(jobId: string): Promise<{ job: StudioJobRecord }> {
    return bffRequest(`/studio/jobs/${encodeURIComponent(jobId)}`, {}, true);
  },

  async cancelStudioJob(jobId: string): Promise<{ job: StudioJobRecord }> {
    return bffRequest(
      `/studio/jobs/${encodeURIComponent(jobId)}/cancel`,
      { method: 'POST', body: JSON.stringify({}) },
      true
    );
  },

  async repairStudioJob(
    jobId: string,
    patch?: StructuredPatchInput
  ): Promise<{
    iteration: number;
    maxIterations: number;
    failureSummary: string;
    recheckJob: StudioJobRecord;
    charged: boolean;
  }> {
    return bffRequest(
      `/studio/jobs/${encodeURIComponent(jobId)}/repair`,
      { method: 'POST', body: JSON.stringify({ patch }) },
      true
    );
  },

  async getStudioRepairState(jobId: string): Promise<{
    repair: {
      jobId: string;
      iteration: number;
      history: Array<{ iteration: number; errorCode: string | null; summary: string; at: string }>;
    } | null;
    maxIterations: number;
  }> {
    return bffRequest(`/studio/jobs/${encodeURIComponent(jobId)}/repair`, {}, true);
  },

  // P3 NawakSkill pribadi (pengguna terdaftar + opt-in; tamu ditolak server)
  async listPersonalSkills(): Promise<{ enabled: boolean; skills: PersonalSkillRecord[]; storage: string }> {
    return bffRequest('/skills/personal', {}, true);
  },
  async setPersonalSkillConsent(enabled: boolean): Promise<{ enabled: boolean; storage: string }> {
    return bffRequest('/skills/personal/consent', { method: 'PATCH', body: JSON.stringify({ enabled }) }, true);
  },
  async createPersonalSkill(payload: Record<string, unknown>): Promise<{ skill: PersonalSkillRecord; storage: string }> {
    return bffRequest('/skills/personal', { method: 'POST', body: JSON.stringify(payload) }, true);
  },
  async updatePersonalSkill(id: string, payload: Record<string, unknown>): Promise<{ skill: PersonalSkillRecord; storage: string }> {
    return bffRequest(`/skills/personal/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }, true);
  },
  async deletePersonalSkill(id: string): Promise<{ ok: boolean; storage: string }> {
    return bffRequest(`/skills/personal/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
  },

  // P4 Tugas Terjadwal (pengguna terdaftar; tamu ditolak server)
  async listScheduledTasks(): Promise<{ tasks: ScheduledTaskRecord[]; storage: string; serverTime: string }> {
    return bffRequest('/scheduled-tasks', {}, true);
  },
  async createScheduledTask(payload: Record<string, unknown>): Promise<{ task: ScheduledTaskRecord; storage: string }> {
    return bffRequest('/scheduled-tasks', { method: 'POST', body: JSON.stringify(payload) }, true);
  },
  async updateScheduledTask(id: string, payload: Record<string, unknown>): Promise<{ task: ScheduledTaskRecord; storage: string }> {
    return bffRequest(`/scheduled-tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }, true);
  },
  async deleteScheduledTask(id: string): Promise<{ ok: boolean; storage: string }> {
    return bffRequest(`/scheduled-tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
  },
  async claimScheduledTask(id: string, force = false): Promise<{ task: ScheduledTaskRecord; storage: string }> {
    return bffRequest(`/scheduled-tasks/${encodeURIComponent(id)}/claim`, { method: 'POST', body: JSON.stringify({ force }) }, true);
  },
  async completeScheduledTask(id: string, status: 'completed' | 'failed', result: string): Promise<{ task: ScheduledTaskRecord; storage: string }> {
    return bffRequest(`/scheduled-tasks/${encodeURIComponent(id)}/result`, { method: 'POST', body: JSON.stringify({ status, result }) }, true);
  },

  // Memori pribadi opt-in (semua endpoint wajib auth akun terdaftar)
  async getMemory(): Promise<MemoryStatus> {
    return bffRequest<MemoryStatus>('/memory', {}, true);
  },

  async setMemoryConsent(
    enabled: boolean
  ): Promise<{ enabled: boolean; storage: MemoryStorageMode }> {
    return bffRequest(
      '/memory/consent',
      { method: 'PATCH', body: JSON.stringify({ enabled }) },
      true
    );
  },

  async clearMemories(): Promise<{ ok: boolean; storage: MemoryStorageMode }> {
    return bffRequest('/memory', { method: 'DELETE' }, true);
  },

  async deleteMemory(id: string): Promise<{ ok: boolean }> {
    return bffRequest(`/memory/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
  },

  // Fase 2: trigger terjadwal dari app. dueOnly=true -> server menolak
  // menjalankan ulang bila konsolidasi terakhir <24 jam.
  async consolidateMemory(
    episodes: Array<{ role: 'user'; content: string }>
  ): Promise<{ ok: boolean; skipped?: string; extracted?: number }> {
    return bffRequest(
      '/memory/consolidate',
      { method: 'POST', body: JSON.stringify({ episodes, dueOnly: true }) },
      true
    );
  },

  // Fase 3: koreksi user (👎) -> kandidat dataset. Server memeriksa
  // auth + consent memori opt-in; gagal diam-diam di pemanggil (fire-and-forget).
  async submitCorrection(payload: { prompt: string; answer: string; rating: 'dislike' }): Promise<{ ok?: boolean }> {
    return bffRequest(
      '/feedback/corrections',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  },

  // Layer 1 Structured Reasoning Planner
  async planReasoning(
    params: {
      prompt: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      attachments?: Array<{ name: string; type: string; previewSummary?: string }>;
      activeSkill?: string | null;
      surface?: 'NGOBROL' | 'STUDIO' | 'VOICE';
    },
    signal?: AbortSignal
  ): Promise<{ plan: BffReasoningPlan }> {
    return bffRequest(
      '/reasoning/plan',
      {
        method: 'POST',
        body: JSON.stringify(params),
        signal,
      },
      { timeoutMs: 7500, retries: 0 }
    );
  },

  // Chat (Task #1)
  async chatCompletion(params: {
    prompt: string;
    systemInstruction?: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    comboTier?: string;
    suggestionId?: string;
    intent?: string;
    /** Slug template hasil planner; null eksplisit = tanpa template. */
    templateSlug?: string | null;
    /** Asal permukaan; VOICE memakai template NGOBROL di server, route.surface yang jadi asal resmi. */
    surface?: 'NGOBROL' | 'STUDIO' | 'VOICE';
    /** Memori opt-in untuk chat ringan; server tetap memeriksa consent. */
    options?: { useMemory?: boolean; smartAgent?: boolean };
    /** Gambar lampiran untuk vision (maks 4, server memvalidasi ulang). */
    images?: Array<{ name: string; mimeType: string; dataUrl: string }>;
    route?: AgentRouteMeta;
    signal?: AbortSignal;
  }): Promise<{
    text: string;
    route?: AgentRouteMeta;
    routeSource: string;
    model: string;
    latencyMs: number;
    usedMemoryCount?: number;
    visionImageCount?: number;
  }> {
    const { signal, ...payload } = params;
    payload.route ??= resolveAgentRoute({ surface: 'Ngobrol', tier: 'fast_agent', branch: 'chat' });
    return bffRequest(
      '/chat/completions',
      {
        method: 'POST',
        body: JSON.stringify(payload),
        signal,
      },
      { timeoutMs: AI_REQUEST_TIMEOUT_MS, retries: 1 }
    );
  },

  /** Suara hasil generate satu kalimat (cache -> ElevenLabs di server). */
  async synthesizeVoice(params: {
    text: string;
    voice: 'nadia' | 'arga' | 'sena';
    style: 'santai' | 'fokus' | 'malam';
    signal?: AbortSignal;
  }): Promise<{ blob: Blob; cache: string; provider: string; volume: number }> {
    const body = JSON.stringify({ text: params.text, voice: params.voice, style: params.style });
    const token = await ensureFreshAccessToken();
    let res = await rawFetch(
      '/voice/tts',
      { method: 'POST', body, signal: params.signal },
      token,
      { timeoutMs: 30_000 }
    );
    if (res.status === 401 && loadStoredBffSession()?.refreshToken) {
      const refreshed = await refreshSessionIfPossible();
      if (refreshed && refreshed !== token) {
        res = await rawFetch(
          '/voice/tts',
          { method: 'POST', body, signal: params.signal },
          refreshed,
          { timeoutMs: 30_000 }
        );
      }
    }
    if (!res.ok) {
      const detail = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      const err = new Error(detail?.message || `Generate suara gagal (HTTP ${res.status}).`);
      err.name = detail?.error || 'TTS_FAILED';
      throw err;
    }
    return {
      blob: await res.blob(),
      cache: res.headers.get('x-nawak-tts-cache') || 'generated',
      provider: res.headers.get('x-nawak-tts-provider') || 'cache',
      volume: Number(res.headers.get('x-nawak-tts-volume')) || 1,
    };
  },

  // Multi-agent orchestrator (Mode Berpikir dari NawakNgobrol, Studio)
  async runOrchestrator(
    params: {
      prompt: string;
      mode?: 'ngobrol' | 'studio' | 'research' | 'voice';
      /**
       * Permukaan asal eksplisit, terpisah dari mode eksekusi: tugas Voice
       * bisa mode 'ngobrol'/'research' tapi asalnya tetap Voice. Bila
       * diisi, surface ini menang atas route.surface bawaan pemanggil.
       */
      surface?: AgentSurface;
      executionMode?: string;
      intent?: string;
      conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
      activeAgents?: string[];
      requiresApproval?: boolean;
      options?: { useMemory?: boolean; smartAgent?: boolean; maxAgentLoops?: number; preferLowLatency?: boolean };
      activeProjectContext?: unknown;
      route?: AgentRouteMeta;
      images?: Array<{ name: string; mimeType: string; dataUrl: string }>;
    },
    signal?: AbortSignal
  ): Promise<BffOrchestratorResult> {
    const { surface, ...payload } = params;
    const originSurface: AgentSurface =
      surface ??
      payload.route?.surface ??
      (payload.mode === 'studio' ? 'Studio' : payload.mode === 'voice' ? 'Voice' : 'Ngobrol');
    payload.route = resolveAgentRoute({
      surface: originSurface,
      tier: normalizeExecutionMode(payload.executionMode, payload.route?.tier ?? 'fast_agent'),
      branch:
        payload.route?.branch ??
        (payload.mode === 'studio'
          ? 'studio'
          : payload.mode === 'research'
            ? 'research'
            : payload.mode === 'voice'
              ? 'voice'
              : 'chat'),
      endpoint: '/orchestrator/run',
    });
    return bffRequest(
      '/orchestrator/run',
      {
        method: 'POST',
        body: JSON.stringify(payload),
        signal,
      },
      { timeoutMs: 65_000, retries: 0 }
    );
  },

  // Attachments (Task #3)
  async uploadAttachment(params: {
    fileName: string;
    mimeType: string;
    contentBase64: string;
    conversationId?: string | null;
  }): Promise<{ attachment: { id: string; original_name: string; size_bytes: number; mime_type: string }; downloadUrl: string }> {
    return bffRequest(
      '/attachments/upload',
      {
        method: 'POST',
        body: JSON.stringify(params),
      },
      true
    );
  },

  // Ekstraksi isi lampiran PDF/DOCX/XLSX di server (tanpa menyimpan berkas)
  async extractAttachmentText(params: {
    fileName: string;
    mimeType: string;
    contentBase64: string;
  }): Promise<{ status: 'ready' | 'partial' | 'unavailable'; extractedText: string; note?: string }> {
    return bffRequest(
      '/attachments/extract',
      { method: 'POST', body: JSON.stringify(params) },
      { timeoutMs: 30_000, retries: 0 }
    );
  },

  // Jobs (Task #4)
  async listJobs(): Promise<{ jobs: BffJob[] }> {
    return bffRequest('/jobs', {}, true);
  },

  async createJob(params: {
    type: BffJob['type'];
    title: string;
    prompt: string;
    originSurface?: BffJob['origin_surface'];
    idempotencyKey?: string;
    payload?: Record<string, unknown>;
    conversationId?: string | null;
    projectId?: string | null;
  }): Promise<{ job: BffJob; deduplicated: boolean }> {
    return bffRequest(
      '/jobs',
      {
        method: 'POST',
        body: JSON.stringify(params),
      },
      true
    );
  },

  async cancelJob(jobId: string): Promise<{ job: BffJob }> {
    return bffRequest(`/jobs/${encodeURIComponent(jobId)}/cancel`, { method: 'POST' }, true);
  },

  async retryJob(jobId: string): Promise<{ job: BffJob }> {
    return bffRequest(`/jobs/${encodeURIComponent(jobId)}/retry`, { method: 'POST' }, true);
  },

  async getMyQuota(): Promise<{ quota: BffQuotaSummary['chat_count'] extends number ? Record<string, unknown> : never; limits: BffQuotaSummary['limits'] }> {
    return bffRequest('/quotas/me', {}, true);
  },

  // Document Generator (Task #5)
  async generateDocument(params: {
    title: string;
    content: string;
    format: 'pdf' | 'docx' | 'csv' | 'xlsx';
    conversationId?: string | null;
    route?: AgentRouteMeta;
  }): Promise<{ artifact: BffDocArtifact; route?: AgentRouteMeta }> {
    params.route ??= resolveAgentRoute({ surface: 'Ngobrol', tier: 'fast_agent', branch: 'document' });
    return bffRequest(
      '/artifacts/generate',
      {
        method: 'POST',
        body: JSON.stringify(params),
      },
      { timeoutMs: AI_REQUEST_TIMEOUT_MS, retries: 1 }
    );
  },

  // Image Generation & Editing (Task #6)
  async generateImage(
    params: {
      prompt: string;
      imageBase64?: string;
      mimeType?: string;
      mode?: 'generate' | 'edit' | 'reframe_aspect_ratio';
      aspectRatio?: '1:1' | '9:16' | '3:4' | '4:3' | '16:9';
      format?: 'image' | 'webp_anim';
      conversationId?: string | null;
      route?: AgentRouteMeta;
    },
    signal?: AbortSignal
  ): Promise<{ image: BffImageArtifact; route?: AgentRouteMeta }> {
    params.route ??= resolveAgentRoute({ surface: 'Ngobrol', tier: 'fast_agent', branch: 'image' });
    return bffRequest(
      '/images/generate',
      {
        method: 'POST',
        body: JSON.stringify(params),
        signal,
      },
      { timeoutMs: AI_REQUEST_TIMEOUT_MS, retries: 1 }
    );
  },

  async editImage(
    params: {
      prompt: string;
      imageBase64?: string;
      mimeType?: string;
      mode?: 'edit' | 'reframe_aspect_ratio';
      aspectRatio?: '1:1' | '9:16' | '3:4' | '4:3' | '16:9';
      format?: 'image' | 'webp_anim';
      conversationId?: string | null;
      route?: AgentRouteMeta;
    },
    signal?: AbortSignal
  ): Promise<{ image: BffImageArtifact; route?: AgentRouteMeta }> {
    params.route ??= resolveAgentRoute({ surface: 'Ngobrol', tier: 'fast_agent', branch: 'image', endpoint: '/images/edit' });
    return bffRequest(
      '/images/edit',
      {
        method: 'POST',
        body: JSON.stringify(params),
        signal,
      },
      { timeoutMs: AI_REQUEST_TIMEOUT_MS, retries: 1 }
    );
  },

  // Video Generation & Status Polling
  async generateVideo(
    params: {
      prompt: string;
      durationSec?: number;
      aspectRatio?: '16:9' | '9:16' | '1:1';
      format?: 'mp4' | 'webp_clip';
      imageBase64?: string;
      conversationId?: string | null;
      route?: AgentRouteMeta;
    },
    signal?: AbortSignal
  ): Promise<{ job: BffJob; deduplicated?: boolean; route?: AgentRouteMeta }> {
    params.route ??= resolveAgentRoute({ surface: 'Ngobrol', tier: 'agentic_full', branch: 'video' });
    return bffRequest(
      '/videos/generate',
      {
        method: 'POST',
        body: JSON.stringify(params),
        signal,
      },
      { timeoutMs: AI_REQUEST_TIMEOUT_MS, retries: 0 }
    );
  },

  async getVideoStatus(
    jobId: string,
    signal?: AbortSignal
  ): Promise<{
    job: BffJob;
    status: BffJob['status'];
    progress: number;
    errorMessage: string | null;
    video: BffVideoArtifact | null;
  }> {
    return bffRequest(
      `/videos/status/${encodeURIComponent(jobId)}`,
      { signal },
      { timeoutMs: DEFAULT_REQUEST_TIMEOUT_MS, retries: 1 }
    );
  },

  // Live Web Search & Verified Citations (Task #7)
  async researchSearch(
    query: string,
    route?: AgentRouteMeta
  ): Promise<{
    query: string;
    summary: string;
    citations: BffCitation[];
    routeSource: string;
    /** Echo server: surface asal klien, tier Tier 3 aktual riset. */
    route?: AgentRouteMeta;
  }> {
    return bffRequest(
      '/research/search',
      {
        method: 'POST',
        body: JSON.stringify({
          query,
          route:
            route ??
            resolveAgentRoute({
              surface: 'Ngobrol',
              tier: 'agentic_full',
              branch: 'research',
              endpoint: '/research/search',
            }),
        }),
      },
      { timeoutMs: AI_REQUEST_TIMEOUT_MS, retries: 1 }
    );
  },

  // P2 Riset Mendalam: rencana editabel + laporan bersitasi unduh.
  async deepResearchPlan(topic: string): Promise<{ plan: { topic: string; steps: DeepResearchStep[] } }> {
    return bffRequest('/research/deep/plan', {
      method: 'POST',
      body: JSON.stringify({ topic }),
    });
  },

  async deepResearchRun(params: {
    topic: string;
    steps: DeepResearchStep[];
  }): Promise<{ report: DeepResearchReport }> {
    return bffRequest(
      '/research/deep/run',
      { method: 'POST', body: JSON.stringify(params) },
      { timeoutMs: AI_REQUEST_TIMEOUT_MS, retries: 0 }
    );
  },

  async taskPlan(goal: string): Promise<{ plan: { goal: string; steps: TaskPlanStep[] } }> {
    return bffRequest('/tasks/plan', { method: 'POST', body: JSON.stringify({ goal }) });
  },

  async taskPlanApprove(params: { goal: string; steps: TaskPlanStep[] }): Promise<{ executionPrompt: string }> {
    return bffRequest('/tasks/plan/approve', { method: 'POST', body: JSON.stringify(params) });
  },

  // Phase 4: Isolated Remote Build Worker & Snapshots (Tasks #8–#10)
  async startStudioBuild(params: {
    projectId: string;
    projectName: string;
    target: 'web' | 'game' | 'android' | 'code' | 'import';
    files: Array<{ path: string; language: string; content: string }>;
  }): Promise<{ build: BffStudioBuild }> {
    return bffRequest('/studio/builds', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async listStudioBuilds(projectId?: string): Promise<{ builds: BffStudioBuild[] }> {
    const qs = projectId ? `?projectId=${encodeURIComponent(projectId)}` : '';
    return bffRequest(`/studio/builds${qs}`);
  },

  async cancelStudioBuild(buildId: string): Promise<{ build: BffStudioBuild }> {
    return bffRequest(`/studio/builds/${encodeURIComponent(buildId)}/cancel`, {
      method: 'POST',
    });
  },

  async listProjectSnapshots(projectId: string): Promise<{ snapshots: BffProjectSnapshot[] }> {
    return bffRequest(`/studio/projects/${encodeURIComponent(projectId)}/snapshots`);
  },

  async createProjectSnapshot(params: {
    projectId: string;
    label: string;
    files: Array<{ path: string; language: string; content: string }>;
  }): Promise<{ snapshot: BffProjectSnapshot }> {
    return bffRequest(`/studio/projects/${encodeURIComponent(params.projectId)}/snapshots`, {
      method: 'POST',
      body: JSON.stringify({ label: params.label, files: params.files }),
    });
  },

  async rollbackProjectSnapshot(
    projectId: string,
    snapshotId: string
  ): Promise<{ snapshot: BffProjectSnapshot }> {
    return bffRequest(
      `/studio/projects/${encodeURIComponent(projectId)}/snapshots/${encodeURIComponent(snapshotId)}/rollback`,
      { method: 'POST' }
    );
  },

  // Public Read-Only Share Links (Ngobrol & NawakStudio)
  async createShareLink(params: BffShareCreateParams): Promise<BffShareCreateResponse> {
    return bffRequest<BffShareCreateResponse>(
      '/shares',
      {
        method: 'POST',
        body: JSON.stringify(params),
      },
      { timeoutMs: DEFAULT_REQUEST_TIMEOUT_MS, retries: 1 }
    );
  },

  async getShareLink(shareId: string): Promise<BffShareRecord> {
    return bffRequest<BffShareRecord>(`/shares/${encodeURIComponent(shareId)}`);
  },

  async revokeShareLink(
    shareId: string,
    revokeToken?: string
  ): Promise<{ ok: boolean; shareId: string; revoked: boolean }> {
    const headers: Record<string, string> = {};
    if (revokeToken) {
      headers['X-Share-Revoke-Token'] = revokeToken;
    }
    return bffRequest<{ ok: boolean; shareId: string; revoked: boolean }>(
      `/shares/${encodeURIComponent(shareId)}`,
      {
        method: 'DELETE',
        headers,
        body: revokeToken ? JSON.stringify({ revokeToken }) : undefined,
      },
      { timeoutMs: DEFAULT_REQUEST_TIMEOUT_MS, retries: 0 }
    );
  },
};

export interface BffShareMessageInput {
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt?: string;
  previewUrl?: string | null;
}

export interface BffShareFileInput {
  path: string;
  language?: string;
  content: string;
}

export interface BffShareCreateParams {
  surface: 'ngobrol' | 'studio';
  conversationId?: string | null;
  title: string;
  messages: BffShareMessageInput[];
  files?: BffShareFileInput[] | null;
}

export interface BffShareCreateResponse {
  shareId: string;
  shareUrl: string;
  revokeToken: string;
  surface: 'ngobrol' | 'studio';
  title: string;
  createdAt: string;
  messageCount: number;
  fileCount: number;
}

export interface BffShareRecord {
  id: string;
  surface: 'ngobrol' | 'studio';
  title: string;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
    createdAt: string;
    previewUrl?: string;
  }>;
  files: Array<{
    path: string;
    language: string;
    content: string;
  }> | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface BffStudioBuildLog {
  seq: number;
  ts: string;
  level: 'info' | 'warn' | 'error' | 'success';
  stage: 'sandbox' | 'validate' | 'compile' | 'package' | 'artifact';
  message: string;
}

export interface BffStudioBuild {
  id: string;
  sandboxId: string;
  projectId: string;
  projectName: string;
  target: 'web' | 'game' | 'android' | 'code' | 'import';
  status: 'queued' | 'running' | 'validating' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  snapshotId: string;
  artifactId: string | null;
  artifactName: string | null;
  artifactSizeLabel: string | null;
  artifactDownloadUrl: string | null;
  logs: BffStudioBuildLog[];
  errorMessage: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface BffProjectSnapshot {
  id: string;
  projectId: string;
  label: string;
  fileCount: number;
  files: Array<{ path: string; language: string; content: string }>;
  createdAt: string;
}
