// C2 blueprint coding NawakAi: tool berkas nyata + patch terstruktur.
//
// Model bekerja lewat tool terdaftar di harness (toolRegistry.ts):
// daftar berkas, baca, cari teks, dan terapkan patch. Hasil model
// berbentuk patch JSON terstruktur yang divalidasi skema sebelum
// diterapkan, bukan teks bebas. Revisi kecil hanya mengubah berkas
// terkait dan diff-nya bisa ditinjau (preview) sebelum diterapkan;
// penerapan membuat snapshot C1 sehingga rollback tetap bekerja.
//
// Pagar C2:
// - Hanya pengguna terdaftar pemilik workspace; tamu/hub ditolak.
// - Path di dalam workspace; berkas sensitif (.env, keystore, kunci,
//   kredensial) dan biner ditolak, termasuk saat dibaca/dicari.
// - `find` wajib cocok persis satu kali; create tidak menimpa berkas
//   lama; patch/delete wajib berkasnya ada. Gagal validasi = tidak ada
//   berkas yang berubah (atomik).
// - Perintah hanya dari allowlist dan TIDAK dijalankan di tahap ini:
//   eksekusi nyata adalah C3 di worker terisolasi, bukan Render BFF.
// - Penerapan patch mengonsumsi kuota coding 5 aksi/hari (C1) lewat
//   saveWorkspaceRevision; preview dan tool baca tidak mengonsumsi.
import {
  diffWorkspaceFiles,
  getWorkspace,
  isRegisteredUser,
  sanitizeWorkspaceFiles,
  saveWorkspaceRevision,
  type FileDiff,
  type WorkspaceFile,
} from './studioWorkspace.ts';

export const MAX_PATCH_FILES = 20;
export const MAX_SEARCH_RESULTS = 50;
const ALLOWED_COMMANDS = [
  'npm run build', 'npm run test', 'npm run lint', 'npx tsc --noEmit',
];
const SENSITIVE_BASENAME = /^(\.env(\..*)?|.*\.(jks|keystore|pem|key|p12|pfx)|id_rsa.*|credentials.*|.*secret.*)$/i;
const BINARY_EXT = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|tar|mp3|mp4|wav|woff2?|ttf|otf|exe|dll|so|class|jar|apk|aab)$/i;

export interface PatchFileAction {
  path: string;
  action: 'patch' | 'create' | 'delete';
  find?: string;
  replace?: string;
  content?: string;
  language?: string;
}
export interface StructuredPatch {
  summary: string;
  files: PatchFileAction[];
  commands: string[];
  notes: string;
}
export type PatchResult<T> = { ok: true; value: T } | { ok: false; error: string; status: number; issues?: string[] };
const fail = (error: string, status: number, issues?: string[]): PatchResult<never> =>
  ({ ok: false, error, status, issues });

export function isSensitivePath(path: string): boolean {
  const base = path.split('/').pop() ?? '';
  return SENSITIVE_BASENAME.test(base) || BINARY_EXT.test(base);
}

function validRelativePath(raw: unknown): string | null {
  const path = String(raw ?? '').trim().replace(/\\/g, '/');
  if (!path || path.startsWith('/') || path.includes('\0')) return null;
  if (path.split('/').some((s) => !s || s === '.' || s === '..')) return null;
  return path;
}

/** Validasi skema patch terstruktur; isu tidak menggemakan isi patch. */
export function validateStructuredPatch(input: unknown): PatchResult<StructuredPatch> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('PATCH_INVALID', 400, ['patch harus berupa objek']);
  const p = input as Record<string, unknown>;
  const issues: string[] = [];
  const summary = String(p.summary ?? '').trim().slice(0, 300);
  if (!summary) issues.push('summary wajib diisi');
  if (!Array.isArray(p.files) || p.files.length === 0 || p.files.length > MAX_PATCH_FILES) {
    issues.push(`files wajib 1-${MAX_PATCH_FILES} berkas`);
  }
  const files: PatchFileAction[] = [];
  const seen = new Set<string>();
  for (const raw of Array.isArray(p.files) ? p.files : []) {
    if (!raw || typeof raw !== 'object') { issues.push('entri files harus berupa objek'); continue; }
    const f = raw as Record<string, unknown>;
    const path = validRelativePath(f.path);
    if (!path) { issues.push('path berkas tidak valid'); continue; }
    if (isSensitivePath(path)) { issues.push(`path sensitif/biner ditolak: ${path}`); continue; }
    if (seen.has(path)) { issues.push(`path duplikat: ${path}`); continue; }
    seen.add(path);
    const action = String(f.action ?? '');
    if (action === 'patch') {
      if (typeof f.find !== 'string' || !f.find || typeof f.replace !== 'string') {
        issues.push(`patch ${path} wajib find dan replace`); continue;
      }
      files.push({ path, action, find: f.find, replace: f.replace });
    } else if (action === 'create') {
      if (typeof f.content !== 'string') { issues.push(`create ${path} wajib content`); continue; }
      files.push({ path, action, content: f.content, language: String(f.language ?? '').trim().slice(0, 40) || undefined });
    } else if (action === 'delete') {
      files.push({ path, action });
    } else {
      issues.push(`action tidak dikenal untuk ${path}`);
    }
  }
  const commands: string[] = [];
  if (p.commands !== undefined) {
    if (!Array.isArray(p.commands)) issues.push('commands harus berupa array');
    else for (const c of p.commands) {
      const cmd = String(c ?? '').trim();
      if (!ALLOWED_COMMANDS.includes(cmd) && !cmd.startsWith('./gradlew ')) {
        issues.push('perintah di luar allowlist ditolak');
      } else commands.push(cmd);
    }
  }
  if (issues.length) return fail('PATCH_INVALID', 400, issues);
  return { ok: true, value: { summary, files, commands, notes: String(p.notes ?? '').trim().slice(0, 500) } };
}

