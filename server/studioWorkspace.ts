// C1 blueprint coding NawakAi: workspace proyek persisten.
//
// Satu workspace per pengguna+proyek: berkas saat ini, snapshot versi,
// diff antarversi, rollback, dan impor proyek lama. Tahap ini TANPA
// eksekusi apa pun: tidak ada build/install/run di Render BFF; sandbox
// nyata adalah tahap C3 di worker terisolasi di luar Render.
//
// Pagar C1:
// - Hanya pengguna terdaftar (route requireNonGuestAuth); tamu tidak bisa.
// - Kuota coding 5 aksi/hari per pengguna terdaftar (buat/impor/revisi).
// - Path berkas divalidasi: tanpa traversal, absolut, atau segmen kosong.
// - Batas jumlah dan ukuran berkas agar workspace tidak membengkak.
// - Persistensi Supabase (migrasi 017); sebelum migrasi dijalankan,
//   penyimpanan in-process dilaporkan jujur sebagai storage='memory'.
import crypto from 'node:crypto';
import { serverConfig } from './config.ts';

export interface WorkspaceFile { path: string; language: string; content: string }
export interface StudioWorkspace {
  id: string; userId: string; name: string; template: string;
  files: WorkspaceFile[]; createdAt: string; updatedAt: string;
}
export interface WorkspaceSnapshot {
  id: string; workspaceId: string; label: string; files: WorkspaceFile[];
  createdAt: string;
}
export interface FileDiff { added: string[]; removed: string[]; changed: string[] }

export const CODING_DAILY_QUOTA = 5;
export const MAX_WORKSPACE_FILES = 100;
export const MAX_FILE_BYTES = 256 * 1024;
export const MAX_WORKSPACE_BYTES = 2 * 1024 * 1024;
const TEMPLATES = ['web', 'android-capacitor', 'import', 'blank'];

const workspaces = new Map<string, StudioWorkspace>();
const snapshots = new Map<string, WorkspaceSnapshot[]>();
const codingUsage = new Map<string, number>(); // `${userId}:${utcDay}` -> aksi

export function resetStudioWorkspaceForTest(): void {
  workspaces.clear(); snapshots.clear(); codingUsage.clear();
}

export function isRegisteredUser(userId?: string | null): boolean {
  const id = String(userId ?? '').trim();
  return Boolean(id) && id !== 'anon' && id !== 'anon-preview' && !id.startsWith('guest');
}

/** Validasi + normalisasi berkas; null berarti ditolak pagar C1. */
export function sanitizeWorkspaceFiles(input: unknown): WorkspaceFile[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_WORKSPACE_FILES) return null;
  const seen = new Set<string>();
  let total = 0;
  const out: WorkspaceFile[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') return null;
    const f = raw as { path?: unknown; language?: unknown; content?: unknown };
    const path = String(f.path ?? '').trim().replace(/\\/g, '/');
    if (!path || path.startsWith('/') || path.includes('\0')) return null;
    const segments = path.split('/');
    if (segments.some((s) => !s || s === '.' || s === '..')) return null;
    if (seen.has(path)) return null;
    seen.add(path);
    const content = typeof f.content === 'string' ? f.content : null;
    if (content === null) return null;
    const bytes = Buffer.byteLength(content, 'utf8');
    if (bytes > MAX_FILE_BYTES) return null;
    total += bytes;
    if (total > MAX_WORKSPACE_BYTES) return null;
    out.push({ path, language: String(f.language ?? '').trim().slice(0, 40) || 'text', content });
  }
  return out;
}

export function diffWorkspaceFiles(before: WorkspaceFile[], after: WorkspaceFile[]): FileDiff {
  const b = new Map(before.map((f) => [f.path, f.content]));
  const a = new Map(after.map((f) => [f.path, f.content]));
  return {
    added: [...a.keys()].filter((p) => !b.has(p)),
    removed: [...b.keys()].filter((p) => !a.has(p)),
    changed: [...a.keys()].filter((p) => b.has(p) && b.get(p) !== a.get(p)),
  };
}

const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

/** Kuota coding harian; konsumsi hanya bila masih ada jatah. */
export function consumeCodingQuota(userId: string, now = new Date()): { allowed: boolean; used: number; limit: number } {
  if (!isRegisteredUser(userId)) return { allowed: false, used: 0, limit: CODING_DAILY_QUOTA };
  const key = `${userId}:${utcDay(now)}`;
  const used = codingUsage.get(key) ?? 0;
  if (used >= CODING_DAILY_QUOTA) return { allowed: false, used, limit: CODING_DAILY_QUOTA };
  codingUsage.set(key, used + 1);
  return { allowed: true, used: used + 1, limit: CODING_DAILY_QUOTA };
}
export function codingQuotaStatus(userId: string, now = new Date()) {
  return { used: codingUsage.get(`${userId}:${utcDay(now)}`) ?? 0, limit: CODING_DAILY_QUOTA, resetAt: `${utcDay(new Date(now.getTime() + 86400000))}T00:00:00.000Z` };
}

