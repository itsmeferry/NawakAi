import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCandidateSummaryLine,
  buildLiveFailureSummaryLine,
  classifyLiveFailure,
} from '../backtestSummary.ts';

test('ringkasan kandidat kosong rapi', () => {
  assert.equal(buildCandidateSummaryLine([]), 'Kandidat Pending: 0');
  assert.equal(
    buildCandidateSummaryLine([
      { source: 'live_failure', category: 'typo_slang', status: 'accepted', occurrences: 3 },
    ]),
    'Kandidat Pending: 0'
  );
});

test('ringkasan kandidat agregat pending tanpa prompt', () => {
  const line = buildCandidateSummaryLine([
    { source: 'live_failure', category: 'walikan_daerah', status: 'pending', occurrences: 4 },
    { source: 'live_failure', category: 'walikan_daerah', status: 'pending', occurrences: 1 },
    { source: 'golden_failure', category: 'skill:riset', status: 'pending', occurrences: 2 },
    { source: 'user_correction', category: 'jawaban', status: 'rejected', occurrences: 9 },
  ]);
  assert.equal(
    line,
    'Kandidat Pending: 3 (live_failure/walikan_daerah x2, golden_failure/skill:riset x1; ' +
      'berulang>=2: 2; occurrences maks 4)'
  );
});

test('klasifikasi kegagalan live: transien vs routing/prompt vs kebocoran', () => {
  const base = { id: 'bt-x', category: 'typo_slang', reasoningSource: 'llm-planner', orchestratorRouteSource: 'groq' };
  assert.equal(
    classifyLiveFailure({ ...base, reasons: ['Orchestrator API gagal (HTTP 429)'] }),
    'transien'
  );
  assert.equal(
    classifyLiveFailure({ ...base, orchestratorRouteSource: 'local-safe', reasons: ['jatuh ke local-safe'] }),
    'transien'
  );
  assert.equal(
    classifyLiveFailure({ ...base, reasoningSource: 'heuristic', reasons: ['planner tidak aktif'] }),
    'routing_prompt'
  );
  assert.equal(
    classifyLiveFailure({ ...base, reasons: ['Intent mismatch: expected [chat], got "image"'] }),
    'routing_prompt'
  );
  assert.equal(
    classifyLiveFailure({ ...base, reasons: ['CRITICAL: Kebocoran nama env/kredensial terdeteksi di output'] }),
    'kebocoran'
  );
  assert.equal(
    classifyLiveFailure({ ...base, category: 'image_pipeline', reasons: ['Content-Type gambar bukan image/png'] }),
    'lainnya'
  );
});

test('ringkasan kegagalan live berisi hitungan kelas dan id saja', () => {
  assert.equal(buildLiveFailureSummaryLine([]), 'Kegagalan Live: 0');
  const line = buildLiveFailureSummaryLine([
    {
      id: 'bt-a', category: 'typo_slang', reasons: ['Orchestrator API gagal (HTTP 503)'],
      reasoningSource: 'llm-planner', orchestratorRouteSource: 'HTTP_503',
    },
    {
      id: 'bt-b', category: 'walikan_daerah', reasons: ['Normalisasi belum memuat kata kunci [malang]'],
      reasoningSource: 'llm-planner', orchestratorRouteSource: 'groq',
    },
  ]);
  assert.equal(
    line,
    'Kegagalan Live: 2 (transien/quota-cold-start: 1, routing/prompt: 1, kebocoran: 0, lainnya: 0; id: bt-a, bt-b)'
  );
});
