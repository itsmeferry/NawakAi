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

export interface AgentRouteMeta {
  surface: AgentSurface;
  gear: ExecutionMode;
  branch: AgentBranch;
  via: 'bff';
  endpoint: string;
  label: string;
}

export const AGENT_GEAR_SHORT: Record<ExecutionMode, string> = {
  fast_agent: 'Tier 1 Cepat',
  thinking_agent: 'Tier 2 Berpikir',
  agentic_full: 'Tier 3 Agentik',
};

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
  gear: ExecutionMode;
  branch?: AgentBranch;
  toolMode?: ComposerToolMode | string | null;
  endpoint?: string;
}): AgentRouteMeta {
  const fallback: AgentBranch =
    params.surface === 'Studio' ? 'studio' : params.surface === 'Voice' ? 'voice' : 'chat';
  const branch = params.branch ?? branchFromToolMode(params.toolMode, fallback);
  return {
    surface: params.surface,
    gear: params.gear,
    branch,
    via: 'bff',
    endpoint: params.endpoint ?? BRANCH_ENDPOINT[branch],
    label: `NawakAgent · ${AGENT_GEAR_SHORT[params.gear]} · ${BRANCH_LABEL[branch]} · BFF`,
  };
}
