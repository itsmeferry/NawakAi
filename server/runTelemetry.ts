// Harness tahap 5: ringkasan run persisten + token/cost accounting.
//
// Telemetri TANPA isi: yang dicatat hanya metadata run (waktu, surface,
// tier, provider/model, iterasi tool, permission, compaction, QA,
// latensi, token, estimasi biaya). Prompt, jawaban, argumen tool, PII,
// dan secret tidak pernah masuk ringkasan — builder di bawah hanya
// menerima field whitelist, bukan objek bebas.
//
// Penyimpanan: tabel Supabase `harness_run_summaries` (migration 012).
// Sebelum migration dijalankan Ferry, insert gagal dan dicatat sebagai
// no-op (persistFailures naik), jawaban pengguna tidak pernah gagal
// karenanya. Agregat diagnostics dibaca dari ring buffer in-memory hari
// berjalan agar tidak menambah query per request.

import { serverConfig } from './config.ts';
import { recordQuotaTokens } from './quotaLedger.ts';

export interface RunSummaryInput {
  surface: string;
  tier: string;
  branch: string;
  provider: string;
  model?: string | null;
  routeSource?: string | null;
  toolIterations?: number;
  toolsUsed?: string[];
  permissionEffect?: string | null;
  compactionTurns?: number;
  qaStatus?: string | null;
  latencyMs?: number;
  /** Token dari laporan provider bila ada. */
  inputTokens?: number | null;
  outputTokens?: number | null;
  /** Panjang karakter untuk estimasi token bila provider tidak melapor. */
  inputChars?: number;
  outputChars?: number;
  /** 0.13 tahap 1: latensi voice per tahap (ms), tanpa isi percakapan. */
  firstTokenMs?: number | null;
  firstTtsMs?: number | null;
  voiceTotalMs?: number | null;
  /** cache | elevenlabs | device */
  ttsSource?: string | null;
  coldStart?: boolean;
  /** 0.13 tahap 2: retry gateway 502/503 yang terjadi pada run ini. */
  gatewayRetries?: number;
}

export interface RunSummary {
  created_at: string;
  surface: string;
  tier: string;
  branch: string;
  provider: string;
  model: string | null;
  route_source: string | null;
  tool_iterations: number;
  tools_used: string[];
  permission_effect: string | null;
  compaction_turns: number;
  qa_status: string | null;
  latency_ms: number;
  input_tokens: number;
  output_tokens: number;
  tokens_estimated: boolean;
  estimated_cost_usd: number | null;
  cost_note: string;
  first_token_ms: number | null;
  first_tts_ms: number | null;
  voice_total_ms: number | null;
  tts_source: string | null;
  cold_start: boolean;
  gateway_retries: number;
}

/** Retensi ringkasan run; baris lebih tua dibersihkan berkala. */
export const RUN_SUMMARY_RETENTION_DAYS = 30;

const MAX_BUFFER = 2000;
const buffer: RunSummary[] = [];
let persistFailures = 0;
let persistSkippedNoTable = 0;
let lastRunAtMs: number | null = null;

/** Ambang idle untuk cold start: run pertama setelah jeda ini. */
export const COLD_START_IDLE_MS = 10 * 60 * 1000;

/**
 * Cold start terdeteksi bila ini run pertama sejak proses hidup
 * (Render free sleep me-restart proses) atau jeda sejak run terakhir
 * melewati ambang idle. Murni dari waktu, tanpa isi percakapan.
 */
export function detectColdStart(nowMs: number = Date.now()): boolean {
  const cold = lastRunAtMs == null || nowMs - lastRunAtMs > COLD_START_IDLE_MS;
  lastRunAtMs = nowMs;
  return cold;
}

function cleanLabel(value: unknown, fallback: string): string {
  const text = typeof value === 'string' ? value.trim().slice(0, 80) : '';
  // Label hanya boleh huruf/angka/-_/. agar tidak ada isi bebas/PII lolos.
  return /^[A-Za-z0-9._\-/:]+$/.test(text) ? text : fallback;
}

function nonNegInt(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.max(0, n);
}

