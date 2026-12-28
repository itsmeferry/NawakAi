import { GoogleGenAI } from '@google/genai';
import { OMNIROUTE_MAX_TIMEOUT_MS, serverConfig } from './config.ts';
import {
  extractHttpStatus,
  generateChatCompletion,
  recordLlmDiagnosticError,
  recordLlmDiagnosticSuccess,
  sanitizeLogError,
} from './omnirouteClient.ts';
import { dataStore } from './store.ts';

export interface VerifiedCitation {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  verified: boolean;
}

export interface ResearchSearchResult {
  query: string;
  summary: string;
  citations: VerifiedCitation[];
  routeSource: 'tavily' | 'jina' | 'omniroute' | 'gemini-grounding' | 'bing-rss' | 'local-safe';
  relevantCitationCount?: number;
}

// --- Gerbang relevansi sitasi -------------------------------------------
// Provider pencarian bisa meleset total (kasus live 2026-12-28: query
// syarat KTP menghasilkan sitasi algoritma). Sitasi dianggap relevan
// bila memuat token kunci query di judul/snippet/URL. Aturan token:
// - frasa perintah ("cari info terbaru", "sebutkan sumbernya"), suffix
//   locale, dan stopword Indonesia dibuang;
// - token cocok persis, atau berbagi awalan 5 huruf untuk token >=5
//   huruf (membuat/pembuatan) agar sinonim turunan tidak selalu ditolak;
// - query dengan >=3 token kunci butuh >=2 token cocok pada sitasi yang
//   sama, kecuali satu token akronim (huruf kapital di query asli,
//   mis. KTP) yang sendirian sudah cukup khas.
const RESEARCH_STOPWORDS = new Set([
  'cari','carikan','info','informasi','terbaru','sebutkan','sumbernya','sumber',
  'locale','pengguna','tolong','buatkan','buat','apa','apakah','bagaimana','kapan',
  'dimana','di','mana','siapa','mengapa','kenapa','yang','dan','atau','untuk',
  'dengan','dari','pada','dalam','ini','itu','saya','aku','anda','kamu','ada',
  'adalah','akan','bisa','dapat','harus','perlu','tentang','mengenai','jelaskan',
  'berikan','tampilkan','cek','lihat','riset','penelitian','web','internet','online',
  'the','a','an','of','to','in','on','for','and','or','is','are','what','how','when',
]);

function normalizeResearchText(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function extractResearchKeywords(query: string): string[] {
  const withoutLocale = query.replace(/\n?locale pengguna:\s*[a-z-]+\.?/gi, ' ');
  const tokens = normalizeResearchText(withoutLocale).split(/[^a-z0-9]+/).filter(Boolean);
  return [...new Set(tokens.filter((t) => t.length >= 3 && !RESEARCH_STOPWORDS.has(t)))];
}

export function simplifyResearchQuery(query: string): string {
  return extractResearchKeywords(resolveRelativeDateQuery(query)).join(' ');
}

// --- Tanggal relatif -----------------------------------------------------
// Kasus live 2026-12-28: "hari libur nasional bulan depan" dijawab
// Maret 2026 dari artikel basi karena provider tidak tahu hari ini.
// Frasa relatif diubah menjadi bulan+tahun eksplisit menurut
// Asia/Jakarta sebelum pencarian; query biasa tidak berubah.
const ID_MONTHS = [
  'Januari','Februari','Maret','April','Mei','Juni',
  'Juli','Agustus','September','Oktober','November','Desember',
];

function jakartaDateParts(now: Date): { day: number; month: number; year: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', year: 'numeric',
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((x) => x.type === t)?.value ?? '0');
  return { day: get('day'), month: get('month'), year: get('year') };
}

export function jakartaTodayLabel(now: Date = new Date()): string {
  const { day, month, year } = jakartaDateParts(now);
  return `${day} ${ID_MONTHS[month - 1]} ${year}`;
}

