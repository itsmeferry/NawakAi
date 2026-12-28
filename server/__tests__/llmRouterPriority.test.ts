import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  hasCloudflareTextConfig,
  hasRequestyConfig,
  parseModelList,
  resolveCloudflareTextModels,
  resolveLlmPrimaryProvider,
  resolveRequestyModels,
  resolveOmniRouteEnabled,
  serverConfig,
} from '../config.ts';
import {
  callCloudflareChatCompletion,
  callGroqChatCompletion,
  callOmniRouteChatCompletion,
  callOpenRouterChatCompletion,
  callRequestyChatCompletion,
  generateChatCompletionStream,
  getLlmDiagnostics,
  cooldownMsForFailure,
  generateChatCompletion,
  getModelCooldownRemainingMs,
  getModelHealthStatuses,
  getProviderCooldownRemainingMs,
  getProviderCooldowns,
  modelCooldownMsForFailure,
  orderModelsByHealth,
  recordModelFailure,
  recordModelSuccess,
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
  'REQUESTY_API_KEY',
  'REQUESTY_BASE_URL',
  'REQUESTY_MODELS',
  'CLOUDFLARE_ACCOUNT_ID',
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_TEXT_MODEL',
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
    assert.equal(resolveLlmPrimaryProvider('requesty'), 'requesty');
    assert.equal(resolveLlmPrimaryProvider('cloudflare'), 'cloudflare');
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
    assert.deepEqual(serverConfig.openRouterModels, [
      'openrouter/free',
      'z-ai/glm-5.3:free',
      'google/gemma-4-31b-it:free',
      'google/gemma-4-26b-a4b-it:free',
      'recursive/flint-v1.1:free',
    ]);
    process.env.OPENROUTER_MODELS = 'model-x,model-y';
    assert.deepEqual(serverConfig.openRouterModels, ['model-x', 'model-y']);
    delete process.env.OPENROUTER_MODELS;
    assert.deepEqual(parseModelList(' a , b ,a ', ['x']), ['a', 'b']);
    assert.deepEqual(parseModelList('', ['x']), ['x']);
    process.env.GROQ_MODELS = 'model-satu,model-dua';
    assert.deepEqual(serverConfig.groqModels, ['model-satu', 'model-dua']);
  });
});

