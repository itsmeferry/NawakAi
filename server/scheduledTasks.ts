// P4 Tugas Terjadwal: jadwal prompt pengguna terdaftar.
// Eksekusi jujur: server menyimpan jadwal dan klaim jatuh tempo; prompt
// dijalankan aplikasi saat dibuka/aktif (tidak ada cron/push server yang
// pura-pura jalan saat Render tidur atau HP mati). Hasil terakhir dan
// status disimpan, notifikasi sistem dikirim klien setelah selesai.
import crypto from 'node:crypto';
import { serverConfig } from './config.ts';

export type ScheduledRecurrence = 'once' | 'daily' | 'weekly';
export type ScheduledRunStatus = 'never' | 'running' | 'completed' | 'failed';

export interface ScheduledTask {
  id: string;
  title: string;
  prompt: string;
  recurrence: ScheduledRecurrence;
  timezone: string;
  nextRunAt: string | null;
  enabled: boolean;
  lastRunAt: string | null;
  lastStatus: ScheduledRunStatus;
  lastResult: string;
  runCount: number;
  createdAt: string;
  updatedAt: string;
}
export interface ScheduledTaskInput {
  title?: unknown; prompt?: unknown; recurrence?: unknown;
  timezone?: unknown; nextRunAt?: unknown; enabled?: unknown;
}
type Result<T> = { ok: true; value: T; storage: 'supabase' | 'memory' } |
  { ok: false; status: number; error: string; message: string; storage: 'supabase' | 'memory' };

const MAX_PER_USER = 50;
const SENSITIVE_RE = /(password|kata\s*sandi|\bpin\b|\botp\b|kode\s*verifikasi|\bnik\b|api[_\s-]?key|access[_\s-]?token|secret|private[_\s-]?key|recovery\s*phrase|seed\s*phrase|ghp_[A-Za-z0-9]{12,}|github_pat_|AIza[0-9A-Za-z_-]{12,}|sk-[A-Za-z0-9]{16,}|\b\d{16}\b)/i;
const memory = new Map<string, ScheduledTask[]>();

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}
export function nextOccurrence(fromIso: string, recurrence: ScheduledRecurrence, after = new Date()): string | null {
  if (recurrence === 'once') return null;
  const step = recurrence === 'daily' ? 86_400_000 : 604_800_000;
  let t = new Date(fromIso).getTime();
  if (!Number.isFinite(t)) return null;
  while (t <= after.getTime()) t += step;
  return new Date(t).toISOString();
}
export function validateScheduledTask(input: ScheduledTaskInput, now = new Date()):
  | { ok: true; value: Pick<ScheduledTask, 'title' | 'prompt' | 'recurrence' | 'timezone' | 'nextRunAt' | 'enabled'> }
  | { ok: false; error: string; message: string } {
  const title = clean(input.title, 100);
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim().slice(0, 2000) : '';
  const recurrence = input.recurrence;
  const timezone = clean(input.timezone, 64) || 'Asia/Jakarta';
  const next = typeof input.nextRunAt === 'string' ? new Date(input.nextRunAt) : new Date(NaN);
  if (!title || !prompt) return { ok: false, error: 'INVALID_TASK', message: 'Judul dan prompt tugas wajib diisi.' };
  if (recurrence !== 'once' && recurrence !== 'daily' && recurrence !== 'weekly') {
    return { ok: false, error: 'INVALID_RECURRENCE', message: 'Pengulangan harus sekali, harian, atau mingguan.' };
  }
  try { new Intl.DateTimeFormat('id-ID', { timeZone: timezone }); }
  catch { return { ok: false, error: 'INVALID_TIMEZONE', message: 'Zona waktu tidak dikenal.' }; }
  if (!Number.isFinite(next.getTime())) return { ok: false, error: 'INVALID_TIME', message: 'Waktu jadwal tidak valid.' };
  if (next.getTime() <= now.getTime() - 60_000) {
    return { ok: false, error: 'TIME_IN_PAST', message: 'Waktu jadwal harus di masa depan.' };
  }
  if (SENSITIVE_RE.test(`${title} ${prompt}`)) {
    return { ok: false, error: 'SENSITIVE_CONTENT', message: 'Tugas terjadwal tidak boleh berisi password, PIN, OTP, NIK, token, atau rahasia lain.' };
  }
  return { ok: true, value: {
    title, prompt, recurrence, timezone,
    nextRunAt: next.toISOString(), enabled: input.enabled !== false,
  } };
}

