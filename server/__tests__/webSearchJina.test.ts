import assert from 'node:assert/strict';
import test from 'node:test';
import {
  jakartaTodayLabel,
  resolveRelativeDateQuery,
  runLiveWebResearch,
  simplifyResearchQuery,
} from '../webSearch.ts';

const KTP_QUERY = 'Cari info terbaru syarat membuat KTP baru, sebutkan sumbernya.';

function rss(items: Array<{ title: string; url: string; snippet: string }>): string {
  return `<rss><channel>${items
    .map(
      (i) =>
        `<item><title>${i.title}</title><link>${i.url}</link><description>${i.snippet}</description></item>`
    )
    .join('')}</channel></rss>`;
}

const BING_KTP = rss([
  {
    title: 'Syarat Membuat KTP Baru',
    url: 'https://dukcapil.example.go.id/syarat-ktp-baru',
    snippet: 'Persyaratan pembuatan KTP-el baru bagi warga berusia 17 tahun.',
  },
]);

async function withProviders<T>(
  opts: { tavilyKey?: string; jinaKey?: string },
  handler: (url: string, init?: RequestInit) => Response,
  run: () => Promise<T>
): Promise<T> {
  const originalFetch = globalThis.fetch;
  const savedEnv = { ...process.env };
  for (const k of [
    'GEMINI_API_KEY','OMNIROUTE_ENABLED','OMNIROUTE_BASE_URL','OMNIROUTE_API_KEY',
    'OPENAI_API_KEY','OPENROUTER_API_KEY','GROQ_API_KEY',
  ]) delete process.env[k];
  if (opts.tavilyKey) process.env.TAVILY_API_KEY = opts.tavilyKey;
  else delete process.env.TAVILY_API_KEY;
  if (opts.jinaKey) process.env.JINA_API_KEY = opts.jinaKey;
  else delete process.env.JINA_API_KEY;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
    handler(String(input), init)) as typeof fetch;
  try {
    return await run();
  } finally {
    globalThis.fetch = originalFetch;
    process.env = savedEnv;
  }
}

test('Jina relevan menjadi cadangan setelah Tavily gagal', async () => {
  let jinaUrl = '';
  let jinaAuth = '';
  const result = await withProviders(
    { tavilyKey: 'test-key', jinaKey: 'jina-key' },
    (url, init) => {
      if (url.includes('api.tavily.com')) return new Response('rate limited', { status: 429 });
      assert.match(url, /s\.jina\.ai/);
      jinaUrl = url;
      jinaAuth = String((init?.headers as Record<string, string>)?.Authorization ?? '');
      return Response.json({
        data: [
          {
            title: 'Syarat Membuat KTP Baru',
            url: 'https://dukcapil.example.go.id/syarat-ktp-baru',
            description: 'Persyaratan pembuatan KTP-el baru: KK dan berusia 17 tahun.',
          },
        ],
      });
    },
    () => runLiveWebResearch({ query: KTP_QUERY })
  );
  assert.equal(result.routeSource, 'jina');
  assert.equal(result.relevantCitationCount, 1);
  assert.match(decodeURIComponent(jinaUrl), /syarat membuat ktp baru/);
  assert.equal(jinaAuth, 'Bearer jina-key');
});

test('Jina HTTP error lanjut fallback Bing', async () => {
  const result = await withProviders(
    { jinaKey: 'jina-key' },
    (url) => {
      if (url.includes('s.jina.ai')) return new Response('error', { status: 500 });
      return new Response(BING_KTP, { status: 200 });
    },
    () => runLiveWebResearch({ query: KTP_QUERY })
  );
  assert.equal(result.routeSource, 'bing-rss');
});

test('tanpa JINA_API_KEY jalur Jina dilewati', async () => {
  const urls: string[] = [];
  const result = await withProviders(
    {},
    (url) => {
      urls.push(url);
      return new Response(BING_KTP, { status: 200 });
    },
    () => runLiveWebResearch({ query: KTP_QUERY })
  );
  assert.equal(result.routeSource, 'bing-rss');
  assert.equal(urls.some((u) => u.includes('jina')), false);
});

test('frasa relatif menjadi bulan+tahun eksplisit Asia/Jakarta', () => {
  const now = new Date('2026-12-28T01:00:00Z'); // 08.00 WIB
  assert.equal(jakartaTodayLabel(now), '28 Desember 2026');
  assert.equal(
    resolveRelativeDateQuery('hari libur nasional bulan depan', now),
    'hari libur nasional Januari 2027'
  );
  assert.equal(resolveRelativeDateQuery('libur bulan ini', now), 'libur Desember 2026');
  assert.equal(resolveRelativeDateQuery('jadwal tahun depan', now), 'jadwal 2027');
  assert.equal(resolveRelativeDateQuery('syarat membuat KTP baru', now), 'syarat membuat KTP baru');
});

test('query kata kunci memuat bulan eksplisit untuk bulan depan', () => {
  const simplified = simplifyResearchQuery(
    'Cari info terbaru hari libur nasional bulan depan, sebutkan sumbernya.'
  );
  // Bergantung tanggal jalan test; yang wajib: frasa relatif hilang.
  assert.doesNotMatch(simplified, /bulan depan/);
  assert.match(simplified, /libur nasional/);
});
