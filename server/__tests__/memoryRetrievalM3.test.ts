import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { addMemory, buildOptInMemoryBlock, setMemoryConsent } from '../memoryStore.ts';
import {
  rankRelevantLessons,
  retrieveRelevantLessons,
  setLessonStatus,
  submitLesson,
  type MemoryLesson,
} from '../memoryLessons.ts';

const freshUser = () => `test-m3-${crypto.randomUUID()}`;
const lesson = (over: Partial<MemoryLesson>): MemoryLesson => ({
  id: 'lesson-x', source: 'user_correction', surface: 'ngobrol', category: 'jawaban',
  context: 'Ditanya harga emas hari ini',
  mistake: 'Menjawab harga emas dari ingatan tanpa riset web',
  shouldBe: 'Riset web dulu, kutip sumber, sebut tanggal data harga emas',
  status: 'active', occurrences: 1,
  firstSeenAt: '2026-12-30T00:00:00.000Z', lastSeenAt: '2026-12-30T00:00:00.000Z',
  expiresAt: '2027-06-28T00:00:00.000Z',
  ...over,
});

describe('M3 peringkat pelajaran relevan', () => {
  it('hanya active relevan yang lolos; pending, rejected, kedaluwarsa, tak relevan tidak', () => {
    const rows = rankRelevantLessons([
      lesson({ id: 'aktif' }),
      lesson({ id: 'pending', status: 'pending' }),
      lesson({ id: 'rejected', status: 'rejected' }),
      lesson({ id: 'kedaluwarsa', expiresAt: '2026-01-01T00:00:00.000Z' }),
      lesson({
        id: 'lain', context: 'Resep rendang padang', mistake: 'Bumbu kurang lengkap',
        shouldBe: 'Sebut bumbu rendang lengkap',
      }),
    ], 'berapa harga emas hari ini?', 5, 'ngobrol', new Date('2026-12-30T00:00:00Z'));
    assert.deepEqual(rows.map((r) => r.lesson.id), ['aktif']);
  });

  it('topK membatasi dan permukaan sama menaikkan peringkat', () => {
    const rows = rankRelevantLessons([
      lesson({ id: 'voice', surface: 'voice' }),
      lesson({ id: 'ngobrol', surface: 'ngobrol' }),
    ], 'harga emas hari ini', 1, 'ngobrol', new Date('2026-12-30T00:00:00Z'));
    assert.equal(rows.length, 1);
    assert.equal(rows[0].lesson.id, 'ngobrol');
  });
});

describe('M3 blok konteks satu pintu', () => {
  it('pelajaran pending tidak masuk; setelah active dan relevan, masuk bersama memori', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'Saya suka jawaban singkat dengan sumber' });
    const saved = await submitLesson({
      userId, source: 'user_correction', surface: 'ngobrol', category: 'jawaban',
      context: 'Ditanya harga emas hari ini',
      mistake: 'Menjawab harga emas dari ingatan tanpa riset web',
      shouldBe: 'Riset web dulu, kutip sumber, sebut tanggal data harga emas',
    });
    assert.equal(saved.ok, true);

    const pending = await buildOptInMemoryBlock({
      userId, query: 'berapa harga emas hari ini? jawaban singkat', enabled: true, surface: 'ngobrol',
    });
    assert.ok(!pending.block.includes('Pelajaran kesalahan'));
    assert.equal(pending.lessonCount, undefined);

    assert.equal((await setLessonStatus(userId, saved.lesson!.id, 'active')).updated, true);
    const active = await buildOptInMemoryBlock({
      userId, query: 'berapa harga emas hari ini? jawaban singkat', enabled: true, surface: 'ngobrol',
    });
    assert.equal(active.lessonCount, 1);
    assert.match(active.block, /Pelajaran kesalahan terverifikasi/);
    assert.match(active.block, /Riset web dulu/);
    assert.match(active.block, /jawaban singkat dengan sumber/);

    const irrelevant = await buildOptInMemoryBlock({
      userId, query: 'resep rendang padang yang empuk', enabled: true, surface: 'voice',
    });
    assert.ok(!irrelevant.block.includes('Pelajaran kesalahan'));
  });

  it('consent mati dan tamu tidak mengambil pelajaran', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    const saved = await submitLesson({
      userId, source: 'thumbs_down', surface: 'voice', category: 'jawaban',
      context: 'Ditanya jadwal kereta besok',
      mistake: 'Menjawab jadwal kereta dari ingatan',
      shouldBe: 'Riset jadwal kereta terbaru dulu',
    });
    await setLessonStatus(userId, saved.lesson!.id, 'active');
    assert.equal((await retrieveRelevantLessons(userId, 'jadwal kereta besok', { surface: 'voice' })).length, 1);
    await setMemoryConsent(userId, false);
    assert.deepEqual(await retrieveRelevantLessons(userId, 'jadwal kereta besok'), []);
    assert.deepEqual(
      await buildOptInMemoryBlock({ userId: null, query: 'jadwal kereta besok', enabled: true }),
      { block: '', count: 0 }
    );
  });
});
