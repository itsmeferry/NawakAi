import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCandidateJudgePrompt,
  parseCandidateJudgeVerdict,
  runParallelCandidates,
  shouldUseParallelCandidates,
} from '../parallelCandidates.ts';

const draft = 'Draf utama dengan analisis lengkap dan kesimpulan jelas. '.repeat(8);
const alternative = 'Kandidat alternatif dengan pendekatan berbeda yang kuat. '.repeat(8);
const critical = 'Kandidat kritis yang menguji asumsi dan risiko utama. '.repeat(8);

test('T2 gerbang: hanya Tier 3 kompleks, bukan Voice/riset/reformat/gambar', () => {
  const base = {
    executionMode: 'agentic_full',
    intent: 'ngobrol',
    prompt: 'Bandingkan strategi A dan B lalu beri rekomendasi keputusan',
    output: draft,
  };
  assert.equal(shouldUseParallelCandidates(base), true);
  assert.equal(shouldUseParallelCandidates({ ...base, executionMode: 'thinking_agent' }), false);
  assert.equal(shouldUseParallelCandidates({ ...base, intent: 'voice' }), false);
  assert.equal(shouldUseParallelCandidates({ ...base, intent: 'research' }), false);
  assert.equal(shouldUseParallelCandidates({ ...base, isReformatTask: true }), false);
  assert.equal(shouldUseParallelCandidates({ ...base, hasImages: true }), false);
  assert.equal(shouldUseParallelCandidates({ ...base, prompt: 'Halo', output: draft }), false);
  assert.equal(shouldUseParallelCandidates({ ...base, envValue: 'false' }), false);
});

test('T2 parse penilai: pilihan, sintesis, dan format rusak', () => {
  assert.deepEqual(parseCandidateJudgeVerdict('{"pilihan":"B"}', 3), { choice: 1 });
  assert.equal(parseCandidateJudgeVerdict('{"pilihan":"D"}', 3), null);
  assert.equal(parseCandidateJudgeVerdict('bagus semua', 3), null);
  const synthesis = parseCandidateJudgeVerdict(
    JSON.stringify({ pilihan: 'sintesis', teks: 'Gabungan '.repeat(20) }),
    3
  );
  assert.ok(synthesis && 'synthesis' in synthesis);
});

test('T2 prompt penilai memuat semua kandidat dan larangan fakta baru', () => {
  const prompt = buildCandidateJudgePrompt({
    userPrompt: 'Bandingkan A dan B',
    candidates: [draft, alternative, critical],
  });
  assert.match(prompt, /Kandidat A/);
  assert.match(prompt, /Kandidat C/);
  assert.match(prompt, /Jangan menambah fakta/);
});

test('T2 kandidat dibuat paralel lalu penilai memilih alternatif terbaik', async () => {
  let active = 0;
  let maxActive = 0;
  let calls = 0;
  const result = await runParallelCandidates({
    userPrompt: 'Bandingkan strategi A dan B',
    draft,
    generate: async (prompt) => {
      calls += 1;
      if (prompt.includes('penilai jawaban')) {
        return { text: '{"pilihan":"C"}', routeSource: 'groq' };
      }
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 10));
      active -= 1;
      return {
        text: prompt.includes('sudut pandang alternatif') ? alternative : critical,
        routeSource: 'groq',
      };
    },
  });
  assert.equal(result.status, 'dipilih');
  assert.equal(result.output, critical.trim());
  assert.equal(result.candidateCount, 3);
  assert.equal(maxActive, 2);
  assert.equal(calls, 3);
});

test('T2 sintesis diterima dan draf utama bisa tetap menang', async () => {
  const makeGenerate = (judgeText: string) => async (prompt: string) =>
    prompt.includes('penilai jawaban')
      ? { text: judgeText, routeSource: 'groq' }
      : {
          text: prompt.includes('sudut pandang alternatif') ? alternative : critical,
          routeSource: 'groq',
        };
  const synthesisText = 'Sintesis gabungan terbaik dari semua kandidat. '.repeat(5);
  const synthesized = await runParallelCandidates({
    userPrompt: 'Bandingkan A dan B',
    draft,
    generate: makeGenerate(JSON.stringify({ pilihan: 'sintesis', teks: synthesisText })),
  });
  assert.equal(synthesized.status, 'sintesis');
  assert.equal(synthesized.output, synthesisText.trim());
  const kept = await runParallelCandidates({
    userPrompt: 'Bandingkan A dan B',
    draft,
    generate: makeGenerate('{"pilihan":"A"}'),
  });
  assert.equal(kept.status, 'draf-utama');
  assert.equal(kept.output, draft);
});

test('T2 kandidat/penilai gagal: draf utama dikirim dengan catatan jujur', async () => {
  const noCandidates = await runParallelCandidates({
    userPrompt: 'Bandingkan A dan B',
    draft,
    generate: async () => ({ text: 'maaf', routeSource: 'local-safe' }),
  });
  assert.equal(noCandidates.status, 'tidak-tersedia');
  assert.equal(noCandidates.output, draft);
  const noJudge = await runParallelCandidates({
    userPrompt: 'Bandingkan A dan B',
    draft,
    generate: async (prompt) => {
      if (prompt.includes('penilai jawaban')) throw new Error('provider down');
      return { text: alternative, routeSource: 'groq' };
    },
  });
  assert.equal(noJudge.status, 'tidak-tersedia');
  assert.equal(noJudge.output, draft);
  assert.match(noJudge.note, /penilai tidak tersedia/);
});
