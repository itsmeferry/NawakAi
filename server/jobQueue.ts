import crypto from 'node:crypto';
import { serverConfig } from './config.ts';
import { dataStore, type DbJob, type JobType } from './store.ts';

// In-memory sliding window rate limiter per user
const requestTimestamps = new Map<string, number[]>();

export function checkRateLimit(userId: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowMs = 60_000;
  const list = (requestTimestamps.get(userId) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= serverConfig.rateLimitPerMinute) {
    const oldest = list[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    requestTimestamps.set(userId, list);
    return { allowed: false, retryAfterSec };
  }
  list.push(now);
  requestTimestamps.set(userId, list);
  return { allowed: true, retryAfterSec: 0 };
}

export async function checkDailyQuota(
  userId: string,
  kind: 'chat' | 'document' | 'image' | 'video' | 'research'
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
