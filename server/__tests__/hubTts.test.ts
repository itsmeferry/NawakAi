import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildHubGreetingText,
  greetingPeriodAt,
  parseHubTtsRequest,
  type HubTtsResult,
  type HubTtsRunner,
} from '../hub/tts.ts';
import { HubError } from '../hub/schemas.ts';
import { getTool } from '../toolRegistry.ts';
import { evaluateToolPermission } from '../toolPermission.ts';
import { hubTestConfig, signedHeaders, startHubTestServer } from './hubTestUtils.ts';

// Senin 28 Desember 2026 13.41 WIB (siang).
const NOW = Date.UTC(2026, 11, 28, 6, 41, 0);
const TS = String(Math.floor(NOW / 1000));

function ttsConfig() {
  const config = hubTestConfig();
  config.credentials[0].scopes = ['chat', 'chat:stream', 'research', 'tts'];
  return config;
}

function ttsBody(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    app_id: 'wargakita',
    tenant_id: 'rt17',
    user: { id: 'user-1', role: 'pak_rt' },
    voice: 'nadia',
    greeting: { display_name: 'Pak Ferry', tenant_label: 'RT 17', context: 'umum' },
    ...overrides,
  });
}

function fakeResult(cache: HubTtsResult['cache']): HubTtsResult {
  return {
    audio: Buffer.from([0xff, 0xfb, 0x90, 0x00, 1, 2, 3]),
    cache,
    provider: cache === 'generated' ? 'elevenlabs' : 'cache',
    spokenText: 'Selamat siang, Pak Ferry. Selamat datang di WargaKITA RT 17. Ada yang bisa kubantu hari ini?',
    voice: 'nadia',
    style: 'santai',
    textHash: 'abc123',
  };
}

test('greeting tersusun deterministik dari jam/nama/tenant/konteks', () => {
  assert.equal(greetingPeriodAt(NOW), 'siang');
  assert.equal(greetingPeriodAt(Date.UTC(2026, 11, 28, 0, 0, 0)), 'pagi'); // 07.00 WIB
  assert.equal(greetingPeriodAt(Date.UTC(2026, 11, 28, 14, 0, 0)), 'malam'); // 21.00 WIB
  const request = parseHubTtsRequest(JSON.parse(ttsBody()));
  const greeting = buildHubGreetingText(request, NOW);
  assert.equal(greeting.period, 'siang');
  assert.equal(greeting.style, 'santai');
  assert.match(greeting.text, /Selamat siang, Pak Ferry\./);
  assert.match(greeting.text, /WargaKITA RT 17/);
  const malam = buildHubGreetingText(
    parseHubTtsRequest(
      JSON.parse(ttsBody({ greeting: { period: 'malam', context: 'kas' } }))
    ),
    NOW
  );
  assert.equal(malam.style, 'malam');
  assert.match(malam.text, /cek kas/);
});

test('validasi menolak teks bebas, voice asing, nama berisi nomor panjang/URL', () => {
  for (const body of [
    { text: 'bacakan ini' },
    { voice: 'suara-lain' },
    { greeting: { display_name: 'Ferry 081234567890' } },
    { greeting: { display_name: 'https://contoh.id' } },
    { greeting: { context: 'bebas' } },
    { greeting: { period: 'subuh' } },
  ]) {
    assert.throws(
      () => parseHubTtsRequest({ ...JSON.parse(ttsBody()), ...body }),
      (err: unknown) => err instanceof HubError && err.status === 422
    );
  }
});

