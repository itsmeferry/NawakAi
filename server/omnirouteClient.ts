import { GoogleGenAI } from '@google/genai';
import { OMNIROUTE_MAX_TIMEOUT_MS, serverConfig } from './config.ts';
import { dataStore } from './store.ts';

export interface OmniChatTurn {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface OmniChatResult {
  text: string;
  routeSource: 'omniroute' | 'gemini-fallback' | 'openai-fallback' | 'local-safe';
  model: string;
  latencyMs: number;
}

export type LlmProvider = 'omniroute' | 'gemini-fallback' | 'openai-fallback';

export interface LlmDiagnosticSnapshot {
  lastLlmErrorCode: string | null;
  lastLlmErrorProvider: LlmProvider | null;
  lastLlmErrorModel: string | null;
  lastLlmErrorSummary: string | null;
  lastLlmErrorAt: string | null;
  lastOmniRouteErrorCode: string | null;
  lastGeminiErrorCode: string | null;
  lastOpenAiErrorCode: string | null;
  lastSuccessProvider: LlmProvider | null;
  lastSuccessModel: string | null;
  lastSuccessAt: string | null;
}

const llmDiagnostics: LlmDiagnosticSnapshot = {
  lastLlmErrorCode: null,
  lastLlmErrorProvider: null,
  lastLlmErrorModel: null,
  lastLlmErrorSummary: null,
  lastLlmErrorAt: null,
  lastOmniRouteErrorCode: null,
  lastGeminiErrorCode: null,
  lastOpenAiErrorCode: null,
  lastSuccessProvider: null,
  lastSuccessModel: null,
  lastSuccessAt: null,
};

export function getLlmDiagnostics(): LlmDiagnosticSnapshot {
  return { ...llmDiagnostics };
}

export function resetLlmDiagnostics(): void {
  llmDiagnostics.lastLlmErrorCode = null;
  llmDiagnostics.lastLlmErrorProvider = null;
  llmDiagnostics.lastLlmErrorModel = null;
  llmDiagnostics.lastLlmErrorSummary = null;
  llmDiagnostics.lastLlmErrorAt = null;
  llmDiagnostics.lastOmniRouteErrorCode = null;
  llmDiagnostics.lastGeminiErrorCode = null;
  llmDiagnostics.lastOpenAiErrorCode = null;
  llmDiagnostics.lastSuccessProvider = null;
  llmDiagnostics.lastSuccessModel = null;
  llmDiagnostics.lastSuccessAt = null;
}

export function sanitizeLogError(err: unknown): string {
  const raw =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === 'string'
        ? err
        : 'UNKNOWN_ERROR';
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/ghp_[A-Za-z0-9_-]{16,}/g, '[REDACTED_TOKEN]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(x-goog-api-key\s*[:=]\s*)[^\s,;]+/gi, '$1[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

export function extractHttpStatus(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
  if (typeof anyErr.status === 'number' && anyErr.status >= 100 && anyErr.status < 600) {
    return anyErr.status;
  }
  if (typeof anyErr.code === 'number' && anyErr.code >= 100 && anyErr.code < 600) {
    return anyErr.code;
  }
  const msg = typeof anyErr.message === 'string' ? anyErr.message : '';
  const match = msg.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

export function classifyLlmErrorCode(status: number | null, err: unknown): string {
  const summary = sanitizeLogError(err);
  if (
    (err instanceof Error && err.name === 'AbortError') ||
    /\b(AbortError|TIMEOUT|timed out|aborted|ETIMEDOUT)\b/i.test(summary)
  ) {
    return 'TIMEOUT';
  }
  if (typeof status === 'number') {
    return `HTTP_${status}`;
  }
  if (/(ECONNREFUSED|ENOTFOUND|EAI_AGAIN|fetch failed|network|socket)/i.test(summary)) {
    return 'NETWORK_ERROR';
  }
  if (/(EMPTY_RESPONSE|non-JSON|INVALID_JSON)/i.test(summary)) {
    return 'INVALID_RESPONSE';
  }
  return 'REQUEST_FAILED';
}

export function recordLlmDiagnosticError(
  provider: LlmProvider,
  model: string | null,
  status: number | null,
  err: unknown
): string {
  const code = classifyLlmErrorCode(status, err);
  const summary = sanitizeLogError(err);
  const now = new Date().toISOString();
  llmDiagnostics.lastLlmErrorCode = code;
  llmDiagnostics.lastLlmErrorProvider = provider;
  llmDiagnostics.lastLlmErrorModel = model;
  llmDiagnostics.lastLlmErrorSummary = summary;
  llmDiagnostics.lastLlmErrorAt = now;
  if (provider === 'omniroute') {
    llmDiagnostics.lastOmniRouteErrorCode = code;
  } else if (provider === 'gemini-fallback') {
    llmDiagnostics.lastGeminiErrorCode = code;
  } else {
    llmDiagnostics.lastOpenAiErrorCode = code;
  }
  return code;
}

export function recordLlmDiagnosticSuccess(provider: LlmProvider, model: string): void {
  llmDiagnostics.lastSuccessProvider = provider;
  llmDiagnostics.lastSuccessModel = model;
  llmDiagnostics.lastSuccessAt = new Date().toISOString();
}

export async function callGeminiTextWithFallback(params: {
  apiKey: string;
  prompt: string;
  systemInstruction?: string;
  history?: OmniChatTurn[];
  temperature?: number;
  responseMimeType?: string;
  signal?: AbortSignal;
  perModelTimeoutMs?: number;
}): Promise<{ text: string; model: string }> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const safeHistory = (params.history ?? []).filter((t) => t.content.trim().length > 0).slice(-14);
  let lastAssistantIdx = -1;
  for (let i = safeHistory.length - 1; i >= 0; i -= 1) {
    if (safeHistory[i].role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }
  const contents = [
    ...safeHistory.map((turn, idx) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content.slice(0, idx === lastAssistantIdx ? 24000 : 8000) }],
    })),
    { role: 'user', parts: [{ text: params.prompt.slice(0, 36000) }] },
  ];

