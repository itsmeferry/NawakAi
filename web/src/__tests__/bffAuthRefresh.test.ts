import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Mock localStorage sebelum modul bffClient dipakai.
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const {
  ACCESS_TOKEN_REFRESH_SKEW_MS,
  bffClient,
  ensureFreshAccessToken,
  fetchBffStream,
  isTrustedBffBaseUrl,
  loadStoredBffSession,
  saveStoredBffSession,
  DEFAULT_NATIVE_BFF_URL,
} = await import('../services/bffClient');

const user = { id: 'u1', email: 'a@b.id', displayName: 'A', role: 'member' as const, isGuest: false };

function seedSession(accessToken: string, refreshToken: string, expiresInMs: number) {
  saveStoredBffSession({
    accessToken,
    accessExpiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    refreshToken,
    refreshExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    user,
  });
}

function sessionResponse(accessToken: string, refreshToken: string) {
  return new Response(
    JSON.stringify({
      accessToken,
      accessExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      refreshToken,
      refreshExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      user,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

interface RecordedCall {
  url: string;
  authorization: string | null;
  body: string;
}

function mockFetch(handler: (call: RecordedCall) => Promise<Response> | Response) {
  const calls: RecordedCall[] = [];
  (globalThis as Record<string, unknown>).fetch = async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    const call: RecordedCall = {
      url: String(url),
      authorization: headers.get('Authorization'),
      body: typeof init.body === 'string' ? init.body : '',
    };
    calls.push(call);
    return handler(call);
  };
  return calls;
}

const tick = () => new Promise((r) => setTimeout(r, 10));

test('skew 60 detik: token segar tidak refresh, token mepet refresh proaktif', async () => {
  assert.equal(ACCESS_TOKEN_REFRESH_SKEW_MS, 60_000);
  seedSession('access-fresh', 'refresh-1', ACCESS_TOKEN_REFRESH_SKEW_MS + 120_000);
  let calls = mockFetch(() => sessionResponse('access-new', 'refresh-2'));
  assert.equal(await ensureFreshAccessToken(), 'access-fresh');
  assert.equal(calls.length, 0);

  seedSession('access-stale', 'refresh-1', 30_000);
  calls = mockFetch(() => sessionResponse('access-new', 'refresh-2'));
  assert.equal(await ensureFreshAccessToken(), 'access-new');
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/auth\/refresh$/);
  assert.equal(loadStoredBffSession()?.refreshToken, 'refresh-2');
});

test('refresh single-flight: pemanggil konkuren berbagi satu rotasi', async () => {
  seedSession('access-stale', 'refresh-1', 10_000);
  let refreshCount = 0;
  mockFetch(async (call) => {
    if (call.url.endsWith('/auth/refresh')) {
      refreshCount += 1;
      await tick();
      return sessionResponse('access-new', 'refresh-2');
    }
    return new Response('{}', { status: 200 });
  });
  const results = await Promise.all([
    ensureFreshAccessToken(),
    ensureFreshAccessToken(),
    ensureFreshAccessToken(),
  ]);
  assert.deepEqual(results, ['access-new', 'access-new', 'access-new']);
  assert.equal(refreshCount, 1);
  assert.equal(loadStoredBffSession()?.accessToken, 'access-new');
});

test('stream 401 konkuren: satu refresh, keduanya retry dengan token pemenang', async () => {
  seedSession('access-old', 'refresh-1', 3_600_000);
  let refreshCount = 0;
  const calls = mockFetch(async (call) => {
    if (call.url.endsWith('/auth/refresh')) {
      refreshCount += 1;
      await tick();
      return sessionResponse('access-new', 'refresh-2');
    }
    if (call.authorization === 'Bearer access-old') {
      return new Response('{}', { status: 401 });
    }
    return new Response('data: {"delta":"halo"}\n\n', { status: 200 });
  });
  const [a, b] = await Promise.all([
    fetchBffStream('/chat/stream', { method: 'POST', body: '{}' }),
    fetchBffStream('/chat/stream', { method: 'POST', body: '{}' }),
  ]);
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.equal(refreshCount, 1);
  assert.equal(loadStoredBffSession()?.refreshToken, 'refresh-2');
  assert.ok(calls.some((c) => c.authorization === 'Bearer access-new'));
});

test('refresh 5xx dan jaringan putus tidak menghapus sesi', async () => {
  seedSession('access-stale', 'refresh-1', 10_000);
  mockFetch(() => new Response('{}', { status: 503 }));
  assert.equal(await ensureFreshAccessToken(), 'access-stale');
  assert.equal(loadStoredBffSession()?.refreshToken, 'refresh-1');

  seedSession('access-stale', 'refresh-1', 10_000);
  mockFetch(() => {
    throw new TypeError('fetch failed');
  });
  assert.equal(await ensureFreshAccessToken(), 'access-stale');
  assert.equal(loadStoredBffSession()?.refreshToken, 'refresh-1');
});

test('refresh ditolak definitif menghapus sesi yang memang sudah mati', async () => {
  seedSession('access-stale', 'refresh-dead', 10_000);
  mockFetch(() => new Response('{}', { status: 401 }));
  assert.equal(await ensureFreshAccessToken(), undefined);
  assert.equal(loadStoredBffSession(), null);
});

test('jangan hapus sesi hasil rotasi pemenang saat refresh kita ditolak', async () => {
  seedSession('access-stale', 'refresh-1', 10_000);
  mockFetch(() => {
    // Tab lain menang rotasi selagi request kita berjalan.
    seedSession('access-winner', 'refresh-winner', 3_600_000);
    return new Response('{}', { status: 401 });
  });
  assert.equal(await ensureFreshAccessToken(), 'access-winner');
  assert.equal(loadStoredBffSession()?.refreshToken, 'refresh-winner');
});

test('rotasi sukses tidak menimpa sesi pemenang / login baru', async () => {
  seedSession('access-stale', 'refresh-1', 10_000);
  mockFetch(() => {
    seedSession('access-winner', 'refresh-winner', 3_600_000);
    return sessionResponse('access-ours', 'refresh-ours');
  });
  assert.equal(await ensureFreshAccessToken(), 'access-winner');
  assert.equal(loadStoredBffSession()?.accessToken, 'access-winner');
});

test('bffRequest refresh proaktif sebelum request utama', async () => {
  seedSession('access-stale', 'refresh-1', 10_000);
  const calls = mockFetch((call) => {
    if (call.url.endsWith('/auth/refresh')) return sessionResponse('access-new', 'refresh-2');
    return new Response(JSON.stringify({ user, quota: {} }), { status: 200 });
  });
  await bffClient.getMe();
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /\/auth\/refresh$/);
  assert.match(calls[1].url, /\/auth\/me$/);
  assert.equal(calls[1].authorization, 'Bearer access-new');
});

test('synthesizeVoice refresh proaktif dan retry sekali setelah 401', async () => {
  seedSession('access-stale', 'refresh-1', 10_000);
  let calls = mockFetch((call) => {
    if (call.url.endsWith('/auth/refresh')) return sessionResponse('access-new', 'refresh-2');
    return new Response(new Uint8Array([1, 2, 3]), {
      status: 200,
      headers: { 'x-nawak-tts-cache': 'hit' },
    });
  });
  const out = await bffClient.synthesizeVoice({ text: 'halo', voice: 'nadia', style: 'santai' });
  assert.equal(out.cache, 'hit');
  assert.equal(calls[1].authorization, 'Bearer access-new');

  seedSession('access-old', 'refresh-1', 3_600_000);
  calls = mockFetch((call) => {
    if (call.url.endsWith('/auth/refresh')) return sessionResponse('access-new', 'refresh-2');
    if (call.authorization === 'Bearer access-old') return new Response('{}', { status: 401 });
    return new Response(new Uint8Array([1]), { status: 200 });
  });
  await bffClient.synthesizeVoice({ text: 'halo', voice: 'nadia', style: 'santai' });
  assert.equal(calls.filter((c) => c.url.endsWith('/voice/tts')).length, 2);
});

test('fetchBffStream menerima baseUrl tepercaya eksplisit, menolak host asing', async () => {
  seedSession('access-fresh', 'refresh-1', 3_600_000);
  const nativeBase = `${DEFAULT_NATIVE_BFF_URL}/api/bff/v1`;
  assert.equal(isTrustedBffBaseUrl(nativeBase), true);
  assert.equal(isTrustedBffBaseUrl('https://evil.example/api/bff/v1'), false);

  const calls = mockFetch(() => new Response('data: {"delta":"x"}\n\n', { status: 200 }));
  const res = await fetchBffStream(
    '/orchestrator/run',
    { method: 'POST', body: '{}' },
    { baseUrl: nativeBase }
  );
  assert.equal(res.status, 200);
  assert.equal(calls[0].url, `${nativeBase}/orchestrator/run`);
  assert.equal(calls[0].authorization, 'Bearer access-fresh');

  await assert.rejects(
    fetchBffStream('/orchestrator/run', { method: 'POST', body: '{}' }, { baseUrl: 'https://evil.example/api/bff/v1' }),
    /UNTRUSTED_BFF_BASE_URL/
  );
  assert.equal(calls.length, 1, 'token tidak boleh terkirim ke host asing');
});

test('penolakan refresh dari host fallback tidak menghapus sesi host utama', async () => {
  seedSession('access-stale', 'refresh-1', 10_000);
  const nativeBase = `${DEFAULT_NATIVE_BFF_URL}/api/bff/v1`;
  mockFetch((call) => {
    if (call.url.endsWith('/auth/refresh')) return new Response('{}', { status: 401 });
    return new Response('{}', { status: 200 });
  });
  const res = await fetchBffStream(
    '/orchestrator/stream',
    { method: 'POST', body: '{}' },
    { baseUrl: nativeBase }
  );
  assert.equal(res.status, 200);
  assert.equal(loadStoredBffSession()?.refreshToken, 'refresh-1');
});

test('VoiceCalibrationDrawer: helper ber-auth, route Voice Tier 1, TTFA hanya delta', () => {
  const src = readFileSync(
    fileURLToPath(new URL('../components/VoiceCalibrationDrawer.tsx', import.meta.url)),
    'utf8'
  );
  assert.ok(src.includes("fetchBffStream(\n        '/chat/stream'"));
  assert.ok(src.includes("resolveAgentRoute({ surface: 'Voice', tier: 'fast_agent', branch: 'voice' })"));
  assert.equal(/(^|[^a-zA-Z])fetch\(/.test(src), false, 'tidak ada fetch mentah');
  assert.ok(src.includes('if (!res.ok)'), 'TTFA tidak diukur dari respons error');
  assert.ok(src.includes("typeof data.delta === 'string'"), 'TTFA menunggu delta teks');
  assert.ok(src.includes('ttfaError'), 'timeout/abort/error ditampilkan jujur');
  assert.ok(src.includes('benchmarkAbortRef'), 'benchmark dapat dibatalkan');
});

test('StudioWorkspaceView: fallback native + orchestrator/run selalu helper ber-auth', () => {
  const src = readFileSync(
    fileURLToPath(new URL('../components/StudioWorkspaceView.tsx', import.meta.url)),
    'utf8'
  );
  assert.equal(/(^|[^a-zA-Z])fetch\(/.test(src), false, 'tidak ada fetch mentah');
  assert.ok(src.includes("doFetchWithTimeout('/orchestrator/stream', streamBody)"));
  assert.ok(src.includes("doFetchWithTimeout('/orchestrator/run', runBody)"));
  assert.ok(src.includes('{ baseUrl, timeoutMs: 45000 }'), 'baseUrl kandidat diteruskan eksplisit');
  assert.ok(src.includes('`${DEFAULT_NATIVE_BFF_URL}/api/bff/v1`'), 'kandidat fallback native tetap ada');
});
