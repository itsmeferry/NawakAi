// M1 blueprint memori: skema pelajaran kesalahan NawakAi.
//
// Audit keadaan sebelum M1: memori jangka panjang sudah opt-in
// (memoryStore), konsolidasi episodik 90 hari / semantik+prosedural
// 180 hari, dan koreksi pengguna sudah menjadi kandidat dataset
// (correctionStore). Yang belum ada: catatan terstruktur
// konteks -> letak salah -> seharusnya bagaimana, yang kelak (M3)
// diambil saat menjawab agar kesalahan yang sama tidak diulang.
//
// Pagar M1:
// - Hanya pengguna terautentikasi + consent memori opt-in aktif.
//   Tamu/anon tidak pernah disimpan.
// - Permukaan hub tidak diterima: memori pribadi tidak masuk dan
//   tidak keluar lewat hub aplikasi lain.
// - Teks diredaksi (rahasia/email/telepon/angka panjang) dan dibatasi
//   panjangnya sebelum disimpan.
// - Pelajaran terlihat dan bisa dihapus pemiliknya; hapus tetap bisa
//   saat consent mati, sama seperti memori.
// - Status awal selalu 'pending': pelajaran tidak mengubah prompt,
//   routing, atau jawaban otomatis. Pengaktifan adalah tahap M3/M4
//   dengan tinjauan manusia.
import crypto from 'node:crypto';
import { serverConfig } from './config.ts';
import { isMemoryEnabled } from './memoryStore.ts';
import { redactCandidateText } from './backtestCandidates.ts';

export type LessonSource = 'thumbs_down' | 'user_correction' | 'backtest_failure';
export type LessonStatus = 'pending' | 'active' | 'rejected';
export type LessonSurface = 'ngobrol' | 'studio' | 'voice' | 'backtest';

export interface MemoryLesson {
  id: string;
  source: LessonSource;
  surface: LessonSurface;
  category: string;
  context: string;
  mistake: string;
  shouldBe: string;
  status: LessonStatus;
  occurrences: number;
  firstSeenAt: string;
  lastSeenAt: string;
  expiresAt: string;
}

export interface LessonInput {
  userId?: string | null;
  source: string;
  surface: string;
  category?: string;
  context: string;
  mistake: string;
  shouldBe: string;
}

const SOURCES: LessonSource[] = ['thumbs_down', 'user_correction', 'backtest_failure'];
const SURFACES: LessonSurface[] = ['ngobrol', 'studio', 'voice', 'backtest'];
const MAX_PER_USER = 100;
export const LESSON_RETENTION_DAYS = 180;

const inProcess = new Map<string, MemoryLesson[]>();

export function lessonId(userId: string, source: string, context: string, mistake: string): string {
  const hash = crypto.createHash('sha256')
    .update(`${userId}|${source}|${context.toLowerCase()}|${mistake.toLowerCase()}`)
    .digest('hex').slice(0, 16);
  return `lesson-${hash}`;
}

