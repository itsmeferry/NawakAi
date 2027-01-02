import express from 'express';
import {
  branchForPlanIntent,
  routeForJobType,
  sanitizeAgentRoute,
  sanitizeComboTier,
  tierFromExecutionMode,
} from './agentRoute.ts';
import {
  sanitizeActiveSkill,
  sanitizeAttachmentMeta,
  sanitizeHistory,
  sanitizePrompt,
  sanitizeSystemInstruction,
} from './inputSanitize.ts';
import { createStreamScrubber, finalizeChatOutput } from './verifier.ts';
import { z } from 'zod';
import {
  hashPassword,
  hashToken,
  issueSessionTokens,
  optionalAuth,
  requireAuth,
  requireNonGuestAuth,
  verifyPassword,
  type AuthedRequest,
} from './auth.ts';
import {
  hasCloudflareImageConfig,
  hasCloudflareTextConfig,
  hasGroqConfig,
  hasOpenAiFallbackConfig,
  hasOpenRouterConfig,
  hasZaiConfig,
  hasVideoProviderConfig,
  serverConfig,
  VERIFIED_OMNIROUTE_MODELS,
} from './config.ts';
import { generateDocumentArtifact, type ExportDocFormat } from './docGenerator.ts';
import { extractAttachmentBuffer, MAX_EXTRACT_BYTES } from './attachmentExtract.ts';
import {
  hasCartesiaConfig, hasElevenLabsConfig,
  loadCachedVoiceGreetings,
  prewarmVoiceGreetings,
  synthesizeVoice,
  VoiceTtsError,
} from './voiceTts.ts';
import { cleanMediaPrompt, generateOrEditImage, ImageGenerationError } from './imagePipeline.ts';
import { listToolsWithPermission } from './toolRegistry.ts';
import { listSkillsWithPermission } from './skillRegistry.ts';
import {
  createPersonalSkill, deletePersonalSkill, listPersonalSkills,
  personalSkillInstructionBlock, resolvePersonalSkillMention,
  setPersonalSkillConsent, updatePersonalSkill,
} from './personalSkills.ts';
import {
  claimScheduledTask, completeScheduledTask, createScheduledTask,
  deleteScheduledTask, listScheduledTasks, updateScheduledTask,
} from './scheduledTasks.ts';
import { buildReadiness, detectColdStart, getRunTelemetryAggregate, recordRunSummary } from './runTelemetry.ts';
import { getQuotaLedgerDiagnostics } from './quotaLedger.ts';
import { getColdStartState, warmupBff, withGatewayRetry } from './coldStart.ts';
import { generateVideoArtifact, type VideoAspectRatio } from './videoPipeline.ts';
import {
  cancelJob,
  checkRateLimit,
  enqueueJob,
  guardCost,
  rateLimitKeyFor,
  registerJobExecutor,
  retryJob,
  type QuotaKind,
} from './jobQueue.ts';
import {
  generateChatCompletion,
  generateChatCompletionStream,
  getLlmDiagnostics,
  getModelHealthStatuses,
  getProviderCooldowns,
  parseVisionImages,
  resolveLlmProviderPriority,
} from './omnirouteClient.ts';
import {
  enrichSystemInstructionWithSuggestion,
  getPromptTemplateBySlug,
  type PromptSurface,
  type PromptTemplateRecord,
} from './promptEngine.ts';
import {
  createPresignedUploadInfo,
  getObjectBuffer,
  putObjectBuffer,
  signDownloadUrl,
  validateUploadMeta,
  verifySignedDownloadParams,
} from './storage.ts';
import { dataStore } from './store.ts';
import {
  cancelStudioBuild,
  createProjectSnapshot,
  getUserBuild,
  listProjectSnapshots,
  listUserBuilds,
  rollbackToSnapshot,
  startStudioBuild,
  subscribeBuildLogs,
  type StudioBuildTarget,
} from './studioSandbox.ts';
import {
  codingQuotaStatus,
  createWorkspace,
  deleteWorkspace,
  getWorkspace,
  listWorkspaceSnapshots,
  listWorkspaces,
  rollbackWorkspace,
  saveWorkspaceRevision,
} from './studioWorkspace.ts';
import {
  applyWorkspacePatch,
  listWorkspaceFiles,
  previewWorkspacePatch,
  readWorkspaceFile,
  searchWorkspaceText,
} from './studioPatch.ts';
import {
  attachStudioJobPreview, cancelStudioJob, claimStudioJob, completeStudioJob, enqueueStudioJob,
  getStudioJob, listStudioJobs, reportStudioJobEvent, subscribeStudioJob,
  verifyWorkerToken, workerConfigured, WORKER_STEP_COMMANDS,
} from './studioWorker.ts';
import {
  evaluateGoldenTask, getRepairState, GOLDEN_TASKS, MAX_REPAIR_ITERATIONS,
  repairStudioJob, validatePreviewUrl,
} from './studioRepair.ts';
import { runAutomatedEvalSuite } from './evalSuite.ts';
import { runGoldenBacktest } from './backtestGolden.ts';
import {
  createGitHubApprovalRequest,
  decideGitHubApproval,
  listGitHubApprovals,
  type GitHubWriteAction,
} from './githubApproval.ts';
import {
  addMemory,
  buildOptInMemoryBlock,
  clearAllMemories,
  deleteMemory,
  getMemorySnapshot,
  isMemoryEnabled,
  memoryStorageMode,
  consolidateUserMemories,
  retrieveOptInMemories,
  setMemoryConsent,
  updateMemory,
} from './memoryStore.ts';
import { deleteCorrection, listCorrections, submitCorrection } from './correctionStore.ts';
import { deleteLesson, listLessons, submitLesson } from './memoryLessons.ts';
import { memoryEmbeddingStatus } from './memoryEmbedding.ts';
import { reviewLesson, summarizeDailyLearning } from './memoryLessonReview.ts';
import { buildContextualStudioSteps, runMultiAgentOrchestrator, sanitizeActiveAgents, sanitizeActiveProjectContext, sanitizeConversationHistory, type ExecutionMode } from './orchestrator.ts';
import {
  listNotificationHistory,
  registerPushDevice,
  sendPushNotification,
} from './pushService.ts';
import {
  isReformatOrCopyRequest,
  pickBestAutoTemplate,
  planUserRequest,
  scrubInternalText,
  VERBATIM_REFORMAT_SYSTEM_RULE,
  type ReasoningIntent,
} from './reasoningEngine.ts';
import { buildAccountExportPayload, runSecurityAudit } from './securityAudit.ts';
import {
  computeShareRevokeToken,
  generateShareId,
  isValidShareId,
  resolvePublicShareUrl,
  sanitizeSharePayload,
  verifyShareRevokeToken,
} from './shareService.ts';
import { runLiveWebResearch } from './webSearch.ts';
import {
  buildDeepResearchPlan,
  runDeepResearch,
  sanitizeDeepResearchSteps,
} from './deepResearch.ts';
import { buildTaskExecutionPrompt, buildTaskPlan, sanitizeTaskPlanSteps } from './taskPlanner.ts';
import { buildThinkingSummary } from './thinkingSummary.ts';

const SAFE_ORIGIN_RE = /^https?:\/\/[a-zA-Z0-9.-]+(?::\d{1,5})?$/;
const SAFE_HOST_RE = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/;

function resolveRequestOrigin(req: express.Request): string {
  const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';

  const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || '')
    .split(',')[0]
    .trim();

  if (rawHost && SAFE_HOST_RE.test(rawHost)) {
    return `${proto}://${rawHost}`;
  }
  const fallback = serverConfig.appUrl.trim().replace(/\/+$/, '');
  return SAFE_ORIGIN_RE.test(fallback) ? fallback : '';
}

function getTrustedJobOrigin(jobOrigin: unknown): string {
  if (typeof jobOrigin === 'string' && SAFE_ORIGIN_RE.test(jobOrigin.trim())) {
    return jobOrigin.trim().replace(/\/+$/, '');
  }
  const fallback = serverConfig.appUrl.trim().replace(/\/+$/, '');
  return SAFE_ORIGIN_RE.test(fallback) ? fallback : '';
}

// Register background job executors (Task #4 + Wave 2)
registerJobExecutor('document', async (job, { setProgress }) => {
  await setProgress(45);
  const format = (String(job.payload.format || 'pdf') as ExportDocFormat);
  const doc = await generateDocumentArtifact({
    userId: job.user_id,
    title: job.title,
    content: String(job.payload.content || job.prompt),
    format: ['pdf', 'docx', 'csv', 'xlsx'].includes(format) ? format : 'pdf',
    conversationId: job.conversation_id,
    baseOrigin: getTrustedJobOrigin(job.payload.baseOrigin),
  });
  return { result: doc as unknown as Record<string, unknown>, artifactId: doc.id };
});

registerJobExecutor('image', async (job, { setProgress }) => {
  await setProgress(45);
  const rawRatio = typeof job.payload.aspectRatio === 'string' ? job.payload.aspectRatio : '';
  const aspectRatio = (['1:1', '9:16', '3:4', '4:3', '16:9'] as const).includes(
    rawRatio as '1:1' | '9:16' | '3:4' | '4:3' | '16:9'
  )
    ? (rawRatio as '1:1' | '9:16' | '3:4' | '4:3' | '16:9')
    : undefined;
  const imgMode =
    job.payload.mode === 'reframe_aspect_ratio' ||
    job.payload.mode === 'edit' ||
    job.payload.mode === 'generate'
      ? job.payload.mode
      : undefined;
  const imgFormat =
    job.payload.format === 'webp_anim'
      ? 'webp_anim'
      : job.payload.format === 'image'
        ? 'image'
        : undefined;
  const img = await generateOrEditImage({
    userId: job.user_id,
    prompt: job.prompt,
    conversationId: job.conversation_id,
    mode: imgMode,
    aspectRatio,
    format: imgFormat,
    imageBase64: typeof job.payload.imageBase64 === 'string' ? job.payload.imageBase64 : undefined,
    imageMimeType: typeof job.payload.imageMimeType === 'string' ? job.payload.imageMimeType : undefined,
    baseOrigin: getTrustedJobOrigin(job.payload.baseOrigin),
  });
  return { result: img as unknown as Record<string, unknown>, artifactId: img.id };
});

registerJobExecutor('video', async (job, { setProgress, isCancelled }) => {
  const aspect =
    job.payload.aspectRatio === '9:16' || job.payload.aspectRatio === '1:1'
      ? (job.payload.aspectRatio as VideoAspectRatio)
      : '16:9';
  const vid = await generateVideoArtifact({
    userId: job.user_id,
    prompt: job.prompt,
    durationSec: typeof job.payload.durationSec === 'number' ? job.payload.durationSec : 5,
    aspectRatio: aspect,
    format: job.payload.format === 'webp_clip' ? 'webp_clip' : 'mp4',
    imageBase64: typeof job.payload.imageBase64 === 'string' ? job.payload.imageBase64 : undefined,
    conversationId: job.conversation_id,
    baseOrigin: getTrustedJobOrigin(job.payload.baseOrigin),
    onProgress: async (progress) => {
      await setProgress(progress);
    },
    isCancelled,
  });
  return { result: vid as unknown as Record<string, unknown>, artifactId: vid.id };
});

registerJobExecutor('research', async (job, { setProgress }) => {
  await setProgress(50);
  const res = await runLiveWebResearch({ userId: job.user_id, query: job.prompt });
  return { result: res as unknown as Record<string, unknown> };
});

registerJobExecutor('chat', async (job, { setProgress }) => {
  await setProgress(50);
  const res = await generateChatCompletion({
    userId: job.user_id,
    jobId: job.id,
    prompt: job.prompt,
    systemInstruction: sanitizeSystemInstruction(job.payload.systemInstruction) || undefined,
    comboTier: sanitizeComboTier(job.payload.comboTier),
  });
  return { result: res as unknown as Record<string, unknown> };
});

/**
 * Template dipilih satu kali per pesan: bila klien mengirim `templateSlug`
 * (string hasil planner, atau null eksplisit berarti tanpa template),
 * keputusan itu dipakai apa adanya. Pemilih otomatis hanya berjalan bila
 * field tersebut tidak dikirim sama sekali (klien lama).
 */
async function resolveAutoTemplate(params: {
  body: Record<string, unknown> | undefined;
  prompt: string;
  intent: ReasoningIntent;
  surface: PromptSurface;
  isReformatTask: boolean;
}): Promise<PromptTemplateRecord | null> {
  if (params.body?.suggestionId || params.isReformatTask) return null;
  if (params.body && 'templateSlug' in params.body) {
    const slug = params.body.templateSlug;
    return typeof slug === 'string' && slug.trim()
      ? getPromptTemplateBySlug(slug)
      : null;
  }
  return pickBestAutoTemplate({
    prompt: params.prompt,
    intent: params.intent,
    surface: params.surface,
  });
}


/** Gambar vision dari body + catatan jujur untuk yang dilewati validasi. */
function visionFromBody(body: unknown): {
  images: ReturnType<typeof parseVisionImages>['images'];
  skippedNote: string;
  skippedCount: number;
} {
  const raw = (body as { images?: unknown } | null)?.images;
  const { images, skipped } = parseVisionImages(raw);
  const skippedNote = skipped.length
    ? `\n\n[Catatan lampiran gambar: ${skipped
        .map((sk) => `${sk.name} tidak disertakan (${sk.reason})`)
        .join('; ')}. Jangan mengarang isi gambar yang tidak disertakan.]`
    : '';
  return { images, skippedNote, skippedCount: skipped.length };
}

/** Tulis hasil guardCost yang gagal; true bila request harus berhenti. */
function rejectIfGuarded(
  res: express.Response,
  guard: Awaited<ReturnType<typeof guardCost>>
): boolean {
  if (guard.ok) return false;
  res.status(guard.status).json(guard.body);
  return true;
}

