import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldOfferResearchTool } from '../orchestrator.ts';
import { parseLlmToolCalls, buildGeminiToolContents } from '../omnirouteClient.ts';
import { runResearchToolLoop, type ToolLoopDeps } from '../toolLoop.ts';
import type { ToolAwareCompletionResult } from '../omnirouteClient.ts';

const CITATION = {
  title: 'Sumber Uji',
  url: 'https://example.com/berita',
  domain: 'example.com',
  snippet: 'Isi sumber uji.',
  verified: true,
};

function completionResult(
  partial: Partial<ToolAwareCompletionResult>
): ToolAwareCompletionResult {
  return {
    ok: true,
    text: '',
    toolCalls: [],
    routeSource: 'groq',
    model: 'model-uji',
    latencyMs: 1,
    ...partial,
  };
}

function toolCall(query: string, id = 'call-1') {
  return {
    id,
    type: 'function' as const,
    function: { name: 'riset-web', arguments: JSON.stringify({ query }) },
  };
}

function mockExecute(calls: unknown[]): NonNullable<ToolLoopDeps['execute']> {
  return async (id, input) => {
    calls.push({ id, input });
    return {
      ok: true,
      toolId: id,
      result: {
        query: (input as { query: string }).query,
        summary: 'Ringkasan hasil riset uji.',
        citations: [CITATION],
        routeSource: 'tavily',
      },
    };
  };
}

const BASE = {
  systemInstruction: 'Kamu NawakAi.',
  history: [],
  prompt: 'Riset berita terbaru soal harga beras',
  userId: 'user-uji',
};

test('gerbang Tier: hanya Tier 3 intent riset yang ditawari tool', () => {
  assert.equal(shouldOfferResearchTool('agentic_full', 'research'), true);
  assert.equal(shouldOfferResearchTool('fast_agent', 'research'), false);
  assert.equal(shouldOfferResearchTool('thinking_agent', 'research'), false);
  assert.equal(shouldOfferResearchTool('agentic_full', 'studio'), false);
  assert.equal(shouldOfferResearchTool('agentic_full', 'ngobrol'), false);
  assert.equal(shouldOfferResearchTool('nawak_clone_11_stage', 'research'), false);
});

test('model memanggil riset lalu menjawab dengan sitasi', async () => {
  const executed: unknown[] = [];
  const offeredTools: string[][] = [];
  let turn = 0;
  const result = await runResearchToolLoop({
    ...BASE,
    deps: {
      execute: mockExecute(executed),
      completion: async ({ tools }) => {
        offeredTools.push(tools.map((t) => t.function.name));
        turn += 1;
        return turn === 1
          ? completionResult({ toolCalls: [toolCall('harga beras terbaru')] })
          : completionResult({ text: 'Harga beras naik menurut sumber [1].' });
      },
    },
  });
  assert.equal(result.outcome, 'answered');
  assert.equal(result.toolCallsExecuted, 1);
  assert.equal(result.citations.length, 1);
  assert.equal(result.citations[0].url, CITATION.url);
  assert.match(result.text, /\[1\]/);
  assert.deepEqual(offeredTools[0], ['riset-web']);
  assert.equal(executed.length, 1);
});

test('model tidak memanggil tool: answered-no-tool untuk fallback deterministik', async () => {
  const result = await runResearchToolLoop({
    ...BASE,
    deps: {
      execute: mockExecute([]),
      completion: async () => completionResult({ text: 'Jawaban langsung tanpa riset.' }),
    },
  });
  assert.equal(result.outcome, 'answered-no-tool');
  assert.equal(result.toolCallsExecuted, 0);
  assert.equal(result.citations.length, 0);
});

test('provider tanpa jawaban tool-aware: unavailable, bukan gagal total', async () => {
  const result = await runResearchToolLoop({
    ...BASE,
    deps: {
      execute: mockExecute([]),
      completion: async () =>
        completionResult({ ok: false, routeSource: 'local-safe', errorCode: 'NO_PROVIDER_ANSWERED' }),
    },
  });
  assert.equal(result.outcome, 'unavailable');
  assert.equal(result.toolCallsExecuted, 0);
});

