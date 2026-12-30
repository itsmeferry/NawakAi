// Blueprint F1: buku kuota persisten per provider+model.
//
// Catatan pemakaian harian (jendela UTC): jumlah request, sukses, gagal,
// token masuk/keluar, status/error terakhir, cooldown, dan Retry-After
// dari provider. Router memakai cooldown buku ini (termasuk yang
// dipulihkan dari Supabase setelah restart) agar menghindar sebelum
// limit kena lagi, bukan menunggu 429 berikutnya.
//
// Penyimpanan: tabel Supabase `provider_quota_ledger` (migration 015)
// lewat RPC `record_provider_quota_usage` yang menambah secara atomik.
// Sebelum migration dijalankan Ferry, persist gagal dan dicatat sebagai
// no-op (persistFailures naik); jawaban pengguna tidak pernah gagal
// karenanya. TANPA isi: hanya label provider/model dan angka metadata,
// tidak ada prompt, jawaban, PII, atau secret.
//
// Sisa kuota: limit harian tiap provider tidak semuanya dipublikasikan,
// jadi `estimatedRemainingRequests` jujur null bila limit tidak
// diketahui server; yang selalu ditunjukkan adalah pemakaian hari ini,
// waktu reset jendela (tengah malam UTC), dan cooldown aktif.

import { serverConfig } from './config.ts';

export interface QuotaEventInput {
  provider: string;
  /** Kosong untuk kejadian tingkat provider (mis. kredensial 401/403). */
  model?: string | null;
  ok: boolean;
  status?: number | null;
  errorCode?: string | null;
  /** Retry-After provider dalam ms (sudah diparse), bila ada. */
  retryAfterMs?: number | null;
  /** Cooldown yang ditetapkan router untuk kegagalan ini, dalam ms. */
  cooldownMs?: number | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
  now?: number;
}

export interface QuotaLedgerEntry {
  provider: string;
  model: string;
  windowDay: string;
  requests: number;
  successes: number;
  failures: number;
  inputTokens: number;
  outputTokens: number;
  lastStatus: number | null;
  lastErrorCode: string | null;
  cooldownUntilMs: number;
  retryAfterUntilMs: number;
  updatedAtMs: number;
}

/** Delta yang dikirim ke RPC Supabase; semua angka adalah tambahan. */
export interface QuotaPersistDelta {
  p_provider: string;
  p_model: string;
  p_window_day: string;
  p_requests: number;
  p_successes: number;
  p_failures: number;
  p_input_tokens: number;
  p_output_tokens: number;
  p_last_status: number | null;
  p_last_error_code: string | null;
  p_cooldown_until: string | null;
  p_retry_after_until: string | null;
}

/** Retry-After absurd dibatasi agar provider tidak terkunci selamanya. */
export const MAX_RETRY_AFTER_MS = 24 * 60 * 60 * 1000;

const entries = new Map<string, QuotaLedgerEntry>();
let persistFailures = 0;
let persistSkippedNoSupabase = 0;
let hydrated = false;
let hydrateStarted = false;

function cleanLabel(value: unknown, fallback: string): string {
  const text = typeof value === 'string' ? value.trim().slice(0, 80) : '';
  return /^[A-Za-z0-9._\-/:]+$/.test(text) ? text : fallback;
}

function nonNegInt(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.max(0, n);
}

export function quotaWindowDay(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

/** Waktu reset jendela kuota harian: tengah malam UTC berikutnya. */
export function quotaResetAt(now: number = Date.now()): string {
  const d = new Date(now);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)).toISOString();
}

/**
 * Parse header Retry-After (detik atau tanggal HTTP) menjadi ms dari
 * sekarang. Nilai tidak valid/negatif menjadi null; dibatasi 24 jam.
 */
export function parseRetryAfterMs(
  headerValue: string | null | undefined,
  now: number = Date.now()
): number | null {
  if (!headerValue) return null;
  const text = headerValue.trim();
  if (!text) return null;
  if (/^\d+$/.test(text)) {
    const ms = Number(text) * 1000;
    return ms > 0 ? Math.min(ms, MAX_RETRY_AFTER_MS) : null;
  }
  const at = Date.parse(text);
  if (!Number.isFinite(at)) return null;
  const ms = at - now;
  return ms > 0 ? Math.min(ms, MAX_RETRY_AFTER_MS) : null;
}

