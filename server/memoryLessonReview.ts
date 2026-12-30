// M4 blueprint memori: hubungkan pelajaran kesalahan ke lingkaran
// belajar harian dan golden tasks.
//
// Alurnya tetap manusia yang memutuskan, bukan mesin yang mengubah
// dirinya sendiri:
// - Kegagalan backtest dan koreksi pengguna menjadi DRAF pelajaran
//   berstatus pending (lessonDraftFromCandidate). Draf pending tidak
//   mengubah jawaban, prompt, atau routing apa pun.
// - Ringkasan harian (summarizeDailyLearning) hanya mengusulkan
//   perbaikan bila ada pola jelas dan berulang; hari bersih berarti
//   tidak ada usulan, tidak mengarang perbaikan.
// - Pengaktifan pelajaran hanya lewat tinjauan manusia pemilik data
//   dengan konfirmasi eksplisit 'ACC' (reviewLesson). Tanpa itu,
//   status tidak berubah.
// - Pelajaran yang sudah active boleh diusulkan menjadi kasus golden
//   (goldenProposalFromLesson), tetapi masuk dataset golden hanya
//   lewat PR yang di-ACC Ferry; tidak pernah otomatis.
//
// Pagar yang sama dengan M1-M3: opt-in, tamu tidak disimpan, hub
// tidak menerima memori pribadi, teks diredaksi sebelum disimpan.
import { redactCandidateText, type DatasetCandidate } from './backtestCandidates.ts';
import {
  setLessonStatus,
  type LessonInput,
  type MemoryLesson,
} from './memoryLessons.ts';

export type LessonDraft = Omit<LessonInput, 'userId'>;

/**
 * Ubah kandidat dataset (kegagalan golden/live backtest atau koreksi
 * pengguna) menjadi draf pelajaran konteks -> letak salah ->
 * seharusnya bagaimana. Draf ini masih harus diserahkan lewat
 * submitLesson oleh pengguna terautentikasi dengan consent aktif,
 * dan status awalnya selalu pending.
 */
export function lessonDraftFromCandidate(candidate: DatasetCandidate): LessonDraft {
  const mistakeParts = [candidate.actual, ...candidate.reasons].filter(Boolean);
  const expected = candidate.expected?.trim();
  const shouldBe =
    expected && !expected.startsWith('(user menandai')
      ? expected
      : candidate.suggestedAction;
  return {
    source: candidate.source === 'user_correction' ? 'user_correction' : 'backtest_failure',
    surface: 'backtest',
    category: redactCandidateText(candidate.category || 'jawaban', 60) || 'jawaban',
    context: redactCandidateText(candidate.prompt, 500),
    mistake: redactCandidateText(mistakeParts.join(' — '), 500),
    shouldBe: redactCandidateText(shouldBe, 500),
  };
}

export interface GoldenProposal {
  id: string;
  category: 'routing' | 'skill_mention' | 'voice_task' | 'jawaban';
  prompt: string;
  expectedNote: string;
  note: string;
}

function goldenCategory(category: string): GoldenProposal['category'] {
  const c = category.toLowerCase();
  if (c.includes('skill')) return 'skill_mention';
  if (c.includes('voice')) return 'voice_task';
  if (c.includes('routing')) return 'routing';
  return 'jawaban';
}

/**
 * Usulan kasus golden hanya dari pelajaran active yang belum
 * kedaluwarsa. Pending/rejected tidak pernah menjadi usulan golden,
 * dan usulan pun tidak masuk dataset tanpa PR yang di-ACC Ferry.
 */
export function goldenProposalFromLesson(
  lesson: MemoryLesson,
  now = new Date()
): GoldenProposal | null {
  if (lesson.status !== 'active') return null;
  if (Date.parse(lesson.expiresAt) <= now.getTime()) return null;
  return {
    id: `g-lesson-${lesson.id.replace(/^lesson-/, '')}`,
    category: goldenCategory(lesson.category),
    prompt: lesson.context,
    expectedNote: lesson.shouldBe,
    note: 'Usulan kasus golden dari pelajaran aktif; masuk dataset hanya lewat PR yang di-ACC Ferry.',
  };
}

