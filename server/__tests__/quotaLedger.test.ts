import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_RETRY_AFTER_MS,
  getQuotaCooldownRemainingMs,
  getQuotaLedgerDiagnostics,
  mergePersistedQuotaRows,
  parseRetryAfterMs,
  quotaResetAt,
  recordQuotaEvent,
  recordQuotaTokens,
  resetQuotaLedgerForTest,
  type QuotaPersistDelta,
} from '../quotaLedger.ts';

// Rabu 30 Desember 2026 15.00 WIB = 08.00 UTC.
const NOW = Date.UTC(2026, 11, 30, 8, 0, 0);

test('parseRetryAfterMs: detik, tanggal HTTP, batas, dan nilai rusak', () => {
  assert.equal(parseRetryAfterMs('120', NOW), 120_000);
  assert.equal(parseRetryAfterMs(new Date(NOW + 90_000).toUTCString(), NOW), 90_000);
  assert.equal(parseRetryAfterMs('999999999', NOW), MAX_RETRY_AFTER_MS);
  assert.equal(parseRetryAfterMs('0', NOW), null);
  assert.equal(parseRetryAfterMs('-5', NOW), null);
  assert.equal(parseRetryAfterMs('bukan-tanggal', NOW), null);
  assert.equal(parseRetryAfterMs(null, NOW), null);
  assert.equal(parseRetryAfterMs('', NOW), null);
});

test('recordQuotaEvent menghitung request/sukses/gagal dan delta persist', async () => {
  resetQuotaLedgerForTest();
  const deltas: QuotaPersistDelta[] = [];
  const persist = async (d: QuotaPersistDelta) => { deltas.push(d); };
  recordQuotaEvent({ provider: 'groq', model: 'openai/gpt-oss-120b', ok: true, now: NOW }, persist);
  recordQuotaEvent(
    { provider: 'groq', model: 'openai/gpt-oss-120b', ok: false, status: 429, errorCode: 'HTTP_429', retryAfterMs: 300_000, cooldownMs: 60_000, now: NOW },
    persist
  );
  await new Promise((r) => setImmediate(r));
  const diag = getQuotaLedgerDiagnostics(NOW);
  assert.equal(diag.windowDay, '2026-12-30');
  assert.equal(diag.resetAt, '2026-12-31T00:00:00.000Z');
  assert.equal(diag.entries.length, 1);
  const e = diag.entries[0];
  assert.equal(e.requests, 2);
  assert.equal(e.successes, 1);
  assert.equal(e.failures, 1);
  assert.equal(e.lastStatus, 429);
  assert.equal(e.lastErrorCode, 'HTTP_429');
  assert.equal(e.coolingDown, true);
  // Retry-After 5 menit menang atas cooldown router 60 detik.
  assert.equal(e.retryAfterUntil, new Date(NOW + 300_000).toISOString());
  assert.equal(e.cooldownUntil, new Date(NOW + 300_000).toISOString());
  assert.equal(e.estimatedRemainingRequests, null);
  assert.equal(deltas.length, 2);
  assert.equal(deltas[1].p_requests, 1);
  assert.equal(deltas[1].p_failures, 1);
  assert.equal(deltas[1].p_window_day, '2026-12-30');
});

test('cooldown buku kuota terbaca router dan sukses membersihkannya', () => {
  resetQuotaLedgerForTest();
  const persist = async () => {};
  recordQuotaEvent(
    { provider: 'zai', model: 'glm-4.7-flash', ok: false, status: 429, errorCode: 'HTTP_429', retryAfterMs: 600_000, now: NOW },
    persist
  );
  assert.equal(getQuotaCooldownRemainingMs('zai', 'glm-4.7-flash', NOW), 600_000);
  assert.equal(getQuotaCooldownRemainingMs('zai', 'glm-4.5-flash', NOW), 0);
  recordQuotaEvent({ provider: 'zai', model: 'glm-4.7-flash', ok: true, now: NOW + 601_000 }, persist);
  assert.equal(getQuotaCooldownRemainingMs('zai', 'glm-4.7-flash', NOW + 601_000), 0);
});

test('cooldown tingkat provider berlaku untuk semua model provider itu', () => {
  resetQuotaLedgerForTest();
  const persist = async () => {};
  recordQuotaEvent(
    { provider: 'openrouter', ok: false, status: 401, errorCode: 'HTTP_401', cooldownMs: 300_000, now: NOW },
    persist
  );
  assert.equal(getQuotaCooldownRemainingMs('openrouter', 'model-apa-pun', NOW), 300_000);
  assert.equal(getQuotaCooldownRemainingMs('groq', 'model-apa-pun', NOW), 0);
});

test('recordQuotaTokens menambah token tanpa request baru, local-safe dilewati', async () => {
  resetQuotaLedgerForTest();
  const deltas: QuotaPersistDelta[] = [];
  const persist = async (d: QuotaPersistDelta) => { deltas.push(d); };
  recordQuotaTokens('gemini-fallback', 'gemini-3.5-flash-lite', 1000, 250, NOW, persist);
  recordQuotaTokens('local-safe', null, 10, 10, NOW, persist);
  await new Promise((r) => setImmediate(r));
  const diag = getQuotaLedgerDiagnostics(NOW);
  assert.equal(diag.entries.length, 1);
  assert.equal(diag.entries[0].requests, 0);
  assert.equal(diag.entries[0].inputTokens, 1000);
  assert.equal(diag.entries[0].outputTokens, 250);
  assert.equal(deltas.length, 1);
  assert.equal(deltas[0].p_requests, 0);
});

test('mergePersistedQuotaRows memulihkan pemakaian dan cooldown setelah restart', () => {
  resetQuotaLedgerForTest();
  const merged = mergePersistedQuotaRows(
    [
      {
        provider: 'cloudflare',
        model: '@cf/google/gemma-4-26b-a4b-it',
        window_day: '2026-12-30',
        requests: 42,
        successes: 40,
        failures: 2,
        input_tokens: 12345,
        output_tokens: 6789,
        last_status: 429,
        last_error_code: 'HTTP_429',
        cooldown_until: new Date(NOW + 240_000).toISOString(),
        retry_after_until: new Date(NOW + 240_000).toISOString(),
      },
      { provider: '', requests: 9 },
    ],
    NOW
  );
  assert.equal(merged, 1);
  const diag = getQuotaLedgerDiagnostics(NOW);
  assert.equal(diag.entries[0].requests, 42);
  assert.equal(diag.entries[0].inputTokens, 12345);
  assert.equal(diag.entries[0].coolingDown, true);
  assert.equal(
    getQuotaCooldownRemainingMs('cloudflare', '@cf/google/gemma-4-26b-a4b-it', NOW),
    240_000
  );
});

test('quotaResetAt selalu tengah malam UTC berikutnya', () => {
  assert.equal(quotaResetAt(Date.UTC(2026, 11, 30, 23, 59, 59)), '2026-12-31T00:00:00.000Z');
  assert.equal(quotaResetAt(Date.UTC(2026, 11, 31, 0, 0, 0)), '2027-01-01T00:00:00.000Z');
});

test('label bebas/PII tidak lolos ke buku kuota', () => {
  resetQuotaLedgerForTest();
  const persist = async () => {};
  const entry = recordQuotaEvent(
    { provider: 'groq; DROP TABLE', model: 'email@contoh.id', ok: true, now: NOW },
    persist
  );
  assert.equal(entry.provider, 'unknown');
  assert.equal(entry.model, '');
});
