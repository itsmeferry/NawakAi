import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDeepResearchPlan,
  deepResearchFilename,
  runDeepResearch,
  sanitizeDeepResearchSteps,
} from '../deepResearch.ts';

test('P2: rencana awal 5 langkah dari topik, topik kosong ditolak', () => {
  const plan = buildDeepResearchPlan('  panel surya   atap rumah ');
  assert.equal(plan?.topic, 'panel surya atap rumah');
  assert.equal(plan?.steps.length, 5);
  assert.match(plan!.steps[0].query, /panel surya atap rumah/);
  assert.equal(buildDeepResearchPlan('ab'), null);
});

test('P2: langkah editan pengguna divalidasi batasnya', () => {
  const ok = sanitizeDeepResearchSteps([{ title: 'Harga', query: 'harga panel surya 2027' }]);
  assert.equal(ok?.length, 1);
  assert.equal(sanitizeDeepResearchSteps([]), null);
  assert.equal(sanitizeDeepResearchSteps([{ title: '', query: 'abc' }]), null);
  assert.equal(
    sanitizeDeepResearchSteps(Array.from({ length: 9 }, () => ({ title: 'X', query: 'abc' }))),
    null
  );
});

test('P2: laporan menjalankan langkah editan, sitasi didedupe dan dinomori', async () => {
  const report = await runDeepResearch({
    topic: 'Panel Surya',
    steps: [
      { id: 'langkah-1', title: 'Harga', query: 'harga panel' },
      { id: 'langkah-2', title: 'Risiko', query: 'risiko panel' },
    ],
    executor: async ({ query }) => ({
      query,
      summary: `Ringkasan ${query}.`,
      citations: [
        { title: 'Sumber A', url: 'https://example.com/a', domain: 'example.com', snippet: 'a', verified: true },
      ],
      routeSource: 'tavily',
    }),
    now: new Date('2027-01-01T12:00:00Z'),
  });
  assert.equal(report.citations.length, 1);
  assert.match(report.markdown, /## 1\. Harga/);
  assert.match(report.markdown, /Sumber langkah ini: \[1\]/);
  assert.match(report.markdown, /1\. \[Sumber A\]\(https:\/\/example\.com\/a\)/);
  assert.equal(report.filename, 'laporan-riset-panel-surya.md');
  assert.equal(deepResearchFilename('!!!'), 'laporan-riset-nawakai.md');
});

test('P2: langkah gagal dan tanpa sitasi dilaporkan jujur, bukan dikarang', async () => {
  const report = await runDeepResearch({
    topic: 'Topik Sepi',
    steps: [
      { id: 'langkah-1', title: 'Kosong', query: 'tidak ada hasil' },
      { id: 'langkah-2', title: 'Gagal', query: 'penyedia mati' },
    ],
    executor: async ({ query }) => {
      if (query === 'penyedia mati') throw new Error('down');
      return { query, summary: 'Dugaan tanpa sumber.', citations: [], routeSource: 'local-safe' };
    },
  });
  assert.equal(report.stepsFailed, 1);
  assert.match(report.markdown, /belum terverifikasi sitasi/);
  assert.match(report.markdown, /gagal dijalankan/);
  assert.match(report.markdown, /Tidak ada sumber relevan/);
});