async function supabaseRest<T>(path: string, init: RequestInit): Promise<T | null> {
  if (!serverConfig.supabaseEnabled) return null;
  try {
    const res = await fetch(`${serverConfig.supabaseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json', ...(init.headers ?? {}),
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text ? JSON.parse(text) as T : [] as T;
  } catch { return null; }
}
type Row = {
  id: string; user_id: string; title: string; prompt: string;
  recurrence: ScheduledRecurrence; timezone: string; next_run_at: string | null;
  enabled: boolean; last_run_at: string | null; last_status: ScheduledRunStatus;
  last_result: string; run_count: number; created_at: string; updated_at: string;
};
const rowToTask = (r: Row): ScheduledTask => ({
  id: r.id, title: r.title, prompt: r.prompt, recurrence: r.recurrence,
  timezone: r.timezone, nextRunAt: r.next_run_at, enabled: r.enabled,
  lastRunAt: r.last_run_at, lastStatus: r.last_status, lastResult: r.last_result,
  runCount: r.run_count, createdAt: r.created_at, updatedAt: r.updated_at,
});
const taskRow = (userId: string, t: ScheduledTask) => ({
  id: t.id, user_id: userId, title: t.title, prompt: t.prompt,
  recurrence: t.recurrence, timezone: t.timezone, next_run_at: t.nextRunAt,
  enabled: t.enabled, last_run_at: t.lastRunAt, last_status: t.lastStatus,
  last_result: t.lastResult, run_count: t.runCount,
  created_at: t.createdAt, updated_at: t.updatedAt,
});

export async function listScheduledTasks(userId: string) {
  const rows = await supabaseRest<Row[]>(
    `scheduled_tasks?user_id=eq.${encodeURIComponent(userId)}&order=next_run_at.asc.nullslast&limit=${MAX_PER_USER}`,
    { method: 'GET' });
  if (rows) return { items: rows.map(rowToTask), storage: 'supabase' as const };
  return { items: [...(memory.get(userId) ?? [])], storage: 'memory' as const };
}
async function save(userId: string, task: ScheduledTask, insert = false) {
  const rows = insert
    ? await supabaseRest<Row[]>('scheduled_tasks', {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: JSON.stringify(taskRow(userId, task)),
      })
    : await supabaseRest<Row[]>(
        `scheduled_tasks?id=eq.${encodeURIComponent(task.id)}&user_id=eq.${encodeURIComponent(userId)}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' },
          body: JSON.stringify(taskRow(userId, task)),
        });
  if (rows?.length) return { task: rowToTask(rows[0]), storage: 'supabase' as const };
  const list = memory.get(userId) ?? [];
  memory.set(userId, insert ? [task, ...list] : list.map((t) => t.id === task.id ? task : t));
  return { task, storage: 'memory' as const };
}
const notFound = (storage: 'supabase' | 'memory'): Result<never> => ({
  ok: false, status: 404, error: 'TASK_NOT_FOUND',
  message: 'Tugas terjadwal tidak ditemukan.', storage,
});

export async function createScheduledTask(userId: string, input: ScheduledTaskInput): Promise<Result<ScheduledTask>> {
  const valid = validateScheduledTask(input);
  if (!valid.ok) return { ...valid, status: 400, storage: 'memory' };
  const current = await listScheduledTasks(userId);
  if (current.items.length >= MAX_PER_USER) {
    return { ok: false, status: 400, error: 'LIMIT_REACHED', message: `Maksimal ${MAX_PER_USER} tugas terjadwal.`, storage: current.storage };
  }
  const now = new Date().toISOString();
  const task: ScheduledTask = {
    id: `scheduled-task-${crypto.randomUUID()}`, ...valid.value,
    lastRunAt: null, lastStatus: 'never', lastResult: '', runCount: 0,
    createdAt: now, updatedAt: now,
  };
  const saved = await save(userId, task, true);
  return { ok: true, value: saved.task, storage: saved.storage };
}