  const perModelTimeoutMs = Math.max(1500, Math.min(20000, params.perModelTimeoutMs ?? 12000));
  let primaryError: unknown = null;
  let primaryErrorCode: string | null = null;

  const recordPrimaryGeminiError = (
    model: string,
    status: number | null,
    errForDiag: unknown,
    code: string
  ) => {
    if (!primaryErrorCode || (primaryErrorCode === 'HTTP_404' && code !== 'HTTP_404')) {
      primaryError = errForDiag;
      primaryErrorCode = code;
      recordLlmDiagnosticError('gemini-fallback', model, status, errForDiag);
    }
  };

  for (const model of serverConfig.geminiFallbackModels) {
    if (params.signal?.aborted) {
      throw primaryError instanceof Error
        ? primaryError
        : new DOMException('Aborted', 'AbortError');
    }

    const modelCtrl = new AbortController();
    const modelTimer = setTimeout(() => modelCtrl.abort(), perModelTimeoutMs);
    const onOuterAbort = () => modelCtrl.abort();
    params.signal?.addEventListener('abort', onOuterAbort, { once: true });

    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          ...(params.systemInstruction ? { systemInstruction: params.systemInstruction } : {}),
          ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
          ...(typeof params.temperature === 'number' ? { temperature: params.temperature } : {}),
          abortSignal: modelCtrl.signal,
        },
      });
      const text = (response.text ?? '').trim();
      if (text) {
        recordLlmDiagnosticSuccess('gemini-fallback', model);
        return { text, model };
      }
      console.warn('[gemini] empty text response model=%s', model);
      recordPrimaryGeminiError(model, null, new Error('EMPTY_RESPONSE'), 'INVALID_RESPONSE');
    } catch (genErr) {
      const status = extractHttpStatus(genErr);
      const isOuterAborted = Boolean(params.signal?.aborted);
      const isModelTimeout = !isOuterAborted && modelCtrl.signal.aborted;
      const errForDiag = isModelTimeout ? new Error(`TIMEOUT after ${perModelTimeoutMs}ms`) : genErr;
      const code = classifyLlmErrorCode(status, errForDiag);

      recordPrimaryGeminiError(model, status, errForDiag, code);

      console.warn(
        '[gemini] generateContent failed model=%s code=%s status=%s timeoutMs=%d reason=%s',
        model,
        code,
        status ?? '-',
        perModelTimeoutMs,
        sanitizeLogError(errForDiag)
      );

      if (isOuterAborted) {
        throw primaryError instanceof Error ? primaryError : genErr;
      }
      // Abort remaining models on auth/permission error (401/403), continue on 404/429/5xx/timeout
      if (status === 401 || status === 403) {
        throw primaryError instanceof Error ? primaryError : genErr;
      }
    } finally {
      clearTimeout(modelTimer);
      params.signal?.removeEventListener('abort', onOuterAbort);
    }
  }

  throw primaryError instanceof Error ? primaryError : new Error('All Gemini fallback models failed');
}

