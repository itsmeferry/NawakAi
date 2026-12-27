export type AgentSurface = 'Ngobrol' | 'Studio' | 'Voice' | 'Home';
export type AgentTier = 'fast_agent' | 'thinking_agent' | 'agentic_full';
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
  tier: AgentTier;
  branch: AgentBranch;
  via: 'bff';
  endpoint: string;
  label: string;
}

const SURFACES: AgentSurface[] = ['Ngobrol', 'Studio', 'Voice', 'Home'];
const TIERS: AgentTier[] = ['fast_agent', 'thinking_agent', 'agentic_full'];
const BRANCHES: AgentBranch[] = [
  'chat',
  'studio',
  'research',
  'image',
  'video',
  'document',
  'voice',
];

const TIER_SHORT: Record<AgentTier, string> = {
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

export type OrchestratorExecutionMode = AgentTier | 'nawak_clone_11_stage';

/** Tier dari executionMode AKTUAL orchestrator; clone 11 tahap = Tier 3. */
export function tierFromExecutionMode(raw: unknown): AgentTier {
  if (raw === 'nawak_clone_11_stage' || raw === 'agentic_full') return 'agentic_full';
  if (raw === 'thinking_agent') return 'thinking_agent';
  return 'fast_agent';
}

function branchLabelFor(surface: AgentSurface, branch: AgentBranch): string {
  if (branch === 'chat' && surface === 'Voice') return 'NawakVoice';
  if (branch === 'chat' && surface === 'Studio') return 'Studio';
  return BRANCH_LABEL[branch];
}

/**
 * Sanitasi metadata route dari klien. Server tidak percaya label bebas:
 * hanya enum dikenal yang diterima, endpoint diturunkan dari branch,
 * dan `via` selalu BFF. Nilai tak dikenal jatuh ke default endpoint
 * yang sedang menangani request, bukan ke route karangan klien.
 */
export function sanitizeAgentRoute(
  raw: unknown,
  fallback: { surface: AgentSurface; tier: AgentTier; branch: AgentBranch },
  opts?: {
    /**
     * Tier fallback adalah tier AKTUAL hasil eksekusi server (orchestrator/
     * riset): klaim tier klien tidak boleh menimpanya. Tanpa opsi ini tier
     * klien dipertahankan (klasifikasi chat/media, bukan hasil orchestrator).
     */
    forceTier?: boolean;
    /** Endpoint nyata yang menangani request bila beda dari peta branch. */
    endpoint?: string;
  }
): AgentRouteMeta {
  const body = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const surface = SURFACES.includes(body.surface as AgentSurface)
    ? (body.surface as AgentSurface)
    : fallback.surface;
  const rawTier = body.tier ?? body.gear; // legacy klien lama
  const tier = opts?.forceTier
    ? fallback.tier
    : TIERS.includes(rawTier as AgentTier)
      ? (rawTier as AgentTier)
      : fallback.tier;
  // Branch/endpoint selalu milik endpoint yang benar-benar menangani
  // request; metadata klien tidak boleh mengklaim cabang lain.
  const branch = fallback.branch;
  return {
    surface,
    tier,
    branch,
    via: 'bff',
    endpoint: opts?.endpoint ?? BRANCH_ENDPOINT[branch],
    label: `NawakAgent · ${TIER_SHORT[tier]} · ${branchLabelFor(surface, branch)} · BFF`,
  };
}
