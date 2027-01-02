// Registry tool server satu pintu (harness tahap 1).
//
// Fondasi agar kemampuan BFF terinventaris di satu tempat dengan skema
// input, scope, kuota, dan flag approval yang seragam. Tool pertama yang
// benar-benar terhubung ke executor yang ada adalah riset web
// (baca-saja); tool lain terdaftar sebagai inventaris jujur sampai
// executor-nya disambungkan. Sejak harness tahap 4 executeTool
// mengevaluasi permission per tool (toolPermission.ts) sebelum executor
// jalan: deny berhenti, ask berhenti menunggu persetujuan, allow lanjut
// ke guardCost/kuota.

import { guardCost, type CostGuardResult, type QuotaKind } from './jobQueue.ts';
import {
  evaluateToolPermission,
  type ToolPermissionContext,
  type ToolPermissionDecision,
  type ToolPermissionRule,
} from './toolPermission.ts';
import { runLiveWebResearch, type ResearchSearchResult } from './webSearch.ts';
import {
  applyWorkspacePatch,
  listWorkspaceFiles,
  previewWorkspacePatch,
  readWorkspaceFile,
  searchWorkspaceText,
} from './studioPatch.ts';
import { enqueueStudioJob, getStudioJob, workerConfigured } from './studioWorker.ts';

export type ToolStatus = 'aktif' | 'terdaftar' | 'blueprint';

export interface ToolInputSchema {
  type: 'object';
  properties: Record<
    string,
    {
      type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
      description: string;
      minLength?: number;
      maxLength?: number;
      minimum?: number;
      maximum?: number;
      enum?: string[];
      items?: { type: 'string' | 'number' | 'integer' | 'boolean' };
    }
  >;
  required: string[];
  additionalProperties: false;
}

export interface ToolDefinition {
  id: string;
  label: string;
  description: string;
  status: ToolStatus;
  /** true bila tool hanya membaca, tidak mengubah data pengguna. */
  readOnly: boolean;
  /** true bila eksekusi oleh model (tahap 2) wajib persetujuan pengguna. */
  requiresApproval: boolean;
  scopes: string[];
  quotaKind: QuotaKind | null;
  quotaCost: number;
  inputSchema: ToolInputSchema;
}

interface ToolEntry extends ToolDefinition {
  executor?: (
    input: Record<string, unknown>,
    ctx: ToolExecuteContext,
    deps: ToolExecuteDeps
  ) => Promise<unknown>;
}

export interface ToolExecuteContext {
  req?: { auth?: { sub: string } | null; ip?: string };
  userId?: string;
  /** Persetujuan pengguna yang sudah diberikan (mis. gerbang Studio). */
  approved?: boolean;
  /** Konteks permission tahap 4: tier/role/tenant/surface pemanggil. */
  permission?: ToolPermissionContext;
}

export interface ToolExecuteDeps {
  /** Aturan permission pengganti untuk test; produksi memakai bawaan. */
  permissionRules?: ToolPermissionRule[];
  researchExecutor?: (params: { userId?: string; query: string }) => Promise<ResearchSearchResult>;
  guard?: (
    req: { auth?: { sub: string } | null; ip?: string },
    opts: { scope: string; quotaKind?: QuotaKind; consumeQuota?: boolean }
  ) => Promise<CostGuardResult>;
}

export interface ToolApprovalRequired {
  toolId: string;
  label: string;
  /** Ringkasan dampak untuk ditampilkan klien; tanpa isi input/PII. */
  impact: string;
  quotaKind: QuotaKind | null;
  quotaCost: number;
}

export type ToolExecuteResult =
  | { ok: true; toolId: string; result: unknown; permission: ToolPermissionDecision }
  | {
      ok: false;
      toolId: string;
      error: { code: string; message: string; status: number; issues?: string[] };
      permission?: ToolPermissionDecision;
      approvalRequired?: ToolApprovalRequired;
    };

