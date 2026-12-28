// Router Hub v1: pintu aplikasi eksternal ke NawakAi master.
// Terpisah dari /api/bff/v1 agar pengerasan hub tidak mengubah
// perilaku aplikasi NawakAi sendiri.

import crypto from 'node:crypto';
import express from 'express';
import {
  authenticateHubRequest,
  hashHubUserId,
  loadHubConfig,
  requireHubScope,
  requireTenantMatch,
  sha256Hex,
  type HubConfig,
  type HubCredential,
  type HubScope,
} from './auth.ts';
import { chargeForTier, runHubChat, type HubChatResult, type HubChatRunner } from './chat.ts';
import {
  extractHubProposedActions,
  sanitizeAllowedActions,
  HUB_ACTION_EXPIRES_SEC,
  type HubActionType,
} from './actions.ts';
import { runHubResearch, type HubResearchResult, type HubResearchRunner } from './research.ts';
import {
  buildHubRecordCashAction,
  HUB_DOCUMENT_MAX_BODY_BYTES,
  HUB_DOCUMENT_MAX_IMAGE_BYTES,
  normalizeHubReceiptExtraction,
  parseHubDocumentExtractRequest,
  runHubDocumentExtract,
  validateHubReceiptImage,
  type HubDocumentRunner,
} from './documents.ts';
import {
  buildHubGreetingText,
  HUB_GREETING_CONTEXTS,
  HUB_GREETING_MAX_TEXT,
  HUB_TTS_VOICES,
  parseHubTtsRequest,
  peekHubTtsCache,
  runHubTts,
  type HubTtsResult,
  type HubTtsRunner,
} from './tts.ts';
import {
  createSupabaseHubStore,
  HubRateLimiter,
  hubQuotaDay,
  HUB_CHAT_LIMITS,
  HUB_DOCUMENT_EXTRACT_CHARGE,
  HUB_RATE_LIMITS,
  HUB_RESEARCH_CHARGE,
  HUB_SELECTED_RECORDS_CHARGE,
  HUB_TTS_GENERATE_CHARGE,
  secondsUntilQuotaReset,
  type HubStore,
  type HubUsageSnapshot,
} from './quota.ts';
import { findHubResearchSkill, findHubSkill, HUB_SKILLS, HUB_SURFACES, type HubSkill } from './registry.ts';
import { listToolsWithPermission } from '../toolRegistry.ts';
import { listHubSkills } from '../skillRegistry.ts';
import {
  hubErrorBody,
  HubError,
  parseHubChatRequest,
  parseHubResearchRequest,
  type HubChatRequest,
  type HubResearchRequest,
} from './schemas.ts';

export interface HubRouterDeps {
  config?: HubConfig;
  store?: HubStore;
  runner?: HubChatRunner;
  researchRunner?: HubResearchRunner;
  documentRunner?: HubDocumentRunner;
  ttsRunner?: HubTtsRunner;
  ttsPeek?: typeof peekHubTtsCache;
  rateLimiter?: HubRateLimiter;
  now?: () => number;
  logger?: (line: string) => void;
}

const NONCE_TTL_MS = 10 * 60 * 1000;
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

interface PreparedChat {
  credential: HubCredential;
  request: HubChatRequest | HubResearchRequest;
  skill: HubSkill;
  userHash: string;
  requestId: string;
  sessionId: string;
  idempotencyKey: string;
  bodyHash: string;
  day: string;
  startedAt: number;
}

