import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GEMINI_MODEL,
  OMNIROUTE_DEFAULT_TIMEOUT_MS,
  OMNIROUTE_MAX_TIMEOUT_MS,
  resolveGeminiFallbackModels,
  resolveGeminiModel,
  resolveOmniRouteFallbackModels,
  resolveOmniRouteTimeoutMs,
  serverConfig,
} from '../config.ts';
import {
  callOmniRouteChatCompletion,
  classifyLlmErrorCode,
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
};

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.warn = originalWarn;
  resetLlmDiagnostics();
  for (const [k, v] of Object.entries(savedEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe('server/config valid Gemini models & short OmniRoute timeout', () => {
  it('defaults GEMINI_MODEL to active free-tier gemini-2.5-flash and rejects gemini-4-hydrogen', () => {
    delete process.env.GEMINI_MODEL;
    assert.equal(serverConfig.geminiFallbackModel, DEFAULT_GEMINI_MODEL);
    assert.deepEqual(serverConfig.geminiFallbackModels, [
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ]);
    assert.equal(resolveGeminiModel('gemini-4-hydrogen'), 'gemini-2.5-flash');
    assert.deepEqual(resolveGeminiFallbackModels('gemini-4-hydrogen'), [
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ]);
    assert.deepEqual(resolveGeminiFallbackModels('gemini-2.5-pro'), [
      'gemini-2.5-pro',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ]);
  });

  it('caps OmniRoute timeout strictly to <= 5000ms and excludes nonexistent gemini/gemini-2.5-flash', () => {
    assert.equal(resolveOmniRouteTimeoutMs(undefined), OMNIROUTE_DEFAULT_TIMEOUT_MS);
    assert.equal(resolveOmniRouteTimeoutMs('30000'), OMNIROUTE_MAX_TIMEOUT_MS);
    assert.equal(resolveOmniRouteTimeoutMs('500'), 2000);
    assert.equal(resolveOmniRouteTimeoutMs('4200'), 4200);

    process.env.OMNIROUTE_TIMEOUT_MS = '25000';
    assert.equal(serverConfig.omniRouteTimeoutMs, 5000);

    const omniModels = resolveOmniRouteFallbackModels('gemini/gemini-2.5-flash');
    assert.equal(omniModels.includes('gemini/gemini-2.5-flash'), false);
    assert.deepEqual(omniModels, ['nawak-auto', 'groq/llama-3.3-70b-versatile']);
  });
});

describe('server/omnirouteClient error sanitization, logging & diagnostics', () => {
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

  it('logs sanitized HTTP errors without exposing API keys and updates diagnostics snapshot', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-secret-omniroute-key-should-never-appear';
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

  it('classifies error codes consistently', () => {
    assert.equal(classifyLlmErrorCode(429, new Error('quota exceeded')), 'HTTP_429');
    assert.equal(classifyLlmErrorCode(null, new DOMException('aborted', 'AbortError')), 'TIMEOUT');
    assert.equal(classifyLlmErrorCode(null, new Error('fetch failed ECONNREFUSED')), 'NETWORK_ERROR');
  });
});

describe('server/reasoningEngine & webSearch planner fallback & diagnostics', () => {
  it('succeeds via OmniRoute planner and returns source=llm-planner without plannerError', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-valid-shape-test-key-1234567890';
    delete process.env.GEMINI_API_KEY;

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          model: 'groq/llama-3.3-70b-versatile',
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

    const plan = await planUserRequest({ prompt: 'tulung golekno info wisata utab' });
    assert.equal(plan.source, 'llm-planner');
    assert.equal(plan.intent, 'research');
    assert.equal(plan.plannerError, undefined);
    assert.equal(getLlmDiagnostics().lastSuccessProvider, 'omniroute');
  });

  it('exposes safe plannerError on heuristic fallback and logs warning on search errors', async () => {
    process.env.OMNIROUTE_API_KEY = 'sk-valid-shape-test-key-1234567890';
    delete process.env.GEMINI_API_KEY;
    const warnings: string[] = [];
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map((a) => String(a)).join(' '));
    };

    globalThis.fetch = async () => new Response('Bad Gateway', { status: 502 });

    const plan = await planUserRequest({ prompt: 'tulung golekno info wisata utab' });
    assert.equal(plan.source, 'heuristic');
    assert.ok(plan.plannerError);
    assert.equal(plan.plannerError?.includes('HTTP_502'), true);
    assert.equal(plan.plannerError?.includes('GEMINI_API_KEY'), false);

    const research = await runLiveWebResearch({ query: 'wisata kota batu' });
    assert.equal(research.routeSource, 'local-safe');
    assert.ok(warnings.some((w) => w.includes('[omniroute-search]') && w.includes('502')));
    assert.equal(getLlmDiagnostics().lastLlmErrorCode, 'HTTP_502');
    assert.equal(getLlmDiagnostics().lastOmniRouteErrorCode, 'HTTP_502');
  });
});
