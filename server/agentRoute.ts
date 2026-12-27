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

/** Route yang diminta klien (tersanitasi enum), sebelum keputusan server. */
export interface RequestedRouteMeta {
  surface: AgentSurface;
  tier: AgentTier;
  branch: AgentBranch;
  /** Endpoint klaim klien bila termasuk endpoint dikenal, selain itu null. */
  endpoint: string | null;
}

export interface AgentRouteMeta {
  surface: AgentSurface;
  tier: AgentTier;
  branch: AgentBranch;
  via: 'bff';
  endpoint: string;
  label: string;
  /**
   * Field aditif PR C: route permintaan klien + apakah server mengubah
   * tier/branch dari permintaan itu. Klien lama mengabaikannya.
   */
  requestedRoute: RequestedRouteMeta;
  rerouted: boolean;
  /** Alasan ringkas reroute, mis. `tier:fast_agent→agentic_full`. */
  rerouteReason?: string;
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

/** Endpoint BFF yang dikenal; klaim endpoint klien di luar ini dibuang. */
const KNOWN_ENDPOINTS = new Set<string>([
  ...Object.values(BRANCH_ENDPOINT),
  '/images/edit',
  '/research/search',
  '/reasoning/plan',
  '/orchestrator/run',
  '/orchestrator/stream',
  '/jobs',
  '/voice/tts',
]);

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

/** Combo tier LLM yang dikenal; nilai bebas klien tidak diteruskan. */
export type ComboTier = 'combo-fast' | 'combo-structured' | 'combo-builder';
const COMBO_TIERS: ComboTier[] = ['combo-fast', 'combo-structured', 'combo-builder'];

export function sanitizeComboTier(raw: unknown, fallback: ComboTier = 'combo-fast'): ComboTier {
  return COMBO_TIERS.includes(raw as ComboTier) ? (raw as ComboTier) : fallback;
}

/** Branch/tier akhir per tipe job antrean (bukan selalu video). */
export function routeForJobType(type: string): { tier: AgentTier; branch: AgentBranch } {
  switch (type) {
    case 'document':
      return { tier: 'fast_agent', branch: 'document' };
    case 'image':
      return { tier: 'fast_agent', branch: 'image' };
    case 'video':
      return { tier: 'agentic_full', branch: 'video' };
    case 'research':
      return { tier: 'agentic_full', branch: 'research' };
    case 'studio_build':
      return { tier: 'agentic_full', branch: 'studio' };
    case 'chat':
    default:
      return { tier: 'fast_agent', branch: 'chat' };
  }
}

/** Branch akhir dari intent planner (route /reasoning/plan). */
export function branchForPlanIntent(intent: string): AgentBranch {
  switch (intent) {
    case 'research':
      return 'research';
    case 'image':
      return 'image';
    case 'video':
      return 'video';
    case 'pdf':
    case 'canvas':
      return 'document';
    case 'studio':
      return 'studio';
    default:
      return 'chat';
  }
}

/**
 * Sanitasi metadata route dari klien. Server tidak percaya label bebas:
 * hanya enum dikenal yang diterima, endpoint diturunkan dari branch,
 * dan `via` selalu BFF. Nilai tak dikenal jatuh ke default endpoint
 * yang sedang menangani request, bukan ke route karangan klien.
 *
 * Permintaan asli klien tetap dicatat di `requestedRoute` (tersanitasi)
 * dan `rerouted` menandai bila tier/branch akhir server berbeda dari
 * permintaan itu — label final selalu dari eksekusi/endpoint nyata.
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
  const requestedTier = TIERS.includes(rawTier as AgentTier)
    ? (rawTier as AgentTier)
    : fallback.tier;
  const tier = opts?.forceTier ? fallback.tier : requestedTier;
  // Branch/endpoint selalu milik endpoint yang benar-benar menangani
  // request; metadata klien tidak boleh mengklaim cabang lain.
  const branch = fallback.branch;
  const requestedRoute: RequestedRouteMeta = {
    surface,
    tier: requestedTier,
    branch: BRANCHES.includes(body.branch as AgentBranch)
      ? (body.branch as AgentBranch)
      : fallback.branch,
    endpoint:
      typeof body.endpoint === 'string' && KNOWN_ENDPOINTS.has(body.endpoint)
        ? body.endpoint
        : null,
  };
  const reasons: string[] = [];
  if (requestedRoute.tier !== tier) reasons.push(`tier:${requestedRoute.tier}→${tier}`);
  if (requestedRoute.branch !== branch) {
    reasons.push(`branch:${requestedRoute.branch}→${branch}`);
  }
  return {
    surface,
    tier,
    branch,
    via: 'bff',
    endpoint: opts?.endpoint ?? BRANCH_ENDPOINT[branch],
    label: `NawakAgent · ${TIER_SHORT[tier]} · ${branchLabelFor(surface, branch)} · BFF`,
    requestedRoute,
    rerouted: reasons.length > 0,
    ...(reasons.length > 0 ? { rerouteReason: reasons.join(';') } : {}),
  };
}