export async function updateScheduledTask(userId: string, id: string, input: ScheduledTaskInput): Promise<Result<ScheduledTask>> {
  const current = await listScheduledTasks(userId);
  const existing = current.items.find((t) => t.id === id);
  if (!existing) return notFound(current.storage);
  // Jeda/lanjut tanpa mengubah jadwal lain tidak perlu validasi waktu lama.
  const onlyEnabled = Object.keys(input).every((k) => k === 'enabled');
  let value: Pick<ScheduledTask, 'title' | 'prompt' | 'recurrence' | 'timezone' | 'nextRunAt' | 'enabled'>;
  if (onlyEnabled) {
    value = { ...existing, enabled: input.enabled !== false };
    if (value.enabled && existing.recurrence !== 'once' && existing.nextRunAt &&
        new Date(existing.nextRunAt).getTime() <= Date.now()) {
      value.nextRunAt = nextOccurrence(existing.nextRunAt, existing.recurrence);
    }
  } else {
    const valid = validateScheduledTask({
      title: input.title ?? existing.title, prompt: input.prompt ?? existing.prompt,
      recurrence: input.recurrence ?? existing.recurrence,
      timezone: input.timezone ?? existing.timezone,
      nextRunAt: input.nextRunAt ?? existing.nextRunAt,
      enabled: input.enabled ?? existing.enabled,
    });
    if (!valid.ok) return { ...valid, status: 400, storage: current.storage };
    value = valid.value;
  }
  const task = { ...existing, ...value, updatedAt: new Date().toISOString() };
  const saved = await save(userId, task);
  return { ok: true, value: saved.task, storage: saved.storage };
}

export async function deleteScheduledTask(userId: string, id: string) {
  const rows = await supabaseRest<Row[]>(
    `scheduled_tasks?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
    { method: 'DELETE', headers: { Prefer: 'return=representation' } });
  if (rows) return { deleted: rows.length > 0, storage: 'supabase' as const };
  const list = memory.get(userId) ?? [];
  const next = list.filter((t) => t.id !== id);
  memory.set(userId, next);
  return { deleted: next.length !== list.length, storage: 'memory' as const };
}

/** Klaim satu tugas jatuh tempo (atau paksa "jalankan sekarang"). Klaim
 *  memajukan jadwal lebih dulu agar dua tab/perangkat tidak menjalankan
 *  kejadian yang sama dua kali. */
export async function claimScheduledTask(
  userId: string, id: string, force = false, now = new Date(),
): Promise<Result<ScheduledTask>> {
  const current = await listScheduledTasks(userId);
  const existing = current.items.find((t) => t.id === id);
  if (!existing) return notFound(current.storage);
  if (!existing.enabled && !force) {
    return { ok: false, status: 409, error: 'TASK_PAUSED', message: 'Tugas sedang dijeda.', storage: current.storage };
  }
  if (existing.lastStatus === 'running') {
    return { ok: false, status: 409, error: 'TASK_RUNNING', message: 'Tugas ini sedang berjalan.', storage: current.storage };
  }
  const due = existing.nextRunAt !== null && new Date(existing.nextRunAt).getTime() <= now.getTime();
  if (!due && !force) {
    return { ok: false, status: 409, error: 'TASK_NOT_DUE', message: 'Tugas belum jatuh tempo.', storage: current.storage };
  }
  const scheduledAt = existing.nextRunAt ?? now.toISOString();
  const task: ScheduledTask = {
    ...existing,
    nextRunAt: existing.recurrence === 'once'
      ? (force && !due ? existing.nextRunAt : null)
      : nextOccurrence(scheduledAt, existing.recurrence, now),
    enabled: existing.recurrence === 'once' && (due || !force) ? false : existing.enabled,
    lastRunAt: now.toISOString(), lastStatus: 'running',
    runCount: existing.runCount + 1, updatedAt: now.toISOString(),
  };
  const saved = await save(userId, task);
  return { ok: true, value: saved.task, storage: saved.storage };
}

export async function completeScheduledTask(
  userId: string, id: string, status: 'completed' | 'failed', result: string,
): Promise<Result<ScheduledTask>> {
  const current = await listScheduledTasks(userId);
  const existing = current.items.find((t) => t.id === id);
  if (!existing) return notFound(current.storage);
  const task: ScheduledTask = {
    ...existing, lastStatus: status,
    lastResult: String(result ?? '').trim().slice(0, 8000),
    updatedAt: new Date().toISOString(),
  };
  const saved = await save(userId, task);
  return { ok: true, value: saved.task, storage: saved.storage };
}
export function _resetScheduledTasksForTest() { memory.clear(); }
