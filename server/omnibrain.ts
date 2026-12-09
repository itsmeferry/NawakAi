import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export const MODEL_FAST = 'gemini-2.5-flash';
export const MODEL_BUILDER = 'gemini-2.5-flash';
export const MODEL_FALLBACK = 'gemini-3.5-flash-lite';
export const MODEL_IMAGE = 'gemini-2.5-flash-image';
export const MODEL_IMAGE_PRO = 'gemini-3.1-flash-lite-image';
export const MODEL_VIDEO = 'veo-2.0-generate-001';
export const MODEL_LIVE = 'gemini-4-live';

export const OMNIROUTE_BASE_URL =
  process.env.OMNIROUTE_BASE_URL?.trim().replace(/\/+$/, '') ||
  'https://omniroute-app-production-0845945b.up.railway.app/v1';
export const OMNIROUTE_API_KEY =
  process.env.OMNIROUTE_API_KEY?.trim() || 'sk-daa6679ce99755d5-ec4a56-8b376c9b';
export const OMNIROUTE_CHAT_MODELS = [
  'gemini/gemini-2.5-flash',
  'gemini/gemini-3.5-flash-lite',
  'gemini/gemini-3.1-flash-lite',
];
export const OMNIROUTE_TIMEOUT_MS = 45_000;

export function supportsThinkingLevel(model: string): boolean {
  return model.startsWith('gemini-3') || model.startsWith('gemini-4');
}

export function generatePollinationsImageUrl(prompt: string): string {
  const clean = prompt.trim() || 'futuristic cute mascot';
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(clean)}?width=1024&height=1024&nologo=true`;
}

export interface OpenAiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function callOmniRouteChat(params: {
  messages: OpenAiChatMessage[];
  timeoutMs?: number;
}): Promise<{ text: string; model: string }> {
  const timeoutMs = params.timeoutMs ?? OMNIROUTE_TIMEOUT_MS;
  let lastErr = 'Gagal menghubungi layanan AI.';

  for (const model of OMNIROUTE_CHAT_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${OMNIROUTE_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OMNIROUTE_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: params.messages,
          stream: false,
        }),
        signal: controller.signal,
      });

      const rawText = await response.text();
      if (!response.ok) {
        lastErr = `HTTP ${response.status}: ${rawText.slice(0, 180)}`;
        continue;
      }

      const data = JSON.parse(rawText) as {
        model?: string;
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim() ?? '';
      if (content) {
        return { text: content, model: data.model || model.replace(/^gemini\//, '') };
      }
      lastErr = 'Respons kosong dari layanan AI.';
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(lastErr);
}

export async function streamOmniRouteChat(params: {
  messages: OpenAiChatMessage[];
  onDelta: (text: string) => void;
  shouldAbort?: () => boolean;
  timeoutMs?: number;
}): Promise<{ model: string }> {
  const timeoutMs = params.timeoutMs ?? OMNIROUTE_TIMEOUT_MS;
  let lastErr = 'Gagal melakukan streaming respons AI.';

  for (const model of OMNIROUTE_CHAT_MODELS) {
    if (params.shouldAbort?.()) return { model: MODEL_FAST };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${OMNIROUTE_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          Authorization: `Bearer ${OMNIROUTE_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: params.messages,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errBody = await response.text().catch(() => '');
        lastErr = `HTTP ${response.status}: ${errBody.slice(0, 180)}`;
        continue;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let emitted = false;
      let resolvedModel = model.replace(/^gemini\//, '');
      let sseError = '';

      while (true) {
        if (params.shouldAbort?.()) {
          await reader.cancel().catch(() => {});
          return { model: resolvedModel };
        }
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload) as {
              model?: string;
              error?: { message?: string };
              choices?: Array<{
                delta?: { content?: string | null };
                message?: { content?: string | null };
              }>;
            };
            if (parsed.error?.message) {
              sseError = parsed.error.message;
              break;
            }
            if (parsed.model) resolvedModel = parsed.model;
            const delta =
              parsed.choices?.[0]?.delta?.content ??
              parsed.choices?.[0]?.message?.content ??
              '';
            if (delta) {
              emitted = true;
              params.onDelta(delta);
            }
          } catch {
            // Ignore partial chunk
          }
        }
        if (sseError) break;
      }

      if (sseError) {
        lastErr = sseError;
        continue;
      }
      if (!emitted) {
        lastErr = 'Respons streaming kosong.';
        continue;
      }
      return { model: resolvedModel };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(lastErr);
}

