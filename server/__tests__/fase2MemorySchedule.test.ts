import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  addMemory,
  consolidateUserMemories,
  listMemories,
  retrieveOptInMemories,
  setMemoryConsent,
} from '../memoryStore.ts';
import { rankMemories, type RankableMemory } from '../memoryRanking.ts';
import { runMemoryConsolidationSweep } from '../memoryScheduler.ts';

const freshUser = () => `test-fase2-${crypto.randomUUID()}`;

describe('fase 2 scheduled consolidation', () => {
  it('dueOnly runs once per 24h and repeated episodes do not duplicate', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    const now = new Date('2026-12-26T21:00:00Z');
    const episodes = [{ role: 'user', content: 'Ingat bahwa saya alergi udang' }];

    const first = await consolidateUserMemories({ userId, episodes, dueOnly: true, now });
    assert.equal(first.ok, true);
    assert.equal(first.extracted, 1);
    assert.equal(first.lastConsolidatedAt, now.toISOString());

    const second = await consolidateUserMemories({
      userId,
      episodes,
      dueOnly: true,
      now: new Date(now.getTime() + 60_000),
    });
    assert.equal(second.skipped, 'not_due');
    assert.equal(second.extracted, 0);
    assert.equal((await listMemories(userId)).length, 1);

    // Force (endpoint manual lama) tetap jalan, tapi episode sama tidak
    // diinsert ulang sehingga tidak ada duplikat/sourceCount menggelembung.
    const forced = await consolidateUserMemories({ userId, episodes, now });
    assert.equal(forced.ok, true);
    assert.equal(forced.extracted, 0);
    const items = await listMemories(userId);
    assert.equal(items.length, 1);
    assert.equal(items[0].sourceCount ?? 1, 1);
  });

  it('consent off is never consolidated by sweep or dueOnly', async () => {
    const userId = freshUser();
    const out = await consolidateUserMemories({
      userId,
      episodes: [{ role: 'user', content: 'saya suka kopi tubruk' }],
      dueOnly: true,
    });
    assert.equal(out.ok, false);
    assert.equal(out.skipped, 'consent_off');
    assert.deepEqual(await listMemories(userId), []);
  });

  it('sweep consolidates due opt-in users and skips not-due on rerun', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'Pengguna suka kopi tubruk', category: 'preference' });
    const now = new Date('2026-12-27T01:00:00Z');

    const first = await runMemoryConsolidationSweep(now, 500);
    assert.ok(first.scanned >= 1);
    assert.ok(first.consolidated >= 1);

    const second = await runMemoryConsolidationSweep(new Date(now.getTime() + 60_000), 500);
    assert.ok(second.skippedNotDue >= 1);
  });
});

describe('fase 2 retrieval ranking', () => {
  const item = (over: Partial<RankableMemory>): RankableMemory => ({
    id: 'm1',
    content: 'Pengguna suka kopi tubruk tanpa gula',
    category: 'preference',
    kind: 'semantic',
    confidence: 0.8,
    sourceCount: 1,
    createdAt: '2026-12-20T00:00:00Z',
    updatedAt: '2026-12-20T00:00:00Z',
    expiresAt: null,
    ...over,
  });

  it('synonym + intent finds favorite drink, expired never returned', () => {
    const ranked = rankMemories(
      [
        item({ id: 'kopi' }),
        item({
          id: 'expired',
          content: 'Pengguna suka kopi sanger',
          kind: 'episodic',
          expiresAt: '2026-12-01T00:00:00Z',
        }),
        item({ id: 'proyek', content: 'Proyek NawakAi memakai Capacitor', category: 'project' }),
      ],
      'minuman favorit saya apa?',
      3,
      new Date('2026-12-26T00:00:00Z')
    );
    // 'favorit' bersinonim 'suka'; kopi harus terambil, expired tidak.
    assert.ok(ranked.some((r) => r.item.id === 'kopi'));
    assert.ok(!ranked.some((r) => r.item.id === 'expired'));
  });

  it('MMR keeps near-duplicates from filling all slots', () => {
    const ranked = rankMemories(
      [
        item({ id: 'a', content: 'Pengguna suka kopi tubruk tanpa gula pagi hari' }),
        item({ id: 'b', content: 'Pengguna suka kopi tubruk tanpa gula pagi hari sekali' }),
        item({ id: 'c', content: 'Kopi tubruk adalah minuman pagi pengguna di Malang', category: 'fact' }),
      ],
      'kopi tubruk pagi',
      2,
      new Date('2026-12-26T00:00:00Z')
    );
    assert.equal(ranked.length, 2);
    assert.ok(!(ranked[0].item.id === 'a' && ranked[1].item.id === 'b'));
  });

  it('irrelevant query retrieves nothing through the store', async () => {
    const userId = freshUser();
    await setMemoryConsent(userId, true);
    await addMemory({ userId, content: 'Pengguna suka kopi tubruk tanpa gula' });
    assert.deepEqual(await retrieveOptInMemories(userId, 'resep rendang padang'), []);
    const hits = await retrieveOptInMemories(userId, 'kopi favorit saya apa?');
    assert.equal(hits.length, 1);
  });
});