/** Validasi + redaksi murni; null berarti ditolak pagar M1. */
export function buildLesson(input: LessonInput, now = new Date()): MemoryLesson | null {
  const userId = String(input.userId ?? '').trim();
  if (!userId || userId === 'anon' || userId.startsWith('guest')) return null;
  if (!SOURCES.includes(input.source as LessonSource)) return null;
  // Hub sengaja tidak ada di SURFACES: memori pribadi tidak lewat hub.
  if (!SURFACES.includes(input.surface as LessonSurface)) return null;
  const context = redactCandidateText(input.context, 500);
  const mistake = redactCandidateText(input.mistake, 500);
  const shouldBe = redactCandidateText(input.shouldBe, 500);
  if (!context || !mistake || !shouldBe) return null;
  const category = redactCandidateText(input.category ?? 'jawaban', 60) || 'jawaban';
  const iso = now.toISOString();
  return {
    id: lessonId(userId, input.source, context, mistake),
    source: input.source as LessonSource,
    surface: input.surface as LessonSurface,
    category, context, mistake, shouldBe,
    status: 'pending',
    occurrences: 1,
    firstSeenAt: iso,
    lastSeenAt: iso,
    expiresAt: new Date(now.getTime() + LESSON_RETENTION_DAYS * 86400000).toISOString(),
  };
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

type Row = {
  id: string; user_id: string; source: LessonSource; surface: LessonSurface;
  category: string; context: string; mistake: string; should_be: string;
  status: LessonStatus; occurrences: number;
  first_seen_at: string; last_seen_at: string; expires_at: string;
};
const rowToLesson = (r: Row): MemoryLesson => ({
  id: r.id, source: r.source, surface: r.surface, category: r.category,
  context: r.context, mistake: r.mistake, shouldBe: r.should_be,
  status: r.status, occurrences: r.occurrences ?? 1,
  firstSeenAt: r.first_seen_at, lastSeenAt: r.last_seen_at, expiresAt: r.expires_at,
});

export async function submitLesson(input: LessonInput): Promise<{
  ok: boolean; error?: string; lesson?: MemoryLesson; storage: 'supabase' | 'memory';
}> {
  const lesson = buildLesson(input);
  if (!lesson) return { ok: false, error: 'LESSON_REJECTED', storage: 'memory' };
  const userId = String(input.userId).trim();
  if (!(await isMemoryEnabled(userId))) {
    return { ok: false, error: 'CONSENT_OFF', storage: 'memory' };
  }
  const inserted = await supabaseRest<Row[]>('memory_lessons', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      id: `${userId}:${lesson.id}`, user_id: userId, source: lesson.source,
      surface: lesson.surface, category: lesson.category, context: lesson.context,
      mistake: lesson.mistake, should_be: lesson.shouldBe, status: lesson.status,
      occurrences: lesson.occurrences, first_seen_at: lesson.firstSeenAt,
      last_seen_at: lesson.lastSeenAt, expires_at: lesson.expiresAt,
    }),
  });
  if (inserted?.length) return { ok: true, lesson: rowToLesson(inserted[0]), storage: 'supabase' };
  const list = inProcess.get(userId) ?? [];
  const prev = list.find((l) => l.id === lesson.id);
  if (prev) {
    prev.occurrences += 1;
    prev.lastSeenAt = lesson.lastSeenAt;
    prev.shouldBe = lesson.shouldBe;
    return { ok: true, lesson: prev, storage: 'memory' };
  }
  list.unshift(lesson);
  inProcess.set(userId, list.slice(0, MAX_PER_USER));
  return { ok: true, lesson, storage: 'memory' };
}

export async function listLessons(userId: string): Promise<{ items: MemoryLesson[]; storage: 'supabase' | 'memory' }> {
  if (!(await isMemoryEnabled(userId))) return { items: [], storage: 'memory' };
  const rows = await supabaseRest<Row[]>(
    `memory_lessons?user_id=eq.${encodeURIComponent(userId)}&order=last_seen_at.desc&limit=${MAX_PER_USER}`,
    { method: 'GET' }
  );
  if (rows) return { items: rows.map(rowToLesson), storage: 'supabase' };
  const now = Date.now();
  return {
    items: (inProcess.get(userId) ?? []).filter((l) => Date.parse(l.expiresAt) > now),
    storage: 'memory',
  };
}

export async function deleteLesson(userId: string, id: string): Promise<{ deleted: boolean; storage: 'supabase' | 'memory' }> {
  const rows = await supabaseRest<Row[]>(
    `memory_lessons?id=eq.${encodeURIComponent(`${userId}:${id}`)}&user_id=eq.${encodeURIComponent(userId)}`,
    { method: 'DELETE', headers: { Prefer: 'return=representation' } }
  );
  if (rows) return { deleted: rows.length > 0, storage: 'supabase' };
  const list = inProcess.get(userId) ?? [];
  const next = list.filter((l) => l.id !== id);
  inProcess.set(userId, next);
  return { deleted: next.length !== list.length, storage: 'memory' };
}
