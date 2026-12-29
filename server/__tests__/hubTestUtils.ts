import express from 'express';
import type { Server } from 'node:http';
import { signHubRequest, type HubConfig } from '../hub/auth.ts';
import { createHubRouter } from '../hub/index.ts';
import { createMemoryHubStore, type HubStore } from '../hub/quota.ts';
import type { HubChatRunner } from '../hub/chat.ts';
import type { HubResearchRunner } from '../hub/research.ts';
import type { HubDocumentRunner } from '../hub/documents.ts';
import type { HubTtsRunner, peekHubTtsCache } from '../hub/tts.ts';

export const HUB_TEST_SECRET = 'secret-test-hub-bukan-asli';

export function hubTestConfig(overrides: Partial<HubConfig> = {}): HubConfig {
  return {
    enabled: true,
    credentials: [
      {
        key_id: 'wk-rt17-test',
        app_id: 'wargakita',
        tenant_id: 'rt17',
        secret: HUB_TEST_SECRET,
        scopes: ['chat', 'chat:stream', 'research'],
        status: 'active',
      },
      {
        key_id: 'wk-rt15-test',
        app_id: 'wargakita',
        tenant_id: 'rt15',
        secret: 'secret-test-rt15',
        scopes: ['chat'],
        status: 'active',
      },
    ],
    signatureToleranceSec: 300,
    quotaTimezone: 'Asia/Jakarta',
    ...overrides,
  };
}

export const okResearchRunner: HubResearchRunner = async () => ({
  message: 'Hasil riset dengan sumber [1].',
  citations: [
    {
      title: 'Sumber Contoh',
      url: 'https://example.com/sumber',
      domain: 'example.com',
      snippet: 'Cuplikan sumber contoh.',
      verified: true,
    },
  ],
  routeSource: 'bing-rss',
  qaStatus: 'approved',
});

export const okRunner: HubChatRunner = async () => ({
  message: 'Halo nawak, siap membantu.',
  tier: 1,
  tierLabel: 'Tier 1 Cepat',
  rerouted: false,
  citations: [],
});

export async function startHubTestServer(
  deps: {
    config?: HubConfig;
    store?: HubStore;
    runner?: HubChatRunner;
    researchRunner?: HubResearchRunner;
    documentRunner?: HubDocumentRunner;
    ttsRunner?: HubTtsRunner;
    ttsPeek?: typeof peekHubTtsCache;
    now?: () => number;
  } = {}
): Promise<{ base: string; store: HubStore; close: () => Promise<void> }> {
  const store = deps.store ?? createMemoryHubStore(deps.now);
  const app = express();
  app.use(
    '/hub/v1',
    createHubRouter({
      config: deps.config ?? hubTestConfig(),
      store,
      runner: deps.runner ?? okRunner,
      researchRunner: deps.researchRunner ?? okResearchRunner,
      ...(deps.documentRunner ? { documentRunner: deps.documentRunner } : {}),
      ...(deps.ttsRunner ? { ttsRunner: deps.ttsRunner } : {}),
      ...(deps.ttsPeek ? { ttsPeek: deps.ttsPeek } : {}),
      logger: () => undefined,
      ...(deps.now ? { now: deps.now } : {}),
    })
  );
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    base: `http://127.0.0.1:${port}/hub/v1`,
    store,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

let nonceCounter = 0;
export function signedHeaders(
  rawBody: string,
  opts: {
    keyId?: string;
    secret?: string;
    timestamp?: string;
    nonce?: string;
    signature?: string;
    idempotencyKey?: string;
  } = {}
): Record<string, string> {
  const timestamp = opts.timestamp ?? String(Math.floor(Date.now() / 1000));
  const nonce = opts.nonce ?? `nonce-test-${++nonceCounter}-${Date.now()}`;
  const secret = opts.secret ?? HUB_TEST_SECRET;
  return {
    Authorization: `Bearer nhk_${opts.keyId ?? 'wk-rt17-test'}`,
    'X-Nawak-Timestamp': timestamp,
    'X-Nawak-Nonce': nonce,
    'X-Nawak-Signature': opts.signature ?? signHubRequest(secret, timestamp, nonce, rawBody),
    'Content-Type': 'application/json',
    ...(opts.idempotencyKey ? { 'Idempotency-Key': opts.idempotencyKey } : {}),
  };
}

export function chatBody(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    app_id: 'wargakita',
    tenant_id: 'rt17',
    user: { id: 'user-1', role: 'bendahara_rt', display_name: 'Sam' },
    session_id: 'sesi-1',
    messages: [{ role: 'user', content: 'Halo nawak' }],
    ...overrides,
  });
}

export function researchBody(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    app_id: 'wargakita',
    tenant_id: 'rt17',
    user: { id: 'user-1', role: 'bendahara_rt', display_name: 'Sam' },
    session_id: 'sesi-riset-1',
    surface: 'research',
    skill: 'riset-web',
    query: 'Syarat membuat KTP baru tahun ini',
    locale: 'id-ID',
    ...overrides,
  });
}
