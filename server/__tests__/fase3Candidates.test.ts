import assert from 'node:assert/strict';
import test from 'node:test';
import {
  candidateFromCorrection,
  candidateFromFailure,
  mergeCandidates,
  redactCandidateText,
} from '../backtestCandidates.ts';
import { submitCorrection } from '../correctionStore.ts';

test('redaksi rahasia dan PII dari kandidat', () => {
  const out = redactCandidateText('email saya a@b.com telp 081234567890 token ghp_1234567890abcdef');
  assert.ok(!out.includes('a@b.com'));
  assert.ok(!out.includes('081234567890'));
  assert.ok(!out.includes('ghp_'));
});

test('kegagalan menjadi kandidat pending dengan saran tindakan', () => {
  const c = candidateFromFailure({
    source: 'live_failure', category: 'walikan_daerah', prompt: 'gawekno gambar kera',
    expected: 'intent image', actual: 'intent chat', reasons: ['intent salah'],
  });
  assert.equal(c.status, 'pending');
  assert.match(c.suggestedAction, /Walikan/);
});

test('merge dedupe: occurrences naik, status tinjauan tidak direset', () => {
  const a = candidateFromFailure({
    source: 'golden_failure', category: 'routing', prompt: 'halo',
    expected: 'chat', actual: 'image', reasons: ['x'],
  });
  const reviewed = [{ ...a, status: 'rejected' as const }];
  const merged = mergeCandidates(reviewed, [a]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].occurrences, 2);
  assert.equal(merged[0].status, 'rejected');
});

test('koreksi user menjadi kandidat jawaban teredaksi', () => {
  const c = candidateFromCorrection({
    prompt: 'siapa presiden?', answer: 'jawaban salah a@b.com', rating: 'dislike',
  });
  assert.equal(c.source, 'user_correction');
  assert.ok(!c.actual.includes('a@b.com'));
});

test('koreksi ditolak tanpa consent memori opt-in', async () => {
  const out = await submitCorrection({
    userId: 'user-tanpa-consent-fase3', prompt: 'halo', answer: 'hai', rating: 'dislike',
  });
  assert.equal(out.ok, false);
  assert.equal(out.error, 'CONSENT_OFF');
});
