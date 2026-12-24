import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_OPENAI_MODEL,
  OMNIROUTE_DEFAULT_TIMEOUT_MS,
  OMNIROUTE_MAX_TIMEOUT_MS,
  VALID_FREE_TIER_GEMINI_MODELS,
  VERIFIED_OMNIROUTE_MODELS,
  hasOpenAiFallbackConfig,
  resolveGeminiFallbackModels,
  resolveGeminiModel,
  resolveOmniRouteFallbackModels,
  resolveOmniRouteTimeoutMs,
  resolveOpenAiModel,
  serverConfig,
} from '../config.ts';
import {
  callOmniRouteChatCompletion,
  callOpenAiChatCompletion,
  classifyLlmErrorCode,
  generateChatCompletion,
  getLlmDiagnostics,
  resetLlmDiagnostics,
  sanitizeLogError,
} from '../omnirouteClient.ts';
import { planUserRequest } from '../reasoningEngine.ts';
import { runLiveWebResearch } from '../webSearch.ts';

const originalFetch = globalThis.fetch;
const originalWarn = console.warn;
const savedEnv = {
  GEMINI_MODEL: process.env.GEMINI_MODEL,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  OMNIROUTE_API_KEY: process.env.OMNIROUTE_API_KEY,
  OMNIROUTE_TIMEOUT_MS: process.env.OMNIROUTE_TIMEOUT_MS,
  OMNIROUTE_MODEL: process.env.OMNIROUTE_MODEL,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_MODEL: process.env.OPENAI_MODEL,
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
  OMNIROUTE_ENABLED: process.env.OMNIROUTE_ENABLED,
  OMNIROUTE_BASE_URL: process.env.OMNIROUTE_BASE_URL,
  LLM_PRIMARY_PROVIDER: process.env.LLM_PRIMARY_PROVIDER,
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
};

