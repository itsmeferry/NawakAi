import dotenv from 'dotenv';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBffRouter } from './server/bffRouter.ts';
import { createHubRouter } from './server/hub/index.ts';
import { serverConfig } from './server/config.ts';
import {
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
import { isAllowedCorsOrigin, parseAllowedOrigins } from './server/cors.ts';
import { startMemoryConsolidationScheduler } from './server/memoryScheduler.ts';
import { warmupBff } from './server/coldStart.ts';
import { loadCachedVoiceGreetings } from './server/voiceTts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = Number(process.env.APP_PORT) || 3000;
function getConfiguredGeminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

async function startServer() {
  const app = express();
  const corsExtraOrigins = parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS);
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Vary', 'Origin');
      if (
        isAllowedCorsOrigin(origin, {
          appUrl: serverConfig.appUrl,
          extraOrigins: corsExtraOrigins,
        })
      ) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
      }
      // Origin di luar allowlist: tanpa header ACAO, browser memblokir
      // pembacaan respons (request non-browser tetap berjalan).
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Share-Revoke-Token');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  // Hub dipasang sebelum parser JSON global: verifikasi HMAC butuh body mentah.
  app.use('/hub/v1', createHubRouter());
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

  // Health legacy tanpa detail model: hanya status konfigurasi.
  app.get('/api/gemini/health', (_req, res) => {
    res.json({
      ok: true,
      configured: Boolean(getConfiguredGeminiKey()),
    });
  });

  // Endpoint legacy ditutup permanen (410 Gone): semua eksekusi chat
  // lewat BFF agar route/QA/pagar biaya satu pintu. Klien lama mendapat
  // pesan jelas, bukan jawaban diam-diam dari jalur tanpa pagar.
  const legacyGone = (_req: express.Request, res: express.Response) => {
    res.status(410).json({
      error: 'LEGACY_ENDPOINT_GONE',
      message:
        'Endpoint legacy ini sudah ditutup permanen. Gunakan /api/bff/v1/chat/completions atau /api/bff/v1/chat/stream.',
    });
  };
  app.post('/api/gemini/generate', legacyGone);
  app.post('/api/gemini/stream', legacyGone);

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
        if (req.path.startsWith('/api/') || req.path.startsWith('/hub/')) {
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
    // 0.13 tahap 2: pemanasan internal saat proses hidup, cache saja
    // tanpa kuota LLM/TTS, agar sapaan pertama tidak menunggu.
    void warmupBff({ loadCachedGreetings: loadCachedVoiceGreetings });
  });
}

void startServer();
