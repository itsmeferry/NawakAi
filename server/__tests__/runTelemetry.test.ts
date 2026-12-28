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
      { name: 'openrouter', configured: false },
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
    openrouter: 'blocked',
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

test('0.13 latensi voice tercatat tanpa isi percakapan', async () => {
  const { detectColdStart, COLD_START_IDLE_MS } = await import('../runTelemetry.ts');
  resetRunTelemetryForTest();
  assert.equal(detectColdStart(1_000_000), true);
  assert.equal(detectColdStart(1_000_000 + 60_000), false);
  assert.equal(detectColdStart(1_000_000 + 60_000 + COLD_START_IDLE_MS + 1), true);
  const summary = buildRunSummary({
    surface: 'voice',
    tier: 'fast_agent',
    branch: 'voice',
    provider: 'groq',
    model: 'openai/gpt-oss-120b',
    firstTokenMs: 420,
    firstTtsMs: 900,
    voiceTotalMs: 3200,
    ttsSource: 'cache',
    coldStart: true,
  });
  assert.equal(summary.first_token_ms, 420);
  assert.equal(summary.first_tts_ms, 900);
  assert.equal(summary.voice_total_ms, 3200);
  assert.equal(summary.tts_source, 'cache');
  assert.equal(summary.cold_start, true);
  assert.ok(!JSON.stringify(summary).includes('prompt'));
});

test('0.13 agregat voice diagnostics benar', () => {
  const now = new Date();
  const mk = (firstTokenMs: number, firstTtsMs: number, ttsSource: string, coldStart = false) =>
    buildRunSummary(
      { surface: 'voice', tier: 'fast_agent', branch: 'voice', provider: 'groq', firstTokenMs, firstTtsMs, voiceTotalMs: firstTokenMs + firstTtsMs, ttsSource, coldStart },
      now
    );
  const agg = aggregateRunSummaries(
    [mk(100, 200, 'cache', true), mk(300, 400, 'elevenlabs'), mk(500, 600, 'cache')],
    now
  );
  assert.equal(agg.voice.runs, 3);
  assert.equal(agg.voice.avgFirstTokenMs, 300);
  assert.equal(agg.voice.p95FirstTokenMs, 500);
  assert.equal(agg.voice.avgFirstTtsMs, 400);
  assert.equal(agg.voice.ttsRuns, 3);
  assert.ok(Math.abs((agg.voice.ttsCacheHitRate ?? 0) - 2 / 3) < 1e-9);
  assert.equal(agg.voice.coldStarts, 1);
});

test('0.13 kegagalan catat voice tidak menggagalkan run', () => {
  resetRunTelemetryForTest();
  const summary = recordRunSummary(
    { surface: 'voice', tier: 'fast_agent', branch: 'tts', provider: 'cache', firstTtsMs: 50, ttsSource: 'cache' },
    async () => { throw new Error('supabase down'); }
  );
  assert.equal(summary.first_tts_ms, 50);
});