function enableOmniRouteForTest() {
  process.env.OMNIROUTE_ENABLED = 'true';
  process.env.OMNIROUTE_BASE_URL = 'https://omniroute.test/v1';
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.warn = originalWarn;
  resetLlmDiagnostics();
  for (const [k, v] of Object.entries(savedEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe('server/config valid Gemini, OmniRoute & OpenAI models + timeout', () => {
  it('defaults GEMINI_MODEL to gemini-3.5-flash-lite and keeps only valid free-tier model', () => {
    delete process.env.GEMINI_MODEL;
    assert.equal(DEFAULT_GEMINI_MODEL, 'gemini-3.5-flash-lite');
    assert.deepEqual(VALID_FREE_TIER_GEMINI_MODELS, ['gemini-3.5-flash-lite']);
    assert.equal(serverConfig.geminiFallbackModel, 'gemini-3.5-flash-lite');
    assert.deepEqual(serverConfig.geminiFallbackModels, ['gemini-3.5-flash-lite']);
    assert.equal(resolveGeminiModel('gemini-4-hydrogen'), 'gemini-3.5-flash-lite');
    assert.deepEqual(resolveGeminiFallbackModels('gemini-4-hydrogen'), ['gemini-3.5-flash-lite']);
    assert.deepEqual(resolveGeminiFallbackModels('gemini-2.5-pro'), [
      'gemini-2.5-pro',
      'gemini-3.5-flash-lite',
    ]);
  });

  it('uses verified OmniRoute nawak-auto -> groq/openai/gpt-oss-120b and caps timeout <= 5000ms', () => {
    assert.equal(resolveOmniRouteTimeoutMs(undefined), OMNIROUTE_DEFAULT_TIMEOUT_MS);
    assert.equal(resolveOmniRouteTimeoutMs('30000'), OMNIROUTE_MAX_TIMEOUT_MS);
    assert.equal(resolveOmniRouteTimeoutMs('500'), 2000);
    assert.equal(resolveOmniRouteTimeoutMs('4200'), 4200);

    process.env.OMNIROUTE_TIMEOUT_MS = '25000';
    assert.equal(serverConfig.omniRouteTimeoutMs, 5000);

    assert.equal(VERIFIED_OMNIROUTE_MODELS.includes('nawak-auto'), true);
    assert.equal(VERIFIED_OMNIROUTE_MODELS.includes('groq/openai/gpt-oss-120b'), true);
    assert.equal(
      (VERIFIED_OMNIROUTE_MODELS as readonly string[]).includes('gemini/gemini-2.5-flash'),
      false
    );

    const omniModels = resolveOmniRouteFallbackModels('gemini/gemini-2.5-flash');
    assert.equal(omniModels.includes('gemini/gemini-2.5-flash'), false);
    assert.equal(omniModels.includes('groq/llama-3.3-70b-versatile'), false);
    assert.deepEqual(omniModels, ['nawak-auto', 'groq/openai/gpt-oss-120b']);

    assert.deepEqual(resolveOmniRouteFallbackModels('groq/llama-3.3-70b-versatile'), [
      'nawak-auto',
      'groq/openai/gpt-oss-120b',
    ]);
  });

  it('resolves OpenAI fallback config and defaults OPENAI_MODEL to gpt-4o-mini', () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
    assert.equal(hasOpenAiFallbackConfig(), false);
    assert.equal(serverConfig.openaiFallbackModel, DEFAULT_OPENAI_MODEL);
    assert.equal(resolveOpenAiModel(undefined), 'gpt-4o-mini');

    process.env.OPENAI_API_KEY = 'MY_OPENAI_API_KEY';
    assert.equal(hasOpenAiFallbackConfig(), false);

    process.env.OPENAI_API_KEY = 'sk-proj-test-openai-key-1234567890';
    process.env.OPENAI_MODEL = 'gpt-4.1-mini';
    assert.equal(hasOpenAiFallbackConfig(), true);
    assert.equal(serverConfig.openaiFallbackModel, 'gpt-4.1-mini');
    assert.deepEqual(serverConfig.openaiFallbackModels, ['gpt-4.1-mini', 'gpt-4o-mini']);
  });
});

describe('server/omnirouteClient 3-tier routing, sanitization & error preservation', () => {
  it('scrubs bearer tokens and API keys from error logs', () => {
    const cleaned = sanitizeLogError(
      new Error(
        'Authorization Bearer sk-testsecret1234567890 failed with key=AIzaSyDummySecretKey1234567890123 and ghp_abcdef1234567890123456'
      )
    );
    assert.equal(cleaned.includes('sk-testsecret'), false);
    assert.equal(cleaned.includes('AIzaSyDummySecretKey'), false);
    assert.equal(cleaned.includes('ghp_abcdef'), false);
    assert.equal(cleaned.includes('[REDACTED]'), true);
  });

  it('does not overwrite initial HTTP_429 / HTTP_400 error with HTTP_404 from subsequent model', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-secret-omniroute-key-should-never-appear';
    enableOmniRouteForTest();
    console.warn = () => {};

    let callCount = 0;
    globalThis.fetch = async () => {
      callCount += 1;
      if (callCount === 1) {
        return new Response('Rate limit reached', { status: 429, statusText: 'Too Many Requests' });
      }
      return new Response('Model not found', { status: 404, statusText: 'Not Found' });
    };

    const res = await callOmniRouteChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });

    assert.equal(callCount, 2);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'HTTP_429');
    assert.equal(res.errorSummary, 'omniroute:HTTP_429');
    assert.equal(getLlmDiagnostics().lastOmniRouteErrorCode, 'HTTP_429');
    assert.equal(getLlmDiagnostics().lastLlmErrorCode, 'HTTP_429');
  });

  it('logs sanitized HTTP errors without exposing API keys and updates diagnostics snapshot', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-secret-omniroute-key-should-never-appear';
    enableOmniRouteForTest();
    const warnings: string[] = [];
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map((a) => String(a)).join(' '));
    };

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          error: 'Unauthorized Bearer sk-secret-omniroute-key-should-never-appear',
        }),
        { status: 401, statusText: 'Unauthorized' }
      );

    const res = await callOmniRouteChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });

    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'HTTP_401');
    assert.ok(warnings.some((w) => w.includes('401') && !w.includes('sk-secret-omniroute')));

    const diag = getLlmDiagnostics();
    assert.equal(diag.lastLlmErrorCode, 'HTTP_401');
    assert.equal(diag.lastOmniRouteErrorCode, 'HTTP_401');
    assert.equal(diag.lastLlmErrorProvider, 'omniroute');
    assert.equal(diag.lastLlmErrorSummary?.includes('sk-secret-omniroute'), false);
  });

  it('aborts hanging OmniRoute requests within timeout and records TIMEOUT', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-valid-shape-test-key-1234567890';
    enableOmniRouteForTest();
    console.warn = () => {};

    globalThis.fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      });

    const start = Date.now();
    const res = await callOmniRouteChatCompletion({
      messages: [{ role: 'user', content: 'cek timeout' }],
      temperature: 0.2,
      timeoutMs: 1500,
    });
    const elapsed = Date.now() - start;

    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'TIMEOUT');
    assert.equal(elapsed < 2500, true);
    assert.equal(getLlmDiagnostics().lastOmniRouteErrorCode, 'TIMEOUT');
  });

  it('auto priority reaches OpenAI before OmniRoute in generateChatCompletion (no OmniRoute wait)', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-valid-omni-key-123456789012345';
    enableOmniRouteForTest();
    delete process.env.GEMINI_API_KEY;
    process.env.OPENAI_API_KEY = 'sk-proj-secret-openai-key-never-log-123456';
    delete process.env.OPENAI_MODEL;

    const warnings: string[] = [];
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map((a) => String(a)).join(' '));
    };

    const calledUrls: string[] = [];
    const calledModels: string[] = [];

    globalThis.fetch = async (url, init) => {
      const target = String(url);
      calledUrls.push(target);
      const parsedBody = init?.body ? JSON.parse(String(init.body)) : {};
      calledModels.push(String(parsedBody.model || ''));

      if (target.includes('omniroute')) {
        return new Response('Upstream error', { status: 503, statusText: 'Service Unavailable' });
      }
      if (target.includes('api.openai.com/v1/chat/completions')) {
        return new Response(
          JSON.stringify({
            model: 'gpt-4o-mini',
            choices: [{ message: { content: 'Halo dari OpenAI fallback!' } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('Not found', { status: 404 });
    };

    const out = await generateChatCompletion({ prompt: 'Halo NawakAi' });
    assert.equal(out.routeSource, 'openai-fallback');
    assert.equal(out.model, 'gpt-4o-mini');
    assert.equal(out.text, 'Halo dari OpenAI fallback!');
    assert.deepEqual(calledModels, ['gpt-4o-mini']);
    assert.ok(calledUrls.some((u) => u.includes('api.openai.com/v1/chat/completions')));
    assert.equal(calledUrls.some((u) => u.includes('omniroute')), false);
    assert.equal(warnings.some((w) => w.includes('sk-proj-secret-openai')), false);
    assert.equal(getLlmDiagnostics().lastSuccessProvider, 'openai-fallback');
    assert.equal(getLlmDiagnostics().lastOmniRouteErrorCode, null);
  });

  it('records lastOpenAiErrorCode safely when OpenAI fails', async () => {
    process.env.OPENAI_API_KEY = 'sk-proj-secret-openai-key-never-log-123456';
    const warnings: string[] = [];
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map((a) => String(a)).join(' '));
    };

    globalThis.fetch = async () =>
      new Response('Invalid Bearer sk-proj-secret-openai-key-never-log-123456', { status: 401 });

    const res = await callOpenAiChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'HTTP_401');
    assert.equal(getLlmDiagnostics().lastOpenAiErrorCode, 'HTTP_401');
    assert.equal(warnings.some((w) => w.includes('sk-proj-secret-openai')), false);
  });

  it('classifies error codes consistently', () => {
    assert.equal(classifyLlmErrorCode(429, new Error('quota exceeded')), 'HTTP_429');
    assert.equal(classifyLlmErrorCode(null, new DOMException('aborted', 'AbortError')), 'TIMEOUT');
    assert.equal(classifyLlmErrorCode(null, new Error('fetch failed ECONNREFUSED')), 'NETWORK_ERROR');
  });
});