export function resolveRelativeDateQuery(query: string, now: Date = new Date()): string {
  const { day, month, year } = jakartaDateParts(now);
  const monthLabel = (offset: number) => {
    const idx = month - 1 + offset;
    return `${ID_MONTHS[((idx % 12) + 12) % 12]} ${year + Math.floor(idx / 12)}`;
  };
  const weekAhead = new Date(Date.UTC(year, month - 1, day + 7));
  const weekLabel = `${weekAhead.getUTCDate()} ${ID_MONTHS[weekAhead.getUTCMonth()]} ${weekAhead.getUTCFullYear()}`;
  return query
    .replace(/\bbulan depan\b/gi, monthLabel(1))
    .replace(/\bbulan ini\b/gi, monthLabel(0))
    .replace(/\btahun depan\b/gi, String(year + 1))
    .replace(/\btahun ini\b/gi, String(year))
    .replace(/\bminggu depan\b/gi, `pekan ${weekLabel}`);
}

function researchTokenMatches(keyword: string, citationTokens: Set<string>): boolean {
  if (citationTokens.has(keyword)) return true;
  if (keyword.length < 5) return false;
  const prefix = keyword.slice(0, 5);
  for (const token of citationTokens) {
    if (token.length >= 5 && token.slice(0, 5) === prefix) return true;
  }
  return false;
}

export function countRelevantCitations(
  query: string,
  citations: Array<Pick<VerifiedCitation, 'title' | 'url' | 'snippet'>>
): number {
  const keywords = extractResearchKeywords(query);
  if (keywords.length === 0 || citations.length === 0) return 0;
  const acronyms = new Set(
    (query.match(/\b[A-Z]{2,}\b/g) ?? []).map((t) => t.toLowerCase())
  );
  let relevant = 0;
  for (const citation of citations) {
    const text = normalizeResearchText(`${citation.title} ${citation.snippet} ${citation.url}`);
    const citationTokens = new Set(text.split(/[^a-z0-9]+/).filter(Boolean));
    const matched = keywords.filter((k) => researchTokenMatches(k, citationTokens));
    const hasAcronym = matched.some((k) => acronyms.has(k));
    if (hasAcronym || matched.length >= Math.min(2, keywords.length)) relevant += 1;
  }
  return relevant;
}

export function isGroundingResultUsable(
  query: string,
  summary: string,
  citations: VerifiedCitation[]
): boolean {
  return Boolean(summary.trim()) && citations.length > 0 && countRelevantCitations(query, citations) > 0;
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}


export interface BingRssItem {
  title: string;
  url: string;
  snippet: string;
}