export interface LlmAttemptResult {
  ok: boolean;
  text?: string;
  model?: string;
  errorCode?: string;
  errorSummary?: string;
}

export type OmniRouteAttemptResult = LlmAttemptResult;

export async function callOmniRouteChatCompletion(params: {
  messages: OmniChatTurn[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<LlmAttemptResult> {
  if (!serverConfig.omniRouteBaseUrl || !serverConfig.omniRouteApiKey) {
    console.warn('[omniroute] skipped request: OMNIROUTE_API_KEY not configured');
    return {
      ok: false,
      errorCode: 'NOT_CONFIGURED',
      errorSummary: 'omniroute:NOT_CONFIGURED',
    };
  }

  const effectiveTimeoutMs = Math.min(
    OMNIROUTE_MAX_TIMEOUT_MS,
    Math.max(1500, params.timeoutMs ?? serverConfig.omniRouteTimeoutMs)
  );

  let primaryErrorCode: string | null = null;
  let primaryErrorSummary: string | null = null;
  const recordPrimaryOmniError = (
    model: string,
    status: number | null,
    errOrReason: unknown,
    code: string
  ) => {
    if (!primaryErrorCode || (primaryErrorCode === 'HTTP_404' && code !== 'HTTP_404')) {
      primaryErrorCode = code;
      primaryErrorSummary = `omniroute:${code}`;
      recordLlmDiagnosticError('omniroute', model, status, errOrReason);
    }
  };

  for (const model of serverConfig.omniRouteFallbackModels) {
    if (params.signal?.aborted) {
      return { ok: false, errorCode: 'TIMEOUT', errorSummary: 'omniroute:TIMEOUT' };
    }

    let stopModelLoop = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), effectiveTimeoutMs);
    const onOuterAbort = () => controller.abort();
    params.signal?.addEventListener('abort', onOuterAbort, { once: true });

    try {
      const res = await fetch(`${serverConfig.omniRouteBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
          'X-Nawak-Agent': serverConfig.omniRouteAgentId,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: params.temperature,
          messages: params.messages,
        }),
      });

      if (res.ok) {
        let data: {
          model?: string;
          choices?: Array<{ message?: { content?: string }; text?: string }>;
        } | null = null;
        try {
          data = (await res.json()) as {
            model?: string;
            choices?: Array<{ message?: { content?: string }; text?: string }>;
          };
        } catch (jsonErr) {
          const code = classifyLlmErrorCode(res.status, jsonErr);
          recordPrimaryOmniError(model, res.status, jsonErr, code);
          console.warn(
            '[omniroute] invalid JSON response model=%s status=%d reason=%s',
            model,
            res.status,
            sanitizeLogError(jsonErr)
          );
          continue;
        }

        const usedModel = data?.model || model;
        const text = (data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '').trim();
        if (text) {
          recordLlmDiagnosticSuccess('omniroute', usedModel);
          return { ok: true, text, model: usedModel };
        }

        const code = classifyLlmErrorCode(res.status, 'EMPTY_RESPONSE');
        recordPrimaryOmniError(model, res.status, 'EMPTY_RESPONSE', code);
        console.warn('[omniroute] empty completion model=%s status=%d', model, res.status);
      } else {
        const errSnippet = await res.text().catch((readErr) => {
          console.warn(
            '[omniroute] failed reading error body model=%s status=%d reason=%s',
            model,
            res.status,
            sanitizeLogError(readErr)
          );
          return '';
        });
        const reason = sanitizeLogError(errSnippet || res.statusText || `HTTP_${res.status}`);
        const code = classifyLlmErrorCode(res.status, reason);
        recordPrimaryOmniError(model, res.status, reason, code);
        console.warn(
          '[omniroute] http failure model=%s status=%d code=%s reason=%s',
          model,
          res.status,
          code,
          reason
        );
        if (res.status === 401 || res.status === 403) {
          stopModelLoop = true;
        }
      }
    } catch (err) {
      const status = extractHttpStatus(err);
      const isTimeout = controller.signal.aborted && !params.signal?.aborted;
      const errForDiag = isTimeout ? new Error(`TIMEOUT after ${effectiveTimeoutMs}ms`) : err;
      const code = classifyLlmErrorCode(status, errForDiag);
      recordPrimaryOmniError(model, status, errForDiag, code);
      console.warn(
        '[omniroute] request error model=%s code=%s status=%s timeoutMs=%d reason=%s',
        model,
        code,
        status ?? '-',
        effectiveTimeoutMs,
        sanitizeLogError(errForDiag)
      );
      // Timeout or connection failure hits the same Railway host — stop retrying same host
      stopModelLoop = true;
    } finally {
      clearTimeout(timer);
      params.signal?.removeEventListener('abort', onOuterAbort);
    }

    if (stopModelLoop) {
      break;
    }
  }

  return {
    ok: false,
    errorCode: primaryErrorCode ?? 'REQUEST_FAILED',
    errorSummary: primaryErrorSummary ?? 'omniroute:REQUEST_FAILED',
  };
}

export async function callOpenAiChatCompletion(params: {
  messages: OmniChatTurn[];
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  responseFormatJson?: boolean;
}): Promise<LlmAttemptResult> {
  const apiKey = serverConfig.openaiApiKey;
  if (!apiKey) {
    console.warn('[openai] skipped fallback: OPENAI_API_KEY not configured');
    return {
      ok: false,
      errorCode: 'NOT_CONFIGURED',
      errorSummary: 'openai:NOT_CONFIGURED',
    };
  }

  const effectiveTimeoutMs = Math.max(2000, Math.min(12000, params.timeoutMs ?? 8000));
  let primaryErrorCode: string | null = null;
  let primaryErrorSummary: string | null = null;
  const recordPrimaryOpenAiError = (
    model: string,
    status: number | null,
    errOrReason: unknown,
    code: string
  ) => {
    if (!primaryErrorCode || (primaryErrorCode === 'HTTP_404' && code !== 'HTTP_404')) {
      primaryErrorCode = code;
      primaryErrorSummary = `openai:${code}`;
      recordLlmDiagnosticError('openai-fallback', model, status, errOrReason);
    }
  };

  for (const model of serverConfig.openaiFallbackModels) {
    if (params.signal?.aborted) {
      return { ok: false, errorCode: 'TIMEOUT', errorSummary: 'openai:TIMEOUT' };
    }

    let stopModelLoop = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), effectiveTimeoutMs);
    const onOuterAbort = () => controller.abort();
    params.signal?.addEventListener('abort', onOuterAbort, { once: true });

    try {
      const res = await fetch(`${serverConfig.openaiBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: params.temperature,
          messages: params.messages,
          ...(params.responseFormatJson ? { response_format: { type: 'json_object' } } : {}),
        }),
      });

      if (res.ok) {
        let data: {
          model?: string;
          choices?: Array<{ message?: { content?: string }; text?: string }>;
        } | null = null;
        try {
          data = (await res.json()) as {
            model?: string;
            choices?: Array<{ message?: { content?: string }; text?: string }>;
          };
        } catch (jsonErr) {
          const code = classifyLlmErrorCode(res.status, jsonErr);
          recordPrimaryOpenAiError(model, res.status, jsonErr, code);
          console.warn(
            '[openai] invalid JSON response model=%s status=%d reason=%s',
            model,
            res.status,
            sanitizeLogError(jsonErr)
          );
          continue;
        }

        const usedModel = data?.model || model;
        const text = (data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '').trim();
        if (text) {
          recordLlmDiagnosticSuccess('openai-fallback', usedModel);
          return { ok: true, text, model: usedModel };
        }

        const code = classifyLlmErrorCode(res.status, 'EMPTY_RESPONSE');
        recordPrimaryOpenAiError(model, res.status, 'EMPTY_RESPONSE', code);
        console.warn('[openai] empty completion model=%s status=%d', model, res.status);
      } else {
        const errSnippet = await res.text().catch((readErr) => {
          console.warn(
            '[openai] failed reading error body model=%s status=%d reason=%s',
            model,
            res.status,
            sanitizeLogError(readErr)
          );
          return '';
        });
        const reason = sanitizeLogError(errSnippet || res.statusText || `HTTP_${res.status}`);
        const code = classifyLlmErrorCode(res.status, reason);
        recordPrimaryOpenAiError(model, res.status, reason, code);
        console.warn(
          '[openai] http failure model=%s status=%d code=%s reason=%s',
          model,
          res.status,
          code,
          reason
        );
        if (res.status === 401 || res.status === 403) {
          stopModelLoop = true;
        }
      }
    } catch (err) {
      const status = extractHttpStatus(err);
      const isTimeout = controller.signal.aborted && !params.signal?.aborted;
      const errForDiag = isTimeout ? new Error(`TIMEOUT after ${effectiveTimeoutMs}ms`) : err;
      const code = classifyLlmErrorCode(status, errForDiag);
      recordPrimaryOpenAiError(model, status, errForDiag, code);
      console.warn(
        '[openai] request error model=%s code=%s status=%s timeoutMs=%d reason=%s',
        model,
        code,
        status ?? '-',
        effectiveTimeoutMs,
        sanitizeLogError(errForDiag)
      );
      stopModelLoop = true;
    } finally {
      clearTimeout(timer);
      params.signal?.removeEventListener('abort', onOuterAbort);
    }

    if (stopModelLoop) {
      break;
    }
  }

  return {
    ok: false,
    errorCode: primaryErrorCode ?? 'REQUEST_FAILED',
    errorSummary: primaryErrorSummary ?? 'openai:REQUEST_FAILED',
  };
}

