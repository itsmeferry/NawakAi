import { GoogleGenAI } from '@google/genai';
import { serverConfig } from './config.ts';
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
  routeSource: 'omniroute' | 'gemini-grounding' | 'local-safe';
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export async function runLiveWebResearch(params: {
  userId?: string;
  query: string;
}): Promise<ResearchSearchResult> {
  const start = Date.now();
  const cleanQuery = params.query.trim();

  // 1. Try OmniRoute web search endpoint if configured
  if (serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);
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
      clearTimeout(timer);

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
      }
    } catch {
      // Fallback to Gemini Google Search grounding
    }
  }

  // 2. Try Gemini server-side Google Search grounding
  const geminiKey = serverConfig.geminiApiKey;
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const response = await ai.models.generateContent({
        model: serverConfig.geminiFallbackModel,
        contents: `Lakukan riset web ringkas dan terstruktur dalam Bahasa Indonesia untuk pertanyaan berikut:\n${cleanQuery}\n\nPisahkan ringkasan inti dengan poin-poin temuan utama.`,
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.35,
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
        await dataStore.addAuditLog({
          user_id: params.userId ?? null,
          job_id: null,
          operation: 'research.search',
          route_source: 'gemini-grounding',
          model_name: serverConfig.geminiFallbackModel,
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
    } catch {
      // Safe fallback below
    }
  }

  return {
    query: cleanQuery,
    summary:
      `Mode Riset untuk **"${cleanQuery}"**:\n\n` +
      `1. **Poin Fokus**: Periksa definisi resmi, pembaruan terbaru, dan dokumentasi primer sebelum menyimpulkan.\n` +
      `2. **Struktur Analisis**: Pisahkan fakta terverifikasi, angka/tanggal penting, dan rekomendasi praktis.\n` +
      `3. **Catatan**: Aktifkan koneksi pencarian web di server (\`OMNIROUTE_API_KEY\` atau \`GEMINI_API_KEY\`) untuk sitasi tautan langsung real-time.`,
    citations: [],
    routeSource: 'local-safe',
  };
}
