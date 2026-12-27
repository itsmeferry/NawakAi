export type AgentSurface = 'Ngobrol' | 'Studio' | 'Voice' | 'Home';
export type AgentGear = 'fast_agent' | 'thinking_agent' | 'agentic_full';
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
  gear: AgentGear;
  branch: AgentBranch;
  via: 'bff';
  endpoint: string;
  label: string;
}

const SURFACES: AgentSurface[] = ['Ngobrol', 'Studio', 'Voice', 'Home'];
const GEARS: AgentGear[] = ['fast_agent', 'thinking_agent', 'agentic_full'];
const BRANCHES: AgentBranch[] = [
  'chat',
  'studio',
  'research',
  'image',
  'video',
  'document',
  'voice',
];

const GEAR_SHORT: Record<AgentGear, string> = {
  fast_agent: 'Tier 1 Cepat',
  thinking_agent: 'Tier 2 Berpikir',
  agentic_full: 'Tier 3 Agentik',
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

const BRANCH_ENDPOINT: Record<AgentBranch, string> = {
  chat: '/chat/completions',
  studio: '/orchestrator/stream',
  research: '/orchestrator/run',
  image: '/images/generate',
  video: '/videos/generate',
  document: '/artifacts/generate',
  voice: '/chat/stream',
};

/**
 * Sanitasi metadata route dari klien. Server tidak percaya label bebas:
 * hanya enum dikenal yang diterima, endpoint diturunkan dari branch,
 * dan `via` selalu BFF. Nilai tak dikenal jatuh ke default endpoint
 * yang sedang menangani request, bukan ke route karangan klien.
 */
export function sanitizeAgentRoute(
  raw: unknown,
  fallback: { surface: AgentSurface; gear: AgentGear; branch: AgentBranch }
): AgentRouteMeta {
  const body = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const surface = SURFACES.includes(body.surface as AgentSurface)
    ? (body.surface as AgentSurface)
    : fallback.surface;
  const gear = GEARS.includes(body.gear as AgentGear)
    ? (body.gear as AgentGear)
    : fallback.gear;
  // Branch/endpoint selalu milik endpoint yang benar-benar menangani
  // request; metadata klien tidak boleh mengklaim cabang lain.
  const branch = fallback.branch;
  return {
    surface,
    gear,
    branch,
    via: 'bff',
    endpoint: BRANCH_ENDPOINT[branch],
    label: `NawakAgent · ${GEAR_SHORT[gear]} · ${BRANCH_LABEL[branch]} · BFF`,
  };
}