const TOOLS: ToolEntry[] = [
  {
    id: 'riset-web',
    label: 'Riset Web',
    description:
      'Mencari informasi terbaru di web dan mengembalikan ringkasan beserta sitasi sumber yang benar-benar ditemukan.',
    status: 'aktif',
    readOnly: true,
    requiresApproval: false,
    scopes: ['research'],
    quotaKind: 'research',
    quotaCost: 1,
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Pertanyaan atau kata kunci riset dalam bahasa pengguna.',
          minLength: 3,
          maxLength: 500,
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
    executor: async (input, ctx, deps) => {
      const run = deps.researchExecutor ?? runLiveWebResearch;
      const result = await run({ userId: ctx.userId, query: String(input.query) });
      return {
        query: result.query,
        summary: result.summary,
        citations: result.citations,
        routeSource: result.routeSource,
      };
    },
  },
  {
    id: 'hub-create-event',
    label: 'Usulan Agenda Hub',
    description:
      'Mengusulkan agenda create_event ke aplikasi hub pemanggil; eksekusi hanya sisi pemanggil setelah persetujuan pengguna. Master tidak menulis database pemanggil.',
    status: 'terdaftar',
    readOnly: false,
    requiresApproval: true,
    scopes: ['actions'],
    quotaKind: null,
    quotaCost: 0,
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Judul agenda.', minLength: 1, maxLength: 120 },
        event_date: { type: 'string', description: 'Tanggal agenda YYYY-MM-DD Asia/Jakarta.', minLength: 10, maxLength: 10 },
        event_time: { type: 'string', description: 'Jam agenda HH:MM Asia/Jakarta.', minLength: 5, maxLength: 5 },
        location: { type: 'string', description: 'Lokasi agenda.', maxLength: 200 },
        description: { type: 'string', description: 'Keterangan agenda.', maxLength: 500 },
      },
      required: ['title', 'event_date', 'event_time'],
      additionalProperties: false,
    },
  },
  {
    id: 'hub-record-cash-tx',
    label: 'Usulan Pencatatan Kas Hub',
    description:
      'Mengusulkan record_cash_tx dari ekstraksi foto nota ke aplikasi hub pemanggil; eksekusi hanya sisi pemanggil setelah persetujuan pengguna. Master tidak menyimpan foto dan tidak menulis database pemanggil.',
    status: 'terdaftar',
    readOnly: false,
    requiresApproval: true,
    scopes: ['documents'],
    quotaKind: null,
    quotaCost: 3,
    inputSchema: {
      type: 'object',
      properties: {
        transaction_type: { type: 'string', description: 'Jenis transaksi kas.', enum: ['income', 'expense'] },
        amount: { type: 'integer', description: 'Nominal rupiah bilangan bulat.', minimum: 1 },
        transaction_date: { type: 'string', description: 'Tanggal transaksi YYYY-MM-DD.', minLength: 10, maxLength: 10 },
        category: { type: 'string', description: 'Kategori kas.', maxLength: 80 },
        description: { type: 'string', description: 'Keterangan transaksi.', maxLength: 300 },
        confidence: { type: 'number', description: 'Keyakinan ekstraksi 0 sampai 1.', minimum: 0, maximum: 1 },
      },
      required: ['transaction_type', 'amount', 'transaction_date', 'category', 'confidence'],
      additionalProperties: false,
    },
  },
  {
    id: 'buat-gambar',
    label: 'Buat Gambar',
    description:
      'Membuat atau mengedit gambar lewat pipeline NawakImage yang sudah ada. Terdaftar sebagai inventaris; executor registry belum disambungkan.',
    status: 'terdaftar',
    readOnly: false,
    requiresApproval: false,
    scopes: ['image'],
    quotaKind: 'image',
    quotaCost: 1,
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Deskripsi gambar yang diminta.', minLength: 3, maxLength: 2000 },
        ratio: { type: 'string', description: 'Rasio aspek gambar.', enum: ['1:1', '3:4', '4:3', '9:16', '16:9'] },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
  },
  {
    id: 'buat-dokumen',
    label: 'Buat Dokumen',
    description:
      'Menyusun dokumen unduhan lewat generator dokumen yang sudah ada. Terdaftar sebagai inventaris; executor registry belum disambungkan.',
    status: 'terdaftar',
    readOnly: false,
    requiresApproval: false,
    scopes: ['documents'],
    quotaKind: 'document',
    quotaCost: 1,
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Judul dokumen.', minLength: 1, maxLength: 200 },
        content: { type: 'string', description: 'Isi dokumen dalam teks/markdown.', minLength: 1, maxLength: 50000 },
        format: { type: 'string', description: 'Format berkas keluaran.', enum: ['pdf', 'docx', 'md', 'txt'] },
      },
      required: ['title', 'content'],
      additionalProperties: false,
    },
  },
  {
    id: 'suara-tts',
    label: 'Suara (TTS)',
    description:
      'Sapaan suara hub terstruktur (jam/nama/tenant/konteks) lewat pipeline TTS existing; cache hit tanpa charge, generate baru 1 unit. TTS teks bebas dari hub belum dibuka.',
    status: 'terdaftar',
    readOnly: false,
    requiresApproval: false,
    scopes: ['tts'],
    quotaKind: null,
    quotaCost: 1,
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Teks sapaan hasil susunan server (maksimal 240 karakter).', minLength: 1, maxLength: 240 },
        voice: { type: 'string', description: 'Nama suara NawakVoice.', enum: ['nadia', 'arga', 'sena'] },
      },
      required: ['text'],
      additionalProperties: false,
    },
  },
  {
    id: 'skill-mention',
    label: 'Skill @',
    description:
      'Menjalankan skill katalog/@mention NawakAi dengan template prompt-nya. Terdaftar sebagai inventaris; executor registry belum disambungkan.',
    status: 'terdaftar',
    readOnly: false,
    requiresApproval: false,
    scopes: ['chat'],
    quotaKind: 'chat',
    quotaCost: 1,
    inputSchema: {
      type: 'object',
      properties: {
        skillId: { type: 'string', description: 'Id skill dari katalog NawakAi.', minLength: 1, maxLength: 80 },
        prompt: { type: 'string', description: 'Permintaan pengguna untuk skill tersebut.', minLength: 1, maxLength: 4000 },
      },
      required: ['skillId', 'prompt'],
      additionalProperties: false,
    },
  },
  {
    id: 'buat-video',
    label: 'Buat Video',
    description:
      'Blueprint storyboard/director NawakVideo. Render belum live menunggu provider, jadi tool ini tidak bisa dieksekusi.',
    status: 'blueprint',
    readOnly: false,
    requiresApproval: true,
    scopes: ['video'],
    quotaKind: 'video',
    quotaCost: 1,
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Deskripsi video yang diminta.', minLength: 3, maxLength: 2000 },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
  },
  // C2 blueprint coding: tool berkas workspace NawakStudio. Baca-saja
  // allow; terapkan patch berdampak (ask, wajib persetujuan + diff
  // ditinjau), tamu/hub/Tier 0-1 ditolak aturan toolPermission.
  {
    id: 'studio-list-files',
    label: 'Daftar Berkas Studio',
    description: 'Mendaftar berkas workspace proyek NawakStudio milik pengguna (tanpa isi, tanpa berkas sensitif).',
    status: 'aktif', readOnly: true, requiresApproval: false,
    scopes: ['studio'], quotaKind: null, quotaCost: 0,
    inputSchema: { type: 'object', properties: {
      workspaceId: { type: 'string', description: 'Id workspace proyek.', minLength: 1, maxLength: 100 },
    }, required: ['workspaceId'], additionalProperties: false },
    executor: async (input, ctx) => listWorkspaceFiles(ctx.userId ?? '', String(input.workspaceId)),
  },
  {
    id: 'studio-read-file',
    label: 'Baca Berkas Studio',
    description: 'Membaca satu berkas teks workspace proyek NawakStudio milik pengguna.',
    status: 'aktif', readOnly: true, requiresApproval: false,
    scopes: ['studio'], quotaKind: null, quotaCost: 0,
    inputSchema: { type: 'object', properties: {
      workspaceId: { type: 'string', description: 'Id workspace proyek.', minLength: 1, maxLength: 100 },
      path: { type: 'string', description: 'Path relatif berkas di workspace.', minLength: 1, maxLength: 300 },
    }, required: ['workspaceId', 'path'], additionalProperties: false },
    executor: async (input, ctx) => readWorkspaceFile(ctx.userId ?? '', String(input.workspaceId), String(input.path)),
  },
  {
    id: 'studio-search-files',
    label: 'Cari Teks Studio',
    description: 'Mencari teks di berkas workspace proyek NawakStudio milik pengguna.',
    status: 'aktif', readOnly: true, requiresApproval: false,
    scopes: ['studio'], quotaKind: null, quotaCost: 0,
    inputSchema: { type: 'object', properties: {
      workspaceId: { type: 'string', description: 'Id workspace proyek.', minLength: 1, maxLength: 100 },
      query: { type: 'string', description: 'Teks yang dicari.', minLength: 2, maxLength: 200 },
    }, required: ['workspaceId', 'query'], additionalProperties: false },
    executor: async (input, ctx) => searchWorkspaceText(ctx.userId ?? '', String(input.workspaceId), String(input.query)),
  },
  {
    id: 'studio-apply-patch',
    label: 'Terapkan Patch Studio',
    description: 'Menerapkan patch terstruktur ke workspace NawakStudio setelah diff ditinjau dan disetujui; membuat snapshot rollback dan mengonsumsi kuota coding harian. Perintah tidak dijalankan di tahap ini.',
    status: 'aktif', readOnly: false, requiresApproval: true,
    scopes: ['studio'], quotaKind: null, quotaCost: 0,
    inputSchema: { type: 'object', properties: {
      workspaceId: { type: 'string', description: 'Id workspace proyek.', minLength: 1, maxLength: 100 },
      patch: { type: 'object', description: 'Patch terstruktur: summary, files (patch/create/delete), commands allowlist, notes.' },
    }, required: ['workspaceId', 'patch'], additionalProperties: false },
    executor: async (input, ctx) => applyWorkspacePatch(ctx.userId ?? '', String(input.workspaceId), input.patch),
  },
  {
    id: 'studio-preview-patch',
    label: 'Pratinjau Patch Studio',
    description: 'Menampilkan diff patch terstruktur tanpa mengubah workspace dan tanpa kuota; perintah tidak dijalankan.',
    status: 'aktif', readOnly: true, requiresApproval: false,
    scopes: ['studio'], quotaKind: null, quotaCost: 0,
    inputSchema: { type: 'object', properties: {
      workspaceId: { type: 'string', description: 'Id workspace proyek.', minLength: 1, maxLength: 100 },
      patch: { type: 'object', description: 'Patch terstruktur: summary, files (patch/create/delete), commands allowlist, notes.' },
    }, required: ['workspaceId', 'patch'], additionalProperties: false },
    executor: async (input, ctx) => previewWorkspacePatch(ctx.userId ?? '', String(input.workspaceId), input.patch),
  },
  {
    id: 'studio-build',
    label: 'Build Studio di Worker',
    description: 'Mengantrekan build workspace NawakStudio ke worker terisolasi (install/typecheck/test/build allowlist, tanpa shell bebas). Bila worker belum terpasang job berstatus waiting_worker, build belum dijalankan, dan kuota tidak dipotong.',
    status: 'aktif', readOnly: false, requiresApproval: true,
    scopes: ['studio'], quotaKind: null, quotaCost: 0,
    inputSchema: { type: 'object', properties: {
      workspaceId: { type: 'string', description: 'Id workspace proyek.', minLength: 1, maxLength: 100 },
    }, required: ['workspaceId'], additionalProperties: false },
    executor: async (input, ctx) => {
      const out = await enqueueStudioJob(ctx.userId ?? '', String(input.workspaceId));
      if (!out.ok) return { ok: false, error: out.error, status: out.status, workerConfigured: workerConfigured() };
      return {
        ok: true, jobId: out.value.job.id, status: out.value.job.status,
        steps: out.value.job.steps, charged: out.value.charged,
        workerConfigured: workerConfigured(),
        note: out.value.job.status === 'waiting_worker'
          ? 'Menunggu worker terisolasi terpasang; build belum dijalankan dan kuota tidak dipotong.'
          : 'Job masuk antrean worker terisolasi.',
      };
    },
  },
  {
    id: 'studio-job-status',
    label: 'Status Job Studio',
    description: 'Membaca status dan kejadian job build NawakStudio milik pengguna, termasuk waiting_worker bila worker belum terpasang.',
    status: 'aktif', readOnly: true, requiresApproval: false,
    scopes: ['studio'], quotaKind: null, quotaCost: 0,
    inputSchema: { type: 'object', properties: {
      jobId: { type: 'string', description: 'Id job build.', minLength: 1, maxLength: 100 },
    }, required: ['jobId'], additionalProperties: false },
    executor: async (input, ctx) => {
      const job = getStudioJob(ctx.userId ?? '', String(input.jobId));
      if (!job) return { ok: false, error: 'JOB_NOT_FOUND', status: 404 };
      return {
        ok: true, jobId: job.id, status: job.status, steps: job.steps,
        errorCode: job.errorCode, previewUrl: job.previewUrl,
        workerConfigured: workerConfigured(),
        events: job.events.map((e) => ({ level: e.level, message: e.message, at: e.ts })),
      };
    },
  },
];

