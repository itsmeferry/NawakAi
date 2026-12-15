import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBffRouter } from './server/bffRouter.ts';
import {
  enrichSystemInstructionWithSuggestion,
  getSuggestionsBySurface,
  type PromptSurface,
} from './server/promptEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = Number(process.env.APP_PORT) || 3000;
const GEMINI_FALLBACK_MODEL = 'gemini-4-hydrogen';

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
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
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
      model: GEMINI_FALLBACK_MODEL,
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
      .slice(-8);

    const contents = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content.slice(0, 4000) }],
      })),
      {
        role: 'user',
        parts: [{ text: prompt.slice(0, 12000) }],
      },
    ];

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const temperature =
        comboTier === 'combo-builder' ? 0.35 : comboTier === 'combo-structured' ? 0.45 : 0.7;

      const response = await ai.models.generateContent({
        model: GEMINI_FALLBACK_MODEL,
        contents,
        config: {
          ...(systemInstruction ? { systemInstruction } : {}),
          temperature,
        },
      });

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({
          error: 'EMPTY_GEMINI_RESPONSE',
          message: 'Gemini returned an empty response.',
        });
        return;
      }

      res.json({
        text,
        model: GEMINI_FALLBACK_MODEL,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini fallback request failed.';
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: msg,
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
      .slice(-8);

    const contents = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content.slice(0, 4000) }],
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

      const stream = await ai.models.generateContentStream({
        model: GEMINI_FALLBACK_MODEL,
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
          res.write(`data: ${JSON.stringify({ delta })}\n\n`);
        }
      }

      if (!clientClosed && !res.writableEnded) {
        res.write('data: [DONE]\n\n');
        res.end();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini streaming request failed.';
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const nestedRoot = path.resolve(__dirname, 'prototype/phase-1-web');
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
    const nestedDist = path.resolve(__dirname, 'prototype/phase-1-web/dist');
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
  });
}

void startServer();
