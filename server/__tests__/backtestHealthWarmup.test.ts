import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BACKTEST_HEALTH_ATTEMPT_TIMEOUT_MS,
  BACKTEST_HEALTH_RETRY_DELAY_MS,
  BACKTEST_HEALTH_WARMUP_BUDGET_MS,
  waitForServerHealth,
  type HealthProbeResult,
} from '../scripts/runBacktest.ts';

function fakeClock() {
  let t = 0;
  return {
    now: () => t,
    sleep: async (ms: number) => {
      t += ms;
    },
    advance: (ms: number) => {
      t += ms;
    },
  };
}

const fail502: HealthProbeResult = {
  status: 502,
  ok: false,
  data: null,
  rawText: 'Bad Gateway',
  latencyMs: 120,
};
const healthy: HealthProbeResult = {
  status: 200,
  ok: true,
  data: { ok: true },
  rawText: '{"ok":true}',
  latencyMs: 80,
};

test('anggaran warm-up health menutupi 60-90 detik, jeda 10 detik', () => {
  assert.ok(BACKTEST_HEALTH_WARMUP_BUDGET_MS >= 60_000);
  assert.ok(BACKTEST_HEALTH_WARMUP_BUDGET_MS <= 90_000);
  assert.equal(BACKTEST_HEALTH_RETRY_DELAY_MS, 10_000);
  assert.ok(BACKTEST_HEALTH_ATTEMPT_TIMEOUT_MS <= 20_000);
});

test('502 cepat saat cold start tidak langsung gagal: retry sampai sehat', async () => {
  const clock = fakeClock();
  const results = [fail502, fail502, fail502, fail502, fail502, healthy];
  let calls = 0;
  const out = await waitForServerHealth('https://contoh.invalid', {
    probe: async () => {
      const r = results[Math.min(calls, results.length - 1)];
      calls += 1;
      clock.advance(r.latencyMs);
      return r;
    },
    sleep: clock.sleep,
    now: clock.now,
  });
  assert.equal(out.ok, true);
  assert.equal(out.attempts, 6);
  // 5 jeda 10 detik = server diberi ±50 detik untuk bangun sebelum sehat.
  assert.ok(out.elapsedMs >= 50_000);
  assert.match(out.detail, /percobaan 6/);
});

test('health yang tidak kunjung sehat berhenti setelah anggaran habis', async () => {
  const clock = fakeClock();
  const out = await waitForServerHealth('https://contoh.invalid', {
    probe: async () => {
      clock.advance(fail502.latencyMs);
      return fail502;
    },
    sleep: clock.sleep,
    now: clock.now,
  });
  assert.equal(out.ok, false);
  assert.ok(out.elapsedMs >= BACKTEST_HEALTH_WARMUP_BUDGET_MS);
  assert.ok(out.attempts >= 9);
  assert.match(out.detail, /502/);
});

test('server sudah sehat: satu percobaan, tanpa menunggu', async () => {
  const clock = fakeClock();
  const out = await waitForServerHealth('https://contoh.invalid', {
    probe: async () => healthy,
    sleep: clock.sleep,
    now: clock.now,
  });
  assert.equal(out.ok, true);
  assert.equal(out.attempts, 1);
  assert.equal(out.elapsedMs, 0);
});
