import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export const MODEL_FAST = 'gemini-4-hydrogen';
export const MODEL_BUILDER = 'gemini-4-neon';
export const MODEL_FALLBACK = 'gemini-3.1-flash-lite';
export const MODEL_IMAGE = 'gemini-3.1-flash-lite-image';
export const MODEL_IMAGE_PRO = 'gemini-nano-banana-3';
export const MODEL_VIDEO = 'gemini-omni-1.2-flash';
export const MODEL_LIVE = 'gemini-4-live';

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
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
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

  /**
   * 6-Factor Auto-Combo score:
   * 0.25(Health) + 0.20(Quota) + 0.20(CostInv) + 0.15(LatencyInv) + 0.10(TaskFit) + 0.10(Stability)
   */
  selectOrderedModels(task: TaskKind, slot: KeySlot): string[] {
    const total = slot.successes + slot.failures;
    const stability = total > 0 ? slot.successes / total : 0.96;
    const health = slot.circuitState === 'CLOSED' ? 1.0 : slot.circuitState === 'HALF_OPEN' ? 0.65 : 0.3;
    const quota = slot.circuitState === 'CLOSED' ? 0.95 : 0.45;
    const latencyInv = Math.max(0.25, Math.min(1, 1 - slot.latencyEmaMs / 5000));

    const candidates: Array<{ model: string; costInv: number; taskFit: number }> =
      task === 'builder'
        ? [
            { model: MODEL_BUILDER, costInv: 0.72, taskFit: 0.99 },
            { model: MODEL_FAST, costInv: 0.92, taskFit: 0.9 },
            { model: MODEL_FALLBACK, costInv: 0.98, taskFit: 0.78 },
          ]
        : [
            { model: MODEL_FAST, costInv: 0.92, taskFit: 0.97 },
            { model: MODEL_FALLBACK, costInv: 0.98, taskFit: 0.82 },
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

  async executeMedia<T>(runner: (ai: GoogleGenAI) => Promise<T>): Promise<T> {
    const slot = this.nextHealthySlot();
    if (!slot) {
      throw new Error('GEMINI_API_KEY belum dikonfigurasi di server.');
    }
    return this.semaphore.run(async () => {
      const ai = this.createClient(slot.apiKey);
      const started = Date.now();
      try {
        const res = await runner(ai);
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
