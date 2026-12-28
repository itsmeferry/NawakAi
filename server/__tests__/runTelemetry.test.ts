import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aggregateRunSummaries,
  buildReadiness,
  buildRunSummary,
  recordRunSummary,
  resetRunTelemetryForTest,
} from '../runTelemetry.ts';

test('ringkasan run tidak memuat prompt/PII, hanya metadata whitelist', () => {
  const summary = buildRunSummary({
    surface: 'ngobrol',
    tier: 'agentic_full',
    branch: 'research',
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
    toolIterations: 1,
    toolsUsed: ['riset-web'],
    permissionEffect: 'allow',
    compactionTurns: 3,
    qaStatus: 'approved',
    latencyMs: 1500,
    inputChars: 400,
    outputChars: 800,
  });
  const serialized = JSON.stringify(summary);
  assert.ok(!serialized.includes('prompt'));
  assert.equal(summary.input_tokens, 100);
  assert.equal(summary.output_tokens, 200);
  assert.equal(summary.tokens_estimated, true);
  assert.equal(summary.estimated_cost_usd, 0);
  // Label bebas berisi spasi/PII ditolak jadi fallback.
  const dirty = buildRunSummary({
    surface: 'nama user rahasia',
    tier: 'fast_agent',
    branch: 'chat',
    provider: 'groq',
  });
  assert.equal(dirty.surface, 'unknown');
});

test('token laporan provider dipakai apa adanya, biaya openai diestimasi', () => {
  const summary = buildRunSummary({
    surface: 'ngobrol',
    tier: 'fast_agent',
    branch: 'chat',
    provider: 'openai-fallback',
    model: 'gpt-4o-mini',
    inputTokens: 1_000_000,
    outputTokens: 1_000_000,
  });
  assert.equal(summary.tokens_estimated, false);
  assert.equal(summary.estimated_cost_usd, 0.75);
  const unknown = buildRunSummary({
    surface: 'ngobrol',
    tier: 'fast_agent',
    branch: 'chat',
    provider: 'provider-asing',
  });
  assert.equal(unknown.estimated_cost_usd, null);
});

test('agregat diagnostics benar untuk hari berjalan', () => {
  resetRunTelemetryForTest();
  const now = new Date();
  const summaries = [
    buildRunSummary(
      { surface: 'ngobrol', tier: 'agentic_full', branch: 'research', provider: 'groq', model: 'm1', toolIterations: 2, qaStatus: 'approved', latencyMs: 1000, inputChars: 400, outputChars: 400 },
      now
    ),
    buildRunSummary(
      { surface: 'hub', tier: 'fast_agent', branch: 'chat', provider: 'groq', model: 'm1', qaStatus: 'degraded', latencyMs: 3000, inputChars: 400, outputChars: 400 },
      now
    ),
    buildRunSummary(
      { surface: 'ngobrol', tier: 'fast_agent', branch: 'chat', provider: 'gemini-fallback', qaStatus: 'approved', latencyMs: 500 },
      new Date(now.getTime() - 24 * 3600 * 1000)
    ),
  ];
  const agg = aggregateRunSummaries(summaries, now);
  assert.equal(agg.runs, 2);
  assert.equal(agg.inputTokens, 200);
  assert.equal(agg.qaDegradedRate, 0.5);
  assert.equal(agg.toolLoopRuns, 1);
  assert.equal(agg.toolIterations, 2);
  assert.equal(agg.avgLatencyMs, 2000);
  assert.equal(agg.byProviderModel.length, 1);
  assert.equal(agg.byProviderModel[0].runs, 2);
});

test('readiness dry-run tanpa panggilan provider', () => {
  const readiness = buildReadiness({
    providers: [
      { name: 'groq', configured: true },
      { name: 'requesty', configured: false },
      { name: 'gemini', configured: true, coolingDown: true },
    ],
    tools: [
      { id: 'riset-web', status: 'aktif', permissionEffect: 'allow' },
      { id: 'buat-gambar', status: 'terdaftar', permissionEffect: 'ask' },
      { id: 'buat-video', status: 'blueprint', permissionEffect: 'deny' },
    ],
  });
  assert.equal(readiness.overall, 'warning');
  const byName = Object.fromEntries(readiness.entries.map((e) => [e.name, e.state]));
  assert.deepEqual(byName, {
    groq: 'ready',
    requesty: 'blocked',
    gemini: 'warning',
    'riset-web': 'ready',
    'buat-gambar': 'blocked',
    'buat-video': 'blocked',
  });
});

test('kegagalan simpan tidak menggagalkan run', async () => {
  resetRunTelemetryForTest();
  const summary = recordRunSummary(
    { surface: 'ngobrol', tier: 'fast_agent', branch: 'chat', provider: 'groq' },
    async () => {
      throw new Error('tabel belum ada');
    }
  );
  assert.equal(summary.provider, 'groq');
  await new Promise((resolve) => setTimeout(resolve, 10));
});
