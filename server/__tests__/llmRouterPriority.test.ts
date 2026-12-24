import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseModelList,
  resolveLlmPrimaryProvider,
  resolveOmniRouteEnabled,
  serverConfig,
} from '../config.ts';
import {
  callGroqChatCompletion,
  callOmniRouteChatCompletion,
  cooldownMsForFailure,
  generateChatCompletion,
  getProviderCooldownRemainingMs,
  getProviderCooldowns,
  recordProviderFailure,
  resetLlmDiagnostics,
  resolveLlmProviderPriority,
} from '../omnirouteClient.ts';

const originalFetch = globalThis.fetch;
const originalWarn = console.warn;
const ENV_KEYS = [
  'LLM_PRIMARY_PROVIDER',
  'OMNIROUTE_ENABLED',
  'OMNIROUTE_BASE_URL',
  'OMNIROUTE_API_KEY',
  'GROQ_API_KEY',
  'GROQ_BASE_URL',
  'GROQ_MODELS',
  'OPENROUTER_API_KEY',
  'OPENROUTER_BASE_URL',
  'OPENROUTER_MODELS',
  'GEMINI_API_KEY',
  'OPENAI_API_KEY',
] as const;
const savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.warn = originalWarn;
  resetLlmDiagnostics();
  for (const k of ENV_KEYS) {
    const v = savedEnv[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

function clearProviderEnv() {
  for (const k of ENV_KEYS) delete process.env[k];
  console.warn = () => {};
}

describe('LLM router config defaults', () => {
  it('defaults primary provider to auto and OmniRoute disabled', () => {
    clearProviderEnv();
    assert.equal(resolveLlmPrimaryProvider(undefined), 'auto');
    assert.equal(resolveLlmPrimaryProvider('bogus'), 'auto');
    assert.equal(resolveLlmPrimaryProvider('Groq'), 'groq');
    assert.equal(serverConfig.llmPrimaryProvider, 'auto');
    assert.equal(serverConfig.omniRouteEnabled, false);
    assert.equal(resolveOmniRouteEnabled(undefined, 'https://omni.test/v1'), false);
    assert.equal(resolveOmniRouteEnabled('false', 'https://omni.test/v1'), false);
    assert.equal(resolveOmniRouteEnabled('true', ''), false);
    assert.equal(resolveOmniRouteEnabled('true', 'https://omni.test/v1'), true);
  });

  it('defaults Groq/OpenRouter base URLs and model lists, env-overridable', () => {
    clearProviderEnv();
    assert.equal(serverConfig.groqBaseUrl, 'https://api.groq.com/openai/v1');
    assert.deepEqual(serverConfig.groqModels, ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b']);
    assert.equal(serverConfig.openRouterBaseUrl, 'https://openrouter.ai/api/v1');
    assert.equal(serverConfig.openRouterModels[0], 'openrouter/free');
    assert.deepEqual(parseModelList(' a , b ,a ', ['x']), ['a', 'b']);
    assert.deepEqual(parseModelList('', ['x']), ['x']);
    process.env.GROQ_MODELS = 'model-satu,model-dua';
    assert.deepEqual(serverConfig.groqModels, ['model-satu', 'model-dua']);
  });
});

describe('LLM provider priority', () => {
  it('auto priority is Groq -> Gemini -> OpenRouter -> OpenAI, OmniRoute skipped when disabled', () => {
    clearProviderEnv();
    process.env.OMNIROUTE_BASE_URL = 'https://omniroute.test/v1';
    process.env.OMNIROUTE_API_KEY = 'sk-omni-test';
    assert.deepEqual(resolveLlmProviderPriority(), ['groq', 'gemini', 'openrouter', 'openai']);
  });

  it('OmniRoute joins last only when explicitly enabled', () => {
    clearProviderEnv();
    process.env.OMNIROUTE_ENABLED = 'true';
    process.env.OMNIROUTE_BASE_URL = 'https://omniroute.test/v1';
    assert.deepEqual(resolveLlmProviderPriority(), [
      'groq',
      'gemini',
      'openrouter',
      'openai',
      'omniroute',
    ]);
  });

  it('explicit primary provider goes first, rest stay as ordered fallback', () => {
    clearProviderEnv();
    process.env.LLM_PRIMARY_PROVIDER = 'openrouter';
    assert.deepEqual(resolveLlmProviderPriority(), ['openrouter', 'groq', 'gemini', 'openai']);
    process.env.LLM_PRIMARY_PROVIDER = 'omniroute';
    // OmniRoute tetap dilewati total selama belum diaktifkan.
    assert.deepEqual(resolveLlmProviderPriority(), ['groq', 'gemini', 'openrouter', 'openai']);
  });

  it('skips OmniRoute entirely (no fetch) when disabled, even with key+base set', async () => {
    clearProviderEnv();
    process.env.OMNIROUTE_BASE_URL = 'https://omniroute.test/v1';
    process.env.OMNIROUTE_API_KEY = 'sk-omni-test';
    let fetches = 0;
    globalThis.fetch = async () => {
      fetches += 1;
      return new Response('should not be called', { status: 503 });
    };
    const start = Date.now();
    const res = await callOmniRouteChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'DISABLED');
    assert.equal(fetches, 0);
    assert.equal(Date.now() - start < 100, true);
  });

  it('generateChatCompletion answers via Groq first in auto mode without touching OmniRoute', async () => {
    clearProviderEnv();
    process.env.GROQ_API_KEY = 'gsk-test-groq-key';
    process.env.OMNIROUTE_BASE_URL = 'https://omniroute.test/v1';
    process.env.OMNIROUTE_API_KEY = 'sk-omni-test';
    const urls: string[] = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response(
        JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          choices: [{ message: { content: 'Halo dari Groq!' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const out = await generateChatCompletion({ prompt: 'Halo NawakAi' });
    assert.equal(out.routeSource, 'groq');
    assert.equal(out.text, 'Halo dari Groq!');
    assert.deepEqual(urls, ['https://api.groq.com/openai/v1/chat/completions']);
  });
});

describe('provider circuit breaker', () => {
  it('cooldown durations: 429/502/503/timeout 60s, 401/403 5 minutes, others none', () => {
    assert.equal(cooldownMsForFailure(429, 'HTTP_429'), 60_000);
    assert.equal(cooldownMsForFailure(502, 'HTTP_502'), 60_000);
    assert.equal(cooldownMsForFailure(503, 'HTTP_503'), 60_000);
    assert.equal(cooldownMsForFailure(null, 'TIMEOUT'), 60_000);
    assert.equal(cooldownMsForFailure(401, 'HTTP_401'), 300_000);
    assert.equal(cooldownMsForFailure(403, 'HTTP_403'), 300_000);
    assert.equal(cooldownMsForFailure(400, 'HTTP_400'), 0);
    assert.equal(cooldownMsForFailure(404, 'HTTP_404'), 0);
  });

  it('failed provider is skipped without fetch during cooldown, then recovers', async () => {
    clearProviderEnv();
    process.env.GROQ_API_KEY = 'gsk-test-groq-key';
    process.env.GROQ_MODELS = 'model-satu';
    let fetches = 0;
    globalThis.fetch = async () => {
      fetches += 1;
      return new Response('Service Unavailable', { status: 503 });
    };

    const first = await callGroqChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(first.ok, false);
    assert.equal(first.errorCode, 'HTTP_503');
    assert.equal(fetches, 1);
    assert.equal(getProviderCooldownRemainingMs('groq') > 0, true);
    assert.equal(getProviderCooldowns().groq.coolingDown, true);
    assert.equal(getProviderCooldowns().groq.lastErrorCode, 'HTTP_503');

    const second = await callGroqChatCompletion({
      messages: [{ role: 'user', content: 'halo lagi' }],
      temperature: 0.2,
    });
    assert.equal(second.ok, false);
    assert.equal(second.errorCode, 'COOLDOWN');
    assert.equal(fetches, 1, 'cooldown harus melewati provider tanpa fetch');

    // Setelah cooldown lewat, provider dicoba lagi.
    recordProviderFailure('groq', 503, 'HTTP_503', Date.now() - 61_000);
    assert.equal(getProviderCooldownRemainingMs('groq'), 0);
    globalThis.fetch = async () => {
      fetches += 1;
      return new Response(
        JSON.stringify({ model: 'model-satu', choices: [{ message: { content: 'pulih' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const third = await callGroqChatCompletion({
      messages: [{ role: 'user', content: 'halo lagi' }],
      temperature: 0.2,
    });
    assert.equal(third.ok, true);
    assert.equal(fetches, 2);
    assert.equal(getProviderCooldowns().groq.coolingDown, false);
  });

  it('auth failure cools down for 5 minutes', () => {
    clearProviderEnv();
    const now = Date.now();
    recordProviderFailure('openrouter', 401, 'HTTP_401', now);
    const remaining = getProviderCooldownRemainingMs('openrouter', now + 1000);
    assert.equal(remaining > 290_000 && remaining <= 300_000, true);
  });
});
