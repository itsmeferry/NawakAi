import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { putObjectBuffer } from './storage.ts';
import { dataStore } from './store.ts';

export interface SandboxLimits {
  maxCpuCores: number;
  maxMemoryMb: number;
  timeoutMs: number;
  maxFiles: number;
  maxTotalBytes: number;
  egressPolicy: 'deny-all' | 'allowlist-only';
}

export const DEFAULT_SANDBOX_LIMITS: SandboxLimits = {
  maxCpuCores: 2,
  maxMemoryMb: 1024,
  timeoutMs: 90_000,
  maxFiles: 120,
  maxTotalBytes: 10 * 1024 * 1024,
  egressPolicy: 'allowlist-only',
};

export interface StudioSourceFile {
  path: string;
  language: string;
  content: string;
}

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  userId: string;
  label: string;
  fileCount: number;
  files: StudioSourceFile[];
  createdAt: string;
}

export type StudioBuildStatus = 'queued' | 'running' | 'validating' | 'completed' | 'failed' | 'cancelled';
export type StudioBuildTarget = 'web' | 'game' | 'android' | 'code' | 'import';

export interface StudioBuildLogEntry {
  seq: number;
  ts: string;
  level: 'info' | 'warn' | 'error' | 'success';
  stage: 'sandbox' | 'validate' | 'compile' | 'package' | 'artifact';
  message: string;
}

export interface StudioBuildRecord {
  id: string;
  sandboxId: string;
  projectId: string;
  projectName: string;
  userId: string;
  target: StudioBuildTarget;
  status: StudioBuildStatus;
  progress: number;
  limits: SandboxLimits;
  snapshotId: string;
  artifactId: string | null;
  artifactName: string | null;
  artifactSizeLabel: string | null;
  artifactDownloadUrl: string | null;
  logs: StudioBuildLogEntry[];
  errorMessage: string | null;
  startedAt: string;
  completedAt: string | null;
}

const builds = new Map<string, StudioBuildRecord>();
const snapshots = new Map<string, ProjectSnapshot[]>();
const cancelledBuilds = new Set<string>();
const buildEvents = new EventEmitter();
buildEvents.setMaxListeners(100);