describe('server/reasoningEngine, webSearch & runBacktest spacing', () => {
  it('succeeds via OpenAI fallback planner when OmniRoute fails and Gemini is unset', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-valid-shape-test-key-1234567890';
    enableOmniRouteForTest();
    delete process.env.GEMINI_API_KEY;
    process.env.OPENAI_API_KEY = 'sk-proj-test-openai-key-1234567890';
    console.warn = () => {};

    globalThis.fetch = async (url) => {
      if (String(url).includes('omniroute')) {
        return new Response('Gateway Timeout', { status: 504 });
      }
      return new Response(
        JSON.stringify({
          model: 'gpt-4o-mini',
          choices: [
            {
              message: {
                content: JSON.stringify({
                  normalizedPrompt: 'Tolong carikan informasi wisata Kota Batu',
                  intent: 'research',
                  confidence: 0.94,
                  toolPrompt: 'Informasi wisata Kota Batu terbaru',
                  clarificationNeeded: false,
                  clarificationQuestion: '',
                  thinkingPlan: ['Memahami tujuan riset...', 'Menyusun hasil...'],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const plan = await planUserRequest({ prompt: 'tulung golekno info wisata utab' });
    assert.equal(plan.source, 'llm-planner');
    assert.equal(plan.intent, 'research');
    assert.equal(plan.plannerError, undefined);
    assert.equal(getLlmDiagnostics().lastSuccessProvider, 'openai-fallback');
    assert.equal(getLlmDiagnostics().lastSuccessModel, 'gpt-4o-mini');
  });

  it('exposes safe plannerError on heuristic fallback and logs warning on search errors', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-valid-shape-test-key-1234567890';
    enableOmniRouteForTest();
    delete process.env.GEMINI_API_KEY;
    process.env.OPENAI_API_KEY = 'sk-proj-test-openai-key-1234567890';
    const warnings: string[] = [];
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map((a) => String(a)).join(' '));
    };

    globalThis.fetch = async (url) => {
      if (String(url).includes('api.openai.com')) {
        return new Response('Rate limited', { status: 429 });
      }
      return new Response('Bad Gateway', { status: 502 });
    };

    const plan = await planUserRequest({ prompt: 'tulung golekno info wisata utab' });
    assert.equal(plan.source, 'heuristic');
    assert.ok(plan.plannerError);
    assert.equal(plan.plannerError?.includes('omniroute:HTTP_502'), true);
    assert.equal(plan.plannerError?.includes('openai:HTTP_429'), true);
    assert.equal(plan.plannerError?.includes('OPENAI_API_KEY'), false);

    const research = await runLiveWebResearch({ query: 'wisata kota batu' });
    assert.equal(research.routeSource, 'local-safe');
    assert.ok(warnings.some((w) => w.includes('[omniroute-search]') && w.includes('502')));
    assert.equal(getLlmDiagnostics().lastOpenAiErrorCode, 'HTTP_429');
    assert.equal(getLlmDiagnostics().lastOmniRouteErrorCode, 'HTTP_502');
  });

  it('includes 4500ms delay between scenarios in runBacktest.ts and 12000ms default Gemini timeout', () => {
    const btSource = fs.readFileSync(
      path.resolve(path.dirname(new URL(import.meta.url).pathname), '../scripts/runBacktest.ts'),
      'utf8'
    );
    assert.equal(btSource.includes('BACKTEST_SCENARIO_DELAY_MS = 4500'), true);
    assert.equal(btSource.includes('setTimeout(resolve, BACKTEST_SCENARIO_DELAY_MS)'), true);

    const omniSource = fs.readFileSync(
      path.resolve(path.dirname(new URL(import.meta.url).pathname), '../omnirouteClient.ts'),
      'utf8'
    );
    assert.equal(omniSource.includes('params.perModelTimeoutMs ?? 12000'), true);
  });
});