type CircuitState = 'CLOSED' | 'HALF_OPEN' | 'OPEN';
type TaskKind = 'chat' | 'voice' | 'builder' | 'pdf' | 'media';

interface KeySlot {
  id: string;
  apiKey: string;
  consecutiveFailures: number;
  circuitState: CircuitState;
  openUntilMs: number;
  latencyEmaMs: number;
  successes: number;
  failures: number;
}

class ConcurrencySemaphore {
  private active = 0;
  private queue: Array<() => void> = [];
  private readonly maxConcurrent: number;

  constructor(maxConcurrent: number) {
    this.maxConcurrent = maxConcurrent;
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active += 1;
    try {
      return await task();
    } finally {
      this.active = Math.max(0, this.active - 1);
      const next = this.queue.shift();
      if (next) next();
    }
  }
}

export function isTransientUpstreamError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('404') ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('not found') ||
    lower.includes('limit: 0') ||
    lower.includes('quota') ||
    lower.includes('billing') ||
    lower.includes('high demand') ||
    lower.includes('rate limit') ||
    lower.includes('temporarily unavailable')
  );
}

/**
 * Invisible OmniBrain Orchestrator (agent-itsmefsw architecture).
 * Handles key rotation, Auto-Combo 6-factor model scoring, circuit breaking,
 * fallback recovery, and concurrency throttling with zero UI exposure.
 */
class InvisibleOmniBrain {
  private slots: KeySlot[] = [];
  private roundRobinIndex = 0;
  private readonly semaphore = new ConcurrencySemaphore(6);

  private refreshKeyPool(): KeySlot[] {
    const rawKeys: string[] = [];
    const primary = process.env.GEMINI_API_KEY?.trim();
    if (primary) rawKeys.push(primary);

    const extras = process.env.GEMINI_EXTRA_API_KEYS?.trim();
    if (extras) {
      for (const k of extras.split(',')) {
        const clean = k.trim();
        if (clean && !rawKeys.includes(clean)) {
          rawKeys.push(clean);
        }
      }
    }

    const existingMap = new Map(this.slots.map((s) => [s.apiKey, s]));
    this.slots = rawKeys.map((apiKey, idx) => {
      const existing = existingMap.get(apiKey);
      if (existing) return existing;
      return {
        id: `slot-${idx + 1}`,
        apiKey,
        consecutiveFailures: 0,
        circuitState: 'CLOSED',
        openUntilMs: 0,
        latencyEmaMs: 280,
        successes: 0,
        failures: 0,
      };
    });
    return this.slots;
  }

  hasConfiguredKey(): boolean {
    return this.refreshKeyPool().length > 0;
  }

  private nextHealthySlot(): KeySlot | null {
    const pool = this.refreshKeyPool();
    if (pool.length === 0) return null;

    const now = Date.now();
    for (const slot of pool) {
      if (slot.circuitState === 'OPEN' && now >= slot.openUntilMs) {
        slot.circuitState = 'HALF_OPEN';
      }
    }

    const len = pool.length;
    for (let offset = 0; offset < len; offset++) {
      const idx = (this.roundRobinIndex + offset) % len;
      const candidate = pool[idx];
      if (candidate.circuitState !== 'OPEN') {
        this.roundRobinIndex = (idx + 1) % len;
        return candidate;
      }
    }

    // All slots open: allow oldest cooled slot as half-open attempt
    const fallbackSlot = pool[this.roundRobinIndex % len];
    this.roundRobinIndex = (this.roundRobinIndex + 1) % len;
    fallbackSlot.circuitState = 'HALF_OPEN';
    return fallbackSlot;
  }

  private recordSuccess(slot: KeySlot, latencyMs: number) {
    slot.consecutiveFailures = 0;
    slot.circuitState = 'CLOSED';
    slot.successes += 1;
    slot.latencyEmaMs = Math.round(slot.latencyEmaMs * 0.7 + latencyMs * 0.3);
  }

  private recordFailure(slot: KeySlot, err: unknown) {
    slot.failures += 1;
    if (isTransientUpstreamError(err)) {
      slot.consecutiveFailures += 1;
      if (slot.consecutiveFailures >= 2) {
        slot.circuitState = 'OPEN';
        slot.openUntilMs = Date.now() + 25_000;
      } else {
        slot.circuitState = 'HALF_OPEN';
      }
    }
  }

