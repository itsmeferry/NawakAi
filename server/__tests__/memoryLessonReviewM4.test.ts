import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { setMemoryConsent } from '../memoryStore.ts';
import { listLessons, submitLesson, type MemoryLesson } from '../memoryLessons.ts';
import {
  goldenProposalFromLesson,
  lessonDraftFromCandidate,
  reviewLesson,
  summarizeDailyLearning,
} from '../memoryLessonReview.ts';
import { candidateFromFailure } from '../backtestCandidates.ts';
import { buildLessonDraftSection } from '../scripts/runBacktest.ts';

const freshUser = () => `test-m4-${crypto.randomUUID()}`;
const lesson = (over: Partial<MemoryLesson>): MemoryLesson => ({
  id: 'lesson-abc123',
  source: 'backtest_failure',
  surface: 'backtest',
  category: 'jawaban',
  context: 'Ditanya harga emas hari ini',
  mistake: 'Menjawab harga emas dari ingatan tanpa riset web',
  shouldBe: 'Riset web dulu, kutip sumber, sebut tanggal data harga emas',
  status: 'pending',
  occurrences: 1,
  firstSeenAt: '2026-12-30T00:00:00.000Z',
  lastSeenAt: '2026-12-30T00:00:00.000Z',
  expiresAt: '2027-06-28T00:00:00.000Z',
  ...over,
});
const NOW = new Date('2026-12-30T00:00:00Z');

describe('M4 draf pelajaran dari kandidat backtest', () => {
  it('kegagalan backtest menjadi draf pending teredaksi, bukan perubahan otomatis', () => {
    const candidate = candidateFromFailure({
      source: 'live_failure',
      category: 'jawaban',
      prompt: 'berapa harga emas hari ini? email saya ferry@example.com',
      expected: 'Riset web dulu lalu kutip sumber',
      actual: 'Harga emas sekitar sekian dari ingatan',
      reasons: ['Tanpa sumber'],
    });
    const draft = lessonDraftFromCandidate(candidate);
    assert.equal(draft.source, 'backtest_failure');
    assert.equal(draft.surface, 'backtest');
    assert.ok(!draft.context.includes('ferry@example.com'));
    assert.ok(draft.mistake.includes('Tanpa sumber'));
    assert.equal(draft.shouldBe, 'Riset web dulu lalu kutip sumber');
  });

  it('bagian laporan menyebut pending tidak mengubah jawaban dan hari bersih tanpa usulan', () => {
    const section = buildLessonDraftSection([]);
    assert.ok(section.includes('Draf Pelajaran Pending:** **0**'));
    assert.ok(section.includes('tidak ada usulan hari ini'));
    assert.ok(section.includes('tidak mengubah jawaban'));
    assert.ok(section.includes('ACC Ferry'));
  });
});

describe('M4 ringkasan lingkaran belajar harian', () => {
  it('tanpa pola berulang tidak ada usulan; pola berulang menghasilkan usulan', () => {
    const clean = summarizeDailyLearning([lesson({})], [], NOW);
    assert.equal(clean.pending, 1);
    assert.deepEqual(clean.proposals, []);
    assert.ok(clean.note.includes('tidak ada usulan'));

    const repeated = summarizeDailyLearning(
      [lesson({ id: 'lesson-a', occurrences: 2 }), lesson({ id: 'lesson-b' })],
      [],
      NOW
    );
    assert.equal(repeated.repeatedPatterns.length, 1);
    assert.equal(repeated.proposals.length, 1);
    assert.ok(repeated.proposals[0].includes('jawaban'));
    assert.ok(repeated.note.includes('ACC Ferry'));
  });

  it('usulan golden hanya dari pelajaran active, pending tidak', () => {
    assert.equal(goldenProposalFromLesson(lesson({ status: 'pending' }), NOW), null);
    assert.equal(goldenProposalFromLesson(lesson({ status: 'rejected' }), NOW), null);
    const proposal = goldenProposalFromLesson(lesson({ status: 'active' }), NOW);
    assert.ok(proposal);
    assert.equal(proposal.prompt, 'Ditanya harga emas hari ini');
    assert.ok(proposal.note.includes('PR yang di-ACC Ferry'));
  });
});

describe('M4 tinjauan manusia bergerbang ACC', () => {
  it('tanpa konfirmasi ACC status tidak berubah; dengan ACC pelajaran aktif', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    const saved = await submitLesson({
      userId,
      source: 'backtest_failure',
      surface: 'backtest',
      category: 'jawaban',
      context: 'Ditanya harga emas hari ini',
      mistake: 'Menjawab harga emas dari ingatan tanpa riset web',
      shouldBe: 'Riset web dulu, kutip sumber, sebut tanggal data harga emas',
    });
    assert.equal(saved.ok, true);
    const id = saved.lesson!.id;

    const noConfirm = await reviewLesson({ userId, id, decision: 'active' });
    assert.equal(noConfirm.ok, false);
    assert.equal(noConfirm.error, 'CONFIRM_REQUIRED');
    let items = (await listLessons(userId)).items;
    assert.equal(items.find((l) => l.id === id)?.status, 'pending');

    const guest = await reviewLesson({ userId: 'guest-1', id, decision: 'active', confirm: 'ACC' });
    assert.equal(guest.ok, false);

    const approved = await reviewLesson({ userId, id, decision: 'active', confirm: 'ACC' });
    assert.equal(approved.ok, true);
    items = (await listLessons(userId)).items;
    assert.equal(items.find((l) => l.id === id)?.status, 'active');
  });
});