export function createHubRouter(deps: HubRouterDeps = {}): express.Router {
  const config = deps.config ?? loadHubConfig();
  const store = deps.store ?? createSupabaseHubStore();
  const runner = deps.runner ?? runHubChat;
  const researchRunner = deps.researchRunner ?? runHubResearch;
  const documentRunner = deps.documentRunner ?? runHubDocumentExtract;
  const ttsRunner = deps.ttsRunner ?? runHubTts;
  const ttsPeek = deps.ttsPeek ?? peekHubTtsCache;
  const rateLimiter = deps.rateLimiter ?? new HubRateLimiter();
  const now = deps.now ?? Date.now;
  const logger = deps.logger ?? ((line: string) => console.log(line));

  const router = express.Router();

  const requestIdOf = (req: express.Request): string => {
    const raw = String(req.headers['x-request-id'] ?? '').trim();
    return /^[A-Za-z0-9._-]{1,64}$/.test(raw) ? raw : crypto.randomUUID();
  };

  const sendError = (res: express.Response, err: unknown, requestId: string) => {
    if (err instanceof HubError) {
      if (err.retryAfterSec !== undefined) res.setHeader('Retry-After', String(err.retryAfterSec));
      res.status(err.status).json(hubErrorBody(err, requestId));
      return;
    }
    res
      .status(502)
      .json(
        hubErrorBody(
          new HubError(502, 'PROVIDER_UNAVAILABLE', 'Hub sedang tidak tersedia; coba lagi nanti.'),
          requestId
        )
      );
  };

  const logHub = (fields: Record<string, unknown>) => {
    // Log operasional saja: tanpa isi percakapan, konteks, secret,
    // signature, atau data warga.
    logger(JSON.stringify({ hub: true, ...fields }));
  };

  // Body mentah dibutuhkan untuk verifikasi HMAC. Chat/research tetap
  // 64 KB; foto nota fase 3b punya batas terpisah karena base64 gambar
  // 4 MB tidak muat di batas chat.
  const rawBodyParser = (limit: number) =>
    express.raw({ type: '*/*', limit });
  const rawBodyError =
    (label: string) =>
    (err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (err) {
        sendError(
          res,
          new HubError(422, 'VALIDATION_ERROR', `Body melebihi batas ${label} atau tidak terbaca.`),
          requestIdOf(req)
        );
        return;
      }
      next();
    };
  const parseDocumentBody = [
    rawBodyParser(HUB_DOCUMENT_MAX_BODY_BYTES),
    rawBodyError('6 MB'),
  ];
  router.use((req, res, next) => {
    if (req.path === '/documents/extract') {
      next();
      return;
    }
    rawBodyParser(64 * 1024)(req, res, (err: unknown) =>
      rawBodyError('64 KB')(err, req, res, next)
    );
  });

  const rawBodyOf = (req: express.Request): Buffer =>
    Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

  const requireEnabled = () => {
    if (!config.enabled) {
      throw new HubError(501, 'FEATURE_NOT_ENABLED', 'Hub belum diaktifkan.');
    }
  };

  const authenticate = async (
    req: express.Request,
    scope?: HubScope
  ): Promise<HubCredential> => {
    requireEnabled();
    const { credential, nonce } = authenticateHubRequest(
      config,
      {
        authorization: req.headers.authorization,
        timestamp: String(req.headers['x-nawak-timestamp'] ?? ''),
        nonce: String(req.headers['x-nawak-nonce'] ?? ''),
        signature: String(req.headers['x-nawak-signature'] ?? ''),
        rawBody: rawBodyOf(req),
      },
      now()
    );
    if (scope) requireHubScope(credential, scope);
    const claimed = await store.claimNonce(credential.key_id, nonce, now() + NONCE_TTL_MS);
    if (!claimed) {
      throw new HubError(409, 'REPLAY_DETECTED', 'Nonce sudah dipakai; buat request baru.');
    }
    return credential;
  };

  const quotaPayload = (usage: HubUsageSnapshot) => ({
    app_day_remaining: usage.app_day_remaining,
    tenant_day_remaining: usage.tenant_day_remaining,
    user_day_remaining: usage.user_day_remaining,
  });

  router.get('/health', (req, res) => {
    const requestId = requestIdOf(req);
    try {
      requireEnabled();
      res.json({ ok: true, hub_version: 'v1', time: new Date(now()).toISOString() });
    } catch (err) {
      sendError(res, err, requestId);
    }
  });

  const usageFor = async (credential: HubCredential, userId?: string) => {
    const day = hubQuotaDay(now(), config.quotaTimezone);
    const userHash = userId
      ? hashHubUserId(credential.app_id, credential.tenant_id, userId)
      : undefined;
    return store.getUsage({
      day,
      appId: credential.app_id,
      tenantId: credential.tenant_id,
      userHash,
    });
  };

  router.get('/capabilities', async (req, res) => {
    const requestId = requestIdOf(req);
    try {
      const credential = await authenticate(req);
      const usage = await usageFor(credential, String(req.query.user_id ?? '') || undefined);
      res.json({
        hub_version: 'v1',
        app_id: credential.app_id,
        tenant_id: credential.tenant_id,
        scopes: credential.scopes,
        surfaces: HUB_SURFACES.map((s) => ({
          id: s.id,
          label: s.label,
          enabled: s.enabled,
          granted: s.scopes.some((sc) => credential.scopes.includes(sc as HubScope)),
        })),
        skills: HUB_SKILLS.map(({ id, label, surface, scopes }) => ({ id, label, surface, scopes })),
        // Harness tahap 6 (aditif): subset skill katalog yang diizinkan
        // tenant/scope ini; metadata ringkas saja, tanpa instruksi lengkap.
        skill_registry: listHubSkills(credential.scopes).map(
          ({ id, label, description, surface, scopes, quotaCost }) => ({
            id,
            label,
            description,
            surface,
            scopes,
            quota_cost: quotaCost,
          })
        ),
        // Fase 3a: usulan aksi allowlist (aditif). Eksekusi sisi pemanggil.
        actions: [
          {
            type: 'create_event',
            version: 1,
            risk: 'low',
            requires_approval: true,
            expires_in_sec: HUB_ACTION_EXPIRES_SEC,
            granted: credential.scopes.includes('actions'),
          },
          {
            type: 'record_cash_tx',
            version: 1,
            risk: 'medium',
            requires_approval: true,
            expires_in_sec: HUB_ACTION_EXPIRES_SEC,
            granted: credential.scopes.includes('documents'),
          },
        ],
        // Fase 4: sapaan suara hub (aditif).
        tts: {
          endpoint: '/hub/v1/tts',
          mode: 'greeting',
          voices: [...HUB_TTS_VOICES],
          contexts: [...HUB_GREETING_CONTEXTS],
          granted: credential.scopes.includes('tts'),
          generate_charge: HUB_TTS_GENERATE_CHARGE,
          cache_hit_charge: 0,
          max_text_chars: HUB_GREETING_MAX_TEXT,
          response: 'audio/mpeg',
        },
        // Inventaris tool registry satu pintu (aditif; kontrak lama utuh).
        tools: listToolsWithPermission({ surface: 'hub', tenantId: credential.tenant_id }).map(
          ({ id, label, status, readOnly, requiresApproval, scopes, permission }) => ({
            id,
            label,
            status,
            read_only: readOnly,
            requires_approval: requiresApproval,
            scopes,
            // Efek permission efektif dari hub (aditif, tahap 4).
            permission: permission.effect,
          })
        ),
        limits: {
          chat_app_day: HUB_CHAT_LIMITS.appDay,
          chat_tenant_day: HUB_CHAT_LIMITS.tenantDay,
          chat_user_day: HUB_CHAT_LIMITS.userDay,
          research_charge: HUB_RESEARCH_CHARGE,
          research_quota_pool: 'shared',
          selected_records_charge: HUB_SELECTED_RECORDS_CHARGE,
          selected_records_quota_pool: 'shared',
          action_charge: 1,
          action_quota_pool: 'shared',
          document_extract_charge: HUB_DOCUMENT_EXTRACT_CHARGE,
          document_extract_quota_pool: 'shared',
          document_extract_max_image_bytes: HUB_DOCUMENT_MAX_IMAGE_BYTES,
          tts_generate_charge: HUB_TTS_GENERATE_CHARGE,
          tts_cache_hit_charge: 0,
          tts_quota_pool: 'shared',
          tts_max_text_chars: HUB_GREETING_MAX_TEXT,
          tenant_per_minute: HUB_RATE_LIMITS.tenantPerMinute,
          user_per_minute: HUB_RATE_LIMITS.userPerMinute,
          max_concurrent_streams_per_tenant: HUB_RATE_LIMITS.maxConcurrentStreamsPerTenant,
          quota_timezone: config.quotaTimezone,
          quota_reset: '00:00',
        },
        quota: { day: usage.day, ...quotaPayload(usage) },
      });
    } catch (err) {
      sendError(res, err, requestId);
    }
  });

  router.get('/usage', async (req, res) => {
    const requestId = requestIdOf(req);
    try {
      const credential = await authenticate(req);
      const usage = await usageFor(credential, String(req.query.user_id ?? '') || undefined);
      res.json({
        app_id: credential.app_id,
        tenant_id: credential.tenant_id,
        day: usage.day,
        used: {
          app: usage.app_used,
          tenant: usage.tenant_used,
          user: usage.user_used,
        },
        quota: quotaPayload(usage),
        limits: {
          chat_app_day: HUB_CHAT_LIMITS.appDay,
          chat_tenant_day: HUB_CHAT_LIMITS.tenantDay,
          chat_user_day: HUB_CHAT_LIMITS.userDay,
          research_charge: HUB_RESEARCH_CHARGE,
          research_quota_pool: 'shared',
          selected_records_charge: HUB_SELECTED_RECORDS_CHARGE,
          selected_records_quota_pool: 'shared',
          document_extract_charge: HUB_DOCUMENT_EXTRACT_CHARGE,
          document_extract_quota_pool: 'shared',
        },
      });
    } catch (err) {
      sendError(res, err, requestId);
    }
  });

  const isSelectedRecords = (request: HubChatRequest | HubResearchRequest): boolean =>
    'context' in request && request.context?.kind === 'selected_records';

  const prepareChat = async (
    req: express.Request,
    scope: 'chat' | 'chat:stream' | 'research'
  ): Promise<{ prepared: PreparedChat } | { replay: Record<string, unknown> }> => {
    const credential = await authenticate(req, scope);
    const idempotencyKey = String(req.headers['idempotency-key'] ?? '').trim();
    if (!idempotencyKey || idempotencyKey.length > 128) {
      throw new HubError(422, 'VALIDATION_ERROR', 'Header Idempotency-Key wajib ada.');
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBodyOf(req).toString('utf8') || '{}');
    } catch {
      throw new HubError(422, 'VALIDATION_ERROR', 'Body bukan JSON yang valid.');
    }
    const request =
      scope === 'research' ? parseHubResearchRequest(parsed) : parseHubChatRequest(parsed);
    requireTenantMatch(credential, request.app_id, request.tenant_id);
    // Fase 3a: allowed_actions butuh scope actions; tanpa scope itu
    // request ditolak sebelum runner/kuota, bukan diam-diam tanpa aksi.
    const allowedActions: HubActionType[] =
      scope === 'research'
        ? []
        : sanitizeAllowedActions((request as HubChatRequest).allowed_actions);
    if (allowedActions.length > 0) {
      requireHubScope(credential, 'actions');
      // Aksi deterministik: tier dibatasi 1/2, charge tetap 1.
      const chatReq = request as HubChatRequest;
      if (chatReq.route?.tier === 3) chatReq.route = { tier: 2 };
    }
    const skill = scope === 'research' ? findHubResearchSkill() : findHubSkill(request.skill);
    if (!skill || (scope !== 'research' && skill.surface !== 'chat')) {
      throw new HubError(422, 'VALIDATION_ERROR', `Skill ${request.skill} tidak dikenal hub.`);
    }
    const userHash = hashHubUserId(request.app_id, request.tenant_id, request.user.id);
    rateLimiter.check(`${request.app_id}:${request.tenant_id}`, userHash, now());

    const bodyHash = sha256Hex(rawBodyOf(req));
    const existing = await store.getIdempotency(credential.key_id, idempotencyKey);
    if (existing) {
      if (existing.bodyHash !== bodyHash) {
        throw new HubError(
          409,
          'IDEMPOTENCY_CONFLICT',
          'Idempotency-Key sudah dipakai untuk body yang berbeda.'
        );
      }
      if (existing.status === 'completed' && existing.response) {
        return { replay: existing.response as Record<string, unknown> };
      }
      throw new HubError(409, 'IDEMPOTENCY_CONFLICT', 'Request dengan kunci ini sedang diproses.', 5);
    }
    const claim = await store.claimIdempotency(
      credential.key_id,
      idempotencyKey,
      bodyHash,
      now() + IDEMPOTENCY_TTL_MS
    );
    if (claim === 'exists') {
      const raced = await store.getIdempotency(credential.key_id, idempotencyKey);
      if (raced && raced.bodyHash === bodyHash && raced.status === 'completed' && raced.response) {
        return { replay: raced.response as Record<string, unknown> };
      }
      throw new HubError(409, 'IDEMPOTENCY_CONFLICT', 'Request dengan kunci ini sedang diproses.', 5);
    }

    const day = hubQuotaDay(now(), config.quotaTimezone);
    const usage = await store.getUsage({
      day,
      appId: request.app_id,
      tenantId: request.tenant_id,
      userHash,
    });
    const minRemaining =
      scope === 'research'
        ? HUB_RESEARCH_CHARGE
        : isSelectedRecords(request)
          ? HUB_SELECTED_RECORDS_CHARGE
          : 1;
    if (
      usage.app_day_remaining < minRemaining ||
      usage.tenant_day_remaining < minRemaining ||
      (usage.user_day_remaining ?? 0) < minRemaining
    ) {
      await store.releaseIdempotency(credential.key_id, idempotencyKey).catch(() => undefined);
      throw new HubError(
        429,
        'QUOTA_EXCEEDED',
        scope === 'research'
          ? 'Kuota hub hari ini tidak cukup untuk satu riset (butuh 5).'
          : isSelectedRecords(request)
            ? 'Kuota hub hari ini tidak cukup untuk konteks per KK (butuh 3).'
            : 'Kuota chat hub hari ini habis.',
        secondsUntilQuotaReset(now(), config.quotaTimezone)
      );
    }

    return {
      prepared: {
        credential,
        request,
        skill,
        userHash,
        requestId: requestIdOf(req),
        sessionId: request.session_id ?? crypto.randomUUID(),
        idempotencyKey,
        bodyHash,
        day,
        startedAt: now(),
      },
    };
  };

  const finalizeChat = async (
    prepared: PreparedChat,
    result: HubChatResult | HubResearchResult,
    surface: string
  ): Promise<Record<string, unknown>> => {
    const isResearch = surface === 'research';
    const selectedRecords = !isResearch && isSelectedRecords(prepared.request);
    const allowedActions = isResearch
      ? []
      : sanitizeAllowedActions((prepared.request as HubChatRequest).allowed_actions);
    const charge = isResearch
      ? HUB_RESEARCH_CHARGE
      : selectedRecords
        ? Math.max(HUB_SELECTED_RECORDS_CHARGE, chargeForTier((result as HubChatResult).tier))
        : allowedActions.length > 0
          ? 1
          : chargeForTier((result as HubChatResult).tier);
    // Ekstraksi usulan deterministik dari pesan user terakhir.
    const extraction = isResearch
      ? { actions: [] }
      : extractHubProposedActions({
          prompt:
            [...(prepared.request as HubChatRequest).messages]
              .reverse()
              .find((m) => m.role === 'user')?.content ?? '',
          allowedActions,
          nowMs: now(),
        });
    const message = extraction.actions.length
      ? `${result.message}\n\nUsulan agenda siap ditinjau: ${extraction.actions[0].summary}. Setujui di aplikasi untuk menyimpan agenda ini; usulan kedaluwarsa dalam 15 menit.`
      : extraction.clarification
        ? `${result.message}\n\n${extraction.clarification}`
        : result.message;
    const charged = await store.charge({
      day: prepared.day,
      appId: prepared.request.app_id,
      tenantId: prepared.request.tenant_id,
      userHash: prepared.userHash,
      surface,
      charge,
    });
    if (!charged.ok) {
      await store
        .releaseIdempotency(prepared.credential.key_id, prepared.idempotencyKey)
        .catch(() => undefined);
      throw new HubError(
        429,
        'QUOTA_EXCEEDED',
        isResearch
          ? 'Kuota hub hari ini tidak cukup untuk satu riset (butuh 5).'
          : selectedRecords
            ? 'Kuota hub hari ini tidak cukup untuk konteks per KK (butuh 3).'
            : 'Kuota chat hub hari ini habis.',
        secondsUntilQuotaReset(now(), config.quotaTimezone)
      );
    }
    const body: Record<string, unknown> = {
      request_id: prepared.requestId,
      session_id: prepared.sessionId,
      message,
      route: isResearch
        ? { tier: 3, label: 'Riset Web', rerouted: false }
        : {
            tier: (result as HubChatResult).tier,
            label: (result as HubChatResult).tierLabel,
            rerouted: (result as HubChatResult).rerouted,
          },
      skill: prepared.skill.id,
      citations: result.citations,
      proposed_actions: extraction.actions,
      usage: {
        surface,
        ...(selectedRecords ? { context_kind: 'selected_records' } : {}),
        ...(extraction.actions.length ? { proposed_action_count: extraction.actions.length } : {}),
        charged: charge,
        day: prepared.day,
        quota: quotaPayload(charged.usage),
      },
    };
    await store
      .completeIdempotency(prepared.credential.key_id, prepared.idempotencyKey, body)
      .catch(() => undefined);
    logHub({
      request_id: prepared.requestId,
      app_id: prepared.request.app_id,
      tenant_id: prepared.request.tenant_id,
      user_hash: prepared.userHash,
      surface,
      ...(selectedRecords ? { context_kind: 'selected_records' } : {}),
      tier: isResearch ? 3 : (result as HubChatResult).tier,
      ...(isResearch
        ? {
            route_source: (result as HubResearchResult).routeSource,
            citations: result.citations.length,
            relevant_citations: (result as HubResearchResult).relevantCitationCount ?? 0,
          }
        : {}),
      charge,
      latency_ms: Math.max(0, now() - prepared.startedAt),
    });
    return body;
  };

  const runPrepared = async (prepared: PreparedChat, surface: string) => {
    let result: HubChatResult | HubResearchResult;
    try {
      result =
        surface === 'research'
          ? await researchRunner({
              request: prepared.request as HubResearchRequest,
              skill: prepared.skill,
              userHash: prepared.userHash,
            })
          : await runner({
              request: prepared.request as HubChatRequest,
              skill: prepared.skill,
              userHash: prepared.userHash,
            });
    } catch (err) {
      await store
        .releaseIdempotency(prepared.credential.key_id, prepared.idempotencyKey)
        .catch(() => undefined);
      logHub({
        request_id: prepared.requestId,
        app_id: prepared.request.app_id,
        tenant_id: prepared.request.tenant_id,
        user_hash: prepared.userHash,
        surface,
        latency_ms: Math.max(0, now() - prepared.startedAt),
        error: err instanceof HubError ? err.code : 'PROVIDER_UNAVAILABLE',
      });
      throw err;
    }
    return finalizeChat(prepared, result, surface);
  };

  router.post('/chat', async (req, res) => {
    const requestId = requestIdOf(req);
    try {
      const outcome = await prepareChat(req, 'chat');
      if ('replay' in outcome) {
        res.json(outcome.replay);
        return;
      }
      res.json(await runPrepared(outcome.prepared, 'chat'));
    } catch (err) {
      sendError(res, err, requestId);
    }
  });

  const streamHandler =
    (scope: 'chat:stream' | 'research', surface: string) =>
    async (req: express.Request, res: express.Response) => {
    const requestId = requestIdOf(req);
    let releaseStream: (() => void) | null = null;
    try {
      const outcome = await prepareChat(req, scope);
      const tenantKey =
        'replay' in outcome
          ? null
          : `${outcome.prepared.request.app_id}:${outcome.prepared.request.tenant_id}`;
      if (tenantKey && !('replay' in outcome)) {
        try {
          releaseStream = rateLimiter.acquireStream(tenantKey);
        } catch (err) {
          await store
            .releaseIdempotency(
              outcome.prepared.credential.key_id,
              outcome.prepared.idempotencyKey
            )
            .catch(() => undefined);
          throw err;
        }
      }

      res.status(200);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      const send = (event: string, data: unknown) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      if ('replay' in outcome) {
        const body = outcome.replay;
        send('meta', {
          request_id: body.request_id,
          session_id: body.session_id,
          skill: body.skill,
          replay: true,
        });
        send('token', { text: String(body.message ?? '') });
        send('citations', { citations: body.citations ?? [] });
        send('proposed_actions', { proposed_actions: body.proposed_actions ?? [] });
        send('done', body);
        res.end();
        return;
      }

      const { prepared } = outcome;
      send('meta', {
        request_id: prepared.requestId,
        session_id: prepared.sessionId,
        skill: prepared.skill.id,
      });
      const heartbeat = setInterval(() => {
        res.write(': ping\n\n');
      }, 15_000);
      let body: Record<string, unknown>;
      try {
        body = await runPrepared(prepared, surface);
      } finally {
        clearInterval(heartbeat);
      }
      const message = String(body.message ?? '');
      for (let i = 0; i < message.length; i += 80) {
        send('token', { text: message.slice(i, i + 80) });
      }
      send('citations', { citations: body.citations ?? [] });
      send('proposed_actions', { proposed_actions: body.proposed_actions ?? [] });
      send('done', body);
      res.end();
    } catch (err) {
      if (res.headersSent) {
        const hubErr =
          err instanceof HubError
            ? err
            : new HubError(502, 'PROVIDER_UNAVAILABLE', 'Hub sedang tidak tersedia.');
        res.write(
          `event: error\ndata: ${JSON.stringify(hubErrorBody(hubErr, requestId))}\n\n`
        );
        res.end();
      } else {
        sendError(res, err, requestId);
      }
    } finally {
      releaseStream?.();
    }
    };
  router.post('/chat/stream', streamHandler('chat:stream', 'chat:stream'));
  // Fase 1b: riset selalu SSE (heartbeat menjaga koneksi selama
  // riset 10-30 detik); event sama seperti chat stream.
  router.post('/research', streamHandler('research', 'research'));


  // Fase 3b: ekstraksi foto nota -> satu usulan record_cash_tx.
  // Gambar tidak ditulis ke storage/log. Respons idempotency yang
  // tersimpan hanya hasil ekstraksi/usulan (tanpa file/base64) agar
  // replay tidak membaca ulang nota atau memotong kuota lagi.
  router.post('/documents/extract', ...parseDocumentBody, async (req, res) => {
    const requestId = requestIdOf(req);
    const startedAt = now();
    let credential: HubCredential | null = null;
    let idempotencyKey = '';
    let claimed = false;
    try {
      credential = await authenticate(req, 'documents');
      idempotencyKey = String(req.headers['idempotency-key'] ?? '').trim();
      if (!idempotencyKey || idempotencyKey.length > 128) {
        throw new HubError(422, 'VALIDATION_ERROR', 'Header Idempotency-Key wajib ada.');
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBodyOf(req).toString('utf8') || '{}');
      } catch {
        throw new HubError(422, 'VALIDATION_ERROR', 'Body bukan JSON yang valid.');
      }
      const request = parseHubDocumentExtractRequest(parsed);
      requireTenantMatch(credential, request.app_id, request.tenant_id);
      const image = validateHubReceiptImage(request);
      const userHash = hashHubUserId(request.app_id, request.tenant_id, request.user.id);
      rateLimiter.check(`${request.app_id}:${request.tenant_id}`, userHash, now());

      const bodyHash = sha256Hex(rawBodyOf(req));
      const existing = await store.getIdempotency(credential.key_id, idempotencyKey);
      if (existing) {
        if (existing.bodyHash !== bodyHash) {
          throw new HubError(
            409,
            'IDEMPOTENCY_CONFLICT',
            'Idempotency-Key sudah dipakai untuk body yang berbeda.'
          );
        }
        if (existing.status === 'completed' && existing.response) {
          res.json(existing.response);
          return;
        }
        throw new HubError(409, 'IDEMPOTENCY_CONFLICT', 'Request dengan kunci ini sedang diproses.', 5);
      }
      const claim = await store.claimIdempotency(
        credential.key_id,
        idempotencyKey,
        bodyHash,
        now() + IDEMPOTENCY_TTL_MS
      );
      if (claim === 'exists') {
        const raced = await store.getIdempotency(credential.key_id, idempotencyKey);
        if (raced && raced.bodyHash === bodyHash && raced.status === 'completed' && raced.response) {
          res.json(raced.response);
          return;
        }
        throw new HubError(409, 'IDEMPOTENCY_CONFLICT', 'Request dengan kunci ini sedang diproses.', 5);
      }
      claimed = true;

      const day = hubQuotaDay(now(), config.quotaTimezone);
      const usage = await store.getUsage({
        day,
        appId: request.app_id,
        tenantId: request.tenant_id,
        userHash,
      });
      if (
        usage.app_day_remaining < HUB_DOCUMENT_EXTRACT_CHARGE ||
        usage.tenant_day_remaining < HUB_DOCUMENT_EXTRACT_CHARGE ||
        (usage.user_day_remaining ?? 0) < HUB_DOCUMENT_EXTRACT_CHARGE
      ) {
        throw new HubError(
          429,
          'QUOTA_EXCEEDED',
          'Kuota hub hari ini tidak cukup untuk ekstraksi foto nota (butuh 3).',
          secondsUntilQuotaReset(now(), config.quotaTimezone)
        );
      }

      const rawExtraction = await documentRunner({ request, image, userHash });
      const extraction = normalizeHubReceiptExtraction(rawExtraction, now());
      const action = buildHubRecordCashAction(extraction, now());
      const charged = await store.charge({
        day,
        appId: request.app_id,
        tenantId: request.tenant_id,
        userHash,
        surface: 'documents',
        charge: HUB_DOCUMENT_EXTRACT_CHARGE,
      });
      if (!charged.ok) {
        throw new HubError(
          429,
          'QUOTA_EXCEEDED',
          'Kuota hub hari ini tidak cukup untuk ekstraksi foto nota (butuh 3).',
          secondsUntilQuotaReset(now(), config.quotaTimezone)
        );
      }
      const body: Record<string, unknown> = {
        request_id: requestId,
        session_id: request.session_id ?? crypto.randomUUID(),
        message:
          'Foto nota terbaca. Periksa usulan pencatatan kasnya, koreksi bila perlu, lalu setujui di aplikasi untuk menyimpan; usulan kedaluwarsa dalam 15 menit.',
        route: { tier: 2, label: 'Ekstraksi Nota', rerouted: false },
        skill: 'dokumen-nota',
        extraction,
        citations: [],
        proposed_actions: [action],
        usage: {
          surface: 'documents',
          proposed_action_count: 1,
          charged: HUB_DOCUMENT_EXTRACT_CHARGE,
          day,
          quota: quotaPayload(charged.usage),
        },
      };
      await store
        .completeIdempotency(credential.key_id, idempotencyKey, body)
        .catch(() => undefined);
      claimed = false;
      logHub({
        request_id: requestId,
        app_id: request.app_id,
        tenant_id: request.tenant_id,
        user_hash: userHash,
        surface: 'documents',
        charge: HUB_DOCUMENT_EXTRACT_CHARGE,
        latency_ms: Math.max(0, now() - startedAt),
      });
      res.json(body);
    } catch (err) {
      if (claimed && credential && idempotencyKey) {
        await store
          .releaseIdempotency(credential.key_id, idempotencyKey)
          .catch(() => undefined);
      }
      logHub({
        request_id: requestId,
        surface: 'documents',
        latency_ms: Math.max(0, now() - startedAt),
        error: err instanceof HubError ? err.code : 'PROVIDER_UNAVAILABLE',
      });
      sendError(res, err, requestId);
    }
  });

  const reserved = (scope: HubScope) => async (req: express.Request, res: express.Response) => {
    const requestId = requestIdOf(req);
    try {
      await authenticate(req, scope);
      throw new HubError(501, 'FEATURE_NOT_ENABLED', 'Permukaan hub ini belum diaktifkan pada fase ini.');
    } catch (err) {
      sendError(res, err, requestId);
    }
  };
  router.post('/images/generate', reserved('image'));
  // Fase 4: sapaan suara hub. Respons audio biner MP3 (efisien, tanpa
  // base64); teks sapaan yang persis dibacakan ada di header
  // X-Nawak-Greeting-Text (URI-encoded) untuk subtitle klien. Cache
  // hit charge 0, generate baru charge 1, gagal tanpa charge dan
  // klien memakai sapaan statis. Audio/nama tidak disimpan sebagai
  // respons idempotency; replay alami lewat cache teks+suara.
  router.post('/tts', async (req, res) => {
    const requestId = requestIdOf(req);
    const startedAt = now();
    try {
      const credential = await authenticate(req, 'tts');
      const idempotencyKey = String(req.headers['idempotency-key'] ?? '').trim();
      if (!idempotencyKey || idempotencyKey.length > 128) {
        throw new HubError(422, 'VALIDATION_ERROR', 'Header Idempotency-Key wajib ada.');
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBodyOf(req).toString('utf8') || '{}');
      } catch {
        throw new HubError(422, 'VALIDATION_ERROR', 'Body bukan JSON yang valid.');
      }
      const request = parseHubTtsRequest(parsed);
      requireTenantMatch(credential, request.app_id, request.tenant_id);
      const userHash = hashHubUserId(request.app_id, request.tenant_id, request.user.id);
      rateLimiter.check(`${request.app_id}:${request.tenant_id}`, userHash, now());
      const greeting = buildHubGreetingText(request, now(), config.quotaTimezone);
      const day = hubQuotaDay(now(), config.quotaTimezone);

      let result: HubTtsResult | null = await ttsPeek({
        request,
        text: greeting.text,
        style: greeting.style,
      });
      let charged = 0;
      let quota: HubUsageSnapshot | null = null;
      if (!result) {
        const usage = await store.getUsage({
          day,
          appId: request.app_id,
          tenantId: request.tenant_id,
          userHash,
        });
        if (
          usage.app_day_remaining < HUB_TTS_GENERATE_CHARGE ||
          usage.tenant_day_remaining < HUB_TTS_GENERATE_CHARGE ||
          (usage.user_day_remaining ?? 0) < HUB_TTS_GENERATE_CHARGE
        ) {
          throw new HubError(
            429,
            'QUOTA_EXCEEDED',
            'Kuota hub hari ini tidak cukup untuk sapaan suara baru (butuh 1); pakai sapaan statis.',
            secondsUntilQuotaReset(now(), config.quotaTimezone)
          );
        }
        result = await ttsRunner({
          request,
          text: greeting.text,
          style: greeting.style,
          userHash,
        });
        if (result.cache === 'generated') {
          const chargeResult = await store.charge({
            day,
            appId: request.app_id,
            tenantId: request.tenant_id,
            userHash,
            surface: 'tts',
            charge: HUB_TTS_GENERATE_CHARGE,
          });
          if (!chargeResult.ok) {
            throw new HubError(
              429,
              'QUOTA_EXCEEDED',
              'Kuota hub hari ini tidak cukup untuk sapaan suara baru (butuh 1); pakai sapaan statis.',
              secondsUntilQuotaReset(now(), config.quotaTimezone)
            );
          }
          charged = HUB_TTS_GENERATE_CHARGE;
          quota = chargeResult.usage;
        }
      }
      if (!quota) {
        quota = await store.getUsage({
          day,
          appId: request.app_id,
          tenantId: request.tenant_id,
          userHash,
        });
      }
      logHub({
        request_id: requestId,
        app_id: request.app_id,
        tenant_id: request.tenant_id,
        user_hash: userHash,
        surface: 'tts',
        voice: result.voice,
        cache: result.cache,
        charge: charged,
        latency_ms: Math.max(0, now() - startedAt),
      });
      res.status(200);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(result.audio.length));
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.setHeader('X-Request-Id', requestId);
      res.setHeader('X-Nawak-Voice', result.voice);
      res.setHeader('X-Nawak-Style', result.style);
      res.setHeader('X-Nawak-Period', greeting.period);
      res.setHeader('X-Nawak-Cache', result.cache);
      res.setHeader('X-Nawak-Charged', String(charged));
      res.setHeader('X-Nawak-Text-Hash', result.textHash);
      res.setHeader('X-Nawak-Greeting-Text', encodeURIComponent(result.spokenText));
      res.setHeader('X-Nawak-Quota-App-Remaining', String(quota.app_day_remaining));
      res.setHeader('X-Nawak-Quota-Tenant-Remaining', String(quota.tenant_day_remaining));
      res.setHeader('X-Nawak-Quota-User-Remaining', String(quota.user_day_remaining ?? ''));
      res.end(result.audio);
    } catch (err) {
      logHub({
        request_id: requestId,
        surface: 'tts',
        latency_ms: Math.max(0, now() - startedAt),
        error: err instanceof HubError ? err.code : 'PROVIDER_UNAVAILABLE',
      });
      sendError(res, err, requestId);
    }
  });
  router.post('/documents/generate', reserved('documents'));
  router.post('/agent/tasks', reserved('agent'));
  router.get('/agent/tasks/:id', reserved('agent'));

  router.use((req, res) => {
    sendError(
      res,
      new HubError(422, 'VALIDATION_ERROR', 'Endpoint hub tidak dikenal.'),
      requestIdOf(req)
    );
  });

  return router;
}