function entryKey(provider: string, model: string, windowDay: string): string {
  return `${provider}|${model}|${windowDay}`;
}

function ensureEntry(provider: string, model: string, now: number): QuotaLedgerEntry {
  const windowDay = quotaWindowDay(now);
  const key = entryKey(provider, model, windowDay);
  let entry = entries.get(key);
  if (!entry) {
    entry = {
      provider,
      model,
      windowDay,
      requests: 0,
      successes: 0,
      failures: 0,
      inputTokens: 0,
      outputTokens: 0,
      lastStatus: null,
      lastErrorCode: null,
      cooldownUntilMs: 0,
      retryAfterUntilMs: 0,
      updatedAtMs: now,
    };
    entries.set(key, entry);
  }
  return entry;
}

type PersistFn = (delta: QuotaPersistDelta) => Promise<void>;

async function persistToSupabase(delta: QuotaPersistDelta): Promise<void> {
  if (!serverConfig.supabaseEnabled) {
    persistSkippedNoSupabase += 1;
    return;
  }
  const res = await fetch(
    `${serverConfig.supabaseUrl}/rest/v1/rpc/record_provider_quota_usage`,
    {
      method: 'POST',
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(delta),
    }
  );
  if (!res.ok) {
    // Migration 015 belum dijalankan atau error lain: no-op tercatat.
    persistFailures += 1;
  }
}

function firePersist(delta: QuotaPersistDelta, persist: PersistFn): void {
  void Promise.resolve()
    .then(() => persist(delta))
    .catch(() => {
      persistFailures += 1;
    });
}

/**
 * Catat satu kejadian pemakaian provider+model. Fire-and-forget untuk
 * persist; tidak pernah melempar ke pemanggil.
 */
export function recordQuotaEvent(
  input: QuotaEventInput,
  persist: PersistFn = persistToSupabase
): QuotaLedgerEntry {
  const now = input.now ?? Date.now();
  const provider = cleanLabel(input.provider, 'unknown');
  const model = input.model ? cleanLabel(input.model, '') : '';
  const entry = ensureEntry(provider, model, now);
  entry.requests += 1;
  if (input.ok) entry.successes += 1;
  else entry.failures += 1;
  entry.inputTokens += nonNegInt(input.inputTokens);
  entry.outputTokens += nonNegInt(input.outputTokens);
  if (input.status != null) entry.lastStatus = input.status;
  if (!input.ok && input.errorCode) entry.lastErrorCode = cleanLabel(input.errorCode, 'ERROR');
  if (input.ok) entry.lastErrorCode = null;
  const retryAfterMs =
    input.retryAfterMs != null && input.retryAfterMs > 0
      ? Math.min(input.retryAfterMs, MAX_RETRY_AFTER_MS)
      : 0;
  // Semantik sama dengan circuit breaker in-memory: kegagalan terbaru
  // menetapkan cooldown-nya. Di Supabase RPC memakai greatest(),
  // jadi catatan persisten tidak pernah mundur.
  if (retryAfterMs > 0) {
    entry.retryAfterUntilMs = now + retryAfterMs;
  }
  const cooldownMs = Math.max(nonNegInt(input.cooldownMs), retryAfterMs);
  if (cooldownMs > 0) {
    entry.cooldownUntilMs = now + cooldownMs;
  }
  if (input.ok) {
    entry.cooldownUntilMs = 0;
    entry.retryAfterUntilMs = 0;
  }
  entry.updatedAtMs = now;
  void hydrateQuotaLedger();
  firePersist(
    {
      p_provider: provider,
      p_model: model,
      p_window_day: entry.windowDay,
      p_requests: 1,
      p_successes: input.ok ? 1 : 0,
      p_failures: input.ok ? 0 : 1,
      p_input_tokens: nonNegInt(input.inputTokens),
      p_output_tokens: nonNegInt(input.outputTokens),
      p_last_status: input.status ?? null,
      p_last_error_code: input.ok ? null : entry.lastErrorCode,
      p_cooldown_until: entry.cooldownUntilMs > now ? new Date(entry.cooldownUntilMs).toISOString() : null,
      p_retry_after_until:
        entry.retryAfterUntilMs > now ? new Date(entry.retryAfterUntilMs).toISOString() : null,
    },
    persist
  );
  return entry;
}

