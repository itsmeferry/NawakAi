import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chatBody,
  hubTestConfig,
  signedHeaders,
  startHubTestServer,
} from './hubTestUtils.ts';

test('hub health tanpa auth, dan 501 saat hub nonaktif', async () => {
  const on = await startHubTestServer();
  try {
    const res = await fetch(`${on.base}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.hub_version, 'v1');
  } finally {
    await on.close();
  }
  const off = await startHubTestServer({ config: hubTestConfig({ enabled: false }) });
  try {
    const res = await fetch(`${off.base}/health`);
    assert.equal(res.status, 501);
    assert.equal((await res.json()).error.code, 'FEATURE_NOT_ENABLED');
  } finally {
    await off.close();
  }
});

test('hub auth: tanpa kredensial 401, signature salah 401, timestamp basi 401', async () => {
  const srv = await startHubTestServer();
  try {
    const body = chatBody();
    const noAuth = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'k1' },
      body,
    });
    assert.equal(noAuth.status, 401);
    assert.equal((await noAuth.json()).error.code, 'UNAUTHENTICATED');

    const badSig = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { signature: 'ab'.repeat(32), idempotencyKey: 'k2' }),
      body,
    });
    assert.equal(badSig.status, 401);
    assert.equal((await badSig.json()).error.code, 'SIGNATURE_INVALID');

    const stale = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, {
        timestamp: String(Math.floor(Date.now() / 1000) - 3600),
        idempotencyKey: 'k3',
      }),
      body,
    });
    assert.equal(stale.status, 401);
    assert.equal((await stale.json()).error.code, 'SIGNATURE_INVALID');
  } finally {
    await srv.close();
  }
});

test('hub auth: nonce dipakai ulang ditolak replay', async () => {
  const srv = await startHubTestServer();
  try {
    const body = chatBody();
    const headers = signedHeaders(body, { nonce: 'nonce-replay-1', idempotencyKey: 'replay-1' });
    const first = await fetch(`${srv.base}/chat`, { method: 'POST', headers, body });
    assert.equal(first.status, 200);
    const second = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: { ...headers, 'Idempotency-Key': 'replay-2' },
      body,
    });
    assert.equal(second.status, 409);
    assert.equal((await second.json()).error.code, 'REPLAY_DETECTED');
  } finally {
    await srv.close();
  }
});

test('hub auth: tenant mismatch dan scope di luar kredensial ditolak', async () => {
  const srv = await startHubTestServer();
  try {
    const mismatchBody = chatBody({ tenant_id: 'rt15' });
    const mismatch = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(mismatchBody, { idempotencyKey: 'mm-1' }),
      body: mismatchBody,
    });
    assert.equal(mismatch.status, 403);
    assert.equal((await mismatch.json()).error.code, 'TENANT_MISMATCH');

    // Kredensial rt15 hanya chat; research belum diberikan.
    const research = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders('{}', { keyId: 'wk-rt15-test', secret: 'secret-test-rt15' }),
      body: '{}',
    });
    assert.equal(research.status, 403);
    assert.equal((await research.json()).error.code, 'SCOPE_NOT_GRANTED');

    // Kredensial rt15 tanpa chat:stream tidak boleh stream.
    const body15 = chatBody({ tenant_id: 'rt15' });
    const stream = await fetch(`${srv.base}/chat/stream`, {
      method: 'POST',
      headers: signedHeaders(body15, {
        keyId: 'wk-rt15-test',
        secret: 'secret-test-rt15',
        idempotencyKey: 'mm-2',
      }),
      body: body15,
    });
    assert.equal(stream.status, 403);
    assert.equal((await stream.json()).error.code, 'SCOPE_NOT_GRANTED');
  } finally {
    await srv.close();
  }
});

test('hub reservasi: scope diberikan tetapi permukaan belum aktif = 501', async () => {
  const config = hubTestConfig();
  config.credentials[0].scopes = ['chat', 'chat:stream', 'tts', 'agent'];
  const srv = await startHubTestServer({ config });
  try {
    for (const path of ['/tts', '/agent/tasks']) {
      const res = await fetch(`${srv.base}${path}`, {
        method: 'POST',
        headers: signedHeaders('{}'),
        body: '{}',
      });
      assert.equal(res.status, 501, path);
      assert.equal((await res.json()).error.code, 'FEATURE_NOT_ENABLED');
    }
    const task = await fetch(`${srv.base}/agent/tasks/abc`, {
      headers: signedHeaders(''),
    });
    assert.equal(task.status, 501);
  } finally {
    await srv.close();
  }
});