test('doom-loop: panggilan identik berulang dihentikan, tool jalan sekali', async () => {
  const executed: unknown[] = [];
  let turn = 0;
  const result = await runResearchToolLoop({
    ...BASE,
    deps: {
      execute: mockExecute(executed),
      completion: async ({ tools }) => {
        turn += 1;
        if (tools.length === 0) {
          return completionResult({ text: 'Jawaban final dari hasil riset [1].' });
        }
        return completionResult({ toolCalls: [toolCall('harga beras terbaru', `call-${turn}`)] });
      },
    },
  });
  assert.equal(executed.length, 1);
  assert.equal(result.toolCallsExecuted, 1);
  assert.match(result.text, /Jawaban final/);
  assert.ok(result.trace.some((event) => /Doom-loop/.test(event.note)));
});

test('batas iterasi tercapai: langkah final tanpa tool, model merangkum', async () => {
  const executed: unknown[] = [];
  let turn = 0;
  const offeredCounts: number[] = [];
  const result = await runResearchToolLoop({
    ...BASE,
    maxToolIterations: 3,
    deps: {
      execute: mockExecute(executed),
      completion: async ({ tools }) => {
        offeredCounts.push(tools.length);
        turn += 1;
        if (tools.length === 0) {
          return completionResult({ text: 'Rangkuman final [1].' });
        }
        return completionResult({ toolCalls: [toolCall(`query berbeda ${turn}`, `call-${turn}`)] });
      },
    },
  });
  assert.equal(result.toolCallsExecuted, 3);
  assert.deepEqual(offeredCounts, [1, 1, 1, 0]);
  assert.match(result.text, /Rangkuman final/);
});

test('kuota riset habis: error jujur quota-blocked', async () => {
  const result = await runResearchToolLoop({
    ...BASE,
    deps: {
      execute: async (id) => ({
        ok: false,
        toolId: id,
        error: { code: 'QUOTA_EXCEEDED', message: 'Kuota riset hari ini habis.', status: 429 },
      }),
      completion: async () =>
        completionResult({ toolCalls: [toolCall('harga beras terbaru')] }),
    },
  });
  assert.equal(result.outcome, 'quota-blocked');
  assert.match(result.text, /Kuota riset/);
  assert.equal(result.toolCallsExecuted, 0);
});

test('tool di luar daftar ditolak, tidak dieksekusi', async () => {
  const executed: unknown[] = [];
  let turn = 0;
  const result = await runResearchToolLoop({
    ...BASE,
    deps: {
      execute: mockExecute(executed),
      completion: async () => {
        turn += 1;
        return turn === 1
          ? completionResult({
              toolCalls: [
                {
                  id: 'call-x',
                  type: 'function' as const,
                  function: { name: 'buat-gambar', arguments: '{"prompt":"kucing"}' },
                },
              ],
            })
          : completionResult({ text: 'Baik, kujawab tanpa tool itu.' });
      },
    },
  });
  assert.equal(executed.length, 0);
  assert.equal(result.outcome, 'answered-no-tool');
});

test('parse tool_calls defensif dan konversi Gemini functionResponse', () => {
  const parsed = parseLlmToolCalls([
    { id: 'a', function: { name: 'riset-web', arguments: '{"query":"x"}' } },
    { function: { name: '', arguments: '{}' } },
    { function: { name: 'riset-web', arguments: { query: 'y' } } },
    'rusak',
  ]);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[1].function.arguments, '{"query":"y"}');
  assert.ok(parsed[1].id.length > 0);

  const contents = buildGeminiToolContents([
    { role: 'system', content: 'sistem' },
    { role: 'user', content: 'halo' },
    {
      role: 'assistant',
      content: '',
      tool_calls: [
        { id: 'a', type: 'function', function: { name: 'riset-web', arguments: '{"query":"x"}' } },
      ],
    },
    { role: 'tool', tool_call_id: 'a', name: 'riset-web', content: '{"summary":"hasil"}' },
  ]);
  assert.equal(contents.length, 3);
  assert.equal(contents[1].role, 'model');
  assert.ok('functionCall' in contents[1].parts[0]);
  assert.ok('functionResponse' in contents[2].parts[0]);
});
