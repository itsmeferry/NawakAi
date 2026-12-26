import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  collectExplicitMemoryEpisodes,
  isExplicitMemoryEpisode,
  isMemoryConsolidationDue,
} from '../services/memoryConsolidationTrigger.ts';

describe('memory consolidation app trigger', () => {
  it('only explicit user messages are collected, never assistant/history bulk', () => {
    const episodes = collectExplicitMemoryEpisodes([
      {
        messages: [
          { role: 'user', content: 'halo apa kabar' },
          { role: 'assistant', content: 'Ingat bahwa ini dari asisten' },
          { role: 'user', content: 'Ingat bahwa saya alergi udang' },
          { role: 'user', content: 'saya suka kopi tubruk' },
          { role: 'user', content: 'Ingat bahwa saya alergi udang' },
          { role: 'user', content: 'tolong buatkan puisi tentang hujan' },
        ],
      },
    ]);
    assert.deepEqual(
      episodes.map((e) => e.content),
      ['Ingat bahwa saya alergi udang', 'saya suka kopi tubruk']
    );
    assert.equal(isExplicitMemoryEpisode('selalu jawab singkat ya'), true);
    assert.equal(isExplicitMemoryEpisode('cuaca hari ini bagaimana'), false);
  });

  it('due check is 24h', () => {
    const now = Date.parse('2026-12-27T21:00:00Z');
    assert.equal(isMemoryConsolidationDue(null, now), true);
    assert.equal(isMemoryConsolidationDue('2026-12-27T20:00:00Z', now), false);
    assert.equal(isMemoryConsolidationDue('2026-12-26T20:59:00Z', now), true);
    assert.equal(isMemoryConsolidationDue('bukan-tanggal', now), true);
  });
});
