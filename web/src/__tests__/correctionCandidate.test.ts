import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCorrectionPayload } from '../services/correctionCandidate.ts';

test('payload koreksi valid dari prompt + jawaban', () => {
  const p = buildCorrectionPayload('halo', 'jawaban');
  assert.deepEqual(p, { prompt: 'halo', answer: 'jawaban', rating: 'dislike' });
});

test('payload kosong ditolak dan ukuran dibatasi', () => {
  assert.equal(buildCorrectionPayload('', 'x'), null);
  assert.equal(buildCorrectionPayload('x', '  '), null);
  const p = buildCorrectionPayload('a'.repeat(3000), 'b'.repeat(5000));
  assert.equal(p?.prompt.length, 2000);
  assert.equal(p?.answer.length, 4000);
});
