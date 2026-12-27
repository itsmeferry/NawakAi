import crypto from 'node:crypto';
import { serverConfig } from './config.ts';
import { dataStore, type DbJob, type JobType } from './store.ts';

// In-memory sliding window rate limiter per kunci (user/IP + scope).
const requestTimestamps = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
let rateLimitCallsSinceSweep = 0;

/**
 * Cleanup berkala: entri kedaluwarsa dibuang agar map tidak tumbuh tanpa
 * batas oleh kunci IP/user sekali pakai. Sweep murah dan jarang
 * (tiap 256 panggilan atau saat map besar), bukan per request.
 */
function sweepRateLimiter(now: number): void {
  for (const [key, list] of requestTimestamps) {
    const fresh = list.filter((t) => now - t < RATE_WINDOW_MS);
    if (fresh.length === 0) requestTimestamps.delete(key);
    else if (fresh.length !== list.length) requestTimestamps.set(key, fresh);
  }
}

export function rateLimiterEntryCount(): number {
  return requestTimestamps.size;
}

export function checkRateLimit(userId: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  rateLimitCallsSinceSweep += 1;
  if (rateLimitCallsSinceSweep >= 256 || requestTimestamps.size > 4096) {
    rateLimitCallsSinceSweep = 0;
    sweepRateLimiter(now);
  }
  const list = (requestTimestamps.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= serverConfig.rateLimitPerMinute) {
    const oldest = list[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    requestTimestamps.set(userId, list);
    return { allowed: false, retryAfterSec };
  }
  list.push(now);
  requestTimestamps.set(userId, list);
  return { allowed: true, retryAfterSec: 0 };
}

export type QuotaKind = 'chat' | 'document' | 'image' | 'video' | 'research';

const QUOTA_COUNT_FIELD: Record<
  QuotaKind,
  'chat_count' | 'document_count' | 'image_count' | 'video_count' | 'research_count'
> = {
  chat: 'chat_count',
  document: 'document_count',
  image: 'image_count',
  video: 'video_count',
  research: 'research_count',
};

const QUOTA_LABEL: Record<QuotaKind, string> = {
  chat: 'chat',
  document: 'dokumen',
  image: 'gambar',
  video: 'video',
  research: 'riset',
};

/**
 * Kunci rate-limit: pengguna terautentikasi per user, anonim per IP
 * (bukan satu ember 'anon-preview' bersama). Scope memisahkan permukaan
 * agar mis. TTS per kalimat tidak memakan jatah chat dan sebaliknya;
 * limitnya tetap rateLimitPerMinute dari config yang sama.
 */
export function rateLimitKeyFor(
  req: { auth?: { sub: string } | null; ip?: string },
  scope: string
): string {
  return req.auth?.sub
    ? `user:${req.auth.sub}:${scope}`
    : `anon-ip:${req.ip || 'unknown'}:${scope}`;
}

export type CostGuardResult =
  | { ok: true }
  | { ok: false; status: 429; body: { error: string; message: string; retryAfterSec?: number } };

/**
 * Pagar biaya satu pintu: rate-limit (per user/IP + scope) lalu kuota
 * harian bila diminta. Kuota hanya dicek untuk pengguna terautentikasi;
 * `consumeQuota` membakar 1 kuota di sini — jangan dipakai untuk jalur
 * yang pipelinenya sudah increment sendiri (dokumen/gambar/video),
 * cukup cek saja agar tidak dobel.
 */
export async function guardCost(
  req: { auth?: { sub: string } | null; ip?: string },
  opts: { scope: string; quotaKind?: QuotaKind; consumeQuota?: boolean }
): Promise<CostGuardResult> {
  const rl = checkRateLimit(rateLimitKeyFor(req, opts.scope));
  if (!rl.allowed) {
    return {
      ok: false,
      status: 429,
      body: {
        error: 'RATE_LIMITED',
        message: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfterSec} detik.`,
        retryAfterSec: rl.retryAfterSec,
      },
    };
  }
  if (opts.quotaKind && req.auth?.sub) {
    const quota = await checkDailyQuota(req.auth.sub, opts.quotaKind);
    if (!quota.allowed) {
      return {
        ok: false,
        status: 429,
        body: {
          error: 'QUOTA_EXCEEDED',
          message: `Kuota harian ${QUOTA_LABEL[opts.quotaKind]} (${quota.limit}) telah tercapai.`,
        },
      };
    }
    if (opts.consumeQuota) {
      await dataStore.incrementQuota(req.auth.sub, {
        [QUOTA_COUNT_FIELD[opts.quotaKind]]: 1,
      });
    }
  }
  return { ok: true };
}

export async function checkDailyQuota(
  userId: string,
  kind: QuotaKind
): Promise<{ allowed: boolean; used: number; limit: number }> {
  const q = await dataStore.getQuota(userId);
  if (kind === 'image') {
    return { allowed: q.image_count < serverConfig.dailyImageQuota, used: q.image_count, limit: serverConfig.dailyImageQuota };
  }
  if (kind === 'video') {
    const used = q.video_count || 0;
    return { allowed: used < serverConfig.dailyVideoQuota, used, limit: serverConfig.dailyVideoQuota };
  }
  if (kind === 'document') {
    return { allowed: q.document_count < serverConfig.dailyDocQuota, used: q.document_count, limit: serverConfig.dailyDocQuota };
  }
  if (kind === 'research') {
    // Kind nyata: research_count + limit riset sendiri, bukan numpang chat.
    const used = q.research_count || 0;
    return { allowed: used < serverConfig.dailyResearchQuota, used, limit: serverConfig.dailyResearchQuota };
  }
  return { allowed: q.chat_count < serverConfig.dailyChatQuota, used: q.chat_count, limit: serverConfig.dailyChatQuota };
}

type JobExecutor = (
  job: DbJob,
  helpers: {
    setProgress: (progress: number, status?: DbJob['status']) => Promise<void>;
    isCancelled: () => boolean;
  }
) => Promise<{ result: Record<string, unknown>; artifactId?: string | null }>;

const cancelledJobIds = new Set<string>();
const executors = new Map<JobType, JobExecutor>();

export function registerJobExecutor(type: JobType, fn: JobExecutor): void {
  executors.set(type, fn);
}

export async function enqueueJob(params: {
  userId: string;
  type: JobType;
  title: string;
  prompt: string;
  originSurface?: 'Voice' | 'Ngobrol' | 'Studio';
  idempotencyKey?: string;
  payload?: Record<string, unknown>;
  conversationId?: string | null;
  projectId?: string | null;
}): Promise<{ job: DbJob; deduplicated: boolean }> {
  const idemKey = params.idempotencyKey?.trim() || `job_${crypto.randomUUID()}`;
  const existing = await dataStore.findJobByIdempotency(params.userId, idemKey);
  if (existing) {
    return { job: existing, deduplicated: true };
  }

  const job = await dataStore.createJob({
    user_id: params.userId,
    idempotency_key: idemKey,
    type: params.type,
    title: params.title.slice(0, 120),
    prompt: params.prompt.slice(0, 4000),
    origin_surface: params.originSurface || 'Ngobrol',
    status: 'queued',
    progress: 5,
    payload: params.payload || {},
    result: null,
    error_message: null,
    attempts: 0,
    max_attempts: 3,
    conversation_id: params.conversationId ?? null,
    project_id: params.projectId ?? null,
    artifact_id: null,
    started_at: null,
    completed_at: null,
  });

  // Schedule async execution without blocking HTTP response
  const executor = executors.get(params.type);
  if (executor) {
    setImmediate(() => {
      void runJob(job.id, executor);
    });
  }

  return { job, deduplicated: false };
}

async function runJob(jobId: string, executor: JobExecutor): Promise<void> {
  if (cancelledJobIds.has(jobId)) {
    cancelledJobIds.delete(jobId);
    await dataStore.updateJob(jobId, { status: 'cancelled', completed_at: new Date().toISOString() });
    return;
  }

  const current = await dataStore.updateJob(jobId, {
    status: 'running',
    progress: 25,
    started_at: new Date().toISOString(),
  });
  if (!current) return;

  await dataStore.updateJob(jobId, { attempts: current.attempts + 1 });

  try {
    const out = await executor(current, {
      setProgress: async (progress, status) => {
        if (cancelledJobIds.has(jobId)) return;
        await dataStore.updateJob(jobId, {
          progress: Math.max(0, Math.min(99, Math.round(progress))),
          ...(status ? { status } : {}),
        });
      },
      isCancelled: () => cancelledJobIds.has(jobId),
    });

    if (cancelledJobIds.has(jobId)) {
      cancelledJobIds.delete(jobId);
      await dataStore.updateJob(jobId, { status: 'cancelled', completed_at: new Date().toISOString() });
      return;
    }

    await dataStore.updateJob(jobId, { status: 'validating', progress: 90 });
    await dataStore.updateJob(jobId, {
      status: 'completed',
      progress: 100,
      result: out.result,
      artifact_id: out.artifactId ?? null,
      error_message: null,
      completed_at: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Job gagal diproses.';
    await dataStore.updateJob(jobId, {
      status: 'failed',
      error_message: message.slice(0, 500),
      completed_at: new Date().toISOString(),
    });
  }
}

export async function cancelJob(userId: string, jobId: string): Promise<DbJob | null> {
  const job = await dataStore.getJobById(userId, jobId);
  if (!job) return null;
  if (job.status === 'completed' || job.status === 'cancelled') return job;
  cancelledJobIds.add(jobId);
  return await dataStore.updateJob(jobId, {
    status: 'cancelled',
    completed_at: new Date().toISOString(),
  });
}

export async function retryJob(userId: string, jobId: string): Promise<DbJob | null> {
  const job = await dataStore.getJobById(userId, jobId);
  if (!job) return null;
  if (job.attempts >= job.max_attempts) {
    throw new Error('Batas percobaan ulang (3x) telah tercapai.');
  }
  cancelledJobIds.delete(jobId);
  const reset = await dataStore.updateJob(jobId, {
    status: 'queued',
    progress: 5,
    error_message: null,
    completed_at: null,
  });
  const executor = executors.get(job.type);
  if (reset && executor) {
    setImmediate(() => {
      void runJob(reset.id, executor);
    });
  }
  return reset;
}
