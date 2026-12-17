import { GoogleGenAI } from '@google/genai';
import { serverConfig } from './config.ts';
import { dataStore } from './store.ts';

export interface OmniChatTurn {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface OmniChatResult {
  text: string;
  routeSource: 'omniroute' | 'gemini-fallback' | 'local-safe';
  model: string;
  latencyMs: number;
}

const OMNIROUTE_TIMEOUT_MS = 4500;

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
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

export function extractHttpStatus(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
  if (typeof anyErr.status === 'number') return anyErr.status;
  if (typeof anyErr.code === 'number') return anyErr.code;
  const msg = typeof anyErr.message === 'string' ? anyErr.message : '';
  const match = msg.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

export async function callGeminiTextWithFallback(params: {
  apiKey: string;
  prompt: string;
  systemInstruction?: string;
  history?: OmniChatTurn[];
  temperature?: number;
  responseMimeType?: string;
  signal?: AbortSignal;
}): Promise<{ text: string; model: string }> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const safeHistory = (params.history ?? []).filter((t) => t.content.trim().length > 0).slice(-8);
  const contents = [
    ...safeHistory.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content.slice(0, 4000) }],
    })),
    { role: 'user', parts: [{ text: params.prompt.slice(0, 12000) }] },
  ];

  let lastError: unknown = null;

  for (const model of serverConfig.geminiFallbackModels) {
    if (params.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    // 1) Prefer Interactions API for single-turn or structured text when history is empty
    if (safeHistory.length === 0) {
      try {
        const interaction = await ai.interactions.create(
          {
            model,
            input: params.prompt.slice(0, 12000),
            ...(params.systemInstruction ? { system_instruction: params.systemInstruction } : {}),
            ...(params.responseMimeType ? { response_mime_type: params.responseMimeType } : {}),
            store: false,
          },
          params.signal ? { signal: params.signal } : undefined
        );
        const outputs =
          (interaction as unknown as { outputs?: Array<{ text?: string }> }).outputs ?? [];
        const text = outputs
          .map((o) => (typeof o.text === 'string' ? o.text : ''))
          .join('')
          .trim();
        if (text) {
          return { text, model };
        }
      } catch (interactionErr) {
        if (params.signal?.aborted) throw interactionErr;
        const status = extractHttpStatus(interactionErr);
        console.warn(
          '[gemini] interactions.create failed model=%s status=%s reason=%s',
          model,
          status ?? '-',
          sanitizeLogError(interactionErr)
        );
        lastError = interactionErr;
      }
    }

    // 2) Standard models.generateContent (multi-turn or interactions fallback)
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          ...(params.systemInstruction ? { systemInstruction: params.systemInstruction } : {}),
          ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
          ...(typeof params.temperature === 'number' ? { temperature: params.temperature } : {}),
          ...(params.signal ? { abortSignal: params.signal } : {}),
        },
      });
      const text = (response.text ?? '').trim();
      if (text) {
        return { text, model };
      }
      console.warn('[gemini] empty text response model=%s', model);
    } catch (genErr) {
      if (params.signal?.aborted) throw genErr;
      const status = extractHttpStatus(genErr);
      console.warn(
        '[gemini] generateContent failed model=%s status=%s reason=%s',
        model,
        status ?? '-',
        sanitizeLogError(genErr)
      );
      lastError = genErr;
      // Only abort remaining models on explicit invalid API key (401)
      if (status === 401) {
        throw genErr;
      }
      // Continue trying next Flash model on 404 / 403 / 400 / transient failures
      continue;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('All Gemini fallback models failed');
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
  for (const h of (params.history ?? []).slice(-8)) {
    if (h.content.trim()) messages.push({ role: h.role, content: h.content.slice(0, 4000) });
  }
  messages.push({ role: 'user', content: params.prompt.slice(0, 12000) });

  // 1. Primary Execution Plane: OmniRoute gateway (fail fast in ~4.5s so Gemini fallback activates smoothly)
  if (serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey) {
    const modelCandidates = ['nawak-auto', 'gemini/gemini-2.5-flash'];
    for (const model of modelCandidates) {
      let hostUnreachable = false;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), OMNIROUTE_TIMEOUT_MS);
      try {
        const res = await fetch(`${serverConfig.omniRouteBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
            'X-Nawak-Agent': serverConfig.omniRouteAgentId,
          },
          signal: controller.signal,
          body: JSON.stringify({ model, temperature, messages }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            model?: string;
            choices?: Array<{ message?: { content?: string }; text?: string }>;
          };
          const text = (data.choices?.[0]?.message?.content ?? data.choices?.[0]?.text ?? '').trim();
          if (text) {
            const latencyMs = Date.now() - start;
            await dataStore.addAuditLog({
              user_id: params.userId ?? null,
              job_id: params.jobId ?? null,
              operation: 'chat.completion',
              route_source: 'omniroute',
              model_name: data.model || model,
              latency_ms: latencyMs,
              status: 'ok',
              error_code: null,
              template_slug: params.templateSlug ?? null,
            });
            return { text, routeSource: 'omniroute', model: data.model || model, latencyMs };
          }
          console.warn('[omniroute] empty completion model=%s', model);
        } else {
          const errSnippet = await res.text().catch(() => '');
          console.warn(
            '[omniroute] http failure model=%s status=%d reason=%s',
            model,
            res.status,
            sanitizeLogError(errSnippet || res.statusText)
          );
          if (res.status === 401 || res.status === 403) {
            hostUnreachable = true;
          }
        }
      } catch (err) {
        console.warn(
          '[omniroute] request error model=%s reason=%s',
          model,
          sanitizeLogError(err)
        );
        // Timeout or connection failure hits the same Railway host — move directly to Gemini fallback
        hostUnreachable = true;
      } finally {
        clearTimeout(timer);
      }

      if (hostUnreachable) {
        break;
      }
    }
  } else if (serverConfig.omniRouteBaseUrl && !serverConfig.omniRouteApiKey) {
    console.info('[omniroute] skipped primary gateway: OMNIROUTE_API_KEY not configured, routing to Gemini');
  }

  // 2. Server-Side Gemini Fallback (sequential Flash models with GEMINI_MODEL support)
  const geminiKey = serverConfig.geminiApiKey;
  if (geminiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 32000);
    try {
      const geminiResult = await callGeminiTextWithFallback({
        apiKey: geminiKey,
        prompt: params.prompt,
        systemInstruction: params.systemInstruction,
        history: params.history,
        temperature,
        signal: controller.signal,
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
      const reason = sanitizeLogError(err);
      console.warn('[gemini] all fallback models failed status=%s reason=%s', status ?? '-', reason);
      await dataStore.addAuditLog({
        user_id: params.userId ?? null,
        job_id: params.jobId ?? null,
        operation: 'chat.completion',
        route_source: 'gemini-fallback',
        model_name: serverConfig.geminiFallbackModel,
        latency_ms: Date.now() - start,
        status: 'error',
        error_code: status ? `HTTP_${status}` : reason.slice(0, 64),
        template_slug: params.templateSlug ?? null,
      });
    } finally {
      clearTimeout(timer);
    }
  } else {
    console.warn('[gemini] skipped fallback: GEMINI_API_KEY not configured');
  }

  // 3. Honest service-unavailable status (no fake template answer boilerplate)
  const latencyMs = Date.now() - start;
  return {
    text: 'Maaf, koneksi ke server AI NawakAi belum dapat dijangkau saat ini. Periksa koneksi internet Anda lalu tekan "Coba lagi".',
    routeSource: 'local-safe',
    model: 'offline-safe',
    latencyMs,
  };
}