describe('LLM provider priority', () => {
  it('auto priority is Groq -> Gemini -> OpenRouter -> Requesty -> Cloudflare -> OpenAI, OmniRoute skipped when disabled', () => {
    clearProviderEnv();
    process.env.OMNIROUTE_BASE_URL = 'https://omniroute.test/v1';
    process.env.OMNIROUTE_API_KEY = 'sk-omni-test';
    assert.deepEqual(resolveLlmProviderPriority(), ['groq', 'gemini', 'openrouter', 'requesty', 'cloudflare', 'openai']);
  });

  it('OmniRoute joins last only when explicitly enabled', () => {
    clearProviderEnv();
    process.env.OMNIROUTE_ENABLED = 'true';
    process.env.OMNIROUTE_BASE_URL = 'https://omniroute.test/v1';
    assert.deepEqual(resolveLlmProviderPriority(), [
      'groq',
      'gemini',
      'openrouter',
      'requesty',
      'cloudflare',
      'openai',
      'omniroute',
    ]);
  });

  it('explicit primary provider goes first, rest stay as ordered fallback', () => {
    clearProviderEnv();
    process.env.LLM_PRIMARY_PROVIDER = 'openrouter';
    assert.deepEqual(resolveLlmProviderPriority(), ['openrouter', 'groq', 'gemini', 'requesty', 'cloudflare', 'openai']);
    process.env.LLM_PRIMARY_PROVIDER = 'omniroute';
    // OmniRoute tetap dilewati total selama belum diaktifkan.
    assert.deepEqual(resolveLlmProviderPriority(), ['groq', 'gemini', 'openrouter', 'requesty', 'cloudflare', 'openai']);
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
    // Per model, 404 model_not_found ikut cooldown; 500 juga.
    assert.equal(modelCooldownMsForFailure(404, 'HTTP_404'), 60_000);
    assert.equal(modelCooldownMsForFailure(500, 'HTTP_500'), 60_000);
    assert.equal(modelCooldownMsForFailure(429, 'HTTP_429'), 60_000);
    assert.equal(modelCooldownMsForFailure(401, 'HTTP_401'), 300_000);
    assert.equal(modelCooldownMsForFailure(400, 'HTTP_400'), 0);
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
    // Cooldown sekarang per model, bukan per provider.
    assert.equal(getProviderCooldownRemainingMs('groq'), 0);
    assert.equal(getModelCooldownRemainingMs('groq', 'model-satu') > 0, true);
    const health = getModelHealthStatuses().find((m) => m.provider === 'groq' && m.model === 'model-satu');
    assert.equal(health?.coolingDown, true);
    assert.equal(health?.lastErrorCode, 'HTTP_503');
    assert.equal(health?.failures, 1);

    const second = await callGroqChatCompletion({
      messages: [{ role: 'user', content: 'halo lagi' }],
      temperature: 0.2,
    });
    assert.equal(second.ok, false);
    assert.equal(second.errorCode, 'COOLDOWN');
    assert.equal(fetches, 1, 'semua model cooldown harus dilewati tanpa fetch');

    // Setelah cooldown model lewat, model dicoba lagi.
    recordModelFailure('groq', 'model-satu', 503, 'HTTP_503', undefined, Date.now() - 61_000);
    assert.equal(getModelCooldownRemainingMs('groq', 'model-satu'), 0);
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
    const after = getModelHealthStatuses().find((m) => m.provider === 'groq' && m.model === 'model-satu');
    assert.equal(after?.coolingDown, false);
    assert.equal(after?.consecutiveFailures, 0, 'sukses mereset kegagalan beruntun');
    assert.equal(after?.successes, 1);
  });

  it('auth failure cools down for 5 minutes', () => {
    clearProviderEnv();
    const now = Date.now();
    recordProviderFailure('openrouter', 401, 'HTTP_401', now);
    const remaining = getProviderCooldownRemainingMs('openrouter', now + 1000);
    assert.equal(remaining > 290_000 && remaining <= 300_000, true);
  });
});