function toDefinition(entry: ToolEntry): ToolDefinition {
  const { executor: _executor, ...definition } = entry;
  return definition;
}

export function listTools(): ToolDefinition[] {
  return TOOLS.map(toDefinition);
}

export function getTool(id: string): ToolDefinition | null {
  const entry = TOOLS.find((t) => t.id === id);
  return entry ? toDefinition(entry) : null;
}

/** Inventaris tool beserta efek permission efektif pada konteks ini. */
export function listToolsWithPermission(
  ctx: ToolPermissionContext = {}
): Array<ToolDefinition & { permission: ToolPermissionDecision }> {
  return TOOLS.map((entry) => ({
    ...toDefinition(entry),
    permission: evaluateToolPermission(entry, ctx),
  }));
}


/**
 * Validasi input terhadap skema tool. Isu hanya menyebut nama field dan
 * aturan yang dilanggar, tidak pernah menggemakan nilai input pengguna.
 */
export function validateToolInput(
  tool: ToolDefinition,
  input: unknown
): { ok: true; value: Record<string, unknown> } | { ok: false; issues: string[] } {
  const issues: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, issues: ['input harus berupa objek'] };
  }
  const value = input as Record<string, unknown>;
  const { properties, required } = tool.inputSchema;
  for (const field of required) {
    if (value[field] === undefined || value[field] === null || value[field] === '') {
      issues.push(`${field} wajib diisi`);
    }
  }
  for (const [field, raw] of Object.entries(value)) {
    const spec = properties[field];
    if (!spec) {
      issues.push(`${field} tidak dikenal untuk tool ini`);
      continue;
    }
    if (raw === undefined || raw === null) continue;
    const typeOk =
      spec.type === 'string'
        ? typeof raw === 'string'
        : spec.type === 'number'
          ? typeof raw === 'number' && Number.isFinite(raw)
          : spec.type === 'integer'
            ? typeof raw === 'number' && Number.isInteger(raw)
            : spec.type === 'boolean'
              ? typeof raw === 'boolean'
              : spec.type === 'array'
                ? Array.isArray(raw)
                : typeof raw === 'object' && !Array.isArray(raw);
    if (!typeOk) {
      issues.push(`${field} harus bertipe ${spec.type}`);
      continue;
    }
    if (typeof raw === 'string') {
      if (spec.minLength !== undefined && raw.trim().length < spec.minLength) {
        issues.push(`${field} minimal ${spec.minLength} karakter`);
      }
      if (spec.maxLength !== undefined && raw.length > spec.maxLength) {
        issues.push(`${field} maksimal ${spec.maxLength} karakter`);
      }
      if (spec.enum && !spec.enum.includes(raw)) {
        issues.push(`${field} harus salah satu dari: ${spec.enum.join(', ')}`);
      }
    }
    if (typeof raw === 'number') {
      if (spec.minimum !== undefined && raw < spec.minimum) issues.push(`${field} minimal ${spec.minimum}`);
      if (spec.maximum !== undefined && raw > spec.maximum) issues.push(`${field} maksimal ${spec.maximum}`);
    }
  }
  return issues.length > 0 ? { ok: false, issues } : { ok: true, value };
}

