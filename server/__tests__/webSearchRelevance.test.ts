import assert from 'node:assert/strict';
import test from 'node:test';
import { assertHubResearchUsable } from '../hub/research.ts';
import { HubError } from '../hub/schemas.ts';
import {
  countRelevantCitations,
  extractResearchKeywords,
  isGroundingResultUsable,
  runLiveWebResearch,
  simplifyResearchQuery,
  type VerifiedCitation,
} from '../webSearch.ts';

const KTP_QUERY = 'Cari info terbaru syarat membuat KTP baru, sebutkan sumbernya.';
const ALGORITHM_CITATIONS: VerifiedCitation[] = [
  {
    title: 'Apa Itu Algoritma',
    url: 'https://blog.unnes.ac.id/reni/2025/11/07/apa-itu-algoritma/',
    domain: 'blog.unnes.ac.id',
    snippet: 'Algoritma adalah langkah-langkah logis penyelesaian masalah.',
    verified: true,
  },
  {
    title: 'Mengenal Algoritma dalam Pemrograman',
    url: 'https://binus.ac.id/2022/07/mengenal-apa-itu-algoritma-dalam-pemrograman/',
    domain: 'binus.ac.id',
    snippet: 'Algoritma pemrograman untuk pemula.',
    verified: true,
  },
];
const KTP_CITATIONS: VerifiedCitation[] = [
  {
    title: 'Syarat Membuat KTP Baru',
    url: 'https://dukcapil.example.go.id/syarat-ktp-baru',
    domain: 'dukcapil.example.go.id',
    snippet: 'Persyaratan pembuatan KTP-el baru bagi warga yang berusia 17 tahun.',
    verified: true,
  },
];

test('token kunci membuang frasa perintah, stopword, dan suffix locale', () => {
  assert.deepEqual(extractResearchKeywords(KTP_QUERY), ['syarat', 'membuat', 'ktp', 'baru']);
  assert.equal(
    simplifyResearchQuery(`${KTP_QUERY}\nLocale pengguna: id-ID.`),
    'syarat membuat ktp baru'
  );
  assert.match(
    simplifyResearchQuery('Cari info terbaru hari libur nasional bulan depan, sebutkan sumbernya.'),
    /^hari libur nasional (januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember) \d{4}$/
  );
});

test('sitasi algoritma untuk query KTP tidak relevan dan ditolak sebelum charge', () => {
  assert.equal(countRelevantCitations(KTP_QUERY, ALGORITHM_CITATIONS), 0);
  assert.throws(
    () =>
      assertHubResearchUsable({
        query: KTP_QUERY,
        routeSource: 'bing-rss',
        qaStatus: 'approved',
        output: 'Sumber tidak membahas KTP.',
        citations: ALGORITHM_CITATIONS,
      }),
    (err: unknown) =>
      err instanceof HubError && err.status === 502 && err.code === 'PROVIDER_UNAVAILABLE'
  );
});

test('sitasi KTP relevan lolos gerbang hub', () => {
  assert.equal(countRelevantCitations(KTP_QUERY, KTP_CITATIONS), 1);
  assert.equal(
    assertHubResearchUsable({
      query: KTP_QUERY,
      routeSource: 'gemini-grounding',
      qaStatus: 'approved',
      output: 'Syarat membuat KTP baru [1].',
      citations: KTP_CITATIONS,
    }),
    1
  );
});

test('grounding summary tanpa sitasi atau sitasi tak relevan tidak usable', () => {
  assert.equal(isGroundingResultUsable(KTP_QUERY, 'Ringkasan tanpa sumber.', []), false);
  assert.equal(isGroundingResultUsable(KTP_QUERY, 'Ringkasan.', ALGORITHM_CITATIONS), false);
  assert.equal(isGroundingResultUsable(KTP_QUERY, '', KTP_CITATIONS), false);
  assert.equal(isGroundingResultUsable(KTP_QUERY, 'Ringkasan.', KTP_CITATIONS), true);
});

function rss(items: Array<{ title: string; url: string; snippet: string }>): string {
  return `<rss><channel>${items
    .map(
      (i) =>
        `<item><title>${i.title}</title><link>${i.url}</link><description>${i.snippet}</description></item>`
    )
    .join('')}</channel></rss>`;
}

async function withBingOnly<T>(
  handler: (url: string) => Response,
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
  globalThis.fetch = (async (input: RequestInfo | URL) =>
    handler(String(input))) as typeof fetch;
  try {
    return await run();
  } finally {
    globalThis.fetch = originalFetch;
    process.env = savedEnv;
  }
}

test('query kalimat panjang kosong di Bing pertama, retry kata kunci inti berhasil', async () => {
  const queries: string[] = [];
  const result = await withBingOnly(
    (url) => {
      const q = new URL(url).searchParams.get('q') ?? '';
      queries.push(q);
      if (queries.length === 1) return new Response(rss([]), { status: 200 });
      return new Response(
        rss([
          {
            title: 'Hari Libur Nasional Bulan Depan',
            url: 'https://example.go.id/libur-nasional',
            snippet: 'Daftar hari libur nasional dan cuti bersama bulan depan.',
          },
        ]),
        { status: 200 }
      );
    },
    () =>
      runLiveWebResearch({
        query: 'Cari info terbaru hari libur nasional bulan depan, sebutkan sumbernya.',
      })
  );
  assert.equal(queries.length, 2);
  assert.match(queries[1], /^hari libur nasional (januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember) \d{4}$/);
  assert.equal(result.routeSource, 'bing-rss');
  assert.equal(result.relevantCitationCount, 1);
  assert.equal(result.citations.length, 1);
});

test('semua provider kosong/tak relevan tetap local-safe tanpa sitasi', async () => {
  const result = await withBingOnly(
    () =>
      new Response(
        rss([
          {
            title: 'Apa Itu Algoritma',
            url: 'https://example.com/algoritma',
            snippet: 'Algoritma pemrograman dasar.',
          },
        ]),
        { status: 200 }
      ),
    () => runLiveWebResearch({ query: KTP_QUERY })
  );
  assert.equal(result.routeSource, 'local-safe');
  assert.deepEqual(result.citations, []);
  assert.equal(result.relevantCitationCount, 0);
});
