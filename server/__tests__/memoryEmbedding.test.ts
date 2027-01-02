import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearMemoryEmbeddingCacheForTest,
  cosineSimilarity,
  semanticMemoryScores,
  memoryEmbeddingStatus,
  isSensitiveMemoryText,
} from '../memoryEmbedding.ts';
import { rankMemories, type RankableMemory } from '../memoryRanking.ts';

const ENV_KEYS = [
  'MEMORY_EMBEDDING_ENABLED',
  'MEMORY_EMBEDDING_MODEL',
  'MEMORY_EMBEDDING_TIMEOUT_MS',
  'OPENAI_API_KEY',
  'GEMINI_API_KEY',
] as const;
const saved = new Map<string, string | undefined>();

beforeEach(() => {
  for (const key of ENV_KEYS) {
    saved.set(key, process.env[key]);
    delete process.env[key];
  }
  clearMemoryEmbeddingCacheForTest();
});
afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = saved.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

const item = (over: Partial<RankableMemory>): RankableMemory => ({
  id: 'm1',
  content: 'Rumah pengguna berada di kota apel',
  category: 'fact',
  kind: 'semantic',
  confidence: 0.9,
  sourceCount: 1,
  createdAt: '2026-12-20T00:00:00Z',
  updatedAt: '2026-12-20T00:00:00Z',
  expiresAt: null,
  ...over,
});

describe('memory embedding hybrid', () => {
  it('disabled by default: no provider call, lexical fallback', async () => {
    let called = false;
    const scores = await semanticMemoryScores('domisili', [{ content: 'tinggal di Malang' }], async () => {
      called = true;
      throw new Error('tidak boleh dipanggil');
    });
    assert.equal(scores, null);
    assert.equal(called, false);
  });

  it('enabled without provider key returns null', async () => {
    process.env.MEMORY_EMBEDDING_ENABLED = 'true';
    assert.equal(await semanticMemoryScores('domisili', [{ content: 'x' }]), null);
  });

  it('provider failure returns null instead of throwing', async () => {
    process.env.MEMORY_EMBEDDING_ENABLED = 'true';
    process.env.OPENAI_API_KEY = 'test-key';
    const scores = await semanticMemoryScores('domisili', [{ content: 'x' }], async () =>
      new Response('nope', { status: 500 })
    );
    assert.equal(scores, null);
  });

  it('computes cosine scores and caches repeat texts', async () => {
    process.env.MEMORY_EMBEDDING_ENABLED = 'true';
    process.env.OPENAI_API_KEY = 'test-key';
    let calls = 0;
    const fetchImpl = async (_url: unknown, init?: RequestInit) => {
      calls += 1;
      const body = JSON.parse(String(init?.body)) as { input: string[] };
      return Response.json({
        data: body.input.map((text, index) => ({
          index,
          embedding: text.includes('domisili') || text.includes('Malang') ? [1, 0] : [0, 1],
        })),
      });
    };
    const items = [{ content: 'tinggal di Malang' }, { content: 'suka rendang' }];
    const first = await semanticMemoryScores('domisili saya', items, fetchImpl as typeof fetch);
    assert.deepEqual(first, [1, 0]);
    const second = await semanticMemoryScores('domisili saya', items, fetchImpl as typeof fetch);
    assert.deepEqual(second, [1, 0]);
    assert.equal(calls, 1);
  });

  it('semantic score retrieves item with no lexical overlap, low score does not', () => {
    const items = [item({ id: 'apel' }), item({ id: 'lain', content: 'Pengguna suka rendang' })];
    const ranked = rankMemories(
      items,
      'alamat tempat menetap',
      3,
      new Date('2026-12-26T00:00:00Z'),
      new Map([
        ['apel', 0.91],
        ['lain', 0.2],
      ])
    );
    assert.deepEqual(ranked.map((row) => row.item.id), ['apel']);
    // Tanpa skor semantik, query ini tidak menemukan apa-apa (lexical lama).
    assert.deepEqual(rankMemories(items, 'alamat tempat menetap', 3, new Date('2026-12-26T00:00:00Z')), []);
  });

  it('status jujur dan teks sensitif tidak dikirim ke provider', async () => {
    assert.equal(memoryEmbeddingStatus().enabled, false);
    assert.match(memoryEmbeddingStatus().costNote, /tanpa biaya embedding/);
    assert.equal(isSensitiveMemoryText('password: rahasia123'), true);
    assert.equal(isSensitiveMemoryText('tinggal di Malang'), false);
    process.env.MEMORY_EMBEDDING_ENABLED = 'true';
    process.env.OPENAI_API_KEY = 'test-key';
    let sent = '';
    const scores = await semanticMemoryScores('domisili', [
      { content: 'password: rahasia123' },
      { content: 'tinggal di Malang' },
    ], (async (_url: unknown, init?: RequestInit) => {
      sent = String(init?.body ?? '');
      const body = JSON.parse(sent) as { input: string[] };
      return Response.json({ data: body.input.map((text, index) => ({ index, embedding: text.includes('Malang') || text.includes('domisili') ? [1, 0] : [0, 1] })) });
    }) as typeof fetch);
    assert.equal(sent.includes('rahasia123'), false);
    assert.deepEqual(scores, [0, 1]);
    assert.equal(memoryEmbeddingStatus().enabled, true);
  });

  it('cosine handles zero and mismatched vectors', () => {
    assert.equal(cosineSimilarity([0, 0], [1, 0]), 0);
    assert.equal(cosineSimilarity([1], [1, 0]), 0);
    assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  });
});