describe('per-model circuit breaker & health ordering', () => {
  it('model gagal 404/429 dilewati, model lain di provider sama tetap dicoba', async () => {
    clearProviderEnv();
    process.env.OPENROUTER_API_KEY = 'test-key';
    process.env.OPENROUTER_MODELS = 'model-rusak,model-sehat';
    const tried: string[] = [];
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(String((init as RequestInit).body)) as { model: string };
      tried.push(body.model);
      if (body.model === 'model-rusak') return new Response('model not found', { status: 404 });
      return new Response(
        JSON.stringify({ model: body.model, choices: [{ message: { content: 'sehat' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const first = await callOpenRouterChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(first.ok, true);
    assert.deepEqual(tried, ['model-rusak', 'model-sehat']);
    assert.equal(getModelCooldownRemainingMs('openrouter', 'model-rusak') > 0, true);
    assert.equal(getModelCooldownRemainingMs('openrouter', 'model-sehat'), 0);
    assert.equal(getProviderCooldownRemainingMs('openrouter'), 0);

    // Request berikutnya langsung ke model sehat tanpa menyentuh yang cooldown.
    tried.length = 0;
    const second = await callOpenRouterChatCompletion({
      messages: [{ role: 'user', content: 'halo lagi' }],
      temperature: 0.2,
    });
    assert.equal(second.ok, true);
    assert.deepEqual(tried, ['model-sehat']);
  });

  it('401 meng-cooldown seluruh provider, bukan cuma satu model', async () => {
    clearProviderEnv();
    process.env.GROQ_API_KEY = 'test-key';
    process.env.GROQ_MODELS = 'model-satu,model-dua';
    let fetches = 0;
    globalThis.fetch = async () => {
      fetches += 1;
      return new Response('unauthorized', { status: 401 });
    };
    const first = await callGroqChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(first.ok, false);
    assert.equal(fetches, 1, 'auth gagal tidak mencoba model berikutnya');
    assert.equal(getProviderCooldownRemainingMs('groq') > 290_000, true);
    const second = await callGroqChatCompletion({
      messages: [{ role: 'user', content: 'halo lagi' }],
      temperature: 0.2,
    });
    assert.equal(second.errorCode, 'COOLDOWN');
    assert.equal(fetches, 1);
  });

  it('urutan adaptif konservatif: butuh >=3 sampel sebelum menggeser', () => {
    clearProviderEnv();
    const models = ['model-a', 'model-b'];
    // Satu kegagalan (tanpa cooldown, mis. respons kosong) tidak menggeser.
    recordModelFailure('groq', 'model-a', null, 'INVALID_RESPONSE', 9000);
    assert.deepEqual(orderModelsByHealth('groq', models), models);
    // Tiga sampel dengan gagal beruntun >=2 menggeser model-a ke belakang.
    recordModelFailure('groq', 'model-a', null, 'INVALID_RESPONSE', 9000);
    recordModelSuccess('groq', 'model-a', 9000);
    recordModelFailure('groq', 'model-a', null, 'INVALID_RESPONSE', 9000);
    recordModelFailure('groq', 'model-a', null, 'INVALID_RESPONSE', 9000);
    assert.deepEqual(orderModelsByHealth('groq', models), ['model-b', 'model-a']);
    // Sukses mereset kegagalan beruntun; urutan kembali ke konfigurasi
    // selama tidak ada bukti latensi pembanding yang cukup.
    recordModelSuccess('groq', 'model-a', 1000);
    assert.deepEqual(orderModelsByHealth('groq', models), models);
  });

  it('model jauh lebih lambat dengan sampel cukup digeser ke belakang', () => {
    clearProviderEnv();
    const models = ['model-lambat', 'model-cepat'];
    for (let i = 0; i < 3; i += 1) {
      recordModelSuccess('openrouter', 'model-lambat', 10000);
      recordModelSuccess('openrouter', 'model-cepat', 1000);
    }
    // Tingkat kegagalan sama (0) -> tidak digeser hanya karena latensi.
    assert.deepEqual(orderModelsByHealth('openrouter', models), models);
    recordModelFailure('openrouter', 'model-lambat', null, 'INVALID_RESPONSE', 10000);
    assert.deepEqual(orderModelsByHealth('openrouter', models), ['model-cepat', 'model-lambat']);
  });

  it('diagnostics modelHealth tanpa nilai key', () => {
    clearProviderEnv();
    process.env.OPENROUTER_API_KEY = 'super-secret-key-value';
    recordModelSuccess('openrouter', 'openrouter/free', 1234);
    recordModelFailure('openrouter', 'z-ai/glm-5.3:free', 429, 'HTTP_429', 500);
    const statuses = getModelHealthStatuses();
    const free = statuses.find((m) => m.model === 'openrouter/free');
    assert.equal(free?.provider, 'openrouter');
    assert.equal(free?.successes, 1);
    assert.equal(free?.avgLatencyMs, 1234);
    const glm = statuses.find((m) => m.model === 'z-ai/glm-5.3:free');
    assert.equal(glm?.coolingDown, true);
    assert.equal(glm?.failures, 1);
    assert.equal(JSON.stringify(statuses).includes('super-secret-key-value'), false);
  });
});

describe('Requesty free-only provider', () => {
  it('default base URL + hanya model free non-training; override di luar allowlist diabaikan', () => {
    clearProviderEnv();
    assert.equal(serverConfig.requestyBaseUrl, 'https://router.requesty.ai/v1');
    assert.deepEqual(serverConfig.requestyModels, ['google/gemma-4-31b-it']);
    assert.equal(hasRequestyConfig(), false);
    // Model free training-permitted dan model berbayar tidak boleh masuk.
    assert.deepEqual(
      resolveRequestyModels('nvidia/nemotron-3.5-lightning-30b-a3b,openai/gpt-5'),
      ['google/gemma-4-31b-it']
    );
    process.env.REQUESTY_MODELS = 'nvidia/nemotron-3-ultra-550b-a55b,google/gemma-4-31b-it';
    assert.deepEqual(serverConfig.requestyModels, ['google/gemma-4-31b-it']);
  });

  it('tanpa REQUESTY_API_KEY nonaktif tanpa fetch, fallback lanjut ke OpenAI', async () => {
    clearProviderEnv();
    const direct = await callRequestyChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(direct.ok, false);
    assert.equal(direct.errorCode, 'NOT_CONFIGURED');

    process.env.OPENAI_API_KEY = 'test-openai-key';
    const urls: string[] = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response(
        JSON.stringify({ model: 'gpt-4o-mini', choices: [{ message: { content: 'dari OpenAI' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const out = await generateChatCompletion({ prompt: 'Halo' });
    assert.equal(out.routeSource, 'openai-fallback');
    assert.deepEqual(urls, ['https://api.openai.com/v1/chat/completions']);
  });

  it('urutan fallback: OpenRouter gagal -> Requesty menjawab, OpenAI tidak disentuh', async () => {
    clearProviderEnv();
    process.env.OPENROUTER_API_KEY = 'test-key';
    process.env.OPENROUTER_MODELS = 'model-x';
    process.env.REQUESTY_API_KEY = 'test-requesty-key';
    process.env.OPENAI_API_KEY = 'test-openai-key';
    const urls: string[] = [];
    const models: string[] = [];
    globalThis.fetch = async (url, init) => {
      urls.push(String(url));
      models.push((JSON.parse(String((init as RequestInit).body)) as { model: string }).model);
      if (String(url).includes('openrouter')) return new Response('down', { status: 503 });
      return new Response(
        JSON.stringify({ model: 'google/gemma-4-31b-it', choices: [{ message: { content: 'dari Requesty' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const out = await generateChatCompletion({ prompt: 'Halo' });
    assert.equal(out.routeSource, 'requesty');
    assert.equal(out.text, 'dari Requesty');
    assert.deepEqual(urls, [
      'https://openrouter.ai/api/v1/chat/completions',
      'https://router.requesty.ai/v1/chat/completions',
    ]);
    assert.deepEqual(models, ['model-x', 'google/gemma-4-31b-it']);
  });

  it('LLM_PRIMARY_PROVIDER=requesty menaikkan Requesty ke depan untuk tes live', async () => {
    clearProviderEnv();
    process.env.LLM_PRIMARY_PROVIDER = 'requesty';
    assert.deepEqual(resolveLlmProviderPriority(), [
      'requesty',
      'groq',
      'gemini',
      'openrouter',
      'cloudflare',
      'openai',
    ]);
    process.env.REQUESTY_API_KEY = 'test-requesty-key';
    process.env.GROQ_API_KEY = 'gsk-test';
    const urls: string[] = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response(
        JSON.stringify({ model: 'google/gemma-4-31b-it', choices: [{ message: { content: 'forced' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const out = await generateChatCompletion({ prompt: 'Halo' });
    assert.equal(out.routeSource, 'requesty');
    assert.deepEqual(urls, ['https://router.requesty.ai/v1/chat/completions']);
  });

  it('401 meng-cooldown provider Requesty 5 menit + diagnostics tanpa nilai key', async () => {
    clearProviderEnv();
    process.env.REQUESTY_API_KEY = 'super-secret-requesty-key';
    let fetches = 0;
    globalThis.fetch = async () => {
      fetches += 1;
      return new Response('unauthorized', { status: 401 });
    };
    const first = await callRequestyChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(first.ok, false);
    assert.equal(first.errorCode, 'HTTP_401');
    assert.equal(getProviderCooldownRemainingMs('requesty') > 290_000, true);
    assert.equal(getLlmDiagnostics().lastRequestyErrorCode, 'HTTP_401');
    const second = await callRequestyChatCompletion({
      messages: [{ role: 'user', content: 'halo lagi' }],
      temperature: 0.2,
    });
    assert.equal(second.errorCode, 'COOLDOWN');
    assert.equal(fetches, 1);
    const health = getModelHealthStatuses().find((m) => m.provider === 'requesty');
    assert.equal(health?.model, 'google/gemma-4-31b-it');
    assert.equal(JSON.stringify(getModelHealthStatuses()).includes('super-secret-requesty-key'), false);
    assert.equal(JSON.stringify(getProviderCooldowns()).includes('super-secret-requesty-key'), false);
  });

  it('stream delta lewat Requesty saat dipaksa jadi provider utama', async () => {
    clearProviderEnv();
    process.env.LLM_PRIMARY_PROVIDER = 'requesty';
    process.env.REQUESTY_API_KEY = 'test-requesty-key';
    globalThis.fetch = async (url) => {
      assert.equal(String(url), 'https://router.requesty.ai/v1/chat/completions');
      const body =
        'data: {"choices":[{"delta":{"content":"Ha"}}]}\n\n' +
        'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n' +
        'data: [DONE]\n\n';
      return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };
    const deltas: string[] = [];
    const out = await generateChatCompletionStream({ prompt: 'Halo' }, (d) => deltas.push(d));
    assert.equal(out.routeSource, 'requesty');
    assert.equal(out.text, 'Halo');
    assert.deepEqual(deltas, ['Ha', 'lo']);
  });
});

describe('Cloudflare Workers AI text provider', () => {
  it('default model hemat + allowlist menolak model mahal di luar daftar', () => {
    clearProviderEnv();
    assert.deepEqual(serverConfig.cloudflareTextModels, ['@cf/google/gemma-4-26b-a4b-it']);
    assert.equal(serverConfig.cloudflareTextBaseUrl, '');
    assert.equal(hasCloudflareTextConfig(), false);
    assert.deepEqual(resolveCloudflareTextModels('@cf/moonshotai/kimi-k2.6'), [
      '@cf/google/gemma-4-26b-a4b-it',
    ]);
    process.env.CLOUDFLARE_TEXT_MODEL = '@cf/zai-org/glm-4.7-flash,@cf/moonshotai/kimi-k2.6';
    assert.deepEqual(serverConfig.cloudflareTextModels, ['@cf/zai-org/glm-4.7-flash']);
  });

  it('tanpa kredensial nonaktif tanpa fetch, fallback lanjut ke OpenAI', async () => {
    clearProviderEnv();
    const direct = await callCloudflareChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(direct.ok, false);
    assert.equal(direct.errorCode, 'NOT_CONFIGURED');

    process.env.OPENAI_API_KEY = 'sk-test-openai';
    const urls: string[] = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response(
        JSON.stringify({ model: 'gpt-4o-mini', choices: [{ message: { content: 'dari OpenAI' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const out = await generateChatCompletion({ prompt: 'Halo' });
    assert.equal(out.routeSource, 'openai-fallback');
    assert.deepEqual(urls, ['https://api.openai.com/v1/chat/completions']);
  });

  it('urutan fallback: Requesty nonaktif -> Cloudflare menjawab, OpenAI tidak disentuh', async () => {
    clearProviderEnv();
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct-test-123';
    process.env.CLOUDFLARE_API_TOKEN = 'super-secret-cf-token';
    process.env.OPENAI_API_KEY = 'sk-test-openai';
    const urls: string[] = [];
    const bodies: Array<Record<string, unknown>> = [];
    globalThis.fetch = async (url, init) => {
      urls.push(String(url));
      bodies.push(JSON.parse(String((init as RequestInit).body)) as Record<string, unknown>);
      return new Response(
        JSON.stringify({
          model: '@cf/google/gemma-4-26b-a4b-it',
          choices: [{ message: { content: 'dari Cloudflare' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const out = await generateChatCompletion({ prompt: 'Halo' });
    assert.equal(out.routeSource, 'cloudflare');
    assert.equal(out.text, 'dari Cloudflare');
    assert.deepEqual(urls, [
      'https://api.cloudflare.com/client/v4/accounts/acct-test-123/ai/v1/chat/completions',
    ]);
    assert.equal(bodies[0].model, '@cf/google/gemma-4-26b-a4b-it');
    assert.deepEqual(bodies[0].chat_template_kwargs, { enable_thinking: false });
  });

  it('LLM_PRIMARY_PROVIDER=cloudflare menaikkan Cloudflare ke depan untuk tes live', async () => {
    clearProviderEnv();
    process.env.LLM_PRIMARY_PROVIDER = 'cloudflare';
    assert.deepEqual(resolveLlmProviderPriority(), [
      'cloudflare',
      'groq',
      'gemini',
      'openrouter',
      'requesty',
      'openai',
    ]);
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct-test-123';
    process.env.CLOUDFLARE_API_TOKEN = 'super-secret-cf-token';
    process.env.GROQ_API_KEY = 'gsk-test';
    const urls: string[] = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return new Response(
        JSON.stringify({
          model: '@cf/google/gemma-4-26b-a4b-it',
          choices: [{ message: { content: 'forced' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };
    const out = await generateChatCompletion({ prompt: 'Halo' });
    assert.equal(out.routeSource, 'cloudflare');
    assert.deepEqual(urls, [
      'https://api.cloudflare.com/client/v4/accounts/acct-test-123/ai/v1/chat/completions',
    ]);
  });

  it('403 meng-cooldown provider Cloudflare 5 menit + diagnostics tanpa token/account', async () => {
    clearProviderEnv();
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct-test-123';
    process.env.CLOUDFLARE_API_TOKEN = 'super-secret-cf-token';
    let fetches = 0;
    globalThis.fetch = async () => {
      fetches += 1;
      return new Response('forbidden', { status: 403 });
    };
    const first = await callCloudflareChatCompletion({
      messages: [{ role: 'user', content: 'halo' }],
      temperature: 0.2,
    });
    assert.equal(first.ok, false);
    assert.equal(first.errorCode, 'HTTP_403');
    assert.equal(getProviderCooldownRemainingMs('cloudflare') > 290_000, true);
    assert.equal(getLlmDiagnostics().lastCloudflareErrorCode, 'HTTP_403');
    const second = await callCloudflareChatCompletion({
      messages: [{ role: 'user', content: 'halo lagi' }],
      temperature: 0.2,
    });
    assert.equal(second.errorCode, 'COOLDOWN');
    assert.equal(fetches, 1);
    const health = getModelHealthStatuses().find((m) => m.provider === 'cloudflare');
    assert.equal(health?.model, '@cf/google/gemma-4-26b-a4b-it');
    const diagJson = JSON.stringify([getModelHealthStatuses(), getProviderCooldowns()]);
    assert.equal(diagJson.includes('super-secret-cf-token'), false);
    assert.equal(diagJson.includes('acct-test-123'), false);
  });

  it('stream delta lewat Cloudflare saat dipaksa jadi provider utama', async () => {
    clearProviderEnv();
    process.env.LLM_PRIMARY_PROVIDER = 'cloudflare';
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct-test-123';
    process.env.CLOUDFLARE_API_TOKEN = 'super-secret-cf-token';
    globalThis.fetch = async (url) => {
      assert.equal(
        String(url),
        'https://api.cloudflare.com/client/v4/accounts/acct-test-123/ai/v1/chat/completions'
      );
      const body =
        'data: {"choices":[{"delta":{"content":"Ha"}}]}\n\n' +
        'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n' +
        'data: [DONE]\n\n';
      return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };
    const deltas: string[] = [];
    const out = await generateChatCompletionStream({ prompt: 'Halo' }, (d) => deltas.push(d));
    assert.equal(out.routeSource, 'cloudflare');
    assert.equal(out.text, 'Halo');
    assert.deepEqual(deltas, ['Ha', 'lo']);
  });
});