test('generate baru charge 1, audio biner + header teks/cache/kuota', async () => {
  let runnerCalls = 0;
  const runner: HubTtsRunner = async () => {
    runnerCalls += 1;
    return fakeResult('generated');
  };
  const srv = await startHubTestServer({
    config: ttsConfig(),
    ttsRunner: runner,
    ttsPeek: async () => null,
    now: () => NOW,
  });
  try {
    const body = ttsBody();
    const res = await fetch(`${srv.base}/tts`, {
      method: 'POST',
      headers: signedHeaders(body, { timestamp: TS, idempotencyKey: 'tts-1' }),
      body,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /audio\/mpeg/);
    assert.equal(res.headers.get('x-nawak-voice'), 'nadia');
    assert.equal(res.headers.get('x-nawak-cache'), 'generated');
    assert.equal(res.headers.get('x-nawak-charged'), '1');
    assert.match(
      decodeURIComponent(res.headers.get('x-nawak-greeting-text') ?? ''),
      /Selamat siang, Pak Ferry/
    );
    const audio = Buffer.from(await res.arrayBuffer());
    assert.equal(audio.length, 7);
    assert.equal(runnerCalls, 1);
    const usage = await srv.store.getUsage({
      day: '2026-12-28',
      appId: 'wargakita',
      tenantId: 'rt17',
    });
    assert.equal(usage.app_used, 1);
  } finally {
    await srv.close();
  }
});

test('cache hit charge 0 dan runner generate tidak dipanggil', async () => {
  let runnerCalls = 0;
  const srv = await startHubTestServer({
    config: ttsConfig(),
    ttsRunner: async () => {
      runnerCalls += 1;
      return fakeResult('generated');
    },
    ttsPeek: async () => fakeResult('memory'),
    now: () => NOW,
  });
  try {
    const body = ttsBody();
    const res = await fetch(`${srv.base}/tts`, {
      method: 'POST',
      headers: signedHeaders(body, { timestamp: TS, idempotencyKey: 'tts-cache-1' }),
      body,
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-nawak-cache'), 'memory');
    assert.equal(res.headers.get('x-nawak-charged'), '0');
    await res.arrayBuffer();
    assert.equal(runnerCalls, 0);
    const usage = await srv.store.getUsage({
      day: '2026-12-28',
      appId: 'wargakita',
      tenantId: 'rt17',
    });
    assert.equal(usage.app_used, 0);
  } finally {
    await srv.close();
  }
});

test('tanpa scope tts ditolak 403 sebelum runner; tenant mismatch 403', async () => {
  let runnerCalls = 0;
  const srv = await startHubTestServer({
    ttsRunner: async () => {
      runnerCalls += 1;
      return fakeResult('generated');
    },
    ttsPeek: async () => null,
    now: () => NOW,
  });
  try {
    const body = ttsBody();
    const res = await fetch(`${srv.base}/tts`, {
      method: 'POST',
      headers: signedHeaders(body, { timestamp: TS, idempotencyKey: 'tts-noscope' }),
      body,
    });
    assert.equal(res.status, 403);
    const json = (await res.json()) as { error: { code: string } };
    assert.equal(json.error.code, 'SCOPE_NOT_GRANTED');
    assert.equal(runnerCalls, 0);
  } finally {
    await srv.close();
  }

  const srv2 = await startHubTestServer({
    config: ttsConfig(),
    ttsRunner: async () => fakeResult('generated'),
    ttsPeek: async () => null,
    now: () => NOW,
  });
  try {
    const body = ttsBody({ tenant_id: 'rt15' });
    const res = await fetch(`${srv2.base}/tts`, {
      method: 'POST',
      headers: signedHeaders(body, { timestamp: TS, idempotencyKey: 'tts-mismatch' }),
      body,
    });
    assert.equal(res.status, 403);
  } finally {
    await srv2.close();
  }
});

test('provider gagal tanpa charge (klien fallback statis)', async () => {
  const srv = await startHubTestServer({
    config: ttsConfig(),
    ttsRunner: async () => {
      throw new HubError(502, 'PROVIDER_UNAVAILABLE', 'Suara sapaan belum bisa dibuat.');
    },
    ttsPeek: async () => null,
    now: () => NOW,
  });
  try {
    const body = ttsBody();
    const res = await fetch(`${srv.base}/tts`, {
      method: 'POST',
      headers: signedHeaders(body, { timestamp: TS, idempotencyKey: 'tts-gagal' }),
      body,
    });
    assert.equal(res.status, 502);
    const usage = await srv.store.getUsage({
      day: '2026-12-28',
      appId: 'wargakita',
      tenantId: 'rt17',
    });
    assert.equal(usage.app_used, 0);
  } finally {
    await srv.close();
  }
});

test('capabilities mengumumkan tts dan permission hub sempit', async () => {
  const srv = await startHubTestServer({
    config: ttsConfig(),
    ttsPeek: async () => null,
    now: () => NOW,
  });
  try {
    const res = await fetch(`${srv.base}/capabilities`, {
      headers: signedHeaders('', { timestamp: TS }),
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      surfaces: Array<{ id: string; enabled: boolean; granted: boolean }>;
      tts: { granted: boolean; generate_charge: number; cache_hit_charge: number; voices: string[] };
      limits: { tts_generate_charge: number; tts_cache_hit_charge: number };
    };
    const surface = json.surfaces.find((s) => s.id === 'tts');
    assert.equal(surface?.enabled, true);
    assert.equal(surface?.granted, true);
    assert.equal(json.tts.granted, true);
    assert.deepEqual(json.tts.voices, ['nadia', 'arga', 'sena']);
    assert.equal(json.limits.tts_generate_charge, 1);
    assert.equal(json.limits.tts_cache_hit_charge, 0);
  } finally {
    await srv.close();
  }
  const tool = getTool('suara-tts');
  assert.ok(tool);
  assert.equal(
    evaluateToolPermission(tool, { surface: 'hub', tenantId: 'rt17' }).effect,
    'allow'
  );
  assert.equal(
    evaluateToolPermission(tool, { surface: 'hub', role: 'guest' }).effect,
    'deny'
  );
});
