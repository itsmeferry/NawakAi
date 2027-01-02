import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAnswerRepairPrompt,
  buildAnswerVerifierPrompt,
  parseAnswerVerifierVerdict,
  shouldVerifyAnswer,
  verifyAnswerWithModel,
} from '../answerVerifier.ts';

const longDraft = 'Jawaban analisis yang cukup panjang. '.repeat(10);

test('T1 gerbang: hanya Tier 2-3, bukan cepat/Voice/reformat/latensi', () => {
  assert.equal(shouldVerifyAnswer({ executionMode: 'thinking_agent', intent: 'ngobrol', output: longDraft }), true);
  assert.equal(shouldVerifyAnswer({ executionMode: 'agentic_full', intent: 'research', output: longDraft }), true);
  assert.equal(shouldVerifyAnswer({ executionMode: 'fast_agent', intent: 'ngobrol', output: longDraft }), false);
  assert.equal(shouldVerifyAnswer({ executionMode: 'thinking_agent', intent: 'voice', output: longDraft }), false);
  assert.equal(shouldVerifyAnswer({ executionMode: 'thinking_agent', intent: 'ngobrol', output: longDraft, isReformatTask: true }), false);
  assert.equal(shouldVerifyAnswer({ executionMode: 'thinking_agent', intent: 'ngobrol', output: 'pendek' }), false);
  assert.equal(shouldVerifyAnswer({ executionMode: 'thinking_agent', intent: 'ngobrol', output: longDraft, envValue: 'false' }), false);
});

test('T1 parse putusan: ok, perlu_perbaikan, dan format rusak', () => {
  assert.deepEqual(parseAnswerVerifierVerdict('{"verdict":"ok","issues":[]}'), { verdict: 'ok', issues: [] });
  const verdict = parseAnswerVerifierVerdict(
    'Hasil: {"verdict":"perlu_perbaikan","issues":[{"jenis":"hitungan_salah","detail":"2+2 ditulis 5"}]}'
  );
  assert.equal(verdict?.issues[0].jenis, 'hitungan_salah');
  assert.equal(parseAnswerVerifierVerdict('jawaban bagus'), null);
  assert.equal(parseAnswerVerifierVerdict('{"verdict":"perlu_perbaikan","issues":[]}'), null);
});

test('T1 prompt pemeriksa dan perbaikan menyebut permintaan dan temuan', () => {
  const check = buildAnswerVerifierPrompt({ userPrompt: 'Bandingkan A dan B', draft: longDraft });
  assert.match(check, /Bandingkan A dan B/);
  assert.match(check, /JSON valid/);
  const repair = buildAnswerRepairPrompt({
    userPrompt: 'Bandingkan A dan B',
    draft: longDraft,
    issues: [{ jenis: 'belum_lengkap', detail: 'Sisi B belum dibahas' }],
  });
  assert.match(repair, /Sisi B belum dibahas/);
  assert.match(repair, /Jangan mengarang/);
});

test('T1 lolos: draf utuh tanpa panggilan perbaikan', async () => {
  let calls = 0;
  const result = await verifyAnswerWithModel({
    userPrompt: 'Jelaskan X',
    draft: longDraft,
    generate: async () => {
      calls += 1;
      return { text: '{"verdict":"ok","issues":[]}', routeSource: 'groq' };
    },
  });
  assert.equal(result.status, 'lolos');
  assert.equal(result.output, longDraft);
  assert.equal(calls, 1);
});

test('T1 diperbaiki: temuan memicu satu perbaikan dan hasil dipakai', async () => {
  const prompts: string[] = [];
  const result = await verifyAnswerWithModel({
    userPrompt: 'Hitung totalnya',
    draft: longDraft,
    generate: async (prompt) => {
      prompts.push(prompt);
      return prompts.length === 1
        ? { text: '{"verdict":"perlu_perbaikan","issues":[{"jenis":"hitungan_salah","detail":"Total keliru"}]}', routeSource: 'groq' }
        : { text: 'Jawaban hasil perbaikan yang benar dan lengkap.', routeSource: 'groq' };
    },
  });
  assert.equal(result.status, 'diperbaiki');
  assert.match(result.output, /hasil perbaikan/);
  assert.equal(prompts.length, 2);
  assert.match(prompts[1], /Total keliru/);
});

test('T1 pemeriksa tidak tersedia: draf dikirim, tidak diklaim lolos', async () => {
  const unavailable = await verifyAnswerWithModel({
    userPrompt: 'Jelaskan X',
    draft: longDraft,
    generate: async () => ({ text: 'maaf', routeSource: 'local-safe' }),
  });
  assert.equal(unavailable.status, 'tidak-terperiksa');
  assert.equal(unavailable.output, longDraft);
  const broken = await verifyAnswerWithModel({
    userPrompt: 'Jelaskan X',
    draft: longDraft,
    generate: async () => {
      throw new Error('provider down');
    },
  });
  assert.equal(broken.status, 'tidak-terperiksa');
});
