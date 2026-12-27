import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createMemoryHubStore,
  HubRateLimiter,
  hubQuotaDay,
  secondsUntilQuotaReset,
} from '../hub/quota.ts';
import { hashHubUserId } from '../hub/auth.ts';
import { chatBody, signedHeaders, startHubTestServer } from './hubTestUtils.ts';

test('kuota memory: charge tiga lapis dan batas user menolak', async () => {
  const store = createMemoryHubStore();
  const day = '2026-12-27';
  const userHash = hashHubUserId('wargakita', 'rt17', 'user-1');
  for (let i = 0; i < 50; i++) {
    const r = await store.charge({
      day, appId: 'wargakita', tenantId: 'rt17', userHash, surface: 'chat', charge: 1,
    });
    assert.equal(r.ok, true);
  }
  const over = await store.charge({
    day, appId: 'wargakita', tenantId: 'rt17', userHash, surface: 'chat', charge: 1,
  });
  assert.equal(over.ok, false);
  assert.equal(over.usage.user_day_remaining, 0);
  assert.equal(over.usage.tenant_day_remaining, 150);
  assert.equal(over.usage.app_day_remaining, 350);
});

test('hari kuota mengikuti zona Asia/Jakarta dan reset tengah malam', () => {
  // 2026-12-27T17:30:00Z = 2026-12-28 00:30 WIB.
  const ms = Date.parse('2026-12-27T17:30:00Z');
  assert.equal(hubQuotaDay(ms, 'Asia/Jakarta'), '2026-12-28');
  const retry = secondsUntilQuotaReset(ms, 'Asia/Jakarta');
  assert.ok(retry > 23 * 3600 && retry <= 24 * 3600, String(retry));
});

test('rate limiter menit dan stream bersamaan', () => {
  const limiter = new HubRateLimiter();
  const now = Date.now();
  for (let i = 0; i < 5; i++) limiter.check('wargakita:rt17', 'user-a', now);
  assert.throws(() => limiter.check('wargakita:rt17', 'user-a', now), /Terlalu banyak/);
  const releases = [
    limiter.acquireStream('wargakita:rt17'),
    limiter.acquireStream('wargakita:rt17'),
    limiter.acquireStream('wargakita:rt17'),
  ];
  assert.throws(() => limiter.acquireStream('wargakita:rt17'), /penuh/);
  releases[0]();
  limiter.acquireStream('wargakita:rt17')();
  releases.forEach((r) => r());
});

test('chat: kuota user habis = 429 QUOTA_EXCEEDED dengan retry_after', async () => {
  const srv = await startHubTestServer();
  try {
    const day = hubQuotaDay(Date.now(), 'Asia/Jakarta');
    const userHash = hashHubUserId('wargakita', 'rt17', 'user-1');
    for (let i = 0; i < 50; i++) {
      await srv.store.charge({
        day, appId: 'wargakita', tenantId: 'rt17', userHash, surface: 'chat', charge: 1,
      });
    }
    const body = chatBody();
    const res = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'quota-1' }),
      body,
    });
    assert.equal(res.status, 429);
    const payload = await res.json();
    assert.equal(payload.error.code, 'QUOTA_EXCEEDED');
    assert.ok(payload.error.retry_after_sec > 0);
  } finally {
    await srv.close();
  }
});

test('idempotency: kunci+body sama replay tanpa charge ulang, body beda 409', async () => {
  let runs = 0;
  const srv = await startHubTestServer({
    runner: async () => {
      runs++;
      return {
        message: 'Jawaban sekali saja.',
        tier: 1 as const,
        tierLabel: 'Tier 1 Cepat',
        rerouted: false,
        citations: [],
      };
    },
  });
  try {
    const body = chatBody();
    const first = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'idem-1' }),
      body,
    });
    assert.equal(first.status, 200);
    const firstBody = await first.json();
    assert.equal(firstBody.usage.charged, 1);
    assert.equal(firstBody.usage.quota.user_day_remaining, 49);

    const replay = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'idem-1' }),
      body,
    });
    assert.equal(replay.status, 200);
    assert.deepEqual(await replay.json(), firstBody);
    assert.equal(runs, 1);

    const otherBody = chatBody({
      messages: [{ role: 'user', content: 'Pertanyaan lain' }],
    });
    const conflict = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(otherBody, { idempotencyKey: 'idem-1' }),
      body: otherBody,
    });
    assert.equal(conflict.status, 409);
    assert.equal((await conflict.json()).error.code, 'IDEMPOTENCY_CONFLICT');
    assert.equal(runs, 1);
  } finally {
    await srv.close();
  }
});
