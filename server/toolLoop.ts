// Loop tool Tier 3 Agentik (harness tahap 2).
//
// Model ditawari HANYA tool `riset-web` dari registry dan boleh
// memanggilnya maks 3 kali: model meminta tool, BFF mengeksekusi lewat
// executeTool registry (validasi skema, guardCost/kuota, flag
// approval), hasil tool kembali ke model, lalu model menjawab atau
// meminta riset lanjutan. Langkah terakhir tool dicabut dan model
// diminta menjawab berdasarkan hasil yang sudah ada.
//
// Pagar: batas iterasi, deteksi doom-loop (panggilan identik
// berulang), dan anggaran waktu total. Bila tidak ada provider yang
// menjawab tool-aware, outcome `unavailable` dan pemanggil fallback ke
// perilaku riset deterministik lama — tidak gagal total.

import {
  generateToolAwareCompletion,
  type LlmFunctionTool,
  type LlmMessage,
  type ToolAwareCompletionResult,
} from './omnirouteClient.ts';
import { isToolOfferable, type ToolPermissionContext } from './toolPermission.ts';
import {
  executeTool,
  getTool,
  type ToolExecuteContext,
  type ToolExecuteDeps,
  type ToolExecuteResult,
} from './toolRegistry.ts';

export const RESEARCH_TOOL_ID = 'riset-web';
export const MAX_TOOL_ITERATIONS = 3;
export const TOOL_LOOP_TOTAL_TIMEOUT_MS = 90_000;

export interface ToolLoopCitation {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  verified: boolean;
}

export interface ToolLoopTraceEvent {
  toolId: string;
  iteration: number;
  status: 'done' | 'failed' | 'skipped';
  durationMs: number;
  note: string;
}

export type ToolLoopOutcome =
  | 'answered'
  | 'answered-no-tool'
  | 'quota-blocked'
  | 'unavailable'
  | 'doom-loop'
  | 'max-iterations'
  | 'timeout';

export interface ToolLoopResult {
  outcome: ToolLoopOutcome;
  text: string;
  citations: ToolLoopCitation[];
  routeSource: string;
  model: string;
  toolCallsExecuted: number;
  iterations: number;
  trace: ToolLoopTraceEvent[];
}

export interface ToolLoopDeps {
  completion?: (params: {
    messages: LlmMessage[];
    tools: LlmFunctionTool[];
  }) => Promise<ToolAwareCompletionResult>;
  execute?: (
    id: string,
    input: unknown,
    ctx: ToolExecuteContext,
    deps: ToolExecuteDeps
  ) => Promise<ToolExecuteResult>;
  toolDeps?: ToolExecuteDeps;
  now?: () => number;
}

/** Skema function calling riset-web persis dari registry satu pintu. */
export function researchFunctionTool(
  permissionCtx: ToolPermissionContext = { tier: 'agentic_full' }
): LlmFunctionTool | null {
  const tool = getTool(RESEARCH_TOOL_ID);
  if (!tool || tool.status !== 'aktif') return null;
  // Tool deny tidak ditawarkan ke model sama sekali (tahap 4).
  if (!isToolOfferable(tool, permissionCtx)) return null;
  return {
    type: 'function',
    function: {
      name: tool.id,
      description: tool.description,
      parameters: tool.inputSchema as unknown as Record<string, unknown>,
    },
  };
}

function normalizeSignature(name: string, argsJson: string): string {
  let normalized = argsJson.trim().toLowerCase().replace(/\s+/g, ' ');
  try {
    const parsed = JSON.parse(argsJson) as Record<string, unknown>;
    normalized = JSON.stringify(
      Object.fromEntries(
        Object.entries(parsed)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => [k, typeof v === 'string' ? v.trim().toLowerCase() : v])
      )
    );
  } catch {
    // arguments rusak: tanda tangan mentah tetap dipakai untuk doom-loop.
  }
  return `${name}:${normalized}`;
}

interface ResearchToolPayload {
  summary?: unknown;
  citations?: unknown;
}

function collectCitations(
  payload: ResearchToolPayload,
  into: ToolLoopCitation[],
  seenUrls: Set<string>
): Array<{ n: number; title: string; url: string; domain: string; snippet: string }> {
  const added: Array<{ n: number; title: string; url: string; domain: string; snippet: string }> =
    [];
  if (!Array.isArray(payload.citations)) return added;
  for (const raw of payload.citations) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;
    const url = typeof rec.url === 'string' ? rec.url : '';
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    const citation: ToolLoopCitation = {
      title: typeof rec.title === 'string' ? rec.title : url,
      url,
      domain: typeof rec.domain === 'string' ? rec.domain : '',
      snippet: typeof rec.snippet === 'string' ? rec.snippet : '',
      verified: rec.verified === true,
    };
    into.push(citation);
    added.push({
      n: into.length,
      title: citation.title,
      url: citation.url,
      domain: citation.domain,
      snippet: citation.snippet.slice(0, 300),
    });
  }
  return added;
}

