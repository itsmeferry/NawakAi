import assert from 'node:assert/strict';
import test from 'node:test';
import { HubError } from '../hub/schemas.ts';
import { hashHubUserId } from '../hub/auth.ts';
import { hubQuotaDay } from '../hub/quota.ts';
import { researchBody, signedHeaders, startHubTestServer } from './hubTestUtils.ts';

function parseSse(text: string): Array<{ event: string; data: any }> {
  return [...text.matchAll(/^event: (.+)\ndata: (.+)$/gm)].map((m) => ({
    event: m[1],
    data: JSON.parse(m[2]),
  }));
}

test('research hub SSE sukses: charge tepat 5, citations utuh', async () => {
  const srv = await startHubTestServer();
  try {
    const body = researchBody();
    const res = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'riset-1' }),
      body,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /text\/event-stream/);
    const events = parseSse(await res.text());
    assert.deepEqual(
      events.map((e) => e.event),
      ['meta', 'token', 'citations', 'proposed_actions', 'done']
    );
    const done = events[events.length - 1].data;
    assert.equal(done.skill, 'riset-web');
    assert.deepEqual(done.proposed_actions, []);
    assert.equal(done.usage.surface, 'research');
    assert.equal(done.usage.charged, 5);
    assert.equal(done.usage.quota.app_day_remaining, 395);
    assert.equal(done.usage.quota.tenant_day_remaining, 195);
    assert.equal(done.usage.quota.user_day_remaining, 45);
    assert.deepEqual(done.citations, [
      {
        title: 'Sumber Contoh',
        url: 'https://example.com/sumber',
        domain: 'example.com',
        snippet: 'Cuplikan sumber contoh.',
        verified: true,
      },
    ]);
    const citationsEvent = events.find((e) => e.event === 'citations');
    assert.deepEqual(citationsEvent?.data.citations, done.citations);
  } finally {
    await srv.close();
  }
});

test('research tanpa scope ditolak 403 SCOPE_NOT_GRANTED', async () => {
  const srv = await startHubTestServer();
  try {
    const body = researchBody({ tenant_id: 'rt15' });
    const res = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(body, {
        keyId: 'wk-rt15-test',
        secret: 'secret-test-rt15',
        idempotencyKey: 'riset-scope',
      }),
      body,
    });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error.code, 'SCOPE_NOT_GRANTED');
  } finally {
    await srv.close();
  }
});

test('research idempotency: replay tanpa dobel charge, body beda konflik', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    researchRunner: async () => {
      calls += 1;
      return {
        message: 'Hasil riset [1].',
        citations: [
          { title: 'S', url: 'https://example.com', domain: 'example.com', snippet: 'x', verified: true },
        ],
        routeSource: 'bing-rss',
        qaStatus: 'approved',
      };
    },
  });
  try {
    const body = researchBody();
    const first = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'riset-idem' }),
      body,
    });
    assert.equal(first.status, 200);
    await first.text();
    const replay = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'riset-idem' }),
      body,
    });
    assert.equal(replay.status, 200);
    const events = parseSse(await replay.text());
    assert.equal(events[0].data.replay, true);
    assert.equal(events[events.length - 1].data.usage.quota.app_day_remaining, 395);
    assert.equal(calls, 1);

    const other = researchBody({ query: 'Query lain sama sekali' });
    const conflict = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(other, { idempotencyKey: 'riset-idem' }),
      body: other,
    });
    assert.equal(conflict.status, 409);
    assert.equal((await conflict.json()).error.code, 'IDEMPOTENCY_CONFLICT');
  } finally {
    await srv.close();
  }
});

test('research local-safe/tanpa sitasi: error SSE 502 tanpa charge', async () => {
  const srv = await startHubTestServer({
    researchRunner: async () => {
      throw new HubError(502, 'PROVIDER_UNAVAILABLE', 'Riset web tidak menemukan sumber.');
    },
  });
  try {
    const body = researchBody();
    const res = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'riset-gagal' }),
      body,
    });
    assert.equal(res.status, 200);
    const events = parseSse(await res.text());
    assert.equal(events[events.length - 1].event, 'error');
    assert.equal(events[events.length - 1].data.error.code, 'PROVIDER_UNAVAILABLE');
    const usage = await fetch(`${srv.base}/usage?user_id=user-1`, {
      headers: signedHeaders(''),
    });
    assert.equal((await usage.json()).used.app, 0);
  } finally {
    await srv.close();
  }
});

test('research sisa kuota <5: 429 sebelum riset jalan', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    researchRunner: async () => {
      calls += 1;
      throw new Error('tidak boleh dipanggil');
    },
  });
  try {
    // Habiskan kuota user sampai sisa 4 (charge 46 dari 50).
    const day = hubQuotaDay(Date.now(), 'Asia/Jakarta');
    await srv.store.charge({
      day,
      appId: 'wargakita',
      tenantId: 'rt17',
      userHash: hashHubUserId('wargakita', 'rt17', 'user-1'),
      surface: 'chat',
      charge: 46,
    });
    const body = researchBody();
    const res = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'riset-kuota' }),
      body,
    });
    assert.equal(res.status, 429);
    assert.equal((await res.json()).error.code, 'QUOTA_EXCEEDED');
    assert.equal(calls, 0);
  } finally {
    await srv.close();
  }
});

test('research tenant mismatch, konteks, dan query sensitif ditolak', async () => {
  const srv = await startHubTestServer();
  try {
    const mismatch = researchBody({ tenant_id: 'rt15' });
    const mismatchRes = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(mismatch, { idempotencyKey: 'riset-mm' }),
      body: mismatch,
    });
    assert.equal(mismatchRes.status, 403);
    assert.equal((await mismatchRes.json()).error.code, 'TENANT_MISMATCH');

    const withContext = researchBody({
      context: { kind: 'aggregate', data: { total_kk: 120 } },
    });
    const contextRes = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(withContext, { idempotencyKey: 'riset-ctx' }),
      body: withContext,
    });
    assert.equal(contextRes.status, 422);
    assert.equal((await contextRes.json()).error.code, 'CONTEXT_TOO_BROAD');

    const sensitive = researchBody({ query: 'Cek NIK 1234567890123456 ini' });
    const sensitiveRes = await fetch(`${srv.base}/research`, {
      method: 'POST',
      headers: signedHeaders(sensitive, { idempotencyKey: 'riset-sensitif' }),
      body: sensitive,
    });
    assert.equal(sensitiveRes.status, 422);
    assert.equal((await sensitiveRes.json()).error.code, 'CONTEXT_TOO_BROAD');
  } finally {
    await srv.close();
  }
});
