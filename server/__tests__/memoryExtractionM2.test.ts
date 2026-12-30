import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { extractMemoryCandidates } from '../memoryConsolidation.ts';
import {
  consolidateUserMemories,
  listMemories,
  setMemoryConsent,
} from '../memoryStore.ts';

const freshUser = () => `test-m2-${crypto.randomUUID()}`;

describe('M2 ekstraksi otomatis memori pengguna', () => {
  it('mengenal panggilan, pekerjaan, domisili, proyek, dan gaya bahasa', () => {
    const cands = extractMemoryCandidates([
      { role: 'user', content: 'Panggil aku Ferry saja ya' },
      { role: 'user', content: 'Saya bekerja sebagai pengembang aplikasi Android' },
      { role: 'user', content: 'Saya tinggal di Malang' },
      { role: 'user', content: 'Saya sedang membangun aplikasi komunitas RT' },
      { role: 'user', content: 'Tolong jawab singkat saja' },
      { role: 'assistant', content: 'Saya tinggal di Jakarta' },
      { role: 'user', content: 'halo, apa kabar hari ini' },
    ]);
    const contents = cands.map((c) => c.content);
    assert.ok(contents.some((c) => c.startsWith('Panggilan pengguna: Ferry')));
    assert.ok(contents.some((c) => c.startsWith('Pekerjaan pengguna: pengembang')));
    assert.ok(contents.some((c) => c === 'Domisili pengguna: Malang'));
    assert.ok(contents.some((c) => c.startsWith('Proyek pengguna: aplikasi komunitas')));
    assert.ok(contents.some((c) => c === 'Gaya bahasa pengguna: jawab singkat'));
    assert.ok(!contents.some((c) => c.includes('Jakarta')), 'pesan asisten tidak diekstrak');
  });

  it('data sensitif tidak pernah diekstrak', () => {
    const cands = extractMemoryCandidates([
      { role: 'user', content: 'Ingat bahwa password saya rahasia123' },
      { role: 'user', content: 'saya suka kopi, pin saya 123456' },
    ]);
    assert.equal(cands.length, 0);
  });

  it('koreksi pengguna menang atas ingatan lama slot yang sama', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    const first = await consolidateUserMemories({
      userId,
      episodes: [{ role: 'user', content: 'Saya tinggal di Surabaya' }],
    });
    assert.equal(first.extracted, 1);
    const second = await consolidateUserMemories({
      userId,
      episodes: [{ role: 'user', content: 'Koreksi: saya tinggal di Malang' }],
    });
    assert.equal(second.superseded, 1);
    const items = await listMemories(userId);
    assert.ok(items.some((i) => i.content === 'Domisili pengguna: Malang'));
    assert.ok(!items.some((i) => i.content.includes('Surabaya')));
  });

  it('consent mati: tidak ada ekstraksi dan tidak ada yang disimpan', async () => {
    const userId = freshUser();
    const out = await consolidateUserMemories({
      userId,
      episodes: [{ role: 'user', content: 'Panggil aku Ferry, saya tinggal di Malang' }],
    });
    assert.equal(out.ok, false);
    assert.equal(out.skipped, 'consent_off');
    assert.deepEqual(await listMemories(userId), []);
  });
});
