// Hybrid memory retrieval (optimasi tahap 2): embedding semantik opsional.
//
// Keamanan/privasi:
// - Mati secara bawaan. Hanya aktif bila MEMORY_EMBEDDING_ENABLED=true,
//   karena isi memory opt-in dikirim ke provider embedding untuk dihitung.
// - Memakai kunci server yang sudah ada (OpenAI lebih dulu, lalu Gemini);
//   kunci tidak pernah dikembalikan/di-log.
// - Timeout pendek + semua kegagalan mengembalikan null agar pemanggil
//   jatuh ke ranking lexical lama. Chat tidak boleh gagal karena embedding.
// - Cache in-process per hash teks (bukan teks mentah sebagai key log),
//   dibatasi ukurannya; hilang saat restart, tidak persisten.

import crypto from 'node:crypto';
import { serverConfig } from './config.ts';

export type EmbeddingFetch = typeof fetch;

const MAX_TEXTS = 201; // 1 query + maks 200 item memory
const MAX_CACHE = 500;
const cache = new Map<string, number[]>();

const SENSITIVE_RE = /\b(password|kata sandi|pin|otp|nik|token|secret|api[_ -]?key)\b\s*[:=]?\s*\S+|\b\d{16}\b/i;

export function isSensitiveMemoryText(text: string): boolean {
  return SENSITIVE_RE.test(text);
}

export function memoryEmbeddingStatus(): {
  enabled: boolean;
  provider: 'openai' | 'gemini' | null;
  model: string | null;
  costNote: string;
} {
  const provider = serverConfig.openaiApiKey ? 'openai' : serverConfig.geminiApiKey ? 'gemini' : null;
  const on = enabled() && Boolean(provider);
  return {
    enabled: on,
    provider: on ? provider : null,
    model: on
      ? process.env.MEMORY_EMBEDDING_MODEL?.trim() ||
        (provider === 'openai' ? 'text-embedding-3-small' : 'gemini-embedding-001')
      : null,
    costNote: on
      ? 'Memakai kuota embedding penyedia server; gagal/timeout jatuh ke pencarian kata biasa.'
      : 'Nonaktif: pencarian memori memakai kata biasa, tanpa biaya embedding. Aktifkan hanya lewat MEMORY_EMBEDDING_ENABLED=true di server.',
  };
}

function enabled(): boolean {
  return process.env.MEMORY_EMBEDDING_ENABLED?.trim().toLowerCase() === 'true';
}

function timeoutMs(): number {
  const raw = Number(process.env.MEMORY_EMBEDDING_TIMEOUT_MS);
  return Number.isFinite(raw) ? Math.min(5000, Math.max(200, raw)) : 1200;
}

function cacheKey(provider: string, model: string, text: string): string {
  return crypto.createHash('sha256').update(`${provider}\0${model}\0${text}`).digest('hex');
}

function remember(key: string, vector: number[]): void {
  if (cache.size >= MAX_CACHE) {
    const first = cache.keys().next().value;
    if (first) cache.delete(first);
  }
  cache.set(key, vector);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function fetchJson(
  fetchImpl: EmbeddingFetch,
  url: string,
  init: RequestInit
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs());
  try {
    const response = await fetchImpl(url, { ...init, signal: controller.signal });
    if (!response.ok) throw new Error(`embedding HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function embedOpenAi(texts: string[], fetchImpl: EmbeddingFetch): Promise<number[][]> {
  const key = serverConfig.openaiApiKey;
  if (!key) throw new Error('OPENAI_API_KEY tidak tersedia');
  const model = process.env.MEMORY_EMBEDDING_MODEL?.trim() || 'text-embedding-3-small';
  const json = (await fetchJson(fetchImpl, `${serverConfig.openaiBaseUrl}/embeddings`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, input: texts, dimensions: 256 }),
  })) as { data?: Array<{ index?: number; embedding?: number[] }> };
  const rows = [...(json.data ?? [])].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  if (rows.length !== texts.length || rows.some((row) => !row.embedding?.length)) {
    throw new Error('respons embedding OpenAI tidak lengkap');
  }
  return rows.map((row) => row.embedding as number[]);
}

async function embedGemini(texts: string[], fetchImpl: EmbeddingFetch): Promise<number[][]> {
  const key = serverConfig.geminiApiKey;
  if (!key) throw new Error('GEMINI_API_KEY tidak tersedia');
  const model = process.env.MEMORY_EMBEDDING_MODEL?.trim() || 'gemini-embedding-001';
  const json = (await fetchJson(
    fetchImpl,
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:batchEmbedContents`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        requests: texts.map((text) => ({
          model: `models/${model}`,
          content: { parts: [{ text }] },
          outputDimensionality: 256,
        })),
      }),
    }
  )) as { embeddings?: Array<{ values?: number[] }> };
  if (json.embeddings?.length !== texts.length || json.embeddings.some((row) => !row.values?.length)) {
    throw new Error('respons embedding Gemini tidak lengkap');
  }
  return json.embeddings.map((row) => row.values as number[]);
}

/**
 * Skor semantik query terhadap tiap item, atau null bila embedding mati /
 * provider tidak tersedia / gagal / timeout. Urutan hasil sama dengan items.
 */
export async function semanticMemoryScores(
  query: string,
  items: Array<{ content: string }>,
  fetchImpl: EmbeddingFetch = fetch
): Promise<number[] | null> {
  if (!enabled() || !query.trim() || items.length === 0 || isSensitiveMemoryText(query)) return null;
  const provider = serverConfig.openaiApiKey ? 'openai' : serverConfig.geminiApiKey ? 'gemini' : null;
  if (!provider) return null;
  const model =
    process.env.MEMORY_EMBEDDING_MODEL?.trim() ||
    (provider === 'openai' ? 'text-embedding-3-small' : 'gemini-embedding-001');
  const safeItems = items.slice(0, MAX_TEXTS - 1);
  const texts = [query, ...safeItems.map((item) => (isSensitiveMemoryText(item.content) ? '' : item.content))];
  try {
    const vectors: Array<number[] | null> = texts.map(
      (text) => cache.get(cacheKey(provider, model, text)) ?? null
    );
    const missingIndexes = vectors.flatMap((vector, index) => (vector || !texts[index] ? [] : [index]));
    if (missingIndexes.length > 0) {
      const missingTexts = missingIndexes.map((index) => texts[index]);
      const embedded =
        provider === 'openai'
          ? await embedOpenAi(missingTexts, fetchImpl)
          : await embedGemini(missingTexts, fetchImpl);
      missingIndexes.forEach((textIndex, i) => {
        vectors[textIndex] = embedded[i];
        remember(cacheKey(provider, model, texts[textIndex]), embedded[i]);
      });
    }
    const queryVector = vectors[0];
    if (!queryVector) return null;
    return items.map((_, index) => {
      const vector = vectors[index + 1];
      return vector ? cosineSimilarity(queryVector, vector) : 0;
    });
  } catch {
    return null;
  }
}

export function clearMemoryEmbeddingCacheForTest(): void {
  cache.clear();
}