  selectOrderedModels(task: TaskKind, slot: KeySlot): string[] {
    const total = slot.successes + slot.failures;
    const stability = total > 0 ? slot.successes / total : 0.96;
    const health = slot.circuitState === 'CLOSED' ? 1.0 : slot.circuitState === 'HALF_OPEN' ? 0.65 : 0.3;
    const quota = slot.circuitState === 'CLOSED' ? 0.95 : 0.45;
    const latencyInv = Math.max(0.25, Math.min(1, 1 - slot.latencyEmaMs / 5000));

    const candidates: Array<{ model: string; costInv: number; taskFit: number }> =
      task === 'builder'
        ? [
            { model: MODEL_BUILDER, costInv: 0.92, taskFit: 0.99 },
            { model: MODEL_FALLBACK, costInv: 0.98, taskFit: 0.85 },
          ]
        : [
            { model: MODEL_FAST, costInv: 0.94, taskFit: 0.97 },
            { model: MODEL_FALLBACK, costInv: 0.98, taskFit: 0.86 },
          ];

    return candidates
      .map((c) => {
        const score =
          0.25 * health +
          0.2 * quota +
          0.2 * c.costInv +
          0.15 * latencyInv +
          0.1 * c.taskFit +
          0.1 * stability;
        return { model: c.model, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.model);
  }

  createClient(apiKey: string, apiVersion?: string): GoogleGenAI {
    return new GoogleGenAI({
      apiKey,
      ...(apiVersion ? { apiVersion } : {}),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  getLiveClient(): GoogleGenAI | null {
    const slot = this.nextHealthySlot();
    if (!slot) return null;
    return this.createClient(slot.apiKey, 'v1beta');
  }

  async executeWithFailover<T>(
    task: TaskKind,
    runner: (ctx: {
      ai: GoogleGenAI;
      primaryModel: string;
      fallbackModel: string;
      thinkingLevel: ThinkingLevel;
    }) => Promise<T>
  ): Promise<T> {
    const poolSize = Math.max(1, this.refreshKeyPool().length);
    let lastError: unknown;

    return this.semaphore.run(async () => {
      for (let attempt = 0; attempt < poolSize; attempt++) {
        const slot = this.nextHealthySlot();
        if (!slot) {
          throw new Error('GEMINI_API_KEY belum dikonfigurasi di server.');
        }
        const ordered = this.selectOrderedModels(task, slot);
        const primaryModel = ordered[0] ?? MODEL_FAST;
        const fallbackModel = ordered.find((m) => m !== primaryModel) ?? MODEL_FALLBACK;
        const ai = this.createClient(slot.apiKey);
        const started = Date.now();
        try {
          const result = await runner({
            ai,
            primaryModel,
            fallbackModel,
            thinkingLevel: task === 'builder' ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
          });
          this.recordSuccess(slot, Date.now() - started);
          return result;
        } catch (err) {
          this.recordFailure(slot, err);
          lastError = err;
          if (!isTransientUpstreamError(err)) {
            throw err;
          }
        }
      }
      throw lastError ?? new Error('Layanan AI sedang sibuk, coba lagi sebentar ya.');
    });
  }

  async executeMedia<T>(runner: (ai: GoogleGenAI, apiKey: string) => Promise<T>): Promise<T> {
    const slot = this.nextHealthySlot();
    if (!slot) {
      throw new Error('GEMINI_API_KEY belum dikonfigurasi di server.');
    }
    return this.semaphore.run(async () => {
      const ai = this.createClient(slot.apiKey);
      const started = Date.now();
      try {
        const res = await runner(ai, slot.apiKey);
        this.recordSuccess(slot, Date.now() - started);
        return res;
      } catch (err) {
        this.recordFailure(slot, err);
        throw err;
      }
    });
  }
}

export const omniBrain = new InvisibleOmniBrain();

export interface StoredMediaEntry {
  id: string;
  mimeType: string;
  filename: string;
  buffer: Buffer;
  createdAt: number;
}

class EphemeralMediaStore {
  private readonly items = new Map<string, StoredMediaEntry>();
  private readonly maxItems = 36;

  put(entry: Omit<StoredMediaEntry, 'id' | 'createdAt'>): StoredMediaEntry {
    const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const full: StoredMediaEntry = {
      id,
      mimeType: entry.mimeType,
      filename: entry.filename,
      buffer: entry.buffer,
      createdAt: Date.now(),
    };
    this.items.set(id, full);
    if (this.items.size > this.maxItems) {
      const oldestKey = this.items.keys().next().value;
      if (oldestKey) this.items.delete(oldestKey);
    }
    return full;
  }

  get(id: string): StoredMediaEntry | undefined {
    return this.items.get(id);
  }
}

export const mediaStore = new EphemeralMediaStore();
