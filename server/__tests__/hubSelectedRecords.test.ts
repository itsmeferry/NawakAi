import assert from 'node:assert/strict';
import test from 'node:test';
import { hashHubUserId } from '../hub/auth.ts';
import { HubError } from '../hub/schemas.ts';
import { hubQuotaDay } from '../hub/quota.ts';
import { chatBody, signedHeaders, startHubTestServer } from './hubTestUtils.ts';

const selectedBody = (overrides: Record<string, unknown> = {}) =>
  chatBody({
    skill: 'draf-surat-dokumen',
    messages: [{ role: 'user', content: 'Buatkan draf pengingat tunggakan per KK.' }],
    context: {
      kind: 'selected_records',
      data: [
        {
          kk_ref: 'KK-01',
          tunggakan: 150000,
          bulan_menunggak: 3,
          kategori_belum_lunas: ['iuran wajib'],
          klasifikasi: 'tetap',
          bulan_bayar_terakhir: '2026-09',
        },
      ],
    },
    ...overrides,
  });

test('selected_records: charge tepat 3 kolam gabungan, replay tanpa dobel', async () => {
  const srv = await startHubTestServer();
  try {
    const body = selectedBody();
    const first = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'selected-1' }),
      body,
    });
    assert.equal(first.status, 200);
    const payload = await first.json();
    assert.equal(payload.usage.charged, 3);
    assert.equal(payload.usage.context_kind, 'selected_records');
    assert.equal(payload.usage.quota.app_day_remaining, 397);
    assert.equal(payload.usage.quota.tenant_day_remaining, 197);
    assert.equal(payload.usage.quota.user_day_remaining, 47);

    const replay = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'selected-1' }),
      body,
    });
    assert.equal(replay.status, 200);
    const replayPayload = await replay.json();
    assert.equal(replayPayload.usage.charged, 3);
    assert.equal(replayPayload.usage.quota.user_day_remaining, 47);
  } finally {
    await srv.close();
  }
});

test('selected_records Tier 3 tetap charge 3, bukan 3+3', async () => {
  const srv = await startHubTestServer({
    runner: async () => ({
      message: 'Draf selesai.',
      tier: 3 as const,
      tierLabel: 'Tier 3 Agentik',
      rerouted: false,
      citations: [],
    }),
  });
  try {
    const body = selectedBody({ route: { tier: 3 } });
    const res = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'selected-tier3' }),
      body,
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).usage.charged, 3);
  } finally {
    await srv.close();
  }
});

test('selected_records gagal: tanpa charge dan idempotency dilepas', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    runner: async () => {
      calls += 1;
      if (calls === 1) throw new HubError(502, 'PROVIDER_UNAVAILABLE', 'Gagal sementara.');
      return {
        message: 'Draf selesai.',
        tier: 1 as const,
        tierLabel: 'Tier 1 Cepat',
        rerouted: false,
        citations: [],
      };
    },
  });
  try {
    const body = selectedBody();
    const failed = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'selected-gagal' }),
      body,
    });
    assert.equal(failed.status, 502);

    const retry = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'selected-gagal' }),
      body,
    });
    assert.equal(retry.status, 200);
    const payload = await retry.json();
    assert.equal(payload.usage.charged, 3);
    assert.equal(payload.usage.quota.user_day_remaining, 47);
  } finally {
    await srv.close();
  }
});

test('selected_records sisa kuota <3: 429 sebelum runner jalan', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    runner: async () => {
      calls += 1;
      return {
        message: 'Tidak boleh jalan.',
        tier: 1 as const,
        tierLabel: 'Tier 1 Cepat',
        rerouted: false,
        citations: [],
      };
    },
  });
  try {
    const day = hubQuotaDay(Date.now(), 'Asia/Jakarta');
    await srv.store.charge({
      day,
      appId: 'wargakita',
      tenantId: 'rt17',
      userHash: hashHubUserId('wargakita', 'rt17', 'user-1'),
      surface: 'chat',
      charge: 48,
    });
    const body = selectedBody();
    const res = await fetch(`${srv.base}/chat`, {
      method: 'POST',
      headers: signedHeaders(body, { idempotencyKey: 'selected-kuota' }),
      body,
    });
    assert.equal(res.status, 429);
    assert.equal((await res.json()).error.code, 'QUOTA_EXCEEDED');
    assert.equal(calls, 0);
  } finally {
    await srv.close();
  }
});

test('selected_records memuat nama/alamat/HP ditolak 422 sebelum runner', async () => {
  let calls = 0;
  const srv = await startHubTestServer({
    runner: async () => {
      calls += 1;
      return {
        message: 'Tidak boleh jalan.',
        tier: 1 as const,
        tierLabel: 'Tier 1 Cepat',
        rerouted: false,
        citations: [],
      };
    },
  });
  try {
    for (const [key, record] of [
      ['nama', { kk_ref: 'KK-01', nama: 'Warga Contoh' }],
      ['alamat', { kk_ref: 'KK-01', alamat: 'Jalan Contoh' }],
      ['hp', { kk_ref: 'KK-01', catatan: '081234567890' }],
    ] as const) {
      const body = selectedBody({ context: { kind: 'selected_records', data: [record] } });
      const res = await fetch(`${srv.base}/chat`, {
        method: 'POST',
        headers: signedHeaders(body, { idempotencyKey: `selected-sensitif-${key}` }),
        body,
      });
      assert.equal(res.status, 422, key);
      assert.equal((await res.json()).error.code, 'CONTEXT_TOO_BROAD', key);
    }
    assert.equal(calls, 0);
  } finally {
    await srv.close();
  }
});

test('capabilities mengumumkan charge selected_records 3 kolam bersama', async () => {
  const srv = await startHubTestServer();
  try {
    const res = await fetch(`${srv.base}/capabilities?user_id=user-1`, {
      headers: signedHeaders(''),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.limits.selected_records_charge, 3);
    assert.equal(body.limits.selected_records_quota_pool, 'shared');
  } finally {
    await srv.close();
  }
});