/**
 * Estimasi biaya USD. Provider tier gratis yang dipakai NawakAi
 * dinyatakan 0 dengan catatan jujur; OpenAI gpt-4o-mini memakai harga
 * publik per 1 juta token; selain itu tidak diketahui (null), bukan
 * ditebak.
 */
export function estimateCostUsd(
  provider: string,
  model: string | null,
  inputTokens: number,
  outputTokens: number
): { costUsd: number | null; note: string } {
  const p = provider.toLowerCase();
  if (['groq', 'gemini', 'gemini-fallback', 'openrouter', 'cloudflare', 'zai', 'local-safe', 'omniroute'].includes(p)) {
    return { costUsd: 0, note: 'tier gratis provider, tanpa biaya per token' };
  }
  if ((p === 'openai' || p === 'openai-fallback') && (model ?? '').includes('gpt-4o-mini')) {
    return {
      costUsd: (inputTokens * 0.15 + outputTokens * 0.6) / 1_000_000,
      note: 'estimasi harga publik gpt-4o-mini per 1 juta token',
    };
  }
  return { costUsd: null, note: 'harga provider/model tidak diketahui' };
}

export function buildRunSummary(input: RunSummaryInput, now: Date = new Date()): RunSummary {
  const provider = cleanLabel(input.provider, 'unknown');
  const model = input.model ? cleanLabel(input.model, '') || null : null;
  const reportedIn = input.inputTokens != null ? nonNegInt(input.inputTokens) : null;
  const reportedOut = input.outputTokens != null ? nonNegInt(input.outputTokens) : null;
  const tokensEstimated = reportedIn == null || reportedOut == null;
  const inputTokens = reportedIn ?? Math.ceil(nonNegInt(input.inputChars) / 4);
  const outputTokens = reportedOut ?? Math.ceil(nonNegInt(input.outputChars) / 4);
  const { costUsd, note } = estimateCostUsd(provider, model, inputTokens, outputTokens);
  return {
    created_at: now.toISOString(),
    surface: cleanLabel(input.surface, 'unknown'),
    tier: cleanLabel(input.tier, 'unknown'),
    branch: cleanLabel(input.branch, 'chat'),
    provider,
    model,
    route_source: input.routeSource ? cleanLabel(input.routeSource, '') || null : null,
    tool_iterations: nonNegInt(input.toolIterations),
    tools_used: (input.toolsUsed ?? []).map((t) => cleanLabel(t, '')).filter(Boolean).slice(0, 10),
    permission_effect: input.permissionEffect
      ? cleanLabel(input.permissionEffect, '') || null
      : null,
    compaction_turns: nonNegInt(input.compactionTurns),
    qa_status: input.qaStatus ? cleanLabel(input.qaStatus, '') || null : null,
    latency_ms: nonNegInt(input.latencyMs),
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    tokens_estimated: tokensEstimated,
    estimated_cost_usd: costUsd,
    cost_note: note,
    first_token_ms: input.firstTokenMs != null ? nonNegInt(input.firstTokenMs) : null,
    first_tts_ms: input.firstTtsMs != null ? nonNegInt(input.firstTtsMs) : null,
    voice_total_ms: input.voiceTotalMs != null ? nonNegInt(input.voiceTotalMs) : null,
    tts_source: input.ttsSource ? cleanLabel(input.ttsSource, '') || null : null,
    cold_start: input.coldStart === true,
    gateway_retries: nonNegInt(input.gatewayRetries),
  };
}

type PersistFn = (summary: RunSummary) => Promise<void>;

