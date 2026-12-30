import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { setMemoryConsent } from '../memoryStore.ts';
import { buildLesson, deleteLesson, listLessons, submitLesson } from '../memoryLessons.ts';

const freshUser = () => `test-lesson-${crypto.randomUUID()}`;
const input = (userId: string) => ({
  userId, source: 'user_correction', surface: 'ngobrol', category: 'jawaban',
  context: 'Ditanya harga emas hari ini',
  mistake: 'Menjawab dari ingatan tanpa riset web',
  shouldBe: 'Riset web dulu, kutip sumber, sebut tanggal data',
});

describe('M1 pelajaran kesalahan', () => {
  it('pagar: tamu, hub, sumber asing, dan isi kosong ditolak', () => {
    assert.equal(buildLesson({ ...input(''), }), null);
    assert.equal(buildLesson({ ...input('guest-1') }), null);
    assert.equal(buildLesson({ ...input(freshUser()), surface: 'hub' }), null);
    assert.equal(buildLesson({ ...input(freshUser()), source: 'hub' }), null);
    assert.equal(buildLesson({ ...input(freshUser()), mistake: '  ' }), null);
  });

  it('redaksi rahasia/PII dan status awal pending, retensi 180 hari', () => {
    const lesson = buildLesson({
      ...input(freshUser()),
      context: 'Email saya ferry@example.com dan nomor 081234567890',
    }, new Date('2026-12-30T00:00:00Z'));
    assert.ok(lesson);
    assert.ok(!lesson.context.includes('ferry@example.com'));
    assert.ok(!lesson.context.includes('081234567890'));
    assert.equal(lesson.status, 'pending');
    assert.equal(lesson.expiresAt, '2027-06-28T00:00:00.000Z');
  });

  it('consent mati menolak simpan dan daftar; opt-in bisa simpan, lihat, hapus', async () => {
    const userId = freshUser();
    assert.equal((await submitLesson(input(userId))).ok, false);
    assert.deepEqual((await listLessons(userId)).items, []);
    await setMemoryConsent(userId, true);
    const saved = await submitLesson(input(userId));
    assert.equal(saved.ok, true);
    const again = await submitLesson(input(userId));
    assert.equal(again.lesson?.occurrences, 2);
    assert.equal((await listLessons(userId)).items.length, 1);
    await setMemoryConsent(userId, false);
    assert.deepEqual((await listLessons(userId)).items, []);
    assert.equal((await deleteLesson(userId, saved.lesson!.id)).deleted, true);
  });
});
