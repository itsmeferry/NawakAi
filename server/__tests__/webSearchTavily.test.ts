import assert from 'node:assert/strict';
import test from 'node:test';
import { runLiveWebResearch } from '../webSearch.ts';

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
  opts: { tavilyKey?: string },
  handler: (url: string, init?: RequestInit) => Response,
  run: () => Promise<T>
): Promise<T> {
  const originalFetch = globalThis.fetch;
  const savedEnv = { ...process.env };
  delete process.env.GEMINI_API_KEY;
  delete process.env.OMNIROUTE_ENABLED;
  delete process.env.OMNIROUTE_BASE_URL;
  delete process.env.OMNIROUTE_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.GROQ_API_KEY;
  delete process.env.JINA_API_KEY;
  if (opts.tavilyKey) process.env.TAVILY_API_KEY = opts.tavilyKey;
  else delete process.env.TAVILY_API_KEY;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
    handler(String(input), init)) as typeof fetch;
  try {
    return await run();
  } finally {
    globalThis.fetch = originalFetch;
    process.env = savedEnv;
  }
}

test('Tavily relevan menjadi jalur pertama dengan sitasi dan ringkasan', async () => {
  let tavilyBody: Record<string, unknown> | null = null;
  let tavilyAuth = '';
  const result = await withProviders(
    { tavilyKey: 'test-key' },
    (url, init) => {
      assert.match(url, /api\.tavily\.com\/search/);
      tavilyBody = JSON.parse(String(init?.body));
      tavilyAuth = String((init?.headers as Record<string, string>)?.Authorization ?? '');
      return Response.json({
        results: [
          {
            title: 'Syarat Membuat KTP Baru',
            url: 'https://dukcapil.example.go.id/syarat-ktp-baru',
            content: 'Persyaratan pembuatan KTP-el baru: KK, akta kelahiran, berusia 17 tahun.',
          },
        ],
      });
    },
    () => runLiveWebResearch({ query: KTP_QUERY })
  );
  assert.equal(result.routeSource, 'tavily');
  assert.equal(result.relevantCitationCount, 1);
  assert.equal(result.citations[0].domain, 'dukcapil.example.go.id');
  assert.equal(result.citations[0].verified, true);
  assert.match(result.summary, /Syarat Membuat KTP Baru/);
  assert.equal(tavilyBody?.query, 'syarat membuat ktp baru');
  assert.equal(tavilyBody?.search_depth, 'basic');
  assert.equal(tavilyBody?.max_results, 5);
  assert.equal(tavilyBody?.include_answer, false);
  assert.equal(tavilyAuth, 'Bearer test-key');
});

test('Tavily tak relevan lanjut fallback Bing', async () => {
  const result = await withProviders(
    { tavilyKey: 'test-key' },
    (url) => {
      if (url.includes('api.tavily.com')) {
        return Response.json({
          results: [
            {
              title: 'Apa Itu Algoritma',
              url: 'https://example.com/algoritma',
              content: 'Algoritma pemrograman dasar.',
            },
          ],
        });
      }
      return new Response(BING_KTP, { status: 200 });
    },
    () => runLiveWebResearch({ query: KTP_QUERY })
  );
  assert.equal(result.routeSource, 'bing-rss');
  assert.equal(result.relevantCitationCount, 1);
});

test('Tavily HTTP error lanjut fallback Bing', async () => {
  const result = await withProviders(
    { tavilyKey: 'test-key' },
    (url) => {
      if (url.includes('api.tavily.com')) return new Response('rate limited', { status: 429 });
      return new Response(BING_KTP, { status: 200 });
    },
    () => runLiveWebResearch({ query: KTP_QUERY })
  );
  assert.equal(result.routeSource, 'bing-rss');
});

test('tanpa TAVILY_API_KEY jalur Tavily dilewati persis seperti sebelumnya', async () => {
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
  assert.equal(urls.some((u) => u.includes('tavily')), false);
});