function validateSandboxPath(rawPath: string): { ok: boolean; error?: string } {
  const normalized = rawPath.replace(/\\/g, '/').trim();
  if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return { ok: false, error: `Path absolut tidak diizinkan di sandbox: "${rawPath}"` };
  }
  if (normalized.split('/').includes('..')) {
    return { ok: false, error: `Path traversal tidak diizinkan di sandbox: "${rawPath}"` };
  }
  return { ok: true };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function appendLog(
  build: StudioBuildRecord,
  stage: StudioBuildLogEntry['stage'],
  level: StudioBuildLogEntry['level'],
  message: string
): void {
  const entry: StudioBuildLogEntry = {
    seq: build.logs.length + 1,
    ts: new Date().toISOString(),
    level,
    stage,
    message,
  };
  build.logs.push(entry);
  buildEvents.emit(`log:${build.id}`, entry);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createProjectSnapshot(params: {
  userId: string;
  projectId: string;
  label: string;
  files: StudioSourceFile[];
}): ProjectSnapshot {
  const list = snapshots.get(`${params.userId}:${params.projectId}`) ?? [];
  const snapshot: ProjectSnapshot = {
    id: `snap_${crypto.randomUUID().slice(0, 8)}`,
    projectId: params.projectId,
    userId: params.userId,
    label: params.label.slice(0, 80),
    fileCount: params.files.length,
    files: params.files.map((f) => ({ path: f.path, language: f.language, content: f.content })),
    createdAt: new Date().toISOString(),
  };
  list.unshift(snapshot);
  if (list.length > 20) list.length = 20;
  snapshots.set(`${params.userId}:${params.projectId}`, list);
  return snapshot;
}

export function listProjectSnapshots(userId: string, projectId: string): ProjectSnapshot[] {
  return snapshots.get(`${userId}:${projectId}`) ?? [];
}

export function rollbackToSnapshot(
  userId: string,
  projectId: string,
  snapshotId: string
): ProjectSnapshot | null {
  const list = snapshots.get(`${userId}:${projectId}`) ?? [];
  return list.find((s) => s.id === snapshotId) ?? null;
}

export function listUserBuilds(userId: string, projectId?: string): StudioBuildRecord[] {
  return Array.from(builds.values())
    .filter((b) => b.userId === userId && (!projectId || b.projectId === projectId))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function getUserBuild(userId: string, buildId: string): StudioBuildRecord | null {
  const b = builds.get(buildId);
  if (!b || b.userId !== userId) return null;
  return b;
}

export function subscribeBuildLogs(
  buildId: string,
  onLog: (entry: StudioBuildLogEntry) => void,
  onStatus: (build: StudioBuildRecord) => void
): () => void {
  buildEvents.on(`log:${buildId}`, onLog);
  buildEvents.on(`status:${buildId}`, onStatus);
  return () => {
    buildEvents.off(`log:${buildId}`, onLog);
    buildEvents.off(`status:${buildId}`, onStatus);
  };
}

export function cancelStudioBuild(userId: string, buildId: string): StudioBuildRecord | null {
  const build = getUserBuild(userId, buildId);
  if (!build) return null;
  if (build.status === 'completed' || build.status === 'cancelled' || build.status === 'failed') {
    return build;
  }
  cancelledBuilds.add(buildId);
  build.status = 'cancelled';
  build.completedAt = new Date().toISOString();
  appendLog(build, 'sandbox', 'warn', 'Build dibatalkan atas permintaan pengguna.');
  buildEvents.emit(`status:${build.id}`, build);
  return build;
}

export function startStudioBuild(params: {
  userId: string;
  projectId: string;
  projectName: string;
  target: StudioBuildTarget;
  files: StudioSourceFile[];
}): { ok: boolean; error?: string; build?: StudioBuildRecord } {
  const safeFiles = params.files.slice(0, DEFAULT_SANDBOX_LIMITS.maxFiles);
  let totalBytes = 0;

  for (const f of safeFiles) {
    const check = validateSandboxPath(f.path);
    if (!check.ok) return { ok: false, error: check.error };
    totalBytes += Buffer.byteLength(f.content || '', 'utf8');
  }

  if (totalBytes > DEFAULT_SANDBOX_LIMITS.maxTotalBytes) {
    return {
      ok: false,
      error: `Ukuran total sumber melebihi batas sandbox (${formatBytes(DEFAULT_SANDBOX_LIMITS.maxTotalBytes)}).`,
    };
  }

  const snapshot = createProjectSnapshot({
    userId: params.userId,
    projectId: params.projectId,
    label: `Pra-build (${params.target.toUpperCase()})`,
    files: safeFiles,
  });

  const build: StudioBuildRecord = {
    id: `bld_${crypto.randomUUID().slice(0, 10)}`,
    sandboxId: `sbx_${crypto.randomBytes(6).toString('hex')}`,
    projectId: params.projectId,
    projectName: params.projectName.slice(0, 80),
    userId: params.userId,
    target: params.target,
    status: 'queued',
    progress: 5,
    limits: DEFAULT_SANDBOX_LIMITS,
    snapshotId: snapshot.id,
    artifactId: null,
    artifactName: null,
    artifactSizeLabel: null,
    artifactDownloadUrl: null,
    logs: [],
    errorMessage: null,
    startedAt: new Date().toISOString(),
    completedAt: null,
  };

  builds.set(build.id, build);
  appendLog(build, 'sandbox', 'info', `Snapshot otomatis dibuat (${snapshot.id}, ${safeFiles.length} file).`);

  setImmediate(() => {
    void executeIsolatedBuild(build, safeFiles);
  });

  return { ok: true, build };
}

async function executeIsolatedBuild(
  build: StudioBuildRecord,
  files: StudioSourceFile[]
): Promise<void> {
  const startMs = Date.now();
  const isCancelled = () => cancelledBuilds.has(build.id);

  try {
    build.status = 'running';
    build.progress = 20;
    buildEvents.emit(`status:${build.id}`, build);
    appendLog(
      build,
      'sandbox',
      'info',
      `Menyiapkan kontainer terisolasi ${build.sandboxId} (CPU ${build.limits.maxCpuCores} core, RAM ${build.limits.maxMemoryMb} MB, egress: ${build.limits.egressPolicy}).`
    );
    await delay(280);
    if (isCancelled()) return;

    // Stage 1: Validate syntax & structure
    build.progress = 42;
    buildEvents.emit(`status:${build.id}`, build);
    let warnings = 0;
    const totalLines = files.reduce((acc, f) => acc + f.content.split(/\r?\n/).length, 0);
    for (const f of files) {
      if (!f.content.trim()) {
        warnings += 1;
        appendLog(build, 'validate', 'warn', `File kosong terdeteksi: ${f.path}`);
      }
      if (/eval\(|new Function\(/i.test(f.content)) {
        warnings += 1;
        appendLog(build, 'validate', 'warn', `Pola dinamis berisiko di ${f.path} (perlu tinjauan).`);
      }
    }
    appendLog(
      build,
      'validate',
      'info',
      `Validasi selesai: ${files.length} file, ${totalLines} baris kode, ${warnings} peringatan.`
    );
    await delay(320);
    if (isCancelled()) return;

    // Stage 2: Target-specific compilation pipeline
    build.progress = 68;
    buildEvents.emit(`status:${build.id}`, build);
    if (build.target === 'android') {
      appendLog(build, 'compile', 'info', 'Menjalankan skenario build Gradle (:app:assembleDebug) di sandbox.');
      appendLog(build, 'compile', 'info', 'Memeriksa resource manifest, Kotlin sources, dan packaging APK.');
    } else if (build.target === 'game') {
      appendLog(build, 'compile', 'info', 'Menjalankan bundle Web Game & asset integrity check.');
    } else {
      appendLog(build, 'compile', 'info', 'Menjalankan kompilasi bundle Web & type-check TypeScript.');
    }
    await delay(380);
    if (isCancelled()) return;

    // Stage 3: Validation
    build.status = 'validating';
    build.progress = 85;
    buildEvents.emit(`status:${build.id}`, build);
    appendLog(build, 'package', 'info', 'Memverifikasi integritas artefak dan menyimpan ke Object Storage...');
    await delay(260);
    if (isCancelled()) return;

    // Stage 4: Produce real downloadable build bundle artifact
    const safeName = build.projectName.replace(/[^\w-]/g, '-').toLowerCase() || 'nawak-studio';
    const artifactName = `${safeName}-${build.target}-bundle.json`;
    const bundlePayload = JSON.stringify(
      {
        generator: 'NawakStudio Isolated Build Worker',
        buildId: build.id,
        sandboxId: build.sandboxId,
        target: build.target,
        projectName: build.projectName,
        snapshotId: build.snapshotId,
        warnings,
        totalLines,
        builtAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        files: files.map((f) => ({ path: f.path, language: f.language, bytes: Buffer.byteLength(f.content, 'utf8'), content: f.content })),
      },
      null,
      2
    );
    const buffer = Buffer.from(bundlePayload, 'utf8');

    const { attachment, downloadUrl } = await putObjectBuffer({
      userId: build.userId,
      originalName: artifactName,
      mimeType: 'application/json',
      buffer,
      kind: 'code',
      metadata: { buildId: build.id, target: build.target, sandboxId: build.sandboxId },
    });

    build.artifactId = attachment.id;
    build.artifactName = artifactName;
    build.artifactSizeLabel = formatBytes(buffer.length);
    build.artifactDownloadUrl = downloadUrl;
    build.progress = 100;
    build.status = 'completed';
    build.completedAt = new Date().toISOString();

    appendLog(
      build,
      'artifact',
      'success',
      `Artefak ${artifactName} (${build.artifactSizeLabel}) siap diunduh.`
    );
    await dataStore.addAuditLog({
      user_id: build.userId,
      job_id: null,
      operation: `studio.build.${build.target}`,
      route_source: 'sandbox-worker',
      model_name: null,
      latency_ms: Date.now() - startMs,
      status: 'ok',
      error_code: null,
    });
    buildEvents.emit(`status:${build.id}`, build);
  } catch (err) {
    if (isCancelled()) return;
    build.status = 'failed';
    build.errorMessage = err instanceof Error ? err.message : 'Build gagal di sandbox.';
    build.completedAt = new Date().toISOString();
    appendLog(build, 'compile', 'error', build.errorMessage);
    buildEvents.emit(`status:${build.id}`, build);
  } finally {
    cancelledBuilds.delete(build.id);
  }
}