export async function generateChatCompletion(params: {
  userId?: string;
  jobId?: string;
  prompt: string;
  systemInstruction?: string;
  history?: OmniChatTurn[];
  comboTier?: string;
  templateSlug?: string | null;
}): Promise<OmniChatResult> {
  const start = Date.now();
  const comboTier = params.comboTier || 'combo-fast';
  const temperature =
    comboTier === 'combo-builder' ? 0.35 : comboTier === 'combo-structured' ? 0.45 : 0.68;

  const messages: OmniChatTurn[] = [];
  if (params.systemInstruction?.trim()) {
    messages.push({ role: 'system', content: params.systemInstruction.trim() });
  }
  const safeHistory = (params.history ?? []).filter((h) => h.content.trim()).slice(-14);
  let lastAssistantIdx = -1;
  for (let i = safeHistory.length - 1; i >= 0; i -= 1) {
    if (safeHistory[i].role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }
  safeHistory.forEach((h, idx) => {
    messages.push({
      role: h.role,
      content: h.content.slice(0, idx === lastAssistantIdx ? 24000 : 8000),
    });
  });
  messages.push({ role: 'user', content: params.prompt.slice(0, 36000) });

  // 1. Primary Execution Plane: OmniRoute Railway (nawak-auto -> groq/openai/gpt-oss-120b, <= 5s)
  const omniOut = await callOmniRouteChatCompletion({
    messages,
    temperature,
    timeoutMs: serverConfig.omniRouteTimeoutMs,
  });
  if (omniOut.ok && omniOut.text) {
    const latencyMs = Date.now() - start;
    await dataStore.addAuditLog({
      user_id: params.userId ?? null,
      job_id: params.jobId ?? null,
      operation: 'chat.completion',
      route_source: 'omniroute',
      model_name: omniOut.model || serverConfig.omniRouteModel,
      latency_ms: latencyMs,
      status: 'ok',
      error_code: null,
      template_slug: params.templateSlug ?? null,
    });
    return {
      text: omniOut.text,
      routeSource: 'omniroute',
      model: omniOut.model || serverConfig.omniRouteModel,
      latencyMs,
    };
  }
  console.warn(
    '[llm-router] OmniRoute chat gagal (code=%s), lanjut ke fallback Gemini API',
    omniOut.errorCode || 'FAILED'
  );

  // 2. Secondary Fallback: Server-Side Gemini API (GEMINI_MODEL, default gemini-3.5-flash-lite)
  const geminiKey = serverConfig.geminiApiKey;
  if (geminiKey) {
    // Jawaban terstruktur/panjang (Berpikir, Belajar, Kanvas, Studio)
    // butuh waktu generate lebih lama; budget 12-15 dtk lama membuat
    // Gemini timeout di tengah jawaban panjang lalu jatuh ke local-safe.
    const geminiBudgetMs = comboTier === 'combo-fast' ? 15000 : 32000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), geminiBudgetMs);
    try {
      const geminiResult = await callGeminiTextWithFallback({
        apiKey: geminiKey,
        prompt: params.prompt,
        systemInstruction: params.systemInstruction,
        history: params.history,
        temperature,
        signal: controller.signal,
        perModelTimeoutMs: comboTier === 'combo-fast' ? 12000 : 28000,
      });
      const latencyMs = Date.now() - start;
      await dataStore.addAuditLog({
        user_id: params.userId ?? null,
        job_id: params.jobId ?? null,
        operation: 'chat.completion',
        route_source: 'gemini-fallback',
        model_name: geminiResult.model,
        latency_ms: latencyMs,
        status: 'fallback',
        error_code: null,
        template_slug: params.templateSlug ?? null,
      });
      return {
        text: geminiResult.text,
        routeSource: 'gemini-fallback',
        model: geminiResult.model,
        latencyMs,
      };
    } catch (err) {
      const status = extractHttpStatus(err);
      const code = classifyLlmErrorCode(status, err);
      const reason = sanitizeLogError(err);
      console.warn(
        '[llm-router] Gemini fallback gagal (code=%s status=%s reason=%s), lanjut ke fallback OpenAI API',
        code,
        status ?? '-',
        reason
      );
      await dataStore.addAuditLog({
        user_id: params.userId ?? null,
        job_id: params.jobId ?? null,
        operation: 'chat.completion',
        route_source: 'gemini-fallback',
        model_name: serverConfig.geminiFallbackModel,
        latency_ms: Date.now() - start,
        status: 'error',
        error_code: code,
        template_slug: params.templateSlug ?? null,
      });
    } finally {
      clearTimeout(timer);
    }
  } else {
    console.warn('[llm-router] Gemini fallback dilewati (NOT_CONFIGURED), lanjut ke fallback OpenAI API');
  }

  // 3. Tertiary Fallback: Official OpenAI API (OPENAI_API_KEY -> OPENAI_MODEL, default gpt-4o-mini)
  const openAiOut = await callOpenAiChatCompletion({
    messages,
    temperature,
    timeoutMs: 8000,
  });
  if (openAiOut.ok && openAiOut.text) {
    const latencyMs = Date.now() - start;
    await dataStore.addAuditLog({
      user_id: params.userId ?? null,
      job_id: params.jobId ?? null,
      operation: 'chat.completion',
      route_source: 'openai-fallback',
      model_name: openAiOut.model || serverConfig.openaiFallbackModel,
      latency_ms: latencyMs,
      status: 'fallback',
      error_code: null,
      template_slug: params.templateSlug ?? null,
    });
    return {
      text: openAiOut.text,
      routeSource: 'openai-fallback',
      model: openAiOut.model || serverConfig.openaiFallbackModel,
      latencyMs,
    };
  }
  console.warn(
    '[llm-router] OpenAI fallback gagal (code=%s), kembali ke local-safe',
    openAiOut.errorCode || 'FAILED'
  );
  if (serverConfig.openaiApiKey) {
    await dataStore.addAuditLog({
      user_id: params.userId ?? null,
      job_id: params.jobId ?? null,
      operation: 'chat.completion',
      route_source: 'openai-fallback',
      model_name: serverConfig.openaiFallbackModel,
      latency_ms: Date.now() - start,
      status: 'error',
      error_code: openAiOut.errorCode || 'FAILED',
      template_slug: params.templateSlug ?? null,
    });
  }

  // 4. Honest service-unavailable status (no fake template answer boilerplate)
  const latencyMs = Date.now() - start;
  return {
    text: 'Maaf, koneksi ke server AI NawakAi belum dapat dijangkau saat ini. Periksa koneksi internet Anda lalu tekan "Coba lagi".',
    routeSource: 'local-safe',
    model: 'offline-safe',
    latencyMs,
  };
}