export interface RepeatedPattern {
  category: string;
  lessons: number;
  occurrences: number;
}

export interface DailyLearningSummary {
  pending: number;
  active: number;
  rejected: number;
  repeatedPatterns: RepeatedPattern[];
  proposals: string[];
  goldenProposals: GoldenProposal[];
  note: string;
}

/**
 * Ringkasan lingkaran belajar harian (murni, tanpa I/O). Usulan
 * perbaikan hanya muncul untuk pola berulang: kategori yang sama
 * muncul pada minimal 2 pelajaran/kandidat pending, atau satu
 * pelajaran/kandidat yang sudah terjadi minimal 2 kali. Selain itu
 * proposals kosong dan note menyatakan tidak ada usulan hari ini.
 */
export function summarizeDailyLearning(
  lessons: MemoryLesson[],
  candidates: DatasetCandidate[] = [],
  now = new Date()
): DailyLearningSummary {
  const live = lessons.filter((l) => Date.parse(l.expiresAt) > now.getTime());
  const byCategory = new Map<string, RepeatedPattern>();
  const bump = (category: string, occurrences: number) => {
    const key = category || 'jawaban';
    const row = byCategory.get(key) ?? { category: key, lessons: 0, occurrences: 0 };
    row.lessons += 1;
    row.occurrences += Math.max(1, occurrences);
    byCategory.set(key, row);
  };
  for (const lesson of live) {
    if (lesson.status !== 'rejected') bump(lesson.category, lesson.occurrences);
  }
  for (const candidate of candidates) {
    if (candidate.status === 'pending') bump(candidate.category, candidate.occurrences);
  }
  const repeatedPatterns = [...byCategory.values()]
    .filter((row) => row.lessons >= 2 || row.occurrences >= 2)
    .sort((a, b) => b.occurrences - a.occurrences || a.category.localeCompare(b.category));
  const proposals = repeatedPatterns.map(
    (row) =>
      `Pola berulang kategori "${row.category}" (${row.lessons} catatan, ${row.occurrences}x kejadian): ` +
      'tinjau pelajaran pending kategori ini, aktifkan yang valid lewat ACC, dan usulkan kasus golden-nya lewat PR.'
  );
  return {
    pending: live.filter((l) => l.status === 'pending').length,
    active: live.filter((l) => l.status === 'active').length,
    rejected: live.filter((l) => l.status === 'rejected').length,
    repeatedPatterns,
    proposals,
    goldenProposals: live
      .map((lesson) => goldenProposalFromLesson(lesson, now))
      .filter((row): row is GoldenProposal => row !== null),
    note:
      proposals.length > 0
        ? 'Usulan di atas menunggu ACC Ferry; tidak ada perubahan otomatis.'
        : 'Tidak ada pola berulang yang jelas; tidak ada usulan perbaikan hari ini.',
  };
}

/**
 * Tinjauan manusia atas satu pelajaran milik sendiri. Pengaktifan
 * (pending -> active) dan penolakan hanya berjalan dengan
 * konfirmasi eksplisit 'ACC' dari pemilik data yang terautentikasi;
 * tanpa itu status tidak berubah dan pelajaran pending tetap tidak
 * memengaruhi jawaban apa pun.
 */
export async function reviewLesson(input: {
  userId?: string | null;
  id: string;
  decision: string;
  confirm?: string;
}): Promise<{ ok: boolean; error?: string; storage?: 'supabase' | 'memory' }> {
  const userId = String(input.userId ?? '').trim();
  if (!userId || userId === 'anon' || userId.startsWith('guest')) {
    return { ok: false, error: 'GUEST_NOT_ALLOWED' };
  }
  if (input.decision !== 'active' && input.decision !== 'rejected') {
    return { ok: false, error: 'INVALID_DECISION' };
  }
  if (input.confirm !== 'ACC') {
    return { ok: false, error: 'CONFIRM_REQUIRED' };
  }
  const out = await setLessonStatus(userId, input.id, input.decision);
  if (!out.updated) return { ok: false, error: 'LESSON_NOT_FOUND', storage: out.storage };
  return { ok: true, storage: out.storage };
}