/**
 * Tambahkan token pemakaian dari ringkasan run (provider tidak selalu
 * melapor token di jalur router). Bukan request baru: delta request 0.
 */
export function recordQuotaTokens(
  providerRaw: string,
  modelRaw: string | null | undefined,
  inputTokens: number,
  outputTokens: number,
  now: number = Date.now(),
  persist: PersistFn = persistToSupabase
): void {
  const provider = cleanLabel(providerRaw, 'unknown');
  if (provider === 'unknown' || provider === 'local-safe') return;
  const model = modelRaw ? cleanLabel(modelRaw, '') : '';
  const entry = ensureEntry(provider, model, now);
  entry.inputTokens += nonNegInt(inputTokens);
  entry.outputTokens += nonNegInt(outputTokens);
  entry.updatedAtMs = now;
  firePersist(
    {
      p_provider: provider,
      p_model: model,
      p_window_day: entry.windowDay,
      p_requests: 0,
      p_successes: 0,
      p_failures: 0,
      p_input_tokens: nonNegInt(inputTokens),
      p_output_tokens: nonNegInt(outputTokens),
      p_last_status: null,
      p_last_error_code: null,
      p_cooldown_until: null,
      p_retry_after_until: null,
    },
    persist
  );
}

interface PersistedRow {
  provider?: unknown;
  model?: unknown;
  window_day?: unknown;
  requests?: unknown;
  successes?: unknown;
  failures?: unknown;
  input_tokens?: unknown;
  output_tokens?: unknown;
  last_status?: unknown;
  last_error_code?: unknown;
  cooldown_until?: unknown;
  retry_after_until?: unknown;
}

/** Gabungkan baris persisten ke memori: ambil nilai terbesar per angka. */
export function mergePersistedQuotaRows(rows: PersistedRow[], now: number = Date.now()): number {
  let merged = 0;
  for (const row of rows) {
    const provider = cleanLabel(row.provider, '');
    if (!provider) continue;
    const model = typeof row.model === 'string' ? cleanLabel(row.model, '') : '';
    const entry = ensureEntry(provider, model, now);
    entry.requests = Math.max(entry.requests, nonNegInt(row.requests));
    entry.successes = Math.max(entry.successes, nonNegInt(row.successes));
    entry.failures = Math.max(entry.failures, nonNegInt(row.failures));
    entry.inputTokens = Math.max(entry.inputTokens, nonNegInt(row.input_tokens));
    entry.outputTokens = Math.max(entry.outputTokens, nonNegInt(row.output_tokens));
    if (typeof row.last_status === 'number') entry.lastStatus = row.last_status;
    if (typeof row.last_error_code === 'string' && row.last_error_code) {
      entry.lastErrorCode = cleanLabel(row.last_error_code, 'ERROR');
    }
    const cooldownAt = typeof row.cooldown_until === 'string' ? Date.parse(row.cooldown_until) : NaN;
    if (Number.isFinite(cooldownAt)) entry.cooldownUntilMs = Math.max(entry.cooldownUntilMs, cooldownAt);
    const retryAt =
      typeof row.retry_after_until === 'string' ? Date.parse(row.retry_after_until) : NaN;
    if (Number.isFinite(retryAt)) entry.retryAfterUntilMs = Math.max(entry.retryAfterUntilMs, retryAt);
    merged += 1;
  }
  return merged;
}

/**
 * Pulihkan buku kuota hari ini dari Supabase sekali per proses, agar
 * pemakaian dan cooldown bertahan setelah Render restart. Kegagalan
 * (migration belum jalan) adalah no-op tercatat.
 */
