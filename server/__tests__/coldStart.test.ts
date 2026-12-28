import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getColdStartState,
  resetColdStartForTest,
  warmupBff,
  withGatewayRetry,
} from '../coldStart.ts';
import {
  aggregateRunSummaries,
  buildRunSummary,
  resetRunTelemetryForTest,
} from '../runTelemetry.ts';
import { loadCachedVoiceGreetings } from '../voiceTts.ts';

test('warmup cache saja: idempotent, tanpa generate', async () => {
  resetColdStartForTest();
  let calls = 0;
  const deps = {
    loadCachedGreetings: async () => {
      calls += 1;
      return { checked: 9, loaded: 7 };
    },
  };
  const first = await warmupBff(deps);
  assert.equal(first.state, 'done');
  assert.equal(first.checked, 9);
  assert.equal(first.loaded, 7);
  const second = await warmupBff(deps);
  assert.equal(second.loaded, 7);
  assert.equal(calls, 1);
  assert.equal(getColdStartState().warmupState, 'done');
});

test('warmup gagal tidak melempar', async () => {
  resetColdStartForTest();
  const result = await warmupBff({
    loadCachedGreetings: async () => {
      throw new Error('cache tidak terjangkau');
    },
  });
  assert.equal(result.state, 'failed');
  assert.equal(result.loaded, 0);
});

test('sapaan cache-only memeriksa 9 kombinasi tanpa provider', async () => {
  // Tanpa Supabase terkonfigurasi di test, tidak ada yang termuat dan
  // tidak ada panggilan generate: checked 9, loaded 0, tanpa error.
  const result = await loadCachedVoiceGreetings();
  assert.equal(result.checked, 9);
  assert.ok(result.loaded >= 0 && result.loaded <= 9);
});

test('retry gateway sekali pada 502 lalu sukses', async () => {
  let attempts = 0;
  const result = await withGatewayRetry(
    async () => {
      attempts += 1;
      if (attempts === 1) {
        const err = new Error('Bad Gateway') as Error & { status: number };
        err.status = 502;
        throw err;
      }
      return 'ok';
    },
    { sleep: async () => {} }
  );
  assert.equal(result.value, 'ok');
  assert.equal(result.retries, 1);
  assert.equal(attempts, 2);
});

test('error non-gateway tidak di-retry, timeout jadi 503 lalu retry', async () => {
  let attempts = 0;
  await assert.rejects(
    withGatewayRetry(
      async () => {
        attempts += 1;
        const err = new Error('Bad Request') as Error & { status: number };
        err.status = 400;
        throw err;
      },
      { sleep: async () => {} }
    )
  );
  assert.equal(attempts, 1);

  let slowAttempts = 0;
  const result = await withGatewayRetry(
    async () => {
      slowAttempts += 1;
      if (slowAttempts === 1) return new Promise<string>(() => {});
      return 'bangkit';
    },
    { timeoutMs: 20, sleep: async () => {} }
  );
  assert.equal(result.value, 'bangkit');
  assert.equal(result.retries, 1);
});

test('cold start + retry tercatat di ringkasan run dan agregat', () => {
  resetRunTelemetryForTest();
  const summary = buildRunSummary({
    surface: 'voice',
    tier: 'fast_agent',
    branch: 'tts',
    provider: 'cache',
    coldStart: true,
    gatewayRetries: 1,
    firstTtsMs: 120,
    ttsSource: 'cache',
  });
  assert.equal(summary.cold_start, true);
  assert.equal(summary.gateway_retries, 1);
  const agg = aggregateRunSummaries([summary]);
  assert.equal(agg.voice.coldStarts, 1);
  assert.equal(agg.voice.gatewayRetries, 1);
});
