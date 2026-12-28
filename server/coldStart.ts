// 0.13 tahap 2: mitigasi cold start BFF (Render free sleep).
//
// Batas jujur: sleep proses di hosting gratis tidak bisa dihilangkan
// dari kode server saja. Yang bisa dilakukan server: warmup ringan
// tanpa membakar kuota LLM/TTS (hanya memuat sapaan yang SUDAH ada di
// cache), endpoint warmup cepat untuk klien/keep-alive manual, retry
// sekali pada error gateway 502/503, dan timeout agar request tidak
// menggantung. Solusi tuntas tetap hosting selalu hidup (Oracle VM /
// tier berbayar) atau keep-alive eksternal pilihan Ferry.

const processStartedAtMs = Date.now();
let warmupState: 'idle' | 'running' | 'done' | 'failed' = 'idle';
let warmupResult: { checked: number; loaded: number; durationMs: number } | null = null;

export function getColdStartState(nowMs: number = Date.now()): {
  uptimeSec: number;
  warmupState: typeof warmupState;
  warmup: typeof warmupResult;
} {
  return {
    uptimeSec: Math.max(0, Math.floor((nowMs - processStartedAtMs) / 1000)),
    warmupState,
    warmup: warmupResult,
  };
}

export interface WarmupDeps {
  /** Muat sapaan dari cache saja; TIDAK boleh generate TTS/LLM. */
  loadCachedGreetings: () => Promise<{ checked: number; loaded: number }>;
}

/**
 * Pemanasan internal sekali per proses. Idempotent: panggilan
 * berikutnya mengembalikan hasil yang sama tanpa kerja ulang.
 * Kegagalan warmup tidak pernah melempar ke pemanggil.
 */
export async function warmupBff(
  deps: WarmupDeps,
  opts: { force?: boolean } = {}
): Promise<{ state: typeof warmupState; checked: number; loaded: number; durationMs: number }> {
  if (warmupState === 'done' && warmupResult && !opts.force) {
    return { state: warmupState, ...warmupResult };
  }
  if (warmupState === 'running' && !opts.force) {
    return { state: warmupState, checked: 0, loaded: 0, durationMs: 0 };
  }
  warmupState = 'running';
  const startedAt = Date.now();
  try {
    const { checked, loaded } = await deps.loadCachedGreetings();
    warmupResult = { checked, loaded, durationMs: Date.now() - startedAt };
    warmupState = 'done';
  } catch {
    warmupResult = { checked: 0, loaded: 0, durationMs: Date.now() - startedAt };
    warmupState = 'failed';
  }
  return { state: warmupState, ...warmupResult };
}

function errorStatus(err: unknown): number | null {
  const status = (err as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : null;
}

export interface GatewayRetryResult<T> {
  value: T;
  retries: number;
}

/**
 * Retry jujur SEKALI pada error gateway 502/503 (gejala proses baru
 * bangun / upstream sesaat), dengan timeout per percobaan agar tidak
 * menggantung. Error lain langsung dilempar apa adanya.
 */
export async function withGatewayRetry<T>(
  fn: () => Promise<T>,
  opts: { timeoutMs?: number; delayMs?: number; sleep?: (ms: number) => Promise<void> } = {}
): Promise<GatewayRetryResult<T>> {
  const timeoutMs = opts.timeoutMs ?? 30_000;
  const delayMs = opts.delayMs ?? 750;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const attempt = async (): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        fn(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            const err = new Error('Gateway timeout, server belum merespons.') as Error & { status: number };
            err.status = 503;
            reject(err);
          }, timeoutMs);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
  try {
    return { value: await attempt(), retries: 0 };
  } catch (err) {
    const status = errorStatus(err);
    if (status !== 502 && status !== 503) throw err;
    await sleep(delayMs);
    return { value: await attempt(), retries: 1 };
  }
}

/** Untuk test: kembalikan state warmup. */
export function resetColdStartForTest(): void {
  warmupState = 'idle';
  warmupResult = null;
}
