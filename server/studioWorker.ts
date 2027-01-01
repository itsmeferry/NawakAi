// C3a blueprint coding NawakAi: kontrak worker + antrean job + event stream.
//
// Eksekusi build TIDAK pernah di Render BFF. Job masuk antrean di sini,
// lalu worker Docker terisolasi di luar Render (Oracle VM) mengklaim job
// lewat route worker bertoken, menjalankan langkah allowlist saja
// (install paket allowlist, tsc, test, build Vite) di sandbox-nya, dan
// melaporkan event sampai selesai. Selama worker belum terpasang
// (STUDIO_WORKER_TOKEN kosong), job berstatus jujur 'waiting_worker'
// dan TIDAK di-charge kuota; tidak ada pura-pura build di Render.
//
// Pagar C3a:
// - Hanya pengguna terdaftar (route requireNonGuestAuth); tamu ditolak.
// - Kuota coding 5 job/hari, 1 job aktif per pengguna.
// - Perintah hanya dari allowlist tetap; tidak ada shell bebas.
// - Route worker wajib token bersama (timing-safe); tanpa token, 503.
// - Batas waktu job web 5 menit; lewat itu worker menandai timeout.
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { consumeCodingQuota, getWorkspace, isRegisteredUser } from './studioWorkspace.ts';

export type StudioJobStatus =
  | 'waiting_worker' | 'queued' | 'running' | 'checking' | 'building'
  | 'previewing' | 'repairing' | 'completed' | 'failed' | 'cancelled';
export type StudioJobStep = 'install' | 'typecheck' | 'test' | 'build';

/** Langkah baku worker web; perintah persisnya, bukan shell bebas. */
export const WORKER_STEP_COMMANDS: Record<StudioJobStep, string> = {
  install: 'npm ci --ignore-scripts',
  typecheck: 'npx tsc --noEmit',
  test: 'npm test --if-present',
  build: 'npm run build',
};
export const WORKER_STEPS = Object.keys(WORKER_STEP_COMMANDS) as StudioJobStep[];
export const JOB_TIMEOUT_MS = 5 * 60 * 1000;
const TERMINAL: StudioJobStatus[] = ['completed', 'failed', 'cancelled'];

export interface StudioJobEvent {
  seq: number; ts: string; status: StudioJobStatus;
  step: StudioJobStep | null; level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}
export interface StudioJob {
  id: string; userId: string; workspaceId: string;
  status: StudioJobStatus; steps: StudioJobStep[];
  workerId: string | null; errorCode: string | null;
  previewUrl: string | null; screenshotRef: string | null;
  events: StudioJobEvent[]; createdAt: string; updatedAt: string;
  claimedAt: string | null; completedAt: string | null;
}

const jobs = new Map<string, StudioJob>();
const jobEvents = new EventEmitter();
jobEvents.setMaxListeners(100);

export function resetStudioWorkerForTest(): void { jobs.clear(); }
export function workerConfigured(): boolean {
  return Boolean(String(process.env.STUDIO_WORKER_TOKEN ?? '').trim());
}
/** Token worker bersama; perbandingan timing-safe, kosong = belum terpasang. */
export function verifyWorkerToken(provided: unknown): boolean {
  const expected = String(process.env.STUDIO_WORKER_TOKEN ?? '').trim();
  const got = String(provided ?? '').trim();
  if (!expected || !got || expected.length !== got.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}

function pushEvent(job: StudioJob, level: StudioJobEvent['level'], message: string, step: StudioJobStep | null = null): StudioJobEvent {
  const ev: StudioJobEvent = {
    seq: job.events.length + 1, ts: new Date().toISOString(),
    status: job.status, step, level, message,
  };
  job.events.push(ev);
  job.updatedAt = ev.ts;
  jobEvents.emit(`job:${job.id}`, ev);
  return ev;
}

type JobResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string };

export async function enqueueStudioJob(userId: string, workspaceId: string, stepsInput?: unknown, opts?: { charge?: boolean }): Promise<JobResult<{ job: StudioJob; charged: boolean }>> {
  if (!isRegisteredUser(userId)) return { ok: false, status: 403, error: 'GUEST_NOT_ALLOWED' };
  const workspace = await getWorkspace(userId, workspaceId);
  if (!workspace) return { ok: false, status: 404, error: 'WORKSPACE_NOT_FOUND' };
  const steps = Array.isArray(stepsInput) && stepsInput.length
    ? stepsInput.filter((s): s is StudioJobStep => WORKER_STEPS.includes(s as StudioJobStep))
    : [...WORKER_STEPS];
  if (!steps.length) return { ok: false, status: 400, error: 'INVALID_STEPS' };
  const active = [...jobs.values()].find((j) => j.userId === userId && !TERMINAL.includes(j.status));
  if (active) return { ok: false, status: 409, error: 'JOB_ALREADY_ACTIVE' };
  const ready = workerConfigured();
  // Worker belum terpasang: job menunggu jujur dan tidak di-charge.
  if (ready && opts?.charge !== false) {
    const quota = consumeCodingQuota(userId);
    if (!quota.allowed) return { ok: false, status: 429, error: 'CODING_QUOTA_EXCEEDED' };
  }
  const now = new Date().toISOString();
  const job: StudioJob = {
    id: `job_${crypto.randomUUID().slice(0, 8)}`, userId, workspaceId,
    status: ready ? 'queued' : 'waiting_worker', steps,
    workerId: null, errorCode: null, previewUrl: null, screenshotRef: null, events: [],
    createdAt: now, updatedAt: now, claimedAt: null, completedAt: null,
  };
  jobs.set(job.id, job);
  pushEvent(job, 'info', ready
    ? 'Job masuk antrean worker terisolasi.'
    : 'Menunggu worker terisolasi terpasang; build belum dijalankan dan kuota tidak dipotong.');
  return { ok: true, value: { job, charged: ready && opts?.charge !== false } };
}