function decodeXmlText(raw: string): string {
  const unwrapped = raw
    .trim()
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  return unwrapped
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseBingRssItems(xml: string, limit = 5): BingRssItem[] {
  const items: BingRssItem[] = [];
  const seen = new Set<string>();
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRe.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const pick = (tag: string): string => {
      const m = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
      return m ? decodeXmlText(m[1]) : '';
    };
    const url = pick('link');
    if (!/^https?:\/\//i.test(url) || seen.has(url)) continue;
    seen.add(url);
    items.push({
      title: pick('title') || extractDomain(url),
      url,
      snippet: pick('description'),
    });
  }
  return items;
}


async function summarizeSearchItems(params: {
  userId?: string;
  query: string;
  items: Array<{ title: string; url: string; snippet: string }>;
  logTag: string;
}): Promise<string> {
  let summary = '';
  try {
    const sourceList = params.items
      .map((item, i) => `[${i + 1}] ${item.title} (${extractDomain(item.url)})\n${item.snippet}`)
      .join('\n\n');
    const completion = await generateChatCompletion({
      userId: params.userId,
      prompt:
        `Tanggal hari ini: ${jakartaTodayLabel()} (Asia/Jakarta); frasa waktu relatif dihitung dari tanggal ini.\n` +
        `Susun ringkasan riset web dalam Bahasa Indonesia untuk pertanyaan: "${params.query}".\n` +
        `Gunakan HANYA sumber berikut, jangan menambah fakta di luar sumber. ` +
        `Tulis poin-poin temuan utama. ATURAN SITASI WAJIB: setiap kalimat/poin yang memuat angka, harga, persen, atau tanggal HARUS diakhiri penanda [n] dari sumber yang benar-benar memuat angka/tanggal itu, contoh: "Harga emas Rp2.160.694 per gram [1]." Dilarang angka/tanggal tanpa penanda. Angka turunan hasil hitungan/konversi (mis. per gram dari per ons, selisih/persen dua harga) wajib dinyatakan sebagai hitungan dari angka sumber asalnya dengan penanda sumber itu, contoh: "Setara sekitar Rp69.000 per gram (hasil hitungan dari harga per ons [1])." Dilarang menyajikan angka turunan seolah dikutip langsung; bila tidak bisa ditelusur ke sumber, jangan tulis angkanya.\n\n${sourceList}`,
      comboTier: 'combo-structured',
    });
    summary = (completion.text ?? '').trim();
    if (completion.routeSource === 'local-safe') summary = '';
  } catch (err) {
    console.warn('[%s] summarizer failed reason=%s', params.logTag, sanitizeLogError(err));
    summary = '';
  }
  if (!summary) {
    summary =
      `Hasil pencarian web untuk **"${params.query}"**:\n\n` +
      params.items
        .map(
          (item, i) =>
            `${i + 1}. **${item.title}** (${extractDomain(item.url)})` +
            (item.snippet ? `\n   ${item.snippet}` : '')
        )
        .join('\n');
  }
  return summary;
}

async function runTavilyResearch(params: {
  userId?: string;
  query: string;
  start: number;
}): Promise<ResearchSearchResult | null> {
  const apiKey = serverConfig.tavilyApiKey;
  if (!apiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const searchQuery = simplifyResearchQuery(params.query) || params.query;
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        query: searchQuery,
        search_depth: 'basic',
        max_results: 5,
        include_answer: false,
      }),
    });
    if (!res.ok) {
      console.warn('[tavily] http failure status=%d', res.status);
      return null;
    }
    const json = (await res.json()) as {
      results?: Array<{ title?: string; url?: string; content?: string }>;
    };
    const seen = new Set<string>();
    const items = (json.results ?? [])
      .filter((r) => typeof r.url === 'string' && /^https?:\/\//i.test(r.url) && !seen.has(r.url))
      .map((r) => {
        seen.add(r.url!);
        return {
          title: (r.title || extractDomain(r.url!)).trim(),
          url: r.url!.trim(),
          snippet: (r.content || '').trim(),
        };
      })
      .slice(0, 5);
    if (items.length === 0) {
      console.warn('[tavily] empty results');
      return null;
    }
    const citations: VerifiedCitation[] = items.map((item) => ({
      title: item.title,
      url: item.url,
      domain: extractDomain(item.url),
      snippet: item.snippet || 'Sumber dari hasil pencarian web.',
      verified: true,
    }));
    const relevantCitationCount = countRelevantCitations(params.query, citations);
    if (relevantCitationCount === 0) {
      console.warn('[tavily] irrelevant citations count=%d relevant=0', citations.length);
      return null;
    }
    const summary = await summarizeSearchItems({
      userId: params.userId,
      query: params.query,
      items,
      logTag: 'tavily',
    });
    await dataStore.addAuditLog({
      user_id: params.userId ?? null,
      job_id: null,
      operation: 'research.search',
      route_source: 'tavily',
      model_name: 'tavily-search-basic',
      latency_ms: Date.now() - params.start,
      status: 'ok',
      error_code: null,
    });
    return { query: params.query, summary, citations, routeSource: 'tavily', relevantCitationCount };
  } catch (err) {
    console.warn(
      '[tavily] request error reason=%s',
      controller.signal.aborted ? 'TIMEOUT after 10000ms' : sanitizeLogError(err)
    );
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function runJinaResearch(params: {
  userId?: string;
  query: string;
  start: number;
}): Promise<ResearchSearchResult | null> {
  const apiKey = serverConfig.jinaApiKey;
  if (!apiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const searchQuery = simplifyResearchQuery(params.query) || params.query;
    const res = await fetch(`https://s.jina.ai/?q=${encodeURIComponent(searchQuery)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn('[jina] http failure status=%d', res.status);
      return null;
    }
    const json = (await res.json()) as {
      data?: Array<{ title?: string; url?: string; description?: string; content?: string }>;
    };
    const seen = new Set<string>();
    const items = (json.data ?? [])
      .filter((r) => typeof r.url === 'string' && /^https?:\/\//i.test(r.url) && !seen.has(r.url))
      .map((r) => {
        seen.add(r.url!);
        return {
          title: (r.title || extractDomain(r.url!)).trim(),
          url: r.url!.trim(),
          snippet: (r.description || r.content || '').trim().slice(0, 600),
        };
      })
      .slice(0, 5);
    if (items.length === 0) {
      console.warn('[jina] empty results');
      return null;
    }
    const citations: VerifiedCitation[] = items.map((item) => ({
      title: item.title,
      url: item.url,
      domain: extractDomain(item.url),
      snippet: item.snippet || 'Sumber dari hasil pencarian web.',
      verified: true,
    }));
    const relevantCitationCount = countRelevantCitations(params.query, citations);
    if (relevantCitationCount === 0) {
      console.warn('[jina] irrelevant citations count=%d relevant=0', citations.length);
      return null;
    }
    const summary = await summarizeSearchItems({
      userId: params.userId,
      query: params.query,
      items,
      logTag: 'jina',
    });
    await dataStore.addAuditLog({
      user_id: params.userId ?? null,
      job_id: null,
      operation: 'research.search',
      route_source: 'jina',
      model_name: 'jina-search',
      latency_ms: Date.now() - params.start,
      status: 'fallback',
      error_code: null,
    });
    return { query: params.query, summary, citations, routeSource: 'jina', relevantCitationCount };
  } catch (err) {
    console.warn(
      '[jina] request error reason=%s',
      controller.signal.aborted ? 'TIMEOUT after 10000ms' : sanitizeLogError(err)
    );
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function runBingRssResearch(params: {
  userId?: string;
  query: string;
  start: number;
}): Promise<ResearchSearchResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const url = `https://www.bing.com/search?format=rss&cc=ID&setlang=id-ID&mkt=id-ID&q=${encodeURIComponent(params.query)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn('[bing-rss] http failure status=%d', res.status);
      return null;
    }
    const xml = await res.text();
    const items = parseBingRssItems(xml, 5);
    if (items.length === 0) {
      console.warn('[bing-rss] empty items');
      return null;
    }
    const citations: VerifiedCitation[] = items.map((item) => ({
      title: item.title,
      url: item.url,
      domain: extractDomain(item.url),
      snippet: item.snippet || 'Sumber dari hasil pencarian web.',
      verified: true,
    }));
    const relevantCitationCount = countRelevantCitations(params.query, citations);
    if (relevantCitationCount === 0) {
      console.warn('[bing-rss] irrelevant citations count=%d relevant=0', citations.length);
      return null;
    }

    const summary = await summarizeSearchItems({
      userId: params.userId,
      query: params.query,
      items,
      logTag: 'bing-rss',
    });

    await dataStore.addAuditLog({
      user_id: params.userId ?? null,
      job_id: null,
      operation: 'research.search',
      route_source: 'bing-rss',
      model_name: 'bing-rss',
      latency_ms: Date.now() - params.start,
      status: 'fallback',
      error_code: null,
    });
    return { query: params.query, summary, citations, routeSource: 'bing-rss', relevantCitationCount };
  } catch (err) {
    console.warn(
      '[bing-rss] request error reason=%s',
      controller.signal.aborted ? 'TIMEOUT after 10000ms' : sanitizeLogError(err)
    );
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function runLiveWebResearch(params: {
  userId?: string;
  query: string;
}): Promise<ResearchSearchResult> {
  const start = Date.now();
  const cleanQuery = params.query.trim();

  // 1. Tavily Search API (provider pencarian utama bila TAVILY_API_KEY ada;
  //    free tier Researcher 1.000 kredit/bulan, search basic 1 kredit)
  const tavilyResult = await runTavilyResearch({
    userId: params.userId,
    query: cleanQuery,
    start,
  });
  if (tavilyResult) return tavilyResult;

  // 2. Jina Search (cadangan bila JINA_API_KEY ada; token gratisnya
  //    berlisensi non-komersial sehingga bukan jalur utama)
  const jinaResult = await runJinaResearch({
    userId: params.userId,
    query: cleanQuery,
    start,
  });
  if (jinaResult) return jinaResult;

  // 3. Try OmniRoute web search endpoint if configured (strictly <= 5s timeout)
  if (serverConfig.omniRouteEnabled && serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey) {
    const controller = new AbortController();
    const timeoutMs = Math.min(OMNIROUTE_MAX_TIMEOUT_MS, serverConfig.omniRouteTimeoutMs);
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${serverConfig.omniRouteBaseUrl}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
          'X-Nawak-Agent': serverConfig.omniRouteAgentId,
        },
        signal: controller.signal,
        body: JSON.stringify({ query: cleanQuery, maxResults: 5 }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          summary?: string;
          results?: Array<{ title?: string; url?: string; snippet?: string }>;
        };
        const citations: VerifiedCitation[] = (json.results ?? [])
          .filter((r) => typeof r.url === 'string' && /^https?:\/\//i.test(r.url))
          .map((r) => ({
            title: (r.title || r.url || 'Sumber Web').trim(),
            url: r.url!.trim(),
            domain: extractDomain(r.url!.trim()),
            snippet: (r.snippet || '').trim(),
            verified: true,
          }));
        const relevantCitationCount = countRelevantCitations(cleanQuery, citations);
        if (json.summary && citations.length > 0 && relevantCitationCount > 0) {
          recordLlmDiagnosticSuccess('omniroute', 'omniroute-search');
          await dataStore.addAuditLog({
            user_id: params.userId ?? null,
            job_id: null,
            operation: 'research.search',
            route_source: 'omniroute',
            model_name: 'omniroute-search',
            latency_ms: Date.now() - start,
            status: 'ok',
            error_code: null,
          });
          return {
            query: cleanQuery,
            summary: (json.summary || `Berikut hasil pencarian terbaru untuk "${cleanQuery}".`).trim(),
            citations,
            routeSource: 'omniroute',
            relevantCitationCount,
          };
        }
        console.warn('[omniroute-search] empty or irrelevant search payload citations=%d relevant=%d', citations.length, relevantCitationCount);
        recordLlmDiagnosticError('omniroute', 'omniroute-search', res.status, 'EMPTY_RESPONSE');
      } else {
        const errSnippet = await res.text().catch(() => '');
        const reason = sanitizeLogError(errSnippet || res.statusText || `HTTP_${res.status}`);
        recordLlmDiagnosticError('omniroute', 'omniroute-search', res.status, reason);
        console.warn('[omniroute-search] http failure status=%d reason=%s', res.status, reason);
      }
    } catch (err) {
      const errForDiag = controller.signal.aborted
        ? new Error(`TIMEOUT after ${timeoutMs}ms`)
        : err;
      const status = extractHttpStatus(errForDiag);
      const code = recordLlmDiagnosticError('omniroute', 'omniroute-search', status, errForDiag);
      console.warn(
        '[omniroute-search] request error code=%s timeoutMs=%d reason=%s',
        code,
        timeoutMs,
        sanitizeLogError(errForDiag)
      );
    } finally {
      clearTimeout(timer);
    }
  }

  // 4. Try Gemini server-side Google Search grounding across valid free-tier models
  const geminiKey = serverConfig.geminiApiKey;
  if (geminiKey) {
    const ai = new GoogleGenAI({
      apiKey: geminiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    for (const model of serverConfig.geminiFallbackModels) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const response = await ai.models.generateContent({
          model,
          contents: `Tanggal hari ini: ${jakartaTodayLabel()} (Asia/Jakarta); frasa waktu relatif dihitung dari tanggal ini. Lakukan riset web ringkas dan terstruktur dalam Bahasa Indonesia untuk pertanyaan berikut:\n${resolveRelativeDateQuery(cleanQuery)}\n\nPisahkan ringkasan inti dengan poin-poin temuan utama.`,
          config: {
            tools: [{ googleSearch: {} }],
            temperature: 0.35,
            abortSignal: controller.signal,
          },
        });
        const summary = (response.text ?? '').trim();
        const chunks =
          (
            response.candidates?.[0] as {
              groundingMetadata?: {
                groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
              };
            } | undefined
          )?.groundingMetadata?.groundingChunks ?? [];

        const seen = new Set<string>();
        const citations: VerifiedCitation[] = [];
        for (const ch of chunks) {
          const uri = ch.web?.uri?.trim();
          if (!uri || !/^https?:\/\//i.test(uri) || seen.has(uri)) continue;
          seen.add(uri);
          citations.push({
            title: (ch.web?.title || extractDomain(uri)).trim(),
            url: uri,
            domain: extractDomain(uri),
            snippet: 'Sumber terverifikasi dari hasil pencarian web.',
            verified: true,
          });
        }

        const relevantCitationCount = countRelevantCitations(cleanQuery, citations);
        if (isGroundingResultUsable(cleanQuery, summary, citations)) {
          recordLlmDiagnosticSuccess('gemini-fallback', model);
          await dataStore.addAuditLog({
            user_id: params.userId ?? null,
            job_id: null,
            operation: 'research.search',
            route_source: 'gemini-grounding',
            model_name: model,
            latency_ms: Date.now() - start,
            status: 'fallback',
            error_code: null,
          });
          return {
            query: cleanQuery,
            summary,
            citations,
            routeSource: 'gemini-grounding',
            relevantCitationCount,
          };
        }
        console.warn(
          '[gemini-grounding] unusable response model=%s citations=%d relevant=%d',
          model,
          citations.length,
          relevantCitationCount
        );
        recordLlmDiagnosticError('gemini-fallback', model, null, 'EMPTY_RESPONSE');
      } catch (err) {
        const errForDiag = controller.signal.aborted ? new Error('TIMEOUT after 7000ms') : err;
        const status = extractHttpStatus(errForDiag);
        const code = recordLlmDiagnosticError('gemini-fallback', model, status, errForDiag);
        console.warn(
          '[gemini-grounding] failed model=%s code=%s status=%s reason=%s',
          model,
          code,
          status ?? '-',
          sanitizeLogError(errForDiag)
        );
        if (status === 401 || status === 403) {
          break;
        }
      } finally {
        clearTimeout(timer);
      }
    }
  }

  // 5. Keyless Bing RSS fallback (tanpa API key) + ringkasan dari hasil nyata
  const bingResult = await runBingRssResearch({
    userId: params.userId,
    query: cleanQuery,
    start,
  });
  if (bingResult) return bingResult;

  // Retry sekali dengan kata kunci inti saja: kalimat perintah panjang
  // kadang membuat Bing RSS kosong/meleset, kata kunci inti lebih stabil.
  const simplifiedQuery = simplifyResearchQuery(cleanQuery);
  if (simplifiedQuery && simplifiedQuery !== normalizeResearchText(cleanQuery).trim()) {
    console.warn('[research] retry simplified query keywords=%d', simplifiedQuery.split(' ').length);
    const retryResult = await runBingRssResearch({
      userId: params.userId,
      query: simplifiedQuery,
      start,
    });
    if (retryResult) return { ...retryResult, query: cleanQuery };
  }

  return {
    query: cleanQuery,
    summary:
      `Mode Riset untuk **"${cleanQuery}"**:\n\n` +
      `1. **Poin Fokus**: Periksa definisi resmi, pembaruan terbaru, dan dokumentasi primer sebelum menyimpulkan.\n` +
      `2. **Struktur Analisis**: Pisahkan fakta terverifikasi, angka/tanggal penting, dan rekomendasi praktis.\n` +
      `3. **Catatan**: Koneksi pencarian langsung sedang istirahat; coba kirim ulang beberapa saat lagi untuk sitasi web terbaru.`,
    citations: [],
    routeSource: 'local-safe',
    relevantCitationCount: 0,
  };
}