async function persistToSupabase(summary: RunSummary): Promise<void> {
  if (!serverConfig.supabaseEnabled) {
    persistSkippedNoTable += 1;
    return;
  }
  const res = await fetch(`${serverConfig.supabaseUrl}/rest/v1/harness_run_summaries`, {
    method: 'POST',
    headers: {
      apikey: serverConfig.supabaseServiceRoleKey,
      Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(summary),
  });
  if (!res.ok) {
    // Migration 013 (kolom voice) mungkin belum dijalankan: coba sekali
    // lagi tanpa field voice agar pencatatan lama tetap persisten.
    const { first_token_ms, first_tts_ms, voice_total_ms, tts_source, cold_start, gateway_retries, ...legacy } = summary;
    void first_token_ms; void first_tts_ms; void voice_total_ms; void tts_source; void cold_start; void gateway_retries;
    const retry = await fetch(`${serverConfig.supabaseUrl}/rest/v1/harness_run_summaries`, {
      method: 'POST',
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(legacy),
    }).catch(() => null);
    if (!retry?.ok) {
      // Tabel belum ada (migration 012 belum dijalankan) atau error lain:
      // no-op tercatat, tidak pernah menggagalkan jawaban.
      persistFailures += 1;
    }
  }
}

/**
 * Catat ringkasan run secara fire-and-forget. Kegagalan simpan tidak
 * pernah melempar ke pemanggil.
 */
export function recordRunSummary(
  input: RunSummaryInput,
  persist: PersistFn = persistToSupabase
): RunSummary {
  const summary = buildRunSummary(input);
  // F1: token run masuk buku kuota provider+model (bukan request baru).
  recordQuotaTokens(summary.provider, summary.model, summary.input_tokens, summary.output_tokens);
  buffer.push(summary);
  if (buffer.length > MAX_BUFFER) buffer.splice(0, buffer.length - MAX_BUFFER);
  void Promise.resolve()
    .then(() => persist(summary))
    .catch(() => {
      persistFailures += 1;
    });
  return summary;
}

export interface RunAggregate {
  day: string;
  runs: number;
  inputTokens: number;
  outputTokens: number;
  estimatedRuns: number;
  estimatedCostUsd: number;
  unknownCostRuns: number;
  qaDegradedRate: number;
  toolLoopRuns: number;
  toolIterations: number;
  compactionRuns: number;
  avgLatencyMs: number;
  byProviderModel: Array<{
    provider: string;
    model: string | null;
    runs: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
  }>;
  persistFailures: number;
  persistSkippedNoSupabase: number;
  retentionDays: number;
  voice: {
    runs: number;
    avgFirstTokenMs: number | null;
    p95FirstTokenMs: number | null;
    avgFirstTtsMs: number | null;
    p95FirstTtsMs: number | null;
    avgVoiceTotalMs: number | null;
    p95VoiceTotalMs: number | null;
    ttsRuns: number;
    ttsCacheHitRate: number | null;
    coldStarts: number;
    gatewayRetries: number;
  };
}

function avgP95(values: number[]): { avg: number | null; p95: number | null } {
  if (!values.length) return { avg: null, p95: null };
  const sorted = [...values].sort((a, b) => a - b);
  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
  return { avg, p95 };
}

export function aggregateRunSummaries(
  summaries: RunSummary[],
  now: Date = new Date()
): RunAggregate {
  const day = now.toISOString().slice(0, 10);
  const today = summaries.filter((s) => s.created_at.slice(0, 10) === day);
  const byKey = new Map<string, RunAggregate['byProviderModel'][number]>();
  let degraded = 0;
  for (const s of today) {
    if (s.qa_status && s.qa_status !== 'approved') degraded += 1;
    const key = `${s.provider}|${s.model ?? ''}`;
    const entry =
      byKey.get(key) ??
      { provider: s.provider, model: s.model, runs: 0, inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0 };
    entry.runs += 1;
    entry.inputTokens += s.input_tokens;
    entry.outputTokens += s.output_tokens;
    entry.estimatedCostUsd += s.estimated_cost_usd ?? 0;
    byKey.set(key, entry);
  }
  const sum = (fn: (s: RunSummary) => number) => today.reduce((a, s) => a + fn(s), 0);
  return {
    day,
    runs: today.length,
    inputTokens: sum((s) => s.input_tokens),
    outputTokens: sum((s) => s.output_tokens),
    estimatedRuns: today.filter((s) => s.tokens_estimated).length,
    estimatedCostUsd: sum((s) => s.estimated_cost_usd ?? 0),
    unknownCostRuns: today.filter((s) => s.estimated_cost_usd == null).length,
    qaDegradedRate: today.length ? degraded / today.length : 0,
    toolLoopRuns: today.filter((s) => s.tool_iterations > 0).length,
    toolIterations: sum((s) => s.tool_iterations),
    compactionRuns: today.filter((s) => s.compaction_turns > 0).length,
    avgLatencyMs: today.length ? Math.round(sum((s) => s.latency_ms) / today.length) : 0,
    byProviderModel: [...byKey.values()].sort((a, b) => b.runs - a.runs),
    persistFailures,
    persistSkippedNoSupabase: persistSkippedNoTable,
    retentionDays: RUN_SUMMARY_RETENTION_DAYS,
    voice: (() => {
      const voiceRuns = today.filter(
        (s) => s.first_token_ms != null || s.first_tts_ms != null || s.voice_total_ms != null || s.tts_source != null
      );
      const ft = avgP95(voiceRuns.map((s) => s.first_token_ms).filter((v): v is number => v != null));
      const ftts = avgP95(voiceRuns.map((s) => s.first_tts_ms).filter((v): v is number => v != null));
      const total = avgP95(voiceRuns.map((s) => s.voice_total_ms).filter((v): v is number => v != null));
      const ttsRuns = voiceRuns.filter((s) => s.tts_source != null);
      return {
        runs: voiceRuns.length,
        avgFirstTokenMs: ft.avg,
        p95FirstTokenMs: ft.p95,
        avgFirstTtsMs: ftts.avg,
        p95FirstTtsMs: ftts.p95,
        avgVoiceTotalMs: total.avg,
        p95VoiceTotalMs: total.p95,
        ttsRuns: ttsRuns.length,
        ttsCacheHitRate: ttsRuns.length
          ? ttsRuns.filter((s) => s.tts_source === 'cache').length / ttsRuns.length
          : null,
        coldStarts: today.filter((s) => s.cold_start).length,
        gatewayRetries: today.reduce((a, s) => a + (s.gateway_retries ?? 0), 0),
      };
    })(),
  };
}

export function getRunTelemetryAggregate(now: Date = new Date()): RunAggregate {
  return aggregateRunSummaries(buffer, now);
}

export type ReadinessState = 'ready' | 'warning' | 'blocked';

export interface ReadinessEntry {
  name: string;
  kind: 'provider' | 'tool';
  state: ReadinessState;
  reason: string;
}

/**
 * Dry-run readiness tanpa memanggil provider: hanya dari konfigurasi,
 * cooldown, dan status/permission tool yang sudah diketahui server.
 */
export function buildReadiness(input: {
  providers: Array<{ name: string; configured: boolean; coolingDown?: boolean }>;
  tools: Array<{ id: string; status: string; permissionEffect: string }>;
}): { overall: ReadinessState; entries: ReadinessEntry[] } {
  const entries: ReadinessEntry[] = [];
  for (const p of input.providers) {
    entries.push({
      name: p.name,
      kind: 'provider',
      state: !p.configured ? 'blocked' : p.coolingDown ? 'warning' : 'ready',
      reason: !p.configured
        ? 'belum terkonfigurasi di server'
        : p.coolingDown
          ? 'sedang cooldown setelah kegagalan'
          : 'terkonfigurasi, tidak cooldown',
    });
  }
  for (const t of input.tools) {
    entries.push({
      name: t.id,
      kind: 'tool',
      state:
        (t.status !== 'aktif' && t.status !== 'active') || t.permissionEffect === 'deny'
          ? 'blocked'
          : t.permissionEffect === 'ask'
            ? 'warning'
            : 'ready',
      reason:
        (t.status !== 'aktif' && t.status !== 'active')
          ? `status ${t.status}, belum dieksekusi lewat registry`
          : t.permissionEffect === 'deny'
            ? 'permission deny'
            : t.permissionEffect === 'ask'
              ? 'aktif, butuh persetujuan (ask)'
              : 'aktif, permission allow',
    });
  }
  const anyProviderReady = entries.some((e) => e.kind === 'provider' && e.state === 'ready');
  const overall: ReadinessState = !anyProviderReady
    ? 'blocked'
    : entries.some((e) => e.state !== 'ready')
      ? 'warning'
      : 'ready';
  return { overall, entries };
}

/** Untuk test: kosongkan buffer dan penghitung. */
export function resetRunTelemetryForTest(): void {
  buffer.length = 0;
  persistFailures = 0;
  persistSkippedNoTable = 0;
  lastRunAtMs = null;
}
