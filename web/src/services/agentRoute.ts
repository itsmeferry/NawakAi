import type { ComposerToolMode, ExecutionMode } from '../types/nawakai';

export type AgentSurface = 'Ngobrol' | 'Studio' | 'Voice' | 'Home';
export type AgentBranch =
  | 'chat'
  | 'studio'
  | 'research'
  | 'image'
  | 'video'
  | 'document'
  | 'voice';

export interface RequestedRouteMeta {
  surface: AgentSurface;
  tier: ExecutionMode;
  branch: AgentBranch;
  endpoint: string | null;
}

export interface AgentRouteMeta {
  surface: AgentSurface;
  tier: ExecutionMode;
  branch: AgentBranch;
  via: 'bff';
  endpoint: string;
  label: string;
  /**
   * Field aditif server PR C; opsional agar payload server lama tetap
   * terbaca. `requestedRoute` = permintaan awal, `rerouted` = server
   * mengubah tier/branch dari permintaan itu.
   */
  requestedRoute?: RequestedRouteMeta;
  rerouted?: boolean;
  rerouteReason?: string;
}

export const AGENT_TIER_SHORT: Record<ExecutionMode, string> = {
  fast_agent: 'Tier 1 Cepat',
  thinking_agent: 'Tier 2 Berpikir',
  agentic_full: 'Tier 3 Agentik',
};

/** Mode mentah orchestrator server; clone 11 tahap adalah Tier 3 di klien. */
export type OrchestratorExecutionMode = ExecutionMode | 'nawak_clone_11_stage';

/**
 * Normalisasi executionMode AKTUAL dari hasil orchestrator (bukan tebakan
 * klien sebelum kirim). Server boleh menaikkan tier (riset/Studio/aksi
 * berdampak tinggi/clone); nilai tak dikenal jatuh ke fallback pemanggil.
 */
export function normalizeExecutionMode(
  raw: unknown,
  fallback: ExecutionMode = 'fast_agent'
): ExecutionMode {
  if (raw === 'nawak_clone_11_stage' || raw === 'agentic_full') return 'agentic_full';
  if (raw === 'thinking_agent') return 'thinking_agent';
  if (raw === 'fast_agent') return 'fast_agent';
  return fallback;
}

function branchLabelFor(surface: AgentSurface, branch: AgentBranch): string {
  // Cabang chat dari suara tetap NawakVoice, bukan Ngobrol; cabang lain
  // (Riset/NawakImage/Dokumen/dst.) namanya sudah jujur untuk semua asal.
  if (branch === 'chat' && surface === 'Voice') return 'NawakVoice';
  if (branch === 'chat' && surface === 'Studio') return 'Studio';
  return BRANCH_LABEL[branch];
}

const BRANCH_ENDPOINT: Record<AgentBranch, string> = {
  chat: '/chat/completions',
  studio: '/orchestrator/stream',
  research: '/orchestrator/run',
  image: '/images/generate',
  video: '/videos/generate',
  document: '/artifacts/generate',
  voice: '/chat/stream',
};

const BRANCH_LABEL: Record<AgentBranch, string> = {
  chat: 'Ngobrol',
  studio: 'Studio',
  research: 'Riset',
  image: 'NawakImage',
  video: 'NawakVideo',
  document: 'Dokumen',
  voice: 'NawakVoice',
};

export function branchFromToolMode(
  toolMode?: ComposerToolMode | string | null,
  fallback: AgentBranch = 'chat'
): AgentBranch {
  switch (toolMode) {
    case 'image':
      return 'image';
    case 'video':
      return 'video';
    case 'research':
      return 'research';
    case 'studio':
    case 'clone':
      return 'studio';
    case 'pdf':
    case 'document':
    case 'canvas':
      return 'document';
    default:
      return fallback;
  }
}

/**
 * Kontrak route satu pintu: permukaan memilih pintu masuk, NawakAgent
 * memilih tier, semua eksekusi (termasuk Image/Video) lewat BFF.
 * Metadata ini dikirim ke server dan di-echo balik agar UI, timeline,
 * dan tugas otomatis membaca route yang sama.
 */
export function resolveAgentRoute(params: {
  surface: AgentSurface;
  tier: ExecutionMode;
  branch?: AgentBranch;
  toolMode?: ComposerToolMode | string | null;
  endpoint?: string;
}): AgentRouteMeta {
  const fallback: AgentBranch =
    params.surface === 'Studio' ? 'studio' : params.surface === 'Voice' ? 'voice' : 'chat';
  const branch = params.branch ?? branchFromToolMode(params.toolMode, fallback);
  const endpoint = params.endpoint ?? BRANCH_ENDPOINT[branch];
  return {
    surface: params.surface,
    tier: params.tier,
    branch,
    via: 'bff',
    endpoint,
    label: `NawakAgent · ${AGENT_TIER_SHORT[params.tier]} · ${branchLabelFor(params.surface, branch)} · BFF`,
    requestedRoute: { surface: params.surface, tier: params.tier, branch, endpoint },
    rerouted: false,
  };
}

/**
 * Route final dari hasil aktual: tier/label dihitung ulang dari
 * executionMode yang benar-benar dijalankan server, surface asal
 * dipertahankan eksplisit (echo server tidak boleh menggeser asal Voice
 * menjadi Ngobrol hanya karena mode orchestrator-nya 'ngobrol').
 */
export function resolveActualAgentRoute(params: {
  route?: AgentRouteMeta | null;
  executionMode?: unknown;
  surface: AgentSurface;
  branch?: AgentBranch;
  endpoint?: string;
  fallbackTier?: ExecutionMode;
}): AgentRouteMeta {
  const tier = normalizeExecutionMode(
    params.executionMode ?? params.route?.tier,
    params.fallbackTier ?? params.route?.tier ?? 'fast_agent'
  );
  const actual = resolveAgentRoute({
    surface: params.surface,
    tier,
    branch: params.branch ?? params.route?.branch,
    endpoint: params.endpoint ?? params.route?.endpoint,
  });
  const requestedRoute: RequestedRouteMeta = params.route?.requestedRoute ?? {
    surface: params.route?.surface ?? params.surface,
    tier: params.route?.tier ?? tier,
    branch: params.route?.branch ?? actual.branch,
    endpoint: params.route?.endpoint ?? null,
  };
  const reasons: string[] = [];
  if (requestedRoute.tier !== actual.tier) {
    reasons.push(`tier:${requestedRoute.tier}→${actual.tier}`);
  }
  if (requestedRoute.branch !== actual.branch) {
    reasons.push(`branch:${requestedRoute.branch}→${actual.branch}`);
  }
  return {
    ...actual,
    requestedRoute,
    rerouted: reasons.length > 0,
    ...(reasons.length > 0 ? { rerouteReason: reasons.join(';') } : {}),
  };
}
