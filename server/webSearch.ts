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
  routeSource: 'omniroute' | 'gemini-grounding' | 'bing-rss' | 'local-safe';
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

    let summary = '';
    try {
      const sourceList = items
        .map((item, i) => `[${i + 1}] ${item.title} (${extractDomain(item.url)})\n${item.snippet}`)
        .join('\n\n');
      const completion = await generateChatCompletion({
        userId: params.userId,
        prompt:
          `Susun ringkasan riset web dalam Bahasa Indonesia untuk pertanyaan: "${params.query}".\n` +
          `Gunakan HANYA sumber berikut, jangan menambah fakta di luar sumber. ` +
          `Tulis poin-poin temuan utama dan sebut nomor sumber seperti [1] di tiap poin.\n\n${sourceList}`,
        comboTier: 'combo-structured',
      });
      summary = (completion.text ?? '').trim();
      if (completion.routeSource === 'local-safe') summary = '';
    } catch (err) {
      console.warn('[bing-rss] summarizer failed reason=%s', sanitizeLogError(err));
      summary = '';
    }
    if (!summary) {
      summary =
        `Hasil pencarian web untuk **"${params.query}"**:\n\n` +
        items
          .map(
            (item, i) =>
              `${i + 1}. **${item.title}** (${extractDomain(item.url)})` +
              (item.snippet ? `\n   ${item.snippet}` : '')
          )
          .join('\n');
    }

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
    return { query: params.query, summary, citations, routeSource: 'bing-rss' };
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

  // 1. Try OmniRoute web search endpoint if configured (strictly <= 5s timeout)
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
        if (json.summary || citations.length > 0) {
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
          };
        }
        console.warn('[omniroute-search] empty search payload');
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

  // 2. Try Gemini server-side Google Search grounding across valid free-tier models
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
          contents: `Lakukan riset web ringkas dan terstruktur dalam Bahasa Indonesia untuk pertanyaan berikut:\n${cleanQuery}\n\nPisahkan ringkasan inti dengan poin-poin temuan utama.`,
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

        if (summary) {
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
          };
        }
        console.warn('[gemini-grounding] empty text response model=%s', model);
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

  // 3. Keyless Bing RSS fallback (tanpa API key) + ringkasan dari hasil nyata
  const bingResult = await runBingRssResearch({
    userId: params.userId,
    query: cleanQuery,
    start,
  });
  if (bingResult) return bingResult;

  return {
    query: cleanQuery,
    summary:
      `Mode Riset untuk **"${cleanQuery}"**:\n\n` +
      `1. **Poin Fokus**: Periksa definisi resmi, pembaruan terbaru, dan dokumentasi primer sebelum menyimpulkan.\n` +
      `2. **Struktur Analisis**: Pisahkan fakta terverifikasi, angka/tanggal penting, dan rekomendasi praktis.\n` +
      `3. **Catatan**: Koneksi pencarian langsung sedang istirahat; coba kirim ulang beberapa saat lagi untuk sitasi web terbaru.`,
    citations: [],
    routeSource: 'local-safe',
  };
}