export function getStudioJob(userId: string, jobId: string): StudioJob | null {
  const job = jobs.get(jobId);
  return job && job.userId === userId ? job : null;
}
export function listStudioJobs(userId: string, workspaceId?: string): StudioJob[] {
  return [...jobs.values()]
    .filter((j) => j.userId === userId && (!workspaceId || j.workspaceId === workspaceId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function cancelStudioJob(userId: string, jobId: string): StudioJob | null {
  const job = getStudioJob(userId, jobId);
  if (!job) return null;
  if (!TERMINAL.includes(job.status)) {
    job.status = 'cancelled';
    job.completedAt = new Date().toISOString();
    pushEvent(job, 'warn', 'Job dibatalkan atas permintaan pengguna.');
  }
  return job;
}
export function subscribeStudioJob(jobId: string, onEvent: (ev: StudioJobEvent) => void): () => void {
  jobEvents.on(`job:${jobId}`, onEvent);
  return () => jobEvents.off(`job:${jobId}`, onEvent);
}

/** Worker mengklaim job queued tertua; waiting_worker tidak pernah diklaim. */
export function claimStudioJob(workerId: string): StudioJob | null {
  const job = [...jobs.values()]
    .filter((j) => j.status === 'queued')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  if (!job) return null;
  job.status = 'running';
  job.workerId = String(workerId || 'worker').slice(0, 80);
  job.claimedAt = new Date().toISOString();
  pushEvent(job, 'info', `Job diklaim worker ${job.workerId}; sandbox terisolasi disiapkan.`);
  return job;
}

export function reportStudioJobEvent(jobId: string, input: { step?: unknown; level?: unknown; message?: unknown; status?: unknown }): StudioJob | null {
  const job = jobs.get(jobId);
  if (!job || TERMINAL.includes(job.status)) return null;
  const step = WORKER_STEPS.includes(input.step as StudioJobStep) ? (input.step as StudioJobStep) : null;
  const level = ['info', 'warn', 'error', 'success'].includes(String(input.level)) ? (input.level as StudioJobEvent['level']) : 'info';
  if (input.status === 'checking' || input.status === 'building' || input.status === 'running' || input.status === 'previewing' || input.status === 'repairing') {
    job.status = input.status;
  }
  pushEvent(job, level, String(input.message ?? '').slice(0, 500) || 'Event worker.', step);
  return job;
}

export function completeStudioJob(jobId: string, ok: boolean, errorCode?: unknown): StudioJob | null {
  const job = jobs.get(jobId);
  if (!job || TERMINAL.includes(job.status)) return null;
  job.status = ok ? 'completed' : 'failed';
  job.errorCode = ok ? null : String(errorCode ?? 'worker_failed').slice(0, 60);
  job.completedAt = new Date().toISOString();
  pushEvent(job, ok ? 'success' : 'error', ok ? 'Build selesai di worker terisolasi.' : `Build gagal (${job.errorCode}).`);
  return job;
}

/** Job berjalan melewati batas 5 menit ditandai timeout, bukan menggantung. */
export function sweepStudioJobTimeouts(now = Date.now()): number {
  let swept = 0;
  for (const job of jobs.values()) {
    if (TERMINAL.includes(job.status) || !job.claimedAt) continue;
    if (now - Date.parse(job.claimedAt) > JOB_TIMEOUT_MS) {
      job.status = 'failed';
      job.errorCode = 'timeout';
      job.completedAt = new Date(now).toISOString();
      pushEvent(job, 'error', 'Job melewati batas waktu worker 5 menit.');
      swept += 1;
    }
  }
  return swept;
}

/** Worker melampirkan preview origin terpisah + rujukan screenshot Playwright. */
export function attachStudioJobPreview(jobId: string, previewUrl: string, screenshotRef?: unknown): StudioJob | null {
  const job = jobs.get(jobId);
  if (!job || job.status === 'cancelled') return null;
  job.previewUrl = previewUrl;
  const ref = String(screenshotRef ?? '').trim();
  job.screenshotRef = ref && !/token|secret|password/i.test(ref) ? ref.slice(0, 300) : null;
  if (!TERMINAL.includes(job.status)) job.status = 'previewing';
  pushEvent(job, 'info', 'Preview siap dari origin terpisah worker; screenshot Playwright terlampir bila ada.');
  return job;
}