/**
 * Eksekusi tool lewat registry dengan pagar yang sudah ada: validasi
 * skema, flag approval, lalu guardCost (rate-limit + kuota) bila konteks
 * request tersedia. Tool yang belum terhubung executor-nya gagal jujur
 * 501, tidak pernah diam-diam dianggap berhasil.
 */
export async function executeTool(
  id: string,
  input: unknown,
  ctx: ToolExecuteContext = {},
  deps: ToolExecuteDeps = {}
): Promise<ToolExecuteResult> {
  const entry = TOOLS.find((t) => t.id === id);
  if (!entry) {
    return {
      ok: false,
      toolId: id,
      error: { code: 'TOOL_NOT_FOUND', message: 'Tool tidak terdaftar di registry NawakAi.', status: 404 },
    };
  }
  const permission = evaluateToolPermission(entry, ctx.permission ?? {}, deps.permissionRules);
  if (permission.effect === 'deny') {
    return {
      ok: false,
      toolId: id,
      permission,
      error: {
        code: entry.status === 'blueprint' ? 'TOOL_BLUEPRINT' : 'TOOL_PERMISSION_DENIED',
        message: permission.reason,
        status: entry.status === 'blueprint' ? 501 : 403,
      },
    };
  }
  if (permission.effect === 'ask' && !ctx.approved) {
    return {
      ok: false,
      toolId: id,
      permission,
      approvalRequired: {
        toolId: entry.id,
        label: entry.label,
        impact: entry.description,
        quotaKind: entry.quotaKind,
        quotaCost: entry.quotaCost,
      },
      error: {
        code: 'TOOL_APPROVAL_REQUIRED',
        message: permission.reason,
        status: 403,
      },
    };
  }
  const validated = validateToolInput(toDefinition(entry), input);
  if (!validated.ok) {
    return {
      ok: false,
      toolId: id,
      error: {
        code: 'TOOL_INPUT_INVALID',
        message: 'Input tool tidak sesuai skema.',
        status: 400,
        issues: validated.issues,
      },
    };
  }
  if (entry.status !== 'aktif' || !entry.executor) {
    return {
      ok: false,
      toolId: id,
      error: {
        code: entry.status === 'blueprint' ? 'TOOL_BLUEPRINT' : 'TOOL_NOT_CONNECTED',
        message:
          entry.status === 'blueprint'
            ? 'Tool ini masih blueprint dan belum bisa dieksekusi.'
            : 'Tool ini terdaftar sebagai inventaris; executor registry-nya belum disambungkan.',
        status: 501,
      },
    };
  }
  if (ctx.req) {
    const guard = deps.guard ?? guardCost;
    const guarded = await guard(ctx.req, {
      scope: `tool-${entry.id}`,
      quotaKind: entry.quotaKind ?? undefined,
      consumeQuota: entry.quotaCost > 0,
    });
    if (!guarded.ok) {
      return {
        ok: false,
        toolId: id,
        permission,
        error: { code: guarded.body.error, message: guarded.body.message, status: guarded.status },
      };
    }
  }
  try {
    const result = await entry.executor(validated.value, ctx, deps);
    return { ok: true, toolId: id, result, permission };
  } catch {
    // Detail error executor tidak diteruskan: bisa memuat secret/PII.
    return {
      ok: false,
      toolId: id,
      error: { code: 'TOOL_EXECUTION_FAILED', message: 'Eksekusi tool gagal. Coba lagi sebentar lagi.', status: 502 },
    };
  }
}