export async function hydrateQuotaLedger(now: number = Date.now()): Promise<boolean> {
  if (hydrated || hydrateStarted) return hydrated;
  hydrateStarted = true;
  if (!serverConfig.supabaseEnabled) {
    hydrated = true;
    return true;
  }
  try {
    const day = quotaWindowDay(now);
    const res = await fetch(
      `${serverConfig.supabaseUrl}/rest/v1/provider_quota_ledger?window_day=eq.${day}&select=*`,
      {
        headers: {
          apikey: serverConfig.supabaseServiceRoleKey,
          Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        },
      }
    );
    if (!res.ok) {
      persistFailures += 1;
      return false;
    }
    const rows = (await res.json()) as PersistedRow[];
    if (Array.isArray(rows)) mergePersistedQuotaRows(rows, now);
    hydrated = true;
    return true;
  } catch {
    persistFailures += 1;
    return false;
  }
}

/** Sisa cooldown buku kuota untuk provider+model (0 bila bebas). */
export function getQuotaCooldownRemainingMs(
  providerRaw: string,
  modelRaw: string | null | undefined,
  now: number = Date.now()
): number {
  const provider = cleanLabel(providerRaw, 'unknown');
  const model = modelRaw ? cleanLabel(modelRaw, '') : '';
  const day = quotaWindowDay(now);
  const specific = entries.get(entryKey(provider, model, day));
  const providerWide = model ? entries.get(entryKey(provider, '', day)) : undefined;
  const until = Math.max(
    specific?.cooldownUntilMs ?? 0,
    specific?.retryAfterUntilMs ?? 0,
    providerWide?.cooldownUntilMs ?? 0,
    providerWide?.retryAfterUntilMs ?? 0
  );
  return Math.max(0, until - now);
}

export interface QuotaDiagnosticsEntry {
  provider: string;
  model: string;
  requests: number;
  successes: number;
  failures: number;
  inputTokens: number;
  outputTokens: number;
  lastStatus: number | null;
  lastErrorCode: string | null;
  coolingDown: boolean;
  cooldownUntil: string | null;
  retryAfterUntil: string | null;
  /** Null bila limit harian provider tidak diketahui server. */
  estimatedRemainingRequests: number | null;
  limitNote: string;
}

export function getQuotaLedgerDiagnostics(now: number = Date.now()): {
  windowDay: string;
  resetAt: string;
  hydratedFromSupabase: boolean;
  persistFailures: number;
  persistSkippedNoSupabase: number;
  entries: QuotaDiagnosticsEntry[];
} {
  void hydrateQuotaLedger(now);
  const day = quotaWindowDay(now);
  const today = [...entries.values()]
    .filter((e) => e.windowDay === day)
    .sort((a, b) => b.requests - a.requests || a.provider.localeCompare(b.provider));
  return {
    windowDay: day,
    resetAt: quotaResetAt(now),
    hydratedFromSupabase: hydrated,
    persistFailures,
    persistSkippedNoSupabase,
    entries: today.map((e) => ({
      provider: e.provider,
      model: e.model,
      requests: e.requests,
      successes: e.successes,
      failures: e.failures,
      inputTokens: e.inputTokens,
      outputTokens: e.outputTokens,
      lastStatus: e.lastStatus,
      lastErrorCode: e.lastErrorCode,
      coolingDown: Math.max(e.cooldownUntilMs, e.retryAfterUntilMs) > now,
      cooldownUntil: e.cooldownUntilMs > now ? new Date(e.cooldownUntilMs).toISOString() : null,
      retryAfterUntil:
        e.retryAfterUntilMs > now ? new Date(e.retryAfterUntilMs).toISOString() : null,
      estimatedRemainingRequests: null,
      limitNote: 'limit harian provider tidak dipublikasikan ke server; pemakaian dan reset ditunjukkan apa adanya',
    })),
  };
}

/** Nolkan semua cooldown buku (dipakai reset circuit breaker router). */
export function clearQuotaCooldowns(): void {
  for (const entry of entries.values()) {
    entry.cooldownUntilMs = 0;
    entry.retryAfterUntilMs = 0;
  }
}

/** Untuk test: kosongkan buku dan penghitung. */
export function resetQuotaLedgerForTest(): void {
  entries.clear();
  persistFailures = 0;
  persistSkippedNoSupabase = 0;
  hydrated = false;
  hydrateStarted = false;
}
