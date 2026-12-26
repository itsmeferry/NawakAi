import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBffRouter } from './server/bffRouter.ts';
import { serverConfig } from './server/config.ts';
import {
  callGeminiTextWithFallback,
  extractHttpStatus,
  sanitizeLogError,
} from './server/omnirouteClient.ts';
import {
  enrichSystemInstructionWithSuggestion,
  getSuggestionsBySurface,
  type PromptSurface,
} from './server/promptEngine.ts';
import {
  isValidShareId,
  renderNotFoundShareHtml,
  renderSharedPageHtml,
  renderSharedPreviewHtml,
  resolvePublicShareUrl,
} from './server/shareService.ts';
import { dataStore } from './server/store.ts';
import { startMemoryConsolidationScheduler } from './server/memoryScheduler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = Number(process.env.APP_PORT) || 3000;
const getPrimaryGeminiModel = () => serverConfig.geminiFallbackModel;

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

function getConfiguredGeminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

async function startServer() {
  const app = express();
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Share-Revoke-Token');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: '25mb' }));
  app.use('/api/bff/v1', createBffRouter());

  // Dynamic floating pills backed by Postgres prompt_templates (with curated local fallback)
  app.get('/api/suggestions', async (req, res) => {
    const rawSurface = String(req.query.surface ?? 'NGOBROL').toUpperCase();
    const surface: PromptSurface = rawSurface === 'STUDIO' ? 'STUDIO' : 'NGOBROL';
    const rawLimit = Number(req.query.limit) || 6;
    const pills = await getSuggestionsBySurface(surface, rawLimit);
    res.json({ surface, pills });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'nawakai',
      ts: Date.now(),
    });
  });

  app.get('/api/gemini/health', (_req, res) => {
    const key = getConfiguredGeminiKey();
    res.json({
      ok: true,
      configured: Boolean(key),
      model: getPrimaryGeminiModel(),
    });
  });

  app.post('/api/gemini/generate', async (req, res) => {
    const apiKey = getConfiguredGeminiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_NOT_CONFIGURED',
        message: 'Server-side Gemini fallback key is not configured.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      prompt?: unknown;
      systemInstruction?: unknown;
      history?: unknown;
      comboTier?: unknown;
      suggestionId?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({
        error: 'INVALID_PROMPT',
        message: 'Prompt must be a non-empty string.',
      });
      return;
    }

    const enriched = await enrichSystemInstructionWithSuggestion({
      suggestionId: body.suggestionId,
      systemInstruction: typeof body.systemInstruction === 'string' ? body.systemInstruction : undefined,
    });
    const systemInstruction = enriched.systemInstruction || undefined;

    const comboTier = typeof body.comboTier === 'string' ? body.comboTier : 'combo-fast';
    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory: ChatHistoryTurn[] = rawHistory
      .filter(
        (item): item is ChatHistoryTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatHistoryTurn).role === 'user' ||
            (item as ChatHistoryTurn).role === 'assistant') &&
          typeof (item as ChatHistoryTurn).content === 'string' &&
          (item as ChatHistoryTurn).content.trim().length > 0
      )
      .slice(-10);

    let lastGenAssistantIdx = -1;
    for (let i = safeHistory.length - 1; i >= 0; i -= 1) {
      if (safeHistory[i].role === 'assistant') {
        lastGenAssistantIdx = i;
        break;
      }
    }

    const contents = [
      ...safeHistory.map((turn, idx) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content.slice(0, idx === lastGenAssistantIdx ? 24000 : 8000) }],
      })),
      {
        role: 'user',
        parts: [{ text: prompt.slice(0, 12000) }],
      },
    ];

    try {
      const temperature =
        comboTier === 'combo-builder' ? 0.35 : comboTier === 'combo-structured' ? 0.45 : 0.7;

      const result = await callGeminiTextWithFallback({
        apiKey,
        prompt,
        systemInstruction,
        history: safeHistory,
        temperature,
      });

      await dataStore.addAuditLog({
        user_id: null,
        job_id: null,
        operation: 'gemini.generate',
        route_source: 'gemini-fallback',
        model_name: result.model,
        latency_ms: null,
        status: 'ok',
        error_code: null,
        template_slug: enriched.appliedTemplateSlug,
      });

      res.json({
        text: result.text,
        model: result.model,
        appliedTemplateSlug: enriched.appliedTemplateSlug,
      });
    } catch (err) {
      const status = extractHttpStatus(err);
      const reason = sanitizeLogError(err);
      console.warn('[/api/gemini/generate] failed status=%s reason=%s', status ?? '-', reason);
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: 'Layanan Gemini sedang tidak merespons. Coba beberapa saat lagi.',
      });
    }
  });

  app.post('/api/gemini/stream', async (req, res) => {
    const apiKey = getConfiguredGeminiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_NOT_CONFIGURED',
        message: 'Server-side Gemini fallback key is not configured.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      prompt?: unknown;
      systemInstruction?: unknown;
      history?: unknown;
      comboTier?: unknown;
      suggestionId?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({
        error: 'INVALID_PROMPT',
        message: 'Prompt must be a non-empty string.',
      });
      return;
    }

    const enriched = await enrichSystemInstructionWithSuggestion({
      suggestionId: body.suggestionId,
      systemInstruction: typeof body.systemInstruction === 'string' ? body.systemInstruction : undefined,
    });
    const systemInstruction = enriched.systemInstruction || undefined;

    const comboTier = typeof body.comboTier === 'string' ? body.comboTier : 'combo-fast';
    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory: ChatHistoryTurn[] = rawHistory
      .filter(
        (item): item is ChatHistoryTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatHistoryTurn).role === 'user' ||
            (item as ChatHistoryTurn).role === 'assistant') &&
          typeof (item as ChatHistoryTurn).content === 'string' &&
          (item as ChatHistoryTurn).content.trim().length > 0
      )
      .slice(-10);

    let lastStreamAssistantIdx = -1;
    for (let i = safeHistory.length - 1; i >= 0; i -= 1) {
      if (safeHistory[i].role === 'assistant') {
        lastStreamAssistantIdx = i;
        break;
      }
    }

    const contents = [
      ...safeHistory.map((turn, idx) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content.slice(0, idx === lastStreamAssistantIdx ? 24000 : 8000) }],
      })),
      {
        role: 'user',
        parts: [{ text: prompt.slice(0, 12000) }],
      },
    ];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const temperature =
        comboTier === 'combo-builder' ? 0.35 : comboTier === 'combo-structured' ? 0.45 : 0.68;

      let streamed = false;
      let lastStreamErr: unknown = null;

      for (const model of serverConfig.geminiFallbackModels) {
        if (clientClosed || res.writableEnded) break;
        try {
          const stream = await ai.models.generateContentStream({
            model,
            contents,
            config: {
              ...(systemInstruction ? { systemInstruction } : {}),
              temperature,
            },
          });

          for await (const chunk of stream) {
            if (clientClosed || res.writableEnded) break;
            const delta = chunk.text ?? '';
            if (delta) {
              streamed = true;
              res.write(`data: ${JSON.stringify({ delta })}\n\n`);
            }
          }
          if (streamed) {
            await dataStore.addAuditLog({
              user_id: null,
              job_id: null,
              operation: 'gemini.stream',
              route_source: 'gemini-fallback',
              model_name: model,
              latency_ms: null,
              status: 'ok',
              error_code: null,
              template_slug: enriched.appliedTemplateSlug,
            });
            break;
          }
        } catch (modelErr) {
          lastStreamErr = modelErr;
          const status = extractHttpStatus(modelErr);
          console.warn(
            '[/api/gemini/stream] model=%s failed status=%s reason=%s',
            model,
            status ?? '-',
            sanitizeLogError(modelErr)
          );
          if (streamed || status === 401) break;
        }
      }

      if (!streamed && !clientClosed && !res.writableEnded) {
        throw lastStreamErr instanceof Error
          ? lastStreamErr
          : new Error('Gemini streaming failed across fallback models.');
      }

      if (!clientClosed && !res.writableEnded) {
        res.write('data: [DONE]\n\n');
        res.end();
      }
    } catch (err) {
      const msg = sanitizeLogError(err) || 'Gemini streaming request failed.';
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
        res.end();
      }
    }
  });

  // Public read-only Share Link HTML pages (ChatGPT/Gemini-style)
  const resolveShareOrigin = (req: express.Request): string => {
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
    const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || '')
      .split(',')[0]
      .trim();
    if (rawHost && /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost)) {
      return `${proto}://${rawHost}`;
    }
    return serverConfig.appUrl.trim().replace(/\/+$/, '');
  };

  app.get('/s/:shareId/preview', async (req, res) => {
    const shareId = String(req.params.shareId || '').trim();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "sandbox allow-scripts; default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: https:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none';"
    );
    if (!isValidShareId(shareId)) {
      res.status(404).type('text/plain').send('Preview tidak tersedia.');
      return;
    }
    const share = await dataStore.getSharedConversation(shareId);
    if (!share || share.is_revoked || (share.expires_at && new Date(share.expires_at).getTime() <= Date.now())) {
      res.status(404).type('text/plain').send('Preview tidak tersedia.');
      return;
    }
    const previewHtml = renderSharedPreviewHtml(share);
    if (!previewHtml) {
      res.status(404).type('text/plain').send('Tidak ada berkas HTML yang dapat dipratinjau.');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).type('html').send(previewHtml);
  });

  app.get('/s/:shareId', async (req, res) => {
    const shareId = String(req.params.shareId || '').trim();
    const origin = resolveShareOrigin(req);
    const appHomeUrl = origin || 'https://nawakai.onrender.com';
    const nonce = crypto.randomBytes(16).toString('base64');

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src https: http: data: 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none';`
    );

    if (!isValidShareId(shareId)) {
      res.status(404).type('html').send(renderNotFoundShareHtml(appHomeUrl, nonce));
      return;
    }

    const share = await dataStore.getSharedConversation(shareId);
    if (!share || share.is_revoked || (share.expires_at && new Date(share.expires_at).getTime() <= Date.now())) {
      res.status(404).type('html').send(renderNotFoundShareHtml(appHomeUrl, nonce));
      return;
    }

    const canonicalUrl = resolvePublicShareUrl(share.id, origin);
    res.status(200).type('html').send(renderSharedPageHtml(share, canonicalUrl, nonce));
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const nestedRoot = path.resolve(__dirname, 'web');
    const nestedConfig = path.resolve(nestedRoot, 'vite.config.ts');
    const viteRoot = fs.existsSync(nestedConfig) ? nestedRoot : __dirname;
    const viteConfigFile = fs.existsSync(nestedConfig)
      ? nestedConfig
      : path.resolve(__dirname, 'vite.config.ts');
    const vite = await createViteServer({
      root: viteRoot,
      configFile: viteConfigFile,
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Serve a WebSocket-free /@vite/client shim in middleware mode so the
    // preview iframe never attempts a doomed HMR WebSocket connection.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url) return '';
  if (!url.startsWith('.') && !url.startsWith('/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`.trim());
    });
    app.use(vite.middlewares);
  } else {
    const nestedDist = path.resolve(__dirname, 'web/dist');
    const rootDist = path.resolve(__dirname, 'dist');
    const distDir = fs.existsSync(nestedDist)
      ? nestedDist
      : fs.existsSync(rootDist)
        ? rootDist
        : null;
    if (distDir) {
      app.use(express.static(distDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    } else {
      console.log('NawakAi running in API-only mode (no static dist folder found).');
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NawakAi server listening on http://0.0.0.0:${PORT}`);
    // Fase 2: sweep konsolidasi memory opt-in (best-effort saat proses
    // bangun; Render free tidur saat idle, bukan cron terjamin).
    startMemoryConsolidationScheduler();
  });
}

void startServer();