export async function runResearchToolLoop(params: {
  systemInstruction: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  prompt: string;
  userId: string;
  req?: ToolExecuteContext['req'];
  /** Konteks permission tahap 4; bawaan Tier 3 Agentik. */
  permission?: ToolPermissionContext;
  maxToolIterations?: number;
  totalTimeoutMs?: number;
  deps?: ToolLoopDeps;
}): Promise<ToolLoopResult> {
  const deps = params.deps ?? {};
  const now = deps.now ?? Date.now;
  const completion =
    deps.completion ??
    ((input: { messages: LlmMessage[]; tools: LlmFunctionTool[] }) =>
      generateToolAwareCompletion({ messages: input.messages, tools: input.tools }));
  const execute = deps.execute ?? executeTool;
  const maxToolIterations = Math.max(
    1,
    Math.min(MAX_TOOL_ITERATIONS, params.maxToolIterations ?? MAX_TOOL_ITERATIONS)
  );
  const deadline = now() + (params.totalTimeoutMs ?? TOOL_LOOP_TOTAL_TIMEOUT_MS);

  const trace: ToolLoopTraceEvent[] = [];
  const citations: ToolLoopCitation[] = [];
  const seenUrls = new Set<string>();
  const seenSignatures = new Set<string>();
  let toolCallsExecuted = 0;
  let lastSummary = '';
  let routeSource = 'local-safe';
  let model = 'offline-safe';

  const permissionCtx: ToolPermissionContext = params.permission ?? { tier: 'agentic_full' };
  const functionTool = researchFunctionTool(permissionCtx);
  if (!functionTool) {
    return {
      outcome: 'unavailable',
      text: '',
      citations,
      routeSource,
      model,
      toolCallsExecuted,
      iterations: 0,
      trace,
    };
  }

  const messages: LlmMessage[] = [
    { role: 'system', content: params.systemInstruction },
    ...params.history.map((turn) => ({ role: turn.role, content: turn.content }) as LlmMessage),
    { role: 'user', content: params.prompt },
  ];

  const finish = (outcome: ToolLoopOutcome, text: string, iterations: number): ToolLoopResult => ({
    outcome,
    text,
    citations,
    routeSource,
    model,
    toolCallsExecuted,
    iterations,
    trace,
  });

  let forceFinalAnswer = false;
  let doomLoop = false;

  for (let iteration = 1; iteration <= maxToolIterations + 1; iteration += 1) {
    if (now() > deadline) {
      trace.push({
        toolId: RESEARCH_TOOL_ID,
        iteration,
        status: 'skipped',
        durationMs: 0,
        note: 'Anggaran waktu loop tool habis; berhenti dan memakai hasil yang ada.',
      });
      return finish('timeout', lastSummary, iteration - 1);
    }

    const offerTools = !forceFinalAnswer && iteration <= maxToolIterations;
    if (!offerTools && toolCallsExecuted > 0) {
      messages.push({
        role: 'user',
        content:
          'Berhenti memanggil tool. Jawab sekarang berdasarkan hasil riset di atas. ATURAN SITASI WAJIB: setiap kalimat yang memuat angka, harga, persen, atau tanggal HARUS diakhiri penanda [n] dari sumber yang benar-benar memuat angka/tanggal itu, contoh: "Harga emas Rp2.160.694 per gram [1]." Dilarang angka/tanggal tanpa penanda dan dilarang mengarang sumber lain. Angka turunan hasil hitungan/konversi (mis. per gram dari per ons, selisih/persen dua harga) wajib dinyatakan sebagai hitungan dari angka sumber asalnya dengan penanda sumber itu, contoh: "Setara sekitar Rp69.000 per gram (hasil hitungan dari harga per ons [1])." Dilarang menyajikan angka turunan seolah dikutip langsung; bila tidak bisa ditelusur ke sumber, jangan tulis angkanya.',
      });
    }

    const startedAt = now();
    const result = await completion({
      messages,
      tools: offerTools ? [functionTool] : [],
    });
    if (!result.ok) {
      trace.push({
        toolId: RESEARCH_TOOL_ID,
        iteration,
        status: 'failed',
        durationMs: Math.max(0, now() - startedAt),
        note: 'Tidak ada provider yang menjawab panggilan tool-aware.',
      });
      // Sudah ada hasil riset: pakai ringkasannya daripada riset ulang
      // (menghindari kuota dobel). Belum ada: pemanggil fallback lama.
      return finish(
        toolCallsExecuted > 0 ? 'answered' : 'unavailable',
        toolCallsExecuted > 0 ? lastSummary : '',
        iteration
      );
    }
    routeSource = result.routeSource;
    model = result.model;

    if (result.toolCalls.length === 0) {
      return finish(
        toolCallsExecuted > 0 ? 'answered' : 'answered-no-tool',
        result.text,
        iteration
      );
    }

    if (!offerTools) {
      // Model tetap meminta tool pada langkah final: abaikan panggilan
      // dan pakai teks/ringkasan yang ada.
      trace.push({
        toolId: RESEARCH_TOOL_ID,
        iteration,
        status: 'skipped',
        durationMs: Math.max(0, now() - startedAt),
        note: 'Panggilan tool pada langkah final diabaikan; batas iterasi tercapai.',
      });
      return finish(
        doomLoop ? 'doom-loop' : 'max-iterations',
        result.text.trim() || lastSummary,
        iteration
      );
    }

    messages.push({
      role: 'assistant',
      content: result.text || '',
      tool_calls: result.toolCalls,
    });

    for (const call of result.toolCalls) {
      const callStartedAt = now();
      const signature = normalizeSignature(call.function.name, call.function.arguments);
      if (call.function.name !== RESEARCH_TOOL_ID) {
        trace.push({
          toolId: call.function.name,
          iteration,
          status: 'skipped',
          durationMs: 0,
          note: 'Tool di luar daftar yang ditawarkan ditolak.',
        });
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          name: call.function.name,
          content: JSON.stringify({
            error: 'TOOL_NOT_OFFERED',
            message: 'Tool ini tidak ditawarkan pada jalur ini.',
          }),
        });
        continue;
      }
      if (seenSignatures.has(signature)) {
        doomLoop = true;
        forceFinalAnswer = true;
        trace.push({
          toolId: RESEARCH_TOOL_ID,
          iteration,
          status: 'skipped',
          durationMs: 0,
          note: 'Doom-loop terdeteksi: panggilan tool identik berulang dihentikan.',
        });
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          name: RESEARCH_TOOL_ID,
          content: JSON.stringify({
            error: 'DOOM_LOOP',
            message:
              'Panggilan riset yang sama sudah dijalankan. Gunakan hasil sebelumnya dan jawab sekarang.',
          }),
        });
        continue;
      }
      seenSignatures.add(signature);

      let input: unknown;
      try {
        input = JSON.parse(call.function.arguments || '{}');
      } catch {
        input = null;
      }
      const executed = await execute(
        RESEARCH_TOOL_ID,
        input,
        { req: params.req, userId: params.userId, permission: permissionCtx },
        deps.toolDeps ?? {}
      );
      if (!executed.ok) {
        trace.push({
          toolId: RESEARCH_TOOL_ID,
          iteration,
          status: 'failed',
          durationMs: Math.max(0, now() - callStartedAt),
          note: `Eksekusi tool gagal (${executed.error.code}, permission ${executed.permission?.effect ?? 'allow'}).`,
        });
        if (executed.error.status === 429) {
          return finish('quota-blocked', executed.error.message, iteration);
        }
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          name: RESEARCH_TOOL_ID,
          content: JSON.stringify({
            error: executed.error.code,
            message: executed.error.message,
            ...(executed.error.issues ? { issues: executed.error.issues } : {}),
          }),
        });
        continue;
      }

      toolCallsExecuted += 1;
      const payload = (executed.result ?? {}) as ResearchToolPayload;
      const summary = typeof payload.summary === 'string' ? payload.summary : '';
      if (summary) lastSummary = summary;
      const added = collectCitations(payload, citations, seenUrls);
      trace.push({
        toolId: RESEARCH_TOOL_ID,
        iteration,
        status: 'done',
        durationMs: Math.max(0, now() - callStartedAt),
        note: `Tool riset-web dijalankan (permission ${executed.permission?.effect ?? 'allow'}, ${added.length} sitasi baru, total ${citations.length}).`,
      });
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        name: RESEARCH_TOOL_ID,
        content: JSON.stringify({
          summary: summary.slice(0, 6000),
          citations: added,
        }),
      });
    }
  }

  return finish(doomLoop ? 'doom-loop' : 'max-iterations', lastSummary, maxToolIterations + 1);
}