async function supabaseRest<T>(path: string, init: RequestInit): Promise<T | null> {
  if (!serverConfig.supabaseEnabled) return null;
  try {
    const res = await fetch(`${serverConfig.supabaseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text ? (JSON.parse(text) as T) : ([] as T);
  } catch { return null; }
}

type WsRow = { id: string; user_id: string; name: string; template: string; current_files: WorkspaceFile[]; created_at: string; updated_at: string };
type SnapRow = { id: string; workspace_id: string; label: string; files: WorkspaceFile[]; created_at: string };
const rowToWs = (r: WsRow): StudioWorkspace => ({
  id: r.id, userId: r.user_id, name: r.name, template: r.template,
  files: Array.isArray(r.current_files) ? r.current_files : [],
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const rowToSnap = (r: SnapRow): WorkspaceSnapshot => ({
  id: r.id, workspaceId: r.workspace_id, label: r.label,
  files: Array.isArray(r.files) ? r.files : [], createdAt: r.created_at,
});

async function persistWorkspace(ws: StudioWorkspace): Promise<boolean> {
  const rows = await supabaseRest<WsRow[]>('studio_workspaces', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      id: ws.id, user_id: ws.userId, name: ws.name, template: ws.template,
      current_files: ws.files, created_at: ws.createdAt, updated_at: ws.updatedAt,
    }),
  });
  if (!rows?.length) return false;
  // Cermin berkas saat ini ke studio_files (hapus lalu tulis ulang).
  await supabaseRest(`studio_files?workspace_id=eq.${encodeURIComponent(ws.id)}`, { method: 'DELETE' });
  if (ws.files.length) {
    await supabaseRest('studio_files', {
      method: 'POST',
      body: JSON.stringify(ws.files.map((f) => ({
        workspace_id: ws.id, user_id: ws.userId, path: f.path,
        language: f.language, content: f.content, updated_at: ws.updatedAt,
      }))),
    });
  }
  return true;
}
async function persistSnapshot(userId: string, snap: WorkspaceSnapshot): Promise<boolean> {
  const rows = await supabaseRest<SnapRow[]>('studio_snapshots', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      id: snap.id, workspace_id: snap.workspaceId, user_id: userId,
      label: snap.label, files: snap.files, created_at: snap.createdAt,
    }),
  });
  return Boolean(rows?.length);
}

export type WorkspaceResult<T> = { ok: true; storage: 'supabase' | 'memory'; value: T }
  | { ok: false; error: string; status: number };

const fail = (error: string, status: number): WorkspaceResult<never> => ({ ok: false, error, status });

function newSnapshot(ws: StudioWorkspace, label: string): WorkspaceSnapshot {
  const snap: WorkspaceSnapshot = {
    id: `snap-${crypto.randomUUID()}`, workspaceId: ws.id,
    label: label.trim().slice(0, 120) || 'Snapshot',
    files: ws.files.map((f) => ({ ...f })), createdAt: new Date().toISOString(),
  };
  const list = snapshots.get(ws.id) ?? [];
  list.unshift(snap);
  snapshots.set(ws.id, list.slice(0, 50));
  return snap;
}

export async function createWorkspace(input: {
  userId: string; name: string; template?: string; files: unknown; imported?: boolean;
  charge?: boolean;
}): Promise<WorkspaceResult<{ workspace: StudioWorkspace; snapshot: WorkspaceSnapshot; quota: ReturnType<typeof codingQuotaStatus> }>> {
  if (!isRegisteredUser(input.userId)) return fail('REGISTERED_ONLY', 403);
  const files = sanitizeWorkspaceFiles(input.files);
  if (!files) return fail('INVALID_FILES', 400);
  if (input.charge !== false) {
    const quota = consumeCodingQuota(input.userId);
    if (!quota.allowed) return fail('CODING_QUOTA_EXCEEDED', 429);
  }
  const now = new Date().toISOString();
  const ws: StudioWorkspace = {
    id: `ws-${crypto.randomUUID()}`, userId: input.userId,
    name: String(input.name ?? '').trim().slice(0, 120) || 'Proyek NawakStudio',
    template: input.imported ? 'import' : (TEMPLATES.includes(input.template ?? '') ? input.template! : 'web'),
    files, createdAt: now, updatedAt: now,
  };
  workspaces.set(ws.id, ws);
  const snapshot = newSnapshot(ws, input.imported ? 'Impor proyek lama' : 'Versi awal');
  const persisted = await persistWorkspace(ws);
  if (persisted) await persistSnapshot(ws.userId, snapshot);
  return { ok: true, storage: persisted ? 'supabase' : 'memory', value: { workspace: ws, snapshot, quota: codingQuotaStatus(ws.userId) } };
}

export async function listWorkspaces(userId: string): Promise<{ items: StudioWorkspace[]; storage: 'supabase' | 'memory' }> {
  const rows = await supabaseRest<WsRow[]>(
    `studio_workspaces?user_id=eq.${encodeURIComponent(userId)}&order=updated_at.desc&limit=100`,
    { method: 'GET' }
  );
  if (rows) {
    for (const r of rows) workspaces.set(r.id, rowToWs(r));
    return { items: rows.map(rowToWs), storage: 'supabase' };
  }
  return {
    items: [...workspaces.values()].filter((w) => w.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    storage: 'memory',
  };
}

export async function getWorkspace(userId: string, id: string): Promise<StudioWorkspace | null> {
  const rows = await supabaseRest<WsRow[]>(
    `studio_workspaces?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
    { method: 'GET' }
  );
  if (rows?.length) { const ws = rowToWs(rows[0]); workspaces.set(ws.id, ws); return ws; }
  const ws = workspaces.get(id);
  return ws && ws.userId === userId ? ws : null;
}

export async function saveWorkspaceRevision(input: {
  userId: string; id: string; files: unknown; label?: string; charge?: boolean;
}): Promise<WorkspaceResult<{ workspace: StudioWorkspace; snapshot: WorkspaceSnapshot; diff: FileDiff }>> {
  const ws = await getWorkspace(input.userId, input.id);
  if (!ws) return fail('WORKSPACE_NOT_FOUND', 404);
  const files = sanitizeWorkspaceFiles(input.files);
  if (!files) return fail('INVALID_FILES', 400);
  if (input.charge !== false) {
    const quota = consumeCodingQuota(input.userId);
    if (!quota.allowed) return fail('CODING_QUOTA_EXCEEDED', 429);
  }
  const diff = diffWorkspaceFiles(ws.files, files);
  ws.files = files;
  ws.updatedAt = new Date().toISOString();
  workspaces.set(ws.id, ws);
  const snapshot = newSnapshot(ws, input.label ?? 'Revisi');
  const persisted = await persistWorkspace(ws);
  if (persisted) await persistSnapshot(ws.userId, snapshot);
  return { ok: true, storage: persisted ? 'supabase' : 'memory', value: { workspace: ws, snapshot, diff } };
}

export async function listWorkspaceSnapshots(userId: string, id: string): Promise<WorkspaceSnapshot[] | null> {
  const ws = await getWorkspace(userId, id);
  if (!ws) return null;
  const rows = await supabaseRest<SnapRow[]>(
    `studio_snapshots?workspace_id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=50`,
    { method: 'GET' }
  );
  if (rows) return rows.map(rowToSnap);
  return snapshots.get(id) ?? [];
}

export async function rollbackWorkspace(input: {
  userId: string; id: string; snapshotId: string;
}): Promise<WorkspaceResult<{ workspace: StudioWorkspace; snapshot: WorkspaceSnapshot }>> {
  const ws = await getWorkspace(input.userId, input.id);
  if (!ws) return fail('WORKSPACE_NOT_FOUND', 404);
  const list = await listWorkspaceSnapshots(input.userId, input.id);
  const target = (list ?? []).find((s) => s.id === input.snapshotId);
  if (!target) return fail('SNAPSHOT_NOT_FOUND', 404);
  ws.files = target.files.map((f) => ({ ...f }));
  ws.updatedAt = new Date().toISOString();
  workspaces.set(ws.id, ws);
  const snapshot = newSnapshot(ws, `Rollback ke ${target.label}`);
  const persisted = await persistWorkspace(ws);
  if (persisted) await persistSnapshot(ws.userId, snapshot);
  return { ok: true, storage: persisted ? 'supabase' : 'memory', value: { workspace: ws, snapshot } };
}

export async function deleteWorkspace(userId: string, id: string): Promise<boolean> {
  const ws = await getWorkspace(userId, id);
  if (!ws) return false;
  await supabaseRest(
    `studio_workspaces?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
    { method: 'DELETE' }
  );
  workspaces.delete(id);
  snapshots.delete(id);
  return true;
}