export function createBffRouter(): express.Router {
  const router = express.Router();

  // -------------------------------------------------------------------------
  // Health & Diagnostics
  // -------------------------------------------------------------------------
  router.get('/health', (_req, res) => {
    // Health publik hanya status kesiapan: tanpa nama/daftar model,
    // error terakhir, atau detail provider (itu wilayah diagnostics).
    res.json({
      ok: true,
      service: 'nawakai-bff',
      version: '1.0.0',
      storeMode: dataStore.mode(),
      storageProvider: serverConfig.supabaseEnabled ? 'supabase' : 'local',
      omniRouteConfigured: Boolean(serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey),
      omniRouteEnabled: serverConfig.omniRouteEnabled,
      groqConfigured: hasGroqConfig(),
      openRouterConfigured: hasOpenRouterConfig(),
      cloudflareImageConfigured: hasCloudflareImageConfig(),
      cloudflareTextConfigured: hasCloudflareTextConfig(),
      zaiConfigured: hasZaiConfig(),
      videoProviderConfigured: hasVideoProviderConfig(),
      elevenLabsConfigured: hasElevenLabsConfig(),
      cartesiaConfigured: hasCartesiaConfig(),
      geminiFallbackConfigured: Boolean(serverConfig.geminiApiKey),
      openaiFallbackConfigured: hasOpenAiFallbackConfig(),
      uptimeSec: getColdStartState().uptimeSec,
      warmupState: getColdStartState().warmupState,
    });
  });

  // 0.13 tahap 2: warmup ringan tanpa kuota LLM/TTS. Klien boleh
  // memanggilnya saat aplikasi dibuka agar proses bangun + sapaan
  // cache termuat sebelum user bicara; keep-alive eksternal manual
  // Ferry juga boleh menembak endpoint ini. Respons selalu cepat:
  // warmup berjalan async, statusnya dibaca dari state.
  router.get('/warmup', (_req, res) => {
    void warmupBff({ loadCachedGreetings: loadCachedVoiceGreetings });
    res.json({ ok: true, service: 'nawakai-bff', ...getColdStartState() });
  });

  router.get('/diagnostics/llm', requireNonGuestAuth, (_req, res) => {
    const llmDiag = getLlmDiagnostics();
    res.json({
      ok: true,
      omniRouteConfigured: Boolean(serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey),
      omniRouteEnabled: serverConfig.omniRouteEnabled,
      llmPrimaryProvider: serverConfig.llmPrimaryProvider,
      llmProviderPriority: resolveLlmProviderPriority(),
      groqConfigured: hasGroqConfig(),
      groqModels: serverConfig.groqModels,
      openRouterConfigured: hasOpenRouterConfig(),
      openRouterModels: serverConfig.openRouterModels,
      cloudflareTextConfigured: hasCloudflareTextConfig(),
      cloudflareTextModels: serverConfig.cloudflareTextModels,
      zaiConfigured: hasZaiConfig(),
      zaiModels: serverConfig.zaiModels,
      tools: listToolsWithPermission({ role: 'member' }),
      skills: listSkillsWithPermission({ role: 'member' }),
      runTelemetry: getRunTelemetryAggregate(),
      readiness: buildReadiness({
        providers: [
          { name: 'groq', configured: hasGroqConfig(), coolingDown: getProviderCooldowns().groq?.coolingDown },
          { name: 'gemini', configured: Boolean(serverConfig.geminiApiKey), coolingDown: getProviderCooldowns().gemini?.coolingDown },
          { name: 'openrouter', configured: hasOpenRouterConfig(), coolingDown: getProviderCooldowns().openrouter?.coolingDown },
          { name: 'cloudflare', configured: hasCloudflareTextConfig(), coolingDown: getProviderCooldowns().cloudflare?.coolingDown },
          { name: 'zai', configured: hasZaiConfig(), coolingDown: getProviderCooldowns().zai?.coolingDown },
          { name: 'openai', configured: hasOpenAiFallbackConfig(), coolingDown: getProviderCooldowns().openai?.coolingDown },
        ],
        tools: listToolsWithPermission({ role: 'member' }).map((t) => ({
          id: t.id,
          status: t.status,
          permissionEffect: t.permission.effect,
        })),
      }),
      providerCooldowns: getProviderCooldowns(),
      quotaLedger: getQuotaLedgerDiagnostics(),
      modelHealth: getModelHealthStatuses(),
      omniRouteTimeoutMs: serverConfig.omniRouteTimeoutMs,
      omniRouteFallbackModels: serverConfig.omniRouteFallbackModels,
      verifiedOmniRouteModels: VERIFIED_OMNIROUTE_MODELS,
      geminiFallbackConfigured: Boolean(serverConfig.geminiApiKey),
      geminiFallbackModel: serverConfig.geminiFallbackModel,
      geminiFallbackModels: serverConfig.geminiFallbackModels,
      openaiFallbackConfigured: hasOpenAiFallbackConfig(),
      openaiFallbackModel: serverConfig.openaiFallbackModel,
      ...llmDiag,
    });
  });

  // P3 NawakSkill pribadi: pengguna terdaftar + opt-in, tamu ditolak.
  router.get('/skills/personal', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await listPersonalSkills(req.auth!.sub);
    res.json({ enabled: out.enabled, skills: out.items, storage: out.storage });
  });
  router.patch('/skills/personal/consent', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    if (typeof req.body?.enabled !== 'boolean') { res.status(400).json({ error: 'INVALID_CONSENT' }); return; }
    res.json(await setPersonalSkillConsent(req.auth!.sub, req.body.enabled));
  });
  router.post('/skills/personal', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await createPersonalSkill(req.auth!.sub, req.body ?? {});
    if (!out.ok) { res.status(out.status).json({ error: out.error, message: out.message, storage: out.storage }); return; }
    res.status(201).json({ skill: out.value, storage: out.storage });
  });
  router.patch('/skills/personal/:id', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await updatePersonalSkill(req.auth!.sub, req.params.id, req.body ?? {});
    if (!out.ok) { res.status(out.status).json({ error: out.error, message: out.message, storage: out.storage }); return; }
    res.json({ skill: out.value, storage: out.storage });
  });
  router.delete('/skills/personal/:id', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await deletePersonalSkill(req.auth!.sub, req.params.id);
    if (!out.deleted) { res.status(404).json({ error: 'SKILL_NOT_FOUND', storage: out.storage }); return; }
    res.json({ ok: true, storage: out.storage });
  });

  // P4 Tugas Terjadwal: pengguna terdaftar saja, tamu ditolak.
  // Eksekusi prompt oleh aplikasi saat jatuh tempo; server menyimpan
  // jadwal, klaim anti-dobel, dan hasil terakhir.
  router.get('/scheduled-tasks', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await listScheduledTasks(req.auth!.sub);
    res.json({ tasks: out.items, storage: out.storage, serverTime: new Date().toISOString() });
  });
  router.post('/scheduled-tasks', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await createScheduledTask(req.auth!.sub, req.body ?? {});
    if (!out.ok) { res.status(out.status).json({ error: out.error, message: out.message, storage: out.storage }); return; }
    res.status(201).json({ task: out.value, storage: out.storage });
  });
  router.patch('/scheduled-tasks/:id', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await updateScheduledTask(req.auth!.sub, req.params.id, req.body ?? {});
    if (!out.ok) { res.status(out.status).json({ error: out.error, message: out.message, storage: out.storage }); return; }
    res.json({ task: out.value, storage: out.storage });
  });
  router.delete('/scheduled-tasks/:id', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await deleteScheduledTask(req.auth!.sub, req.params.id);
    if (!out.deleted) { res.status(404).json({ error: 'TASK_NOT_FOUND', storage: out.storage }); return; }
    res.json({ ok: true, storage: out.storage });
  });
  router.post('/scheduled-tasks/:id/claim', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await claimScheduledTask(req.auth!.sub, req.params.id, req.body?.force === true);
    if (!out.ok) { res.status(out.status).json({ error: out.error, message: out.message, storage: out.storage }); return; }
    res.json({ task: out.value, storage: out.storage });
  });
  router.post('/scheduled-tasks/:id/result', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const status = req.body?.status === 'failed' ? 'failed' : 'completed';
    const out = await completeScheduledTask(
      req.auth!.sub, req.params.id, status,
      typeof req.body?.result === 'string' ? req.body.result : '');
    if (!out.ok) { res.status(out.status).json({ error: out.error, message: out.message, storage: out.storage }); return; }
    res.json({ task: out.value, storage: out.storage });
  });

  // -------------------------------------------------------------------------
  // Task #2: Authentication & Session Management
  // -------------------------------------------------------------------------
  const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    displayName: z.string().min(1).max(60).optional(),
    deviceLabel: z.string().max(60).optional(),
  });

  router.post('/auth/register', async (req, res) => {
    // Pagar pembuatan akun per IP (limit config yang sama).
    const rl = checkRateLimit(`auth-ip:${req.ip || 'unknown'}`);
    if (!rl.allowed) {
      res.status(429).json({ error: 'RATE_LIMITED', message: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfterSec} detik.`, retryAfterSec: rl.retryAfterSec });
      return;
    }
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Email valid & password minimal 8 karakter diperlukan.' });
      return;
    }
    const existing = await dataStore.findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'EMAIL_EXISTS', message: 'Email sudah terdaftar. Silakan masuk.' });
      return;
    }
    const user = await dataStore.createUser({
      email: parsed.data.email,
      password_hash: hashPassword(parsed.data.password),
      display_name: parsed.data.displayName || parsed.data.email.split('@')[0],
      role: 'member',
      is_guest: false,
    });
    const session = await issueSessionTokens(user, {
      deviceLabel: parsed.data.deviceLabel || 'web',
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.status(201).json(session);
  });

  const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(128),
    deviceLabel: z.string().max(60).optional(),
  });

  router.post('/auth/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Email dan password wajib diisi.' });
      return;
    }
    const user = await dataStore.findUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Email atau password tidak sesuai.' });
      return;
    }
    const session = await issueSessionTokens(user, {
      deviceLabel: parsed.data.deviceLabel || 'web',
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.json(session);
  });

  router.post('/auth/guest', async (req, res) => {
    const rl = checkRateLimit(`auth-ip:${req.ip || 'unknown'}`);
    if (!rl.allowed) {
      res.status(429).json({ error: 'RATE_LIMITED', message: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfterSec} detik.`, retryAfterSec: rl.retryAfterSec });
      return;
    }
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 40)
        : 'Tamu NawakAi';
    const guest = await dataStore.createUser({
      email: null,
      password_hash: null,
      display_name: displayName,
      role: 'guest',
      is_guest: true,
    });
    const session = await issueSessionTokens(guest, {
      deviceLabel: typeof req.body?.deviceLabel === 'string' ? req.body.deviceLabel : 'guest-web',
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.status(201).json(session);
  });

  router.post('/auth/refresh', async (req, res) => {
    const rawRefresh = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : '';
    if (!rawRefresh) {
      res.status(400).json({ error: 'MISSING_REFRESH_TOKEN', message: 'Refresh token diperlukan.' });
      return;
    }
    const existing = await dataStore.findSessionByTokenHash(hashToken(rawRefresh));
    if (!existing || existing.revoked_at || new Date(existing.expires_at).getTime() < Date.now()) {
      res.status(401).json({ error: 'INVALID_REFRESH_TOKEN', message: 'Sesi sudah berakhir. Silakan masuk kembali.' });
      return;
    }
    const user = await dataStore.findUserById(existing.user_id);
    if (!user) {
      res.status(401).json({ error: 'USER_NOT_FOUND', message: 'Akun tidak ditemukan.' });
      return;
    }
    await dataStore.revokeSession(existing.id);
    const nextSession = await issueSessionTokens(user, {
      deviceLabel: existing.device_label,
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.json(nextSession);
  });

  router.post('/auth/logout', async (req, res) => {
    const rawRefresh = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : '';
    if (rawRefresh) {
      const existing = await dataStore.findSessionByTokenHash(hashToken(rawRefresh));
      if (existing) await dataStore.revokeSession(existing.id);
    }
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAuth, async (req: AuthedRequest, res) => {
    const user = await dataStore.findUserById(req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'USER_NOT_FOUND' });
      return;
    }
    const quota = await dataStore.getQuota(user.id);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
        isGuest: user.is_guest,
      },
      quota: {
        ...quota,
        limits: {
          chat: serverConfig.dailyChatQuota,
          document: serverConfig.dailyDocQuota,
          image: serverConfig.dailyImageQuota,
          ratePerMinute: serverConfig.rateLimitPerMinute,
        },
      },
    });
  });

  // -------------------------------------------------------------------------
  // Task #1: Conversations & Messages CRUD + SSE Chat Streaming
  // -------------------------------------------------------------------------
  router.get('/conversations', requireAuth, async (req: AuthedRequest, res) => {
    const items = await dataStore.listConversations(req.auth!.sub);
    res.json({ conversations: items });
  });

  const convSchema = z.object({
    id: z.string().min(1).max(120),
    title: z.string().min(1).max(160),
    previewText: z.string().max(500).optional(),
    originSurface: z.enum(['Ngobrol', 'Voice', 'Home']).optional(),
    pinned: z.boolean().optional(),
    archived: z.boolean().optional(),
    linkedTaskId: z.string().nullable().optional(),
  });

  router.post('/conversations', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = convSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_CONVERSATION' });
      return;
    }
    const record = await dataStore.upsertConversation({
      id: parsed.data.id,
      user_id: req.auth!.sub,
      title: parsed.data.title,
      preview_text: parsed.data.previewText || '',
      origin_surface: parsed.data.originSurface || 'Ngobrol',
      pinned: parsed.data.pinned ?? false,
      archived: parsed.data.archived ?? false,
      linked_task_id: parsed.data.linkedTaskId ?? null,
    });
    res.status(201).json({ conversation: record });
  });

  router.patch('/conversations/:id', requireAuth, async (req: AuthedRequest, res) => {
    const updated = await dataStore.patchConversation(req.auth!.sub, req.params.id, {
      ...(typeof req.body?.title === 'string' ? { title: req.body.title.slice(0, 160) } : {}),
      ...(typeof req.body?.previewText === 'string' ? { preview_text: req.body.previewText.slice(0, 500) } : {}),
      ...(typeof req.body?.pinned === 'boolean' ? { pinned: req.body.pinned } : {}),
      ...(typeof req.body?.archived === 'boolean' ? { archived: req.body.archived } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'NOT_FOUND' });
      return;
    }
    res.json({ conversation: updated });
  });

  router.delete('/conversations/:id', requireAuth, async (req: AuthedRequest, res) => {
    await dataStore.deleteConversation(req.auth!.sub, req.params.id);
    res.json({ ok: true });
  });

  router.get('/conversations/:id/messages', requireAuth, async (req: AuthedRequest, res) => {
    const messages = await dataStore.listMessages(req.auth!.sub, req.params.id);
    res.json({ messages });
  });

  const msgSchema = z.object({
    id: z.string().min(1).max(120),
    role: z.enum(['user', 'assistant', 'system']),
    content: z.string().max(24000),
    toolMode: z.string().nullable().optional(),
    workflow: z.string().nullable().optional(),
    comboTier: z.string().nullable().optional(),
    routeSource: z.string().nullable().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  });

  router.post('/conversations/:id/messages', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = msgSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_MESSAGE' });
      return;
    }
    const saved = await dataStore.upsertMessage({
      id: parsed.data.id,
      conversation_id: req.params.id,
      user_id: req.auth!.sub,
      role: parsed.data.role,
      content: parsed.data.content,
      tool_mode: parsed.data.toolMode ?? null,
      workflow: parsed.data.workflow ?? null,
      combo_tier: parsed.data.comboTier ? sanitizeComboTier(parsed.data.comboTier) : null,
      route_source: parsed.data.routeSource ?? null,
      metadata: parsed.data.metadata ?? {},
    });
    res.status(201).json({ message: saved });
  });

  // Layer 1 Structured Reasoning Planner + Auto prompts.chat selector
  router.post('/reasoning/plan', optionalAuth, async (req: AuthedRequest, res) => {
    const prompt = sanitizePrompt(req.body?.prompt);
    if (!prompt) {
      res.status(400).json({ error: 'INVALID_PROMPT', message: 'Prompt tidak boleh kosong.' });
      return;
    }
    // Planner bisa memanggil LLM: rate-limit saja, kuota chat dibakar
    // sekali di eksekusi (chat/orchestrator), bukan dobel di plan.
    if (rejectIfGuarded(res, await guardCost(req, { scope: 'reasoning-plan' }))) return;
    const history = sanitizeHistory(req.body?.history, { maxTurns: 10 });
    const attachments = sanitizeAttachmentMeta(req.body?.attachments);
    const surface = req.body?.surface === 'STUDIO' ? 'STUDIO' : 'NGOBROL';
    const activeSkill = sanitizeActiveSkill(req.body?.activeSkill);

    const plan = await planUserRequest({
      userId: req.auth?.sub,
      prompt,
      history,
      attachments,
      activeSkill,
      surface,
    });
    res.json({
      plan,
      // Route plan: branch akhir dari intent hasil planner, endpoint
      // nyata /reasoning/plan; tier permintaan klien dipertahankan.
      route: sanitizeAgentRoute(
        req.body?.route,
        {
          surface: surface === 'STUDIO' ? 'Studio' : 'Ngobrol',
          tier: 'fast_agent',
          branch: branchForPlanIntent(plan.intent),
        },
        { endpoint: '/reasoning/plan' }
      ),
    });
  });

  // Live Chat Completion (supports both authenticated & guest preview)
  router.post('/chat/completions', optionalAuth, async (req: AuthedRequest, res) => {
    // Validasi dulu, baru bakar rate-limit/kuota: prompt kosong/invalid
    // tidak boleh menghabiskan kuota harian pengguna.
    const prompt = sanitizePrompt(req.body?.prompt);
    if (!prompt) {
      res.status(400).json({ error: 'INVALID_PROMPT', message: 'Prompt tidak boleh kosong.' });
      return;
    }
    if (
      rejectIfGuarded(
        res,
        await guardCost(req, { scope: 'chat', quotaKind: 'chat', consumeQuota: true })
      )
    ) {
      return;
    }

    const history = sanitizeHistory(req.body?.history);
    const isReformatTask = isReformatOrCopyRequest(prompt);
    const intentHint =
      typeof req.body?.intent === 'string' ? (req.body.intent as ReasoningIntent) : 'chat';
    const autoTemplate = await resolveAutoTemplate({
      body: req.body,
      prompt,
      intent: intentHint,
      surface: req.body?.surface === 'STUDIO' ? 'STUDIO' : 'NGOBROL',
      isReformatTask,
    });

    const baseSys = sanitizeSystemInstruction(req.body?.systemInstruction);
    const enriched = await enrichSystemInstructionWithSuggestion({
      suggestionId: req.body?.suggestionId,
      systemInstruction: isReformatTask
        ? `${baseSys ? `${baseSys}\n\n` : ''}${VERBATIM_REFORMAT_SYSTEM_RULE}`
        : baseSys || undefined,
      autoTemplate,
    });

    // Light fast_agent chat shares the opt-in memory rules with Mode
    // Berpikir/Studio: authenticated user + per-request useMemory toggle +
    // server-side consent re-check. Guests and consent-off users get none;
    // retrieval failure degrades to no context, never a failed chat.
    const memory = await buildOptInMemoryBlock({
      userId: req.auth?.sub,
      query: prompt,
      enabled: req.body?.options?.useMemory === true && req.body?.options?.smartAgent !== false,
      surface: req.body?.surface === 'STUDIO' ? 'studio' : 'ngobrol',
    });
    const vision = visionFromBody(req.body);
    const personalSkill = req.auth && !req.auth.isGuest
      ? await resolvePersonalSkillMention(req.auth.sub, prompt) : null;
    const effectivePrompt = isReformatTask
      ? `${prompt}\n\n[MODE: REFORMAT VERBATIM — 1 BLOK MARKDOWN]\nPertahankan 100% isi, urutan, fakta, caption, hashtag, dan label asli jawaban asisten terakhir secara verbatim. Gabungkan seluruh hasil ke dalam SATU blok kode \`\`\`markdown ... \`\`\` utuh.`
      : `${prompt}${memory.block}${vision.skippedNote}`;

    const result = await generateChatCompletion({
      userId: req.auth?.sub,
      prompt: effectivePrompt,
      images: vision.images,
      systemInstruction: [enriched.systemInstruction, personalSkill ? personalSkillInstructionBlock(personalSkill) : ''].filter(Boolean).join('\n\n') || undefined,
      history,
      comboTier: isReformatTask
        ? 'combo-structured'
        : sanitizeComboTier(req.body?.comboTier),
      templateSlug: enriched.appliedTemplateSlug,
    });

    // QA merata dengan orchestrator: scrub + verifyOutput/finalize.
    const qa = finalizeChatOutput({
      output: scrubInternalText(result.text),
      intent: intentHint,
      templateSlug: enriched.appliedTemplateSlug,
      userPrompt: prompt,
      isReformatTask,
    });
    recordRunSummary({
      surface: 'ngobrol',
      tier: 'fast_agent',
      branch: 'chat',
      provider: result.routeSource,
      model: result.model,
      routeSource: result.routeSource,
      qaStatus: qa.qaStatus,
      latencyMs: result.latencyMs,
      inputChars: prompt.length,
      outputChars: qa.output.length,
    });
    res.json({
      ...result,
      text: qa.output,
      qaApproved: qa.qaApproved,
      qaStatus: qa.qaStatus,
      qaNotes: qa.qaNotes,
      appliedTemplateSlug: enriched.appliedTemplateSlug,
      appliedPersonalSkill: personalSkill ? { id: personalSkill.id, handle: personalSkill.handle, name: personalSkill.name } : null,
      usedMemoryCount: memory.count,
      thinkingSummary: buildThinkingSummary({
        tierLabel: 'Tier 1 Cepat',
        qaApproved: qa.qaApproved,
        qaNotes: qa.qaNotes,
        usedMemoryCount: memory.count,
        appliedSkillName: personalSkill?.name ?? null,
      }),
      route: sanitizeAgentRoute(req.body?.route, { surface: 'Ngobrol', tier: 'fast_agent', branch: 'chat' }),
    });
  });

  // SSE Streaming Chat Endpoint
  router.post('/chat/stream', optionalAuth, async (req: AuthedRequest, res) => {
    const prompt = sanitizePrompt(req.body?.prompt);
    if (!prompt) {
      res.status(400).json({ error: 'INVALID_PROMPT', message: 'Prompt tidak boleh kosong.' });
      return;
    }
    // Pagar biaya sebelum header SSE: penolakan tetap JSON 429 biasa.
    if (
      rejectIfGuarded(
        res,
        await guardCost(req, { scope: 'chat-stream', quotaKind: 'chat', consumeQuota: true })
      )
    ) {
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const isReformatTask = isReformatOrCopyRequest(prompt);
      const intentHint =
        typeof req.body?.intent === 'string' ? (req.body.intent as ReasoningIntent) : 'chat';
      const autoTemplate = await resolveAutoTemplate({
        body: req.body,
        prompt,
        intent: intentHint,
        surface: req.body?.surface === 'STUDIO' ? 'STUDIO' : 'NGOBROL',
        isReformatTask,
      });
      const baseSys = sanitizeSystemInstruction(req.body?.systemInstruction);
      const enriched = await enrichSystemInstructionWithSuggestion({
        suggestionId: req.body?.suggestionId,
        systemInstruction: isReformatTask
          ? `${baseSys ? `${baseSys}\n\n` : ''}${VERBATIM_REFORMAT_SYSTEM_RULE}`
          : baseSys || undefined,
        autoTemplate,
      });

      const memory = await buildOptInMemoryBlock({
        userId: req.auth?.sub,
        query: prompt,
        enabled: req.body?.options?.useMemory === true && req.body?.options?.smartAgent !== false,
        surface:
          req.body?.surface === 'STUDIO'
            ? 'studio'
            : req.body?.route?.surface === 'Voice'
              ? 'voice'
              : 'ngobrol',
      });
      const vision = visionFromBody(req.body);
      const effectivePrompt = isReformatTask
        ? `${prompt}\n\n[MODE: REFORMAT VERBATIM — 1 BLOK MARKDOWN]\nPertahankan 100% isi, urutan, fakta, caption, hashtag, dan label asli jawaban asisten terakhir secara verbatim. Gabungkan seluruh hasil ke dalam SATU blok kode \`\`\`markdown ... \`\`\` utuh.`
        : `${prompt}${memory.block}${vision.skippedNote}`;
      const history = sanitizeHistory(req.body?.history);

      // Stream delta nyata (Groq dulu) agar NawakVoice bisa mulai TTS
      // kalimat pertama selagi LLM menulis; vision/reformat tetap jalur
      // non-stream yang sudah terbukti. Delta melewati scrubber holdback
      // ekor pendek: secret/istilah internal yang terbelah antar-delta
      // tidak terkirim utuh, tanpa mem-buffer seluruh jawaban.
      let result: { text: string; routeSource: string; model: string };
      let sentText = '';
      // 0.13 tahap 1: ukur latensi voice per tahap, tanpa isi percakapan.
      const streamStartedAt = Date.now();
      let firstDeltaAt: number | null = null;
      const scrubber = createStreamScrubber(scrubInternalText);
      const sendDelta = (delta: string) => {
        if (!delta) return;
        if (firstDeltaAt == null) firstDeltaAt = Date.now();
        sentText += delta;
        res.write(`data: ${JSON.stringify({ delta })}\n\n`);
      };
      const canStream = !isReformatTask && vision.images.length === 0;
      const streamed = canStream
        ? await generateChatCompletionStream(
            {
              prompt: effectivePrompt,
              systemInstruction: enriched.systemInstruction || undefined,
              history,
            },
            (delta) => sendDelta(scrubber.push(delta))
          )
        : null;
      if (streamed && streamed.text) {
        result = streamed;
        sendDelta(scrubber.flush());
      } else {
        result = await generateChatCompletion({
          userId: req.auth?.sub,
          prompt: effectivePrompt,
          images: vision.images,
          systemInstruction: enriched.systemInstruction || undefined,
          history,
          comboTier: isReformatTask
            ? 'combo-structured'
            : sanitizeComboTier(req.body?.comboTier),
          templateSlug: enriched.appliedTemplateSlug,
        });
        // Jalur non-stream bisa di-QA penuh sebelum dikirim: output
        // blocked diganti teks aman, bukan disiarkan apa adanya.
        const qa = finalizeChatOutput({
          output: scrubInternalText(result.text),
          intent: intentHint,
          templateSlug: enriched.appliedTemplateSlug,
          userPrompt: prompt,
          isReformatTask,
        });
        const words = qa.output.split(/(\s+)/);
        for (let i = 0; i < words.length; i += 4) {
          sendDelta(words.slice(i, i + 4).join(''));
        }
        res.write(
          `data: ${JSON.stringify({
            done: true,
            routeSource: result.routeSource,
            model: result.model,
            qaApproved: qa.qaApproved,
            qaStatus: qa.qaStatus,
            qaNotes: qa.qaNotes,
            appliedTemplateSlug: enriched.appliedTemplateSlug,
            usedMemoryCount: memory.count,
            route: sanitizeAgentRoute(req.body?.route, { surface: 'Voice', tier: 'fast_agent', branch: 'voice' }),
          })}\n\n`
        );
        recordRunSummary({
          surface: 'voice',
          tier: 'fast_agent',
          branch: 'voice',
          provider: result.routeSource,
          model: result.model,
          routeSource: result.routeSource,
          qaStatus: qa.qaStatus,
          latencyMs: Date.now() - streamStartedAt,
          firstTokenMs: firstDeltaAt != null ? firstDeltaAt - streamStartedAt : null,
          voiceTotalMs: Date.now() - streamStartedAt,
          coldStart: detectColdStart(),
          inputChars: prompt.length,
          outputChars: qa.output.length,
        });
        res.write('data: [DONE]\n\n');
        res.end();
        return;
      }
      // QA atas teks yang benar-benar terkirim (sudah ter-scrub);
      // statusnya jujur di event done walau delta sudah mengalir.
      const qa = finalizeChatOutput({
        output: sentText,
        intent: intentHint,
        templateSlug: enriched.appliedTemplateSlug,
        userPrompt: prompt,
        isReformatTask,
      });
      recordRunSummary({
        surface: 'voice',
        tier: 'fast_agent',
        branch: 'voice',
        provider: result.routeSource,
        model: result.model,
        routeSource: result.routeSource,
        qaStatus: qa.qaStatus,
        latencyMs: Date.now() - streamStartedAt,
        firstTokenMs: firstDeltaAt != null ? firstDeltaAt - streamStartedAt : null,
        voiceTotalMs: Date.now() - streamStartedAt,
        coldStart: detectColdStart(),
        inputChars: prompt.length,
        outputChars: sentText.length,
      });
      res.write(
        `data: ${JSON.stringify({
          done: true,
          routeSource: result.routeSource,
          model: result.model,
          qaApproved: qa.qaApproved,
          qaStatus: qa.qaStatus,
          qaNotes: qa.qaNotes,
          appliedTemplateSlug: enriched.appliedTemplateSlug,
          usedMemoryCount: memory.count,
          route: sanitizeAgentRoute(req.body?.route, { surface: 'Voice', tier: 'fast_agent', branch: 'voice' }),
        })}\n\n`
      );
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (err) {
      res.write(`data: ${JSON.stringify({ error: scrubInternalText((err as Error).message || 'Stream failed') })}\n\n`);
      res.end();
    }
  });

  // -------------------------------------------------------------------------
  // Task #1: Studio Projects CRUD
  // -------------------------------------------------------------------------
  router.get('/projects', requireAuth, async (req: AuthedRequest, res) => {
    const projects = await dataStore.listProjects(req.auth!.sub);
    res.json({ projects });
  });

  router.post('/projects', requireAuth, async (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    if (typeof body.id !== 'string' || typeof body.name !== 'string') {
      res.status(400).json({ error: 'INVALID_PROJECT' });
      return;
    }
    const saved = await dataStore.upsertProject({
      id: body.id,
      user_id: req.auth!.sub,
      name: body.name.slice(0, 120),
      type: ['android', 'web', 'game', 'code', 'import'].includes(body.type) ? body.type : 'web',
      goal: typeof body.goal === 'string' ? body.goal.slice(0, 1000) : '',
      template: typeof body.template === 'string' ? body.template : 'blank',
      status: ['Draft', 'In progress', 'Needs review', 'Build ready'].includes(body.status)
        ? body.status
        : 'Draft',
      plan_steps: Array.isArray(body.planSteps) ? body.planSteps : [],
      files: Array.isArray(body.files) ? body.files : [],
      logs: Array.isArray(body.logs) ? body.logs : [],
      build_state: ['idle', 'building', 'ready', 'failed'].includes(body.buildState) ? body.buildState : 'idle',
      linked_task_id: typeof body.linkedTaskId === 'string' ? body.linkedTaskId : null,
    });
    res.status(201).json({ project: saved });
  });

  router.delete('/projects/:id', requireAuth, async (req: AuthedRequest, res) => {
    await dataStore.deleteProject(req.auth!.sub, req.params.id);
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // Task #3: Object Storage Attachments & Presigned URLs
  // -------------------------------------------------------------------------
  router.get('/attachments', requireAuth, async (req: AuthedRequest, res) => {
    const items = await dataStore.listAttachments(req.auth!.sub);
    res.json({
      attachments: items.map((a) => ({
        ...a,
        downloadUrl: signDownloadUrl(a.id, req.auth!.sub, 3600),
      })),
    });
  });

  router.post('/attachments/presign', requireAuth, (req: AuthedRequest, res) => {
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : 'file.bin';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'application/octet-stream';
    const sizeBytes = Number(req.body?.sizeBytes || 0);
    const info = createPresignedUploadInfo({
      userId: req.auth!.sub,
      fileName,
      mimeType,
      sizeBytes,
    });
    if (!info.ok) {
      res.status(400).json({ error: 'INVALID_UPLOAD', message: info.error });
      return;
    }
    res.json(info);
  });

  // Ekstraksi teks lampiran (PDF/DOCX/XLSX) tanpa menyimpan berkas.
  // Suara hasil generate NawakVoice: cache -> ElevenLabs -> suara perangkat.
  // Klien mengirim satu kalimat per permintaan dan memutar berurutan,
  // jadi kalimat pertama terdengar sambil berikutnya disiapkan.
  const voiceTtsSchema = z.object({
    text: z.string().min(1).max(1200),
    voice: z.enum(['nadia', 'arga', 'sena']).optional(),
    style: z.enum(['santai', 'fokus', 'malam']).optional(),
  });
  router.post('/voice/tts', optionalAuth, async (req: AuthedRequest, res) => {
    const parsed = voiceTtsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Teks suara diperlukan.' });
      return;
    }
    // TTS berbayar per kalimat: rate-limit scope sendiri (per user/IP)
    // agar tidak memakan jatah chat; tanpa kuota harian khusus.
    if (rejectIfGuarded(res, await guardCost(req, { scope: 'voice-tts' }))) return;
    const ttsStartedAt = Date.now();
    let gatewayRetries = 0;
    try {
      // Retry jujur sekali pada 502/503 (proses baru bangun/upstream
      // sesaat); timeout per percobaan agar tidak menggantung.
      const attempt = await withGatewayRetry(() => synthesizeVoice(parsed.data), {
        timeoutMs: 30_000,
      });
      gatewayRetries = attempt.retries;
      const result = attempt.value;
      // 0.13 tahap 1: chunk TTS siap + sumbernya, tanpa teks percakapan.
      recordRunSummary({
        surface: 'voice',
        tier: 'fast_agent',
        branch: 'tts',
        provider: result.cache === 'generated' ? result.provider : 'cache',
        routeSource: result.cache === 'generated' ? result.provider : 'cache',
        latencyMs: Date.now() - ttsStartedAt,
        firstTtsMs: Date.now() - ttsStartedAt,
        voiceTotalMs: Date.now() - ttsStartedAt,
        ttsSource: result.cache === 'generated' ? result.provider : 'cache',
        coldStart: detectColdStart(),
        gatewayRetries,
        inputChars: parsed.data.text.length,
      });
      prewarmVoiceGreetings();
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('X-Nawak-Tts-Cache', result.cache);
      res.setHeader('X-Nawak-Tts-Provider', result.provider);
      res.setHeader('X-Nawak-Tts-Volume', String(result.combo.volume));
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(result.audio);
    } catch (err) {
      // TTS server gagal: klien jatuh ke suara perangkat, catat jujur.
      recordRunSummary({
        surface: 'voice',
        tier: 'fast_agent',
        branch: 'tts',
        provider: 'device',
        routeSource: 'device',
        latencyMs: Date.now() - ttsStartedAt,
        firstTtsMs: Date.now() - ttsStartedAt,
        voiceTotalMs: Date.now() - ttsStartedAt,
        ttsSource: 'device',
        coldStart: detectColdStart(),
        gatewayRetries: err instanceof VoiceTtsError && (err.status === 502 || err.status === 503) ? 1 : gatewayRetries,
        inputChars: parsed.data.text.length,
      });
      if (err instanceof VoiceTtsError) {
        res.status(err.status).json({ error: err.code, message: err.message });
        return;
      }
      res.status(502).json({ error: 'TTS_FAILED', message: 'Generate suara gagal.' });
    }
  });

  router.post('/attachments/extract', optionalAuth, (req: AuthedRequest, res) => {
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : 'lampiran.bin';
    const contentBase64 = typeof req.body?.contentBase64 === 'string' ? req.body.contentBase64 : '';
    if (!contentBase64) {
      res.status(400).json({ error: 'EMPTY_FILE', message: 'Konten berkas tidak ditemukan.' });
      return;
    }
    const cleanB64 = contentBase64.includes(',') ? contentBase64.split(',')[1] : contentBase64;
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.length > MAX_EXTRACT_BYTES) {
      res.json({ status: 'unavailable', extractedText: '', note: 'Berkas melebihi batas 10 MB.' });
      return;
    }
    res.json(extractAttachmentBuffer(fileName, buffer));
  });

  router.post('/attachments/upload', requireAuth, async (req: AuthedRequest, res) => {
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : 'lampiran.bin';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'application/octet-stream';
    const contentBase64 = typeof req.body?.contentBase64 === 'string' ? req.body.contentBase64 : '';
    const conversationId = typeof req.body?.conversationId === 'string' ? req.body.conversationId : null;

    if (!contentBase64) {
      res.status(400).json({ error: 'EMPTY_FILE', message: 'Konten berkas tidak ditemukan.' });
      return;
    }
    const cleanB64 = contentBase64.includes(',') ? contentBase64.split(',')[1] : contentBase64;
    const buffer = Buffer.from(cleanB64, 'base64');
    const check = validateUploadMeta(mimeType, buffer.length);
    if (!check.ok) {
      res.status(400).json({ error: 'UPLOAD_REJECTED', message: check.error });
      return;
    }

    const stored = await putObjectBuffer({
      userId: req.auth!.sub,
      originalName: fileName,
      mimeType,
      buffer,
      conversationId,
      baseOrigin: resolveRequestOrigin(req),
    });
    res.status(201).json(stored);
  });

  // Scoped signed URL download (works directly via <a href> or Capacitor Browser)
  router.get('/attachments/:id/download', async (req, res) => {
    const attachmentId = req.params.id;
    const uid = String(req.query.uid || '');
    const exp = String(req.query.exp || '');
    const sig = String(req.query.sig || '');

    if (!uid || !exp || !sig || !verifySignedDownloadParams(attachmentId, uid, exp, sig)) {
      res.status(403).json({ error: 'INVALID_OR_EXPIRED_URL', message: 'Tautan unduhan tidak valid atau kedaluwarsa.' });
      return;
    }

    const attachment = await dataStore.getAttachmentById(attachmentId);
    if (!attachment || attachment.user_id !== uid) {
      res.status(404).json({ error: 'FILE_NOT_FOUND' });
      return;
    }

    const buffer = await getObjectBuffer(attachment);
    if (!buffer) {
      res.status(404).json({ error: 'BLOB_MISSING' });
      return;
    }

    res.status(200);
    res.setHeader('Content-Type', attachment.mime_type || 'application/octet-stream');
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Content-Disposition', `inline; filename="${attachment.original_name}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(buffer);
  });

  // -------------------------------------------------------------------------
  // Task #4: Persistent Server Job Queue & Quotas
  // -------------------------------------------------------------------------
  router.get('/jobs', requireAuth, async (req: AuthedRequest, res) => {
    const jobs = await dataStore.listJobs(req.auth!.sub);
    res.json({ jobs });
  });

  router.post('/jobs', requireAuth, async (req: AuthedRequest, res) => {
    const rl = checkRateLimit(rateLimitKeyFor(req, 'jobs'));
    if (!rl.allowed) {
      res.status(429).json({ error: 'RATE_LIMITED', retryAfterSec: rl.retryAfterSec });
      return;
    }
    const body = req.body ?? {};
    const type = ['chat', 'document', 'image', 'research', 'studio_build'].includes(body.type)
      ? body.type
      : 'chat';
    const out = await enqueueJob({
      userId: req.auth!.sub,
      type,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Tugas NawakAi',
      prompt: typeof body.prompt === 'string' ? body.prompt : '',
      originSurface: ['Voice', 'Ngobrol', 'Studio'].includes(body.originSurface)
        ? body.originSurface
        : 'Ngobrol',
      idempotencyKey: typeof body.idempotencyKey === 'string' ? body.idempotencyKey : undefined,
      payload: typeof body.payload === 'object' && body.payload ? body.payload : {},
      conversationId: typeof body.conversationId === 'string' ? body.conversationId : null,
      projectId: typeof body.projectId === 'string' ? body.projectId : null,
    });
    const jobRoute = routeForJobType(type);
    res.status(out.deduplicated ? 200 : 202).json({
      ...out,
      route: sanitizeAgentRoute(
        req.body?.route,
        { surface: 'Ngobrol', tier: jobRoute.tier, branch: jobRoute.branch },
        { forceTier: true, endpoint: '/jobs' }
      ),
    });
  });

  router.get('/jobs/:id', requireAuth, async (req: AuthedRequest, res) => {
    const job = await dataStore.getJobById(req.auth!.sub, req.params.id);
    if (!job) {
      res.status(404).json({ error: 'JOB_NOT_FOUND' });
      return;
    }
    res.json({ job });
  });

  router.post('/jobs/:id/cancel', requireAuth, async (req: AuthedRequest, res) => {
    const job = await cancelJob(req.auth!.sub, req.params.id);
    if (!job) {
      res.status(404).json({ error: 'JOB_NOT_FOUND' });
      return;
    }
    res.json({ job });
  });

  router.post('/jobs/:id/retry', requireAuth, async (req: AuthedRequest, res) => {
    const existing = await dataStore.getJobById(req.auth!.sub, req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'JOB_NOT_FOUND' });
      return;
    }
    const quotaKind: QuotaKind =
      existing.type === 'document' || existing.type === 'image' || existing.type === 'video' || existing.type === 'research'
        ? existing.type
        : 'chat';
    if (
      rejectIfGuarded(res, await guardCost(req, { scope: 'jobs-retry', quotaKind }))
    ) {
      return;
    }
    try {
      const job = await retryJob(req.auth!.sub, req.params.id);
      if (!job) {
        res.status(404).json({ error: 'JOB_NOT_FOUND' });
        return;
      }
      res.json({ job });
    } catch (err) {
      res.status(400).json({ error: 'RETRY_LIMIT', message: (err as Error).message });
    }
  });

  router.get('/quotas/me', requireAuth, async (req: AuthedRequest, res) => {
    const quota = await dataStore.getQuota(req.auth!.sub);
    res.json({
      quota,
      limits: {
        chat: serverConfig.dailyChatQuota,
        document: serverConfig.dailyDocQuota,
        image: serverConfig.dailyImageQuota,
        video: serverConfig.dailyVideoQuota,
        ratePerMinute: serverConfig.rateLimitPerMinute,
        maxUploadBytes: serverConfig.maxUploadBytes,
      },
    });
  });

  router.get('/audit-logs', requireAuth, async (req: AuthedRequest, res) => {
    const logs = await dataStore.listAuditLogs(req.auth!.sub, 40);
    res.json({ logs });
  });

  // -------------------------------------------------------------------------
  // Task #5: Server-Side Binary Document Generator (PDF, DOCX, CSV, XLSX)
  // -------------------------------------------------------------------------
  const docSchema = z.object({
    title: z.string().min(1).max(120),
    content: z.string().min(1).max(60000),
    format: z.enum(['pdf', 'docx', 'csv', 'xlsx']),
    conversationId: z.string().nullable().optional(),
  });

  router.post('/artifacts/generate', optionalAuth, async (req: AuthedRequest, res) => {
    const parsed = docSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_DOCUMENT_REQUEST', message: 'Judul, konten, dan format (pdf/docx/csv/xlsx) wajib valid.' });
      return;
    }
    const userId = req.auth?.sub || 'anon-preview';
    // Rate-limit per user/IP + cek kuota dokumen; increment tetap di
    // docGenerator agar tidak dobel.
    if (
      rejectIfGuarded(res, await guardCost(req, { scope: 'artifacts', quotaKind: 'document' }))
    ) {
      return;
    }
    try {
      const artifact = await generateDocumentArtifact({
        userId,
        title: parsed.data.title,
        content: parsed.data.content,
        format: parsed.data.format,
        conversationId: parsed.data.conversationId ?? null,
        baseOrigin: resolveRequestOrigin(req),
      });
      res.status(201).json({ artifact, route: sanitizeAgentRoute(req.body?.route, { surface: 'Ngobrol', tier: 'fast_agent', branch: 'document' }) });
    } catch (err) {
      res.status(500).json({ error: 'DOC_GEN_FAILED', message: (err as Error).message });
    }
  });

  // -------------------------------------------------------------------------
  // Task #6: Image & Video Generation Pipeline
  // -------------------------------------------------------------------------
  router.post('/images/generate', optionalAuth, async (req: AuthedRequest, res) => {
    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const prompt = cleanMediaPrompt(rawPrompt);
    if (!prompt) {
      res.status(400).json({ error: 'INVALID_PROMPT', message: 'Prompt gambar wajib diisi.' });
      return;
    }
    const userId = req.auth?.sub || 'anon-preview';
    if (rejectIfGuarded(res, await guardCost(req, { scope: 'image', quotaKind: 'image' }))) return;
    const rawRatio = typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio : '';
    const aspectRatio = (['1:1', '9:16', '3:4', '4:3', '16:9'] as const).includes(
      rawRatio as '1:1' | '9:16' | '3:4' | '4:3' | '16:9'
    )
      ? (rawRatio as '1:1' | '9:16' | '3:4' | '4:3' | '16:9')
      : undefined;
    const rawFormat = typeof req.body?.format === 'string' ? req.body.format : '';
    const format = rawFormat === 'webp_anim' ? 'webp_anim' : rawFormat === 'image' ? 'image' : undefined;
    const rawImageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const rawMimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'image/png';
    const rawMode = typeof req.body?.mode === 'string' ? req.body.mode : '';
    const requestedMode =
      rawMode === 'reframe_aspect_ratio' || rawMode === 'edit' || rawMode === 'generate'
        ? rawMode
        : undefined;
    const hasInputImage = Boolean(rawImageBase64);
    try {
      const image = await generateOrEditImage({
        userId,
        prompt,
        conversationId: typeof req.body?.conversationId === 'string' ? req.body.conversationId : null,
        mode: requestedMode ?? (hasInputImage ? undefined : 'generate'),
        imageBase64: hasInputImage ? rawImageBase64 : undefined,
        imageMimeType: hasInputImage ? rawMimeType : undefined,
        aspectRatio,
        format,
        baseOrigin: resolveRequestOrigin(req),
      });
      res.status(201).json({ image, route: sanitizeAgentRoute(req.body?.route, { surface: 'Ngobrol', tier: 'fast_agent', branch: 'image' }) });
    } catch (err) {
      if (err instanceof ImageGenerationError) {
        res.status(err.statusCode).json({ error: err.code, message: err.message });
        return;
      }
      res.status(502).json({
        error: 'IMAGE_GENERATION_FAILED',
        message: err instanceof Error ? err.message : 'Gagal membuat gambar saat ini.',
      });
    }
  });

  router.post('/images/edit', optionalAuth, async (req: AuthedRequest, res) => {
    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const prompt = cleanMediaPrompt(rawPrompt);
    if (!prompt) {
      res.status(400).json({ error: 'INVALID_PROMPT', message: 'Instruksi edit gambar wajib diisi.' });
      return;
    }
    const userId = req.auth?.sub || 'anon-preview';
    if (rejectIfGuarded(res, await guardCost(req, { scope: 'image', quotaKind: 'image' }))) return;
    const rawRatio = typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio : '';
    const aspectRatio = (['1:1', '9:16', '3:4', '4:3', '16:9'] as const).includes(
      rawRatio as '1:1' | '9:16' | '3:4' | '4:3' | '16:9'
    )
      ? (rawRatio as '1:1' | '9:16' | '3:4' | '4:3' | '16:9')
      : undefined;
    const rawFormat = typeof req.body?.format === 'string' ? req.body.format : '';
    const format = rawFormat === 'webp_anim' ? 'webp_anim' : rawFormat === 'image' ? 'image' : undefined;
    const rawEditMode = typeof req.body?.mode === 'string' ? req.body.mode : '';
    const editMode = rawEditMode === 'reframe_aspect_ratio' ? 'reframe_aspect_ratio' : 'edit';
    try {
      const image = await generateOrEditImage({
        userId,
        prompt,
        conversationId: typeof req.body?.conversationId === 'string' ? req.body.conversationId : null,
        mode: editMode,
        aspectRatio,
        format,
        imageBase64: typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : undefined,
        imageMimeType: typeof req.body?.mimeType === 'string' ? req.body.mimeType : undefined,
        baseOrigin: resolveRequestOrigin(req),
      });
      res.status(201).json({ image, route: sanitizeAgentRoute(req.body?.route, { surface: 'Ngobrol', tier: 'fast_agent', branch: 'image' }, { endpoint: '/images/edit' }) });
    } catch (err) {
      if (err instanceof ImageGenerationError) {
        res.status(err.statusCode).json({ error: err.code, message: err.message });
        return;
      }
      res.status(502).json({
        error: 'IMAGE_EDIT_FAILED',
        message: err instanceof Error ? err.message : 'Gagal menyunting gambar saat ini.',
      });
    }
  });

  const videoGenSchema = z.object({
    prompt: z.string().trim().min(1).max(1200),
    durationSec: z.number().min(2).max(15).optional(),
    aspectRatio: z.enum(['16:9', '9:16', '1:1']).optional(),
    format: z.enum(['mp4', 'webp_clip']).optional(),
    imageBase64: z.string().max(12_000_000).optional(),
    conversationId: z.string().nullable().optional(),
    route: z.unknown().optional(),
  });

  router.post('/videos/generate', optionalAuth, async (req: AuthedRequest, res) => {
    const parsed = videoGenSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_VIDEO_REQUEST', message: 'Prompt video wajib diisi (maks 1200 karakter).' });
      return;
    }
    const cleanedVideoPrompt = cleanMediaPrompt(parsed.data.prompt);
    if (!cleanedVideoPrompt) {
      res.status(400).json({ error: 'INVALID_VIDEO_REQUEST', message: 'Deskripsi video wajib diisi.' });
      return;
    }
    const userId = req.auth?.sub || 'anon-preview';
    if (rejectIfGuarded(res, await guardCost(req, { scope: 'video', quotaKind: 'video' }))) return;
    if (!hasVideoProviderConfig()) {
      res.status(503).json({
        error: 'VIDEO_PROVIDER_UNCONFIGURED',
        message: 'Render video belum aktif di server saat ini; blueprint sutradara tetap bisa dibuat. Silakan coba lagi nanti.',
        route: sanitizeAgentRoute(req.body?.route, { surface: 'Ngobrol', tier: 'agentic_full', branch: 'video' }),
      });
      return;
    }

    const out = await enqueueJob({
      userId,
      type: 'video',
      title: cleanedVideoPrompt.slice(0, 60),
      prompt: cleanedVideoPrompt,
      originSurface: (() => {
        const surface = sanitizeAgentRoute(req.body?.route, { surface: 'Ngobrol', tier: 'agentic_full', branch: 'video' }).surface;
        return surface === 'Home' ? 'Ngobrol' : surface;
      })(),
      conversationId: parsed.data.conversationId ?? null,
      payload: {
        durationSec: parsed.data.durationSec ?? 5,
        aspectRatio: parsed.data.aspectRatio ?? '16:9',
        format: parsed.data.format ?? 'mp4',
        imageBase64: parsed.data.imageBase64,
        baseOrigin: resolveRequestOrigin(req),
      },
    });
    res.status(out.deduplicated ? 200 : 202).json({ ...out, route: sanitizeAgentRoute(req.body?.route, { surface: 'Ngobrol', tier: 'agentic_full', branch: 'video' }) });
  });

  router.get('/videos/status/:jobId', optionalAuth, async (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const job = await dataStore.getJobById(userId, req.params.jobId);
    if (!job || job.type !== 'video') {
      res.status(404).json({ error: 'VIDEO_JOB_NOT_FOUND', message: 'Tugas render video tidak ditemukan.' });
      return;
    }
    res.json({
      job,
      status: job.status,
      progress: job.progress,
      errorMessage: job.error_message,
      video: job.result,
    });
  });

  // -------------------------------------------------------------------------
  // Task #7: Live Web Search & Verified Citations
  // -------------------------------------------------------------------------
  router.post('/research/search', optionalAuth, async (req: AuthedRequest, res) => {
    const query = sanitizePrompt(req.body?.query, 2_000);
    if (!query) {
      res.status(400).json({ error: 'INVALID_QUERY', message: 'Pertanyaan riset wajib diisi.' });
      return;
    }
    // Kuota riset kind nyata (research_count), bukan numpang chat.
    if (
      rejectIfGuarded(
        res,
        await guardCost(req, { scope: 'research', quotaKind: 'research', consumeQuota: true })
      )
    ) {
      return;
    }
    const result = await runLiveWebResearch({
      userId: req.auth?.sub,
      query,
    });
    // QA riset merata: sitasi/marker/secret diverifikasi, hasil akhir
    // degraded/blocked jujur, tidak lolos diam-diam.
    const qa = finalizeChatOutput({
      output: scrubInternalText(result.summary),
      intent: 'research',
      userPrompt: query,
      citations: result.citations,
    });
    res.json({
      ...result,
      summary: qa.output,
      qaApproved: qa.qaApproved,
      qaStatus: qa.qaStatus,
      qaNotes: qa.qaNotes,
      // Echo route: surface asal (Voice/Ngobrol) dari klien, tier Tier 3
      // aktual riset dipaksa server, endpoint nyata /research/search.
      route: sanitizeAgentRoute(
        req.body?.route,
        { surface: 'Ngobrol', tier: 'agentic_full', branch: 'research' },
        { forceTier: true, endpoint: '/research/search' }
      ),
    });
  });


  // P2 Riset Mendalam: rencana editabel dulu, laporan bersitasi unduh.
  // Rencana deterministik tanpa kuota; menjalankan rencana memakai kuota
  // riset sekali per laporan (langkah maks. 8, pencarian bersitasi sama).
  router.post('/research/deep/plan', optionalAuth, (req: AuthedRequest, res) => {
    const topic = sanitizePrompt(req.body?.topic, 300);
    const plan = topic ? buildDeepResearchPlan(topic) : null;
    if (!plan) {
      res.status(400).json({ error: 'INVALID_TOPIC', message: 'Topik riset wajib diisi.' });
      return;
    }
    res.json({ plan });
  });

  router.post('/research/deep/run', optionalAuth, async (req: AuthedRequest, res) => {
    const topic = sanitizePrompt(req.body?.topic, 300);
    const steps = sanitizeDeepResearchSteps(req.body?.steps);
    if (!topic || !steps) {
      res.status(400).json({
        error: 'INVALID_PLAN',
        message: 'Rencana riset tidak sah: 1-8 langkah, judul dan pencarian wajib diisi.',
      });
      return;
    }
    if (
      rejectIfGuarded(
        res,
        await guardCost(req, { scope: 'research-deep', quotaKind: 'research', consumeQuota: true })
      )
    ) {
      return;
    }
    const report = await runDeepResearch({ userId: req.auth?.sub, topic, steps });
    res.json({ report });
  });

  // T3 perencana tugas umum: rencana editabel dulu, jalan setelah ACC.
  router.post('/tasks/plan', optionalAuth, (req: AuthedRequest, res) => {
    const goal = sanitizePrompt(req.body?.goal, 500);
    const plan = goal ? buildTaskPlan(goal) : null;
    if (!plan) { res.status(400).json({ error: 'INVALID_GOAL', message: 'Tujuan tugas wajib diisi.' }); return; }
    res.json({ plan });
  });
  router.post('/tasks/plan/approve', optionalAuth, (req: AuthedRequest, res) => {
    const goal = sanitizePrompt(req.body?.goal, 500);
    const steps = sanitizeTaskPlanSteps(req.body?.steps);
    if (!goal || !steps) { res.status(400).json({ error: 'INVALID_PLAN', message: 'Rencana tidak sah: 1-10 langkah, judul dan rincian wajib diisi.' }); return; }
    res.json({ executionPrompt: buildTaskExecutionPrompt(goal, steps) });
  });

  // -------------------------------------------------------------------------
  // C1 blueprint coding: workspace proyek persisten (tanpa eksekusi).
  // Pengguna terdaftar saja; tamu ditolak requireNonGuestAuth. Sandbox
  // nyata tahap C3 di worker terisolasi, bukan di Render BFF ini.
  // -------------------------------------------------------------------------
  router.get('/studio/workspaces', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await listWorkspaces(req.auth!.sub);
    res.json({ workspaces: out.items, storage: out.storage, quota: codingQuotaStatus(req.auth!.sub) });
  });
  router.post('/studio/workspaces', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await createWorkspace({
      userId: req.auth!.sub, name: req.body?.name, template: req.body?.template,
      files: req.body?.files,
    });
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.status(201).json({ ...out.value, storage: out.storage });
  });
  router.post('/studio/workspaces/import', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await createWorkspace({
      userId: req.auth!.sub, name: req.body?.name, files: req.body?.files, imported: true,
    });
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.status(201).json({ ...out.value, storage: out.storage });
  });
  router.get('/studio/workspaces/:id', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const workspace = await getWorkspace(req.auth!.sub, req.params.id);
    if (!workspace) { res.status(404).json({ error: 'WORKSPACE_NOT_FOUND' }); return; }
    res.json({ workspace, quota: codingQuotaStatus(req.auth!.sub) });
  });
  router.put('/studio/workspaces/:id/files', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await saveWorkspaceRevision({
      userId: req.auth!.sub, id: req.params.id, files: req.body?.files, label: req.body?.label,
    });
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.json({ ...out.value, storage: out.storage });
  });
  router.get('/studio/workspaces/:id/snapshots', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const snapshots = await listWorkspaceSnapshots(req.auth!.sub, req.params.id);
    if (!snapshots) { res.status(404).json({ error: 'WORKSPACE_NOT_FOUND' }); return; }
    res.json({ snapshots });
  });
  router.post('/studio/workspaces/:id/snapshots/:snapshotId/rollback', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await rollbackWorkspace({
      userId: req.auth!.sub, id: req.params.id, snapshotId: req.params.snapshotId,
    });
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.json({ ...out.value, storage: out.storage });
  });
  // C2: tool berkas + patch terstruktur. Preview tanpa kuota; terapkan
  // patch membuat snapshot (rollback C1) dan mengonsumsi kuota coding.
  // Perintah allowlist tidak dijalankan di sini (eksekusi = C3 worker).
  router.get('/studio/workspaces/:id/files', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await listWorkspaceFiles(req.auth!.sub, req.params.id);
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.json(out.value);
  });
  router.get('/studio/workspaces/:id/files/content', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await readWorkspaceFile(req.auth!.sub, req.params.id, String(req.query.path ?? ''));
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.json(out.value);
  });
  router.get('/studio/workspaces/:id/search', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await searchWorkspaceText(req.auth!.sub, req.params.id, String(req.query.q ?? ''));
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.json(out.value);
  });
  router.post('/studio/workspaces/:id/patch/preview', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await previewWorkspacePatch(req.auth!.sub, req.params.id, req.body?.patch ?? req.body);
    if (!out.ok) { res.status(out.status).json({ error: out.error, issues: out.issues }); return; }
    res.json(out.value);
  });
  router.post('/studio/workspaces/:id/patch', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await applyWorkspacePatch(req.auth!.sub, req.params.id, req.body?.patch ?? req.body);
    if (!out.ok) { res.status(out.status).json({ error: out.error, issues: out.issues }); return; }
    res.json(out.value);
  });
  // C3a: antrean job worker terisolasi + event stream. Eksekusi tidak
  // di Render; worker belum terpasang = waiting_worker, tanpa charge.
  router.post('/studio/workspaces/:id/jobs', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await enqueueStudioJob(req.auth!.sub, req.params.id, req.body?.steps);
    if (!out.ok) { res.status(out.status).json({ error: out.error }); return; }
    res.status(201).json({ ...out.value, workerConfigured: workerConfigured(), commands: WORKER_STEP_COMMANDS });
  });
  router.get('/studio/jobs', requireNonGuestAuth, (req: AuthedRequest, res) => {
    res.json({ jobs: listStudioJobs(req.auth!.sub), workerConfigured: workerConfigured() });
  });
  router.get('/studio/jobs/:jobId', requireNonGuestAuth, (req: AuthedRequest, res) => {
    const job = getStudioJob(req.auth!.sub, req.params.jobId);
    if (!job) { res.status(404).json({ error: 'JOB_NOT_FOUND' }); return; }
    res.json({ job });
  });
  router.get('/studio/jobs/:jobId/events', requireNonGuestAuth, (req: AuthedRequest, res) => {
    const job = getStudioJob(req.auth!.sub, req.params.jobId);
    if (!job) { res.status(404).json({ error: 'JOB_NOT_FOUND' }); return; }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    for (const ev of job.events) res.write(`data: ${JSON.stringify(ev)}\n\n`);
    const off = subscribeStudioJob(job.id, (ev) => res.write(`data: ${JSON.stringify(ev)}\n\n`));
    req.on('close', off);
  });
  // C3b: loop perbaikan maks. 3 iterasi + golden tasks 1-5,7,8.
  router.post('/studio/jobs/:jobId/repair', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const out = await repairStudioJob(req.auth!.sub, req.params.jobId, req.body?.patch);
    if (!out.ok) { res.status(out.status).json({ error: out.error, issues: out.issues }); return; }
    res.status(201).json(out.value);
  });
  router.get('/studio/jobs/:jobId/repair', requireNonGuestAuth, (req: AuthedRequest, res) => {
    res.json({ repair: getRepairState(req.auth!.sub, req.params.jobId), maxIterations: MAX_REPAIR_ITERATIONS });
  });
  router.get('/studio/golden-tasks', requireNonGuestAuth, (_req: AuthedRequest, res) => {
    res.json({ tasks: GOLDEN_TASKS, workerConfigured: workerConfigured() });
  });
  router.post('/studio/golden-tasks/:id/evaluate', requireNonGuestAuth, (req: AuthedRequest, res) => {
    const out = evaluateGoldenTask(Number(req.params.id), req.body?.prompt);
    if (!out) { res.status(404).json({ error: 'GOLDEN_TASK_NOT_FOUND' }); return; }
    res.json(out);
  });
  router.post('/studio/jobs/:jobId/cancel', requireNonGuestAuth, (req: AuthedRequest, res) => {
    const job = cancelStudioJob(req.auth!.sub, req.params.jobId);
    if (!job) { res.status(404).json({ error: 'JOB_NOT_FOUND' }); return; }
    res.json({ job });
  });
  // Route worker: token bersama wajib; tanpa token terpasang, 503 jujur.
  const requireWorker = (req: AuthedRequest, res: any, next: any) => {
    if (!workerConfigured()) { res.status(503).json({ error: 'WORKER_NOT_CONFIGURED' }); return; }
    if (!verifyWorkerToken(req.headers['x-studio-worker-token'])) { res.status(401).json({ error: 'WORKER_UNAUTHORIZED' }); return; }
    next();
  };
  router.post('/studio/worker/claim', requireWorker, (req: AuthedRequest, res) => {
    const job = claimStudioJob(String(req.body?.workerId ?? 'worker'));
    res.json({ job, commands: WORKER_STEP_COMMANDS });
  });
  router.post('/studio/worker/jobs/:jobId/events', requireWorker, (req: AuthedRequest, res) => {
    const job = reportStudioJobEvent(req.params.jobId, req.body ?? {});
    if (!job) { res.status(404).json({ error: 'JOB_NOT_FOUND' }); return; }
    res.json({ job });
  });
  router.post('/studio/worker/jobs/:jobId/preview', requireWorker, (req: AuthedRequest, res) => {
    const previewUrl = validatePreviewUrl(req.body?.previewUrl);
    if (!previewUrl) { res.status(400).json({ error: 'INVALID_PREVIEW_URL' }); return; }
    const job = attachStudioJobPreview(req.params.jobId, previewUrl, req.body?.screenshotRef);
    if (!job) { res.status(404).json({ error: 'JOB_NOT_FOUND' }); return; }
    res.json({ job });
  });
  router.post('/studio/worker/jobs/:jobId/complete', requireWorker, (req: AuthedRequest, res) => {
    const job = completeStudioJob(req.params.jobId, req.body?.ok === true, req.body?.errorCode);
    if (!job) { res.status(404).json({ error: 'JOB_NOT_FOUND' }); return; }
    res.json({ job });
  });
  router.delete('/studio/workspaces/:id', requireNonGuestAuth, async (req: AuthedRequest, res) => {
    const deleted = await deleteWorkspace(req.auth!.sub, req.params.id);
    if (!deleted) { res.status(404).json({ error: 'WORKSPACE_NOT_FOUND' }); return; }
    res.json({ deleted: true });
  });

  // -------------------------------------------------------------------------
  // Phase 4 (Tasks #8–#10): Isolated Remote Build Worker, SSE Logs & Rollback
  // -------------------------------------------------------------------------
  router.get('/studio/builds', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    res.json({ builds: listUserBuilds(userId, projectId) });
  });

  router.post('/studio/builds', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const rl = checkRateLimit(rateLimitKeyFor(req, 'studio-builds'));
    if (!rl.allowed) {
      res.status(429).json({ error: 'RATE_LIMITED', retryAfterSec: rl.retryAfterSec });
      return;
    }

    const body = req.body ?? {};
    const projectId = typeof body.projectId === 'string' && body.projectId.trim() ? body.projectId.trim() : '';
    const projectName = typeof body.projectName === 'string' && body.projectName.trim() ? body.projectName.trim() : 'NawakStudio Project';
    const target: StudioBuildTarget = ['web', 'game', 'android', 'code', 'import'].includes(body.target)
      ? body.target
      : 'web';
    const files = Array.isArray(body.files)
      ? body.files.filter(
          (f: unknown): f is { path: string; language: string; content: string } =>
            Boolean(f) &&
            typeof f === 'object' &&
            typeof (f as { path?: unknown }).path === 'string' &&
            typeof (f as { content?: unknown }).content === 'string'
        )
      : [];

    if (!projectId || files.length === 0) {
      res.status(400).json({ error: 'INVALID_BUILD_REQUEST', message: 'Project ID dan minimal 1 file diperlukan.' });
      return;
    }

    const out = startStudioBuild({ userId, projectId, projectName, target, files });
    if (!out.ok || !out.build) {
      res.status(400).json({ error: 'SANDBOX_REJECTED', message: out.error || 'Build ditolak oleh sandbox.' });
      return;
    }
    res.status(202).json({ build: out.build });
  });

  router.get('/studio/builds/:buildId', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const build = getUserBuild(userId, req.params.buildId);
    if (!build) {
      res.status(404).json({ error: 'BUILD_NOT_FOUND' });
      return;
    }
    res.json({ build });
  });

  router.get('/studio/builds/:buildId/logs', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const build = getUserBuild(userId, req.params.buildId);
    if (!build) {
      res.status(404).json({ error: 'BUILD_NOT_FOUND' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    // Send existing buffered logs immediately
    for (const log of build.logs) {
      res.write(`data: ${JSON.stringify({ type: 'log', log })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ type: 'status', build })}\n\n`);

    if (build.status === 'completed' || build.status === 'failed' || build.status === 'cancelled') {
      res.write('data: [DONE]\n\n');
      res.end();
      return;
    }

    const unsub = subscribeBuildLogs(
      build.id,
      (log) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ type: 'log', log })}\n\n`);
        }
      },
      (updated) => {
        if (res.writableEnded) return;
        res.write(`data: ${JSON.stringify({ type: 'status', build: updated })}\n\n`);
        if (updated.status === 'completed' || updated.status === 'failed' || updated.status === 'cancelled') {
          res.write('data: [DONE]\n\n');
          res.end();
          unsub();
        }
      }
    );

    req.on('close', () => {
      unsub();
    });
  });

  router.post('/studio/builds/:buildId/cancel', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const build = cancelStudioBuild(userId, req.params.buildId);
    if (!build) {
      res.status(404).json({ error: 'BUILD_NOT_FOUND' });
      return;
    }
    res.json({ build });
  });

  router.get('/studio/projects/:projectId/snapshots', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    res.json({ snapshots: listProjectSnapshots(userId, req.params.projectId) });
  });

  router.post('/studio/projects/:projectId/snapshots', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const files = Array.isArray(req.body?.files) ? req.body.files : [];
    const label = typeof req.body?.label === 'string' && req.body.label.trim()
      ? req.body.label.trim()
      : 'Snapshot Manual';
    const snapshot = createProjectSnapshot({
      userId,
      projectId: req.params.projectId,
      label,
      files,
    });
    res.status(201).json({ snapshot });
  });

  router.post('/studio/projects/:projectId/snapshots/:snapshotId/rollback', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const snap = rollbackToSnapshot(userId, req.params.projectId, req.params.snapshotId);
    if (!snap) {
      res.status(404).json({ error: 'SNAPSHOT_NOT_FOUND' });
      return;
    }
    res.json({ snapshot: snap });
  });

  // -------------------------------------------------------------------------
  // Phase 6 (Tasks #13–#15): Multi-Agent Orchestrator, Opt-In Memory & Evals
  // -------------------------------------------------------------------------
  // Kontrak dispatch B2: options/activeAgents/requiresApproval dari
  // klien diteruskan ke orchestrator, bukan dibuang. Payload lama
  // tanpa field ini tetap diterima (semua opsional).
  const parseOrchestratorDispatch = (body: Record<string, unknown> | undefined) => {
    const rawOptions =
      body?.options && typeof body.options === 'object'
        ? (body.options as Record<string, unknown>)
        : undefined;
    const options = rawOptions
      ? {
          useMemory:
            typeof rawOptions.useMemory === 'boolean' ? rawOptions.useMemory : undefined,
          smartAgent:
            typeof rawOptions.smartAgent === 'boolean' ? rawOptions.smartAgent : undefined,
          maxAgentLoops:
            typeof rawOptions.maxAgentLoops === 'number' && Number.isFinite(rawOptions.maxAgentLoops)
              ? rawOptions.maxAgentLoops
              : undefined,
          preferLowLatency:
            typeof rawOptions.preferLowLatency === 'boolean'
              ? rawOptions.preferLowLatency
              : undefined,
        }
      : undefined;
    return {
      options,
      activeAgents: sanitizeActiveAgents(body?.activeAgents),
      requiresApproval: body?.requiresApproval === true,
    };
  };

  router.post('/orchestrator/run', optionalAuth, async (req: AuthedRequest, res) => {
    const prompt = sanitizePrompt(req.body?.prompt);
    if (!prompt) {
      res.status(400).json({ error: 'INVALID_PROMPT', message: 'Prompt wajib diisi.' });
      return;
    }
    if (
      rejectIfGuarded(
        res,
        await guardCost(req, { scope: 'orchestrator', quotaKind: 'chat', consumeQuota: true })
      )
    ) {
      return;
    }
    const requestedMode = ['ngobrol', 'studio', 'research', 'voice'].includes(req.body?.mode)
      ? req.body.mode
      : undefined;
    const executionMode: ExecutionMode | undefined =
      req.body?.executionMode === 'nawak_clone_11_stage'
        ? 'nawak_clone_11_stage'
        : req.body?.executionMode === 'fast_agent' ||
            req.body?.executionMode === 'thinking_agent' ||
            req.body?.executionMode === 'agentic_full'
          ? req.body.executionMode
          : undefined;
    const conversationHistory = sanitizeConversationHistory(
      req.body?.conversationHistory ?? req.body?.history,
      14
    );
    const activeProjectContext = sanitizeActiveProjectContext(req.body?.activeProjectContext);
    const dispatch = parseOrchestratorDispatch(req.body);
    const vision = visionFromBody(req.body);
    const personalSkill = req.auth && !req.auth.isGuest
      ? await resolvePersonalSkillMention(req.auth.sub, prompt) : null;
    const result = await runMultiAgentOrchestrator({
      images: vision.images,
      userId: req.auth?.sub || 'anon-preview',
      prompt: `${personalSkill ? `${personalSkillInstructionBlock(personalSkill)}\n\n[PERMINTAAN PENGGUNA]\n` : ''}${prompt}${vision.skippedNote}`,
      requestedMode,
      executionMode,
      reasoningIntent:
        typeof req.body?.intent === 'string' ? req.body.intent : undefined,
      options: dispatch.options,
      activeAgents: dispatch.activeAgents,
      requiresApproval: dispatch.requiresApproval,
      conversationHistory,
      activeProjectContext,
      req,
    });
    res.json({
      ...result,
      appliedPersonalSkill: personalSkill ? { id: personalSkill.id, handle: personalSkill.handle, name: personalSkill.name } : null,
      steps: buildContextualStudioSteps(prompt, result.executionMode),
      // Tier route = executionMode AKTUAL hasil orchestrator (server bisa
      // menaikkan dari permintaan klien; clone = Tier 3), bukan klaim klien.
      // Surface asal tetap dari route klien (Voice bisa mode 'ngobrol').
      route: sanitizeAgentRoute(
        req.body?.route,
        {
          surface: requestedMode === 'studio' ? 'Studio' : requestedMode === 'voice' ? 'Voice' : 'Ngobrol',
          tier: tierFromExecutionMode(result.executionMode),
          branch: requestedMode === 'studio' ? 'studio' : requestedMode === 'research' ? 'research' : requestedMode === 'voice' ? 'voice' : 'chat',
        },
        { forceTier: true, endpoint: '/orchestrator/run' }
      ),
    });
  });

  router.post('/orchestrator/stream', optionalAuth, async (req: AuthedRequest, res) => {
    const prompt = sanitizePrompt(req.body?.prompt);
    if (!prompt) {
      res.status(400).json({ error: 'INVALID_PROMPT', message: 'Prompt wajib diisi.' });
      return;
    }
    // Pagar sebelum header SSE agar penolakan tetap JSON 429.
    if (
      rejectIfGuarded(
        res,
        await guardCost(req, { scope: 'orchestrator-stream', quotaKind: 'chat', consumeQuota: true })
      )
    ) {
      return;
    }
    const requestedMode = ['ngobrol', 'studio', 'research', 'voice'].includes(req.body?.mode)
      ? req.body.mode
      : undefined;
    const executionMode: ExecutionMode | undefined =
      req.body?.executionMode === 'nawak_clone_11_stage'
        ? 'nawak_clone_11_stage'
        : req.body?.executionMode === 'fast_agent' ||
            req.body?.executionMode === 'thinking_agent' ||
            req.body?.executionMode === 'agentic_full'
          ? req.body.executionMode
          : undefined;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, payload: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const steps = buildContextualStudioSteps(prompt, executionMode);
    const startedAt = Date.now();
    let currentIndex = 0;
    const streamBranch =
      requestedMode === 'studio' ? 'studio' : requestedMode === 'research' ? 'research' : requestedMode === 'voice' ? 'voice' : 'chat';
    const streamSurfaceFallback =
      requestedMode === 'studio' ? 'Studio' : requestedMode === 'voice' ? 'Voice' : 'Ngobrol';
    // Route event steps masih provisional (mode yang diminta, clone=Tier 3);
    // route final di event done dihitung ulang dari hasil aktual di bawah.
    const route = sanitizeAgentRoute(
      req.body?.route,
      {
        surface: streamSurfaceFallback,
        tier: tierFromExecutionMode(executionMode),
        branch: streamBranch,
      },
      { forceTier: true, endpoint: '/orchestrator/stream' }
    );
    sendEvent('steps', { steps, route });
    sendEvent('step', { index: 0, label: steps[0], status: 'active' });

    // Langkah hanya maju dari fase nyata orchestrator (onPhase), tanpa interval palsu.

    const conversationHistory = sanitizeConversationHistory(
      req.body?.conversationHistory ?? req.body?.history,
      14
    );
    const activeProjectContext = sanitizeActiveProjectContext(req.body?.activeProjectContext);
    try {
      const dispatch = parseOrchestratorDispatch(req.body);
      const vision = visionFromBody(req.body);
      const result = await runMultiAgentOrchestrator({
        images: vision.images,
        userId: req.auth?.sub || 'anon-preview',
        prompt: `${prompt}${vision.skippedNote}`,
        requestedMode,
        executionMode,
        reasoningIntent:
          typeof req.body?.intent === 'string' ? req.body.intent : undefined,
        options: dispatch.options,
        activeAgents: dispatch.activeAgents,
        requiresApproval: dispatch.requiresApproval,
        conversationHistory,
        activeProjectContext,
        req,
        onPhase: (phase) => {
          const phaseIdx =
            phase === 'qa'
              ? steps.length - 1
              : phase === 'specialist'
                ? Math.min(2, steps.length - 1)
                : phase === 'planner'
                  ? Math.min(1, steps.length - 1)
                  : 0;
          if (phaseIdx <= currentIndex && phase !== 'qa') return;
          for (let i = currentIndex; i < phaseIdx; i += 1) {
            sendEvent('step', { index: i, label: steps[i], status: 'done' });
          }
          currentIndex = phaseIdx;
          sendEvent('step', { index: phaseIdx, label: steps[phaseIdx], status: 'active' });
        },
      });
      for (let i = currentIndex; i < steps.length; i += 1) {
        sendEvent('step', { index: i, label: steps[i], status: 'done' });
      }
      sendEvent('done', {
        ...result,
        // Hitung ulang dari executionMode AKTUAL: server bisa menaikkan
        // tier dari permintaan (riset/Studio/clone), route steps tidak
        // boleh jadi label final yang lebih rendah dari kenyataan.
        route: sanitizeAgentRoute(
          req.body?.route,
          {
            surface: streamSurfaceFallback,
            tier: tierFromExecutionMode(result.executionMode),
            branch: streamBranch,
          },
          { forceTier: true, endpoint: '/orchestrator/stream' }
        ),
        steps,
        durationMs: Date.now() - startedAt,
      });
    } catch (err) {
      const message = scrubInternalText(
        err instanceof Error ? err.message : 'Gagal memproses di server Studio.'
      );
      sendEvent('error', { message });
    } finally {
      res.end();
    }
  });

  // Opt-in memory is strictly per authenticated user: requireAuth on every
  // endpoint, userId is always req.auth.sub (no anon-preview fallback).
  // Responses carry `enabled` and `storage` ('supabase' | 'memory') so the
  // client can tell durable storage from the in-process fallback.
  router.get('/memory', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const snapshot = await getMemorySnapshot(req.auth!.sub);
      res.json({ ...snapshot, semantic: memoryEmbeddingStatus() });
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal membaca memory.' });
    }
  });

  router.patch('/memory/consent', requireAuth, async (req: AuthedRequest, res) => {
    if (typeof req.body?.enabled !== 'boolean') {
      res.status(400).json({
        error: 'INVALID_CONSENT',
        message: 'Kirim { enabled: true | false }.',
      });
      return;
    }
    try {
      const out = await setMemoryConsent(req.auth!.sub, req.body.enabled);
      res.json(out);
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal menyimpan consent memory.' });
    }
  });

  router.post('/memory', requireAuth, async (req: AuthedRequest, res) => {
    const content = typeof req.body?.content === 'string' ? req.body.content : '';
    const category = ['preference', 'project', 'fact', 'workflow'].includes(req.body?.category)
      ? req.body.category
      : 'preference';
    try {
      const out = await addMemory({ userId: req.auth!.sub, content, category });
      if (!out.ok) {
        res.status(400).json({
          error: 'MEMORY_REJECTED',
          message: out.error,
          enabled: out.enabled,
          storage: out.storage,
        });
        return;
      }
      res.status(201).json({ item: out.item, enabled: out.enabled, storage: out.storage });
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal menyimpan memory.' });
    }
  });

  router.patch('/memory/:id', requireAuth, async (req: AuthedRequest, res) => {
    const content = typeof req.body?.content === 'string' ? req.body.content : '';
    if (!content.trim()) {
      res.status(400).json({ error: 'MEMORY_EMPTY', message: 'Isi memory tidak boleh kosong.' });
      return;
    }
    try {
      const updated = await updateMemory(req.auth!.sub, req.params.id, content);
      if (!updated) {
        res.status(404).json({ error: 'MEMORY_NOT_FOUND' });
        return;
      }
      res.json({ item: updated.item, storage: updated.storage });
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal memperbarui memory.' });
    }
  });

  router.delete('/memory/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const out = await deleteMemory(req.auth!.sub, req.params.id);
      res.json({ ok: true, deleted: out.deleted, storage: out.storage });
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal menghapus memory.' });
    }
  });

  // Clear-all: erases retained items; allowed while consent is off.
  router.delete('/memory', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const out = await clearAllMemories(userId);
      res.json({
        ok: true,
        cleared: out.cleared,
        enabled: await isMemoryEnabled(userId),
        storage: out.storage,
      });
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal menghapus semua memory.' });
    }
  });

  router.post('/memory/search', requireAuth, async (req: AuthedRequest, res) => {
    const userId = req.auth!.sub;
    const query = typeof req.body?.query === 'string' ? req.body.query : '';
    try {
      const enabled = await isMemoryEnabled(userId);
      const items = enabled ? await retrieveOptInMemories(userId, query, 5) : [];
      res.json({ enabled, storage: await memoryStorageMode(userId), items });
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal mencari memory.' });
    }
  });

  // Fase 1+2 consolidation: opt-in only, auth wajib. Body opsional
  // { episodes: [{role, content}], dueOnly?: boolean }. dueOnly=true dipakai
  // trigger app terjadwal (maks 1x/24 jam); tanpa dueOnly tetap force.
  router.post('/memory/consolidate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const episodes = Array.isArray(req.body?.episodes)
        ? req.body.episodes
            .filter((e: unknown) => e && typeof e === 'object')
            .slice(-50)
            .map((e: { role?: unknown; content?: unknown }) => ({
              role: typeof e.role === 'string' ? e.role : 'user',
              content: typeof e.content === 'string' ? e.content.slice(0, 2000) : '',
            }))
        : [];
      const out = await consolidateUserMemories({
        userId: req.auth!.sub,
        episodes,
        dueOnly: req.body?.dueOnly === true,
      });
      if (!out.ok) {
        res.status(400).json({ error: 'MEMORY_REJECTED', message: 'Memory jangka panjang belum diaktifkan (opt-in).', ...out });
        return;
      }
      res.json(out);
    } catch {
      res.status(500).json({ error: 'MEMORY_ERROR', message: 'Gagal mengonsolidasi memory.' });
    }
  });

  // Fase 3: koreksi user (👎/koreksi eksplisit) menjadi kandidat dataset.
  // Auth wajib + consent memori opt-in aktif (dicek di store); teks diredaksi.
  router.post('/feedback/corrections', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const out = await submitCorrection({
        userId: req.auth!.sub,
        prompt: typeof req.body?.prompt === 'string' ? req.body.prompt.slice(0, 2000) : '',
        answer: typeof req.body?.answer === 'string' ? req.body.answer.slice(0, 4000) : '',
        correction: typeof req.body?.correction === 'string' ? req.body.correction.slice(0, 2000) : undefined,
        rating: typeof req.body?.rating === 'string' ? req.body.rating : undefined,
      });
      if (!out.ok) {
        res.status(400).json({ error: 'CORRECTION_REJECTED', reason: out.error, storage: out.storage });
        return;
      }
      res.status(201).json({ candidate: out.candidate, storage: out.storage });
    } catch {
      res.status(500).json({ error: 'CORRECTION_ERROR', message: 'Gagal menyimpan koreksi.' });
    }
  });

  router.get('/feedback/corrections', requireAuth, async (req: AuthedRequest, res) => {
    try {
      res.json(await listCorrections(req.auth!.sub));
    } catch {
      res.status(500).json({ error: 'CORRECTION_ERROR', message: 'Gagal membaca koreksi.' });
    }
  });

  router.delete('/feedback/corrections/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      res.json({ ok: true, ...(await deleteCorrection(req.auth!.sub, req.params.id)) });
    } catch {
      res.status(500).json({ error: 'CORRECTION_ERROR', message: 'Gagal menghapus koreksi.' });
    }
  });

  // M1: pelajaran kesalahan per pengguna. Auth wajib + consent memori
  // opt-in aktif untuk simpan/daftar (dicek di store); hapus tetap bisa
  // saat consent mati. Permukaan hub ditolak store.
  router.post('/memory/lessons', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const out = await submitLesson({
        userId: req.auth!.sub,
        source: typeof req.body?.source === 'string' ? req.body.source : '',
        surface: typeof req.body?.surface === 'string' ? req.body.surface : '',
        category: typeof req.body?.category === 'string' ? req.body.category.slice(0, 60) : undefined,
        context: typeof req.body?.context === 'string' ? req.body.context.slice(0, 2000) : '',
        mistake: typeof req.body?.mistake === 'string' ? req.body.mistake.slice(0, 2000) : '',
        shouldBe: typeof req.body?.shouldBe === 'string' ? req.body.shouldBe.slice(0, 2000) : '',
      });
      if (!out.ok) {
        res.status(400).json({ error: 'LESSON_REJECTED', reason: out.error, storage: out.storage });
        return;
      }
      res.status(201).json({ lesson: out.lesson, storage: out.storage });
    } catch {
      res.status(500).json({ error: 'LESSON_ERROR', message: 'Gagal menyimpan pelajaran.' });
    }
  });

  router.get('/memory/lessons', requireAuth, async (req: AuthedRequest, res) => {
    try {
      res.json(await listLessons(req.auth!.sub));
    } catch {
      res.status(500).json({ error: 'LESSON_ERROR', message: 'Gagal membaca pelajaran.' });
    }
  });

  router.delete('/memory/lessons/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      res.json({ ok: true, ...(await deleteLesson(req.auth!.sub, req.params.id)) });
    } catch {
      res.status(500).json({ error: 'LESSON_ERROR', message: 'Gagal menghapus pelajaran.' });
    }
  });

  // M4: tinjauan manusia pelajaran kesalahan. Pengaktifan/penolakan
  // hanya dengan konfirmasi eksplisit 'ACC' pemilik data; pending
  // tidak pernah mengubah jawaban. Ringkasan harian hanya mengusulkan
  // perbaikan untuk pola berulang dan usulan golden dari pelajaran
  // active; keduanya menunggu ACC Ferry, tidak otomatis.
  router.post('/memory/lessons/:id/review', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const out = await reviewLesson({
        userId: req.auth!.sub,
        id: req.params.id,
        decision: typeof req.body?.decision === 'string' ? req.body.decision : '',
        confirm: typeof req.body?.confirm === 'string' ? req.body.confirm : undefined,
      });
      if (!out.ok) {
        res.status(400).json({ error: 'LESSON_REVIEW_REJECTED', reason: out.error, storage: out.storage });
        return;
      }
      res.json({ ok: true, storage: out.storage });
    } catch {
      res.status(500).json({ error: 'LESSON_ERROR', message: 'Gagal meninjau pelajaran.' });
    }
  });

  router.get('/memory/lessons/review-summary', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { items, storage } = await listLessons(req.auth!.sub);
      res.json({ summary: summarizeDailyLearning(items), storage });
    } catch {
      res.status(500).json({ error: 'LESSON_ERROR', message: 'Gagal membaca ringkasan pelajaran.' });
    }
  });

  router.post('/evals/run', optionalAuth, (_req, res) => {
    res.json({ ...runAutomatedEvalSuite(), golden: runGoldenBacktest() });
  });

  // -------------------------------------------------------------------------
  // Phase 7 (Tasks #16–#18): GitHub Approval Gate, FCM Push & Security Audit
  // -------------------------------------------------------------------------
  router.get('/github/approvals', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    res.json({ approvals: listGitHubApprovals(userId) });
  });

  router.post('/github/approvals', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const repo = typeof req.body?.repo === 'string' ? req.body.repo.trim() : '';
    const branch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : 'main';
    const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim() : '';
    const action: GitHubWriteAction = ['create_branch', 'commit', 'push', 'create_pr'].includes(req.body?.action)
      ? req.body.action
      : 'push';
    if (!repo || !summary) {
      res.status(400).json({ error: 'INVALID_APPROVAL_REQUEST', message: 'Repo dan ringkasan perubahan wajib diisi.' });
      return;
    }
    const request = createGitHubApprovalRequest({ userId, repo, branch, summary, action });
    res.status(201).json({ request });
  });

  router.post('/github/approvals/:id/approve', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const out = decideGitHubApproval(userId, req.params.id, 'approved');
    if (!out.ok) {
      res.status(400).json({ error: 'APPROVAL_FAILED', message: out.error });
      return;
    }
    res.json({ request: out.request });
  });

  router.post('/github/approvals/:id/reject', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const out = decideGitHubApproval(userId, req.params.id, 'rejected');
    if (!out.ok) {
      res.status(400).json({ error: 'REJECT_FAILED', message: out.error });
      return;
    }
    res.json({ request: out.request });
  });

  router.post('/notifications/register', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const platform = req.body?.platform === 'android' ? 'android' : 'web';
    if (!token) {
      res.status(400).json({ error: 'INVALID_PUSH_TOKEN' });
      return;
    }
    res.status(201).json({ device: registerPushDevice({ userId, token, platform }) });
  });

  router.post('/notifications/send', optionalAuth, async (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    const title = typeof req.body?.title === 'string' ? req.body.title : 'NawakAi';
    const body = typeof req.body?.body === 'string' ? req.body.body : '';
    const targetRoute = typeof req.body?.targetRoute === 'string' ? req.body.targetRoute : 'tasks';
    const entry = await sendPushNotification({ userId, title, body, targetRoute });
    res.status(201).json({ notification: entry });
  });

  router.get('/notifications/history', optionalAuth, (req: AuthedRequest, res) => {
    const userId = req.auth?.sub || 'anon-preview';
    res.json({ notifications: listNotificationHistory(userId) });
  });

  router.get('/security/audit', requireNonGuestAuth, (_req, res) => {
    res.json(runSecurityAudit());
  });

  router.get('/account/export', requireAuth, async (req: AuthedRequest, res) => {
    const payload = await buildAccountExportPayload(req.auth!.sub);
    res.json(payload);
  });

  router.delete('/account', requireAuth, async (req: AuthedRequest, res) => {
    if (req.body?.confirm !== 'HAPUS_AKUN') {
      res.status(400).json({
        error: 'CONFIRMATION_REQUIRED',
        message: 'Kirim { confirm: "HAPUS_AKUN" } untuk menghapus data akun secara permanen.',
      });
      return;
    }
    await clearAllMemories(req.auth!.sub);
    res.json({ ok: true, deletedUserId: req.auth!.sub });
  });

  // -------------------------------------------------------------------------
  // Public Read-Only Share Links (Ngobrol & NawakStudio)
  // -------------------------------------------------------------------------
  const createShareSchema = z.object({
    surface: z.enum(['ngobrol', 'studio']).default('ngobrol'),
    conversationId: z.string().max(160).nullable().optional(),
    title: z.string().min(1).max(200),
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant', 'system']).default('assistant'),
          content: z.string().max(24_000),
          createdAt: z.string().max(80).optional(),
          previewUrl: z.string().max(2048).nullable().optional(),
        })
      )
      .max(150),
    files: z
      .array(
        z.object({
          path: z.string().min(1).max(240),
          language: z.string().max(40).optional(),
          content: z.string().max(120_000),
        })
      )
      .max(80)
      .nullable()
      .optional(),
  });

  router.post('/shares', optionalAuth, async (req: AuthedRequest, res) => {
    const rateKey = req.auth?.sub || `share-ip:${req.ip || 'anon'}`;
    const rl = checkRateLimit(rateKey);
    if (!rl.allowed) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: `Terlalu banyak permintaan tautan bagikan. Coba lagi dalam ${rl.retryAfterSec} detik.`,
        retryAfterSec: rl.retryAfterSec,
      });
      return;
    }

    const parsed = createShareSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'INVALID_SHARE_PAYLOAD',
        message: 'Data obrolan atau proyek yang dibagikan tidak valid.',
      });
      return;
    }

    const sanitized = sanitizeSharePayload({
      surface: parsed.data.surface,
      title: parsed.data.title,
      messages: parsed.data.messages,
      files: parsed.data.files ?? null,
    });

    if (sanitized.messages.length === 0 && (!sanitized.files || sanitized.files.length === 0)) {
      res.status(400).json({
        error: 'EMPTY_SHARE_CONTENT',
        message: 'Tidak ada isi obrolan atau berkas publik yang dapat dibagikan.',
      });
      return;
    }

    const shareId = generateShareId();
    const ownerUserId = req.auth?.sub ?? null;
    const saved = await dataStore.createSharedConversation({
      id: shareId,
      surface: parsed.data.surface,
      owner_user_id: ownerUserId,
      conversation_id: parsed.data.conversationId?.trim() || null,
      title: sanitized.title,
      messages: sanitized.messages,
      files: sanitized.files,
      created_at: new Date().toISOString(),
      expires_at: null,
      is_revoked: false,
    });

    const shareUrl = resolvePublicShareUrl(saved.id, resolveRequestOrigin(req));
    const revokeToken = computeShareRevokeToken(saved.id, saved.owner_user_id);

    res.status(201).json({
      shareId: saved.id,
      shareUrl,
      revokeToken,
      surface: saved.surface,
      title: saved.title,
      createdAt: saved.created_at,
      messageCount: saved.messages.length,
      fileCount: saved.files?.length ?? 0,
    });
  });

  router.get('/shares/:shareId', async (req, res) => {
    const shareId = String(req.params.shareId || '').trim();
    if (!isValidShareId(shareId)) {
      res.status(404).json({ error: 'SHARE_NOT_FOUND', message: 'Tautan tidak ditemukan.' });
      return;
    }

    const share = await dataStore.getSharedConversation(shareId);
    if (!share || share.is_revoked) {
      res.status(404).json({ error: 'SHARE_NOT_FOUND', message: 'Tautan tidak tersedia atau telah dinonaktifkan.' });
      return;
    }
    if (share.expires_at && new Date(share.expires_at).getTime() <= Date.now()) {
      res.status(404).json({ error: 'SHARE_EXPIRED', message: 'Tautan sudah kedaluwarsa.' });
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({
      id: share.id,
      surface: share.surface,
      title: share.title,
      messages: share.messages,
      files: share.surface === 'studio' ? share.files ?? [] : null,
      createdAt: share.created_at,
      expiresAt: share.expires_at,
    });
  });

  router.delete('/shares/:shareId', optionalAuth, async (req: AuthedRequest, res) => {
    const shareId = String(req.params.shareId || '').trim();
    if (!isValidShareId(shareId)) {
      res.status(404).json({ error: 'SHARE_NOT_FOUND', message: 'Tautan tidak ditemukan.' });
      return;
    }

    const share = await dataStore.getSharedConversation(shareId);
    if (!share) {
      res.status(404).json({ error: 'SHARE_NOT_FOUND', message: 'Tautan tidak ditemukan.' });
      return;
    }

    const providedRevokeToken = String(
      req.headers['x-share-revoke-token'] ||
        req.query.revokeToken ||
        (typeof req.body?.revokeToken === 'string' ? req.body.revokeToken : '') ||
        ''
    ).trim();

    const isOwner = Boolean(req.auth?.sub && share.owner_user_id && req.auth.sub === share.owner_user_id);
    const hasValidToken = verifyShareRevokeToken(share.id, share.owner_user_id, providedRevokeToken);

    if (!isOwner && !hasValidToken) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Anda tidak memiliki izin untuk menonaktifkan tautan ini.',
      });
      return;
    }

    await dataStore.revokeSharedConversation(share.id);
    res.json({ ok: true, shareId: share.id, revoked: true });
  });

  return router;
}