/** Terapkan patch ke daftar berkas secara murni; atomik, tanpa efek samping. */
export function applyPatchToFiles(
  before: WorkspaceFile[], patch: StructuredPatch
): PatchResult<{ files: WorkspaceFile[]; diff: FileDiff }> {
  const map = new Map(before.map((f) => [f.path, { ...f }]));
  for (const a of patch.files) {
    const existing = map.get(a.path);
    if (a.action === 'create') {
      if (existing) return fail('PATCH_CONFLICT', 409, [`create menimpa berkas lama: ${a.path}`]);
      map.set(a.path, { path: a.path, language: a.language ?? 'text', content: a.content ?? '' });
    } else if (a.action === 'delete') {
      if (!existing) return fail('PATCH_CONFLICT', 409, [`delete berkas tidak ada: ${a.path}`]);
      map.delete(a.path);
    } else {
      if (!existing) return fail('PATCH_CONFLICT', 409, [`patch berkas tidak ada: ${a.path}`]);
      const occurrences = existing.content.split(a.find!).length - 1;
      if (occurrences !== 1) {
        return fail('PATCH_CONFLICT', 409, [`find harus cocok persis satu kali di ${a.path} (ditemukan ${occurrences})`]);
      }
      existing.content = existing.content.replace(a.find!, a.replace!);
    }
  }
  const files = sanitizeWorkspaceFiles([...map.values()]);
  if (!files) return fail('PATCH_INVALID', 400, ['hasil patch melanggar batas berkas workspace']);
  return { ok: true, value: { files, diff: diffWorkspaceFiles(before, files) } };
}

async function ownedWorkspace(userId: string, id: string) {
  if (!isRegisteredUser(userId)) return null;
  return getWorkspace(userId, id);
}

export async function listWorkspaceFiles(userId: string, id: string) {
  const ws = await ownedWorkspace(userId, id);
  if (!ws) return fail('WORKSPACE_NOT_FOUND', 404);
  return { ok: true as const, value: {
    files: ws.files.filter((f) => !isSensitivePath(f.path))
      .map((f) => ({ path: f.path, language: f.language, bytes: Buffer.byteLength(f.content, 'utf8') })),
  } };
}

export async function readWorkspaceFile(userId: string, id: string, path: string) {
  const ws = await ownedWorkspace(userId, id);
  if (!ws) return fail('WORKSPACE_NOT_FOUND', 404);
  const clean = validRelativePath(path);
  if (!clean || isSensitivePath(clean)) return fail('FILE_NOT_FOUND', 404);
  const file = ws.files.find((f) => f.path === clean);
  if (!file) return fail('FILE_NOT_FOUND', 404);
  return { ok: true as const, value: { file } };
}

export async function searchWorkspaceText(userId: string, id: string, query: string) {
  const ws = await ownedWorkspace(userId, id);
  if (!ws) return fail('WORKSPACE_NOT_FOUND', 404);
  const q = String(query ?? '').trim().slice(0, 200);
  if (q.length < 2) return fail('QUERY_TOO_SHORT', 400);
  const hits: Array<{ path: string; line: number; text: string }> = [];
  for (const f of ws.files) {
    if (isSensitivePath(f.path)) continue;
    f.content.split('\n').forEach((line, i) => {
      if (hits.length < MAX_SEARCH_RESULTS && line.toLowerCase().includes(q.toLowerCase())) {
        hits.push({ path: f.path, line: i + 1, text: line.trim().slice(0, 200) });
      }
    });
  }
  return { ok: true as const, value: { query: q, hits } };
}

/** Pratinjau diff patch tanpa mengubah workspace dan tanpa kuota. */
export async function previewWorkspacePatch(userId: string, id: string, input: unknown) {
  const ws = await ownedWorkspace(userId, id);
  if (!ws) return fail('WORKSPACE_NOT_FOUND', 404);
  const validated = validateStructuredPatch(input);
  if (!validated.ok) return validated;
  const applied = applyPatchToFiles(ws.files, validated.value);
  if (!applied.ok) return applied;
  return { ok: true as const, value: {
    summary: validated.value.summary, diff: applied.value.diff,
    commands: validated.value.commands, notes: validated.value.notes,
    commandsExecuted: false,
  } };
}

/** Terapkan patch: snapshot C1 (rollback) + kuota coding harian. */
export async function applyWorkspacePatch(userId: string, id: string, input: unknown, opts?: { charge?: boolean }) {
  const ws = await ownedWorkspace(userId, id);
  if (!ws) return fail('WORKSPACE_NOT_FOUND', 404);
  const validated = validateStructuredPatch(input);
  if (!validated.ok) return validated;
  const applied = applyPatchToFiles(ws.files, validated.value);
  if (!applied.ok) return applied;
  const saved = await saveWorkspaceRevision({
    userId, id, files: applied.value.files, label: `Patch: ${validated.value.summary}`, charge: opts?.charge,
  });
  if (!saved.ok) return fail(saved.error, saved.status);
  return { ok: true as const, value: {
    workspace: saved.value.workspace, snapshot: saved.value.snapshot,
    diff: saved.value.diff, storage: saved.storage,
    commands: validated.value.commands, commandsExecuted: false,
  } };
}
