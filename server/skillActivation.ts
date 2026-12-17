/**
 * Task-scoped AAS pack routing and activation metadata.
 * Upstream skill retrieval, stack compatibility and quality checks live in dedicated modules.
 */

export type NawakAgentRole =
  | 'Orchestrator'
  | 'Intent Analyst'
  | 'Planner'
  | 'Ngobrol Specialist'
  | 'Studio Engineer'
  | 'Voice Interface Agent'
  | 'Research Agent'
  | 'QA Reviewer'
  | 'Memory & Context Agent';

export interface SkillPackRoute {
  id: string;
  name: string;
  primaryAgent: NawakAgentRole;
  supportingAgents: NawakAgentRole[];
  keywords: string[];
}

export interface SkillActivationSelection {
  packId: string;
  packName: string;
  primaryAgent: NawakAgentRole;
  supportingAgents: NawakAgentRole[];
  score: number;
}

export interface SkillActivationResolvedSkill {
  id: string;
  name: string;
  risk: string;
  packIds: string[];
  sourceUrl: string;
  contentChars: number;
}

export interface SkillActivationQuality {
  stack: 'android-native' | 'react-native' | 'flutter' | 'web-react' | 'python' | 'multi-stack' | 'unknown';
  evaluatedCount: number;
  compatibleCount: number;
  excludedSkillIds: string[];
  conflictCount: number;
  conflicts: string[];
  relevanceScore: number;
  status: 'pass' | 'warning' | 'degraded';
}

export interface SkillActivationTelemetry {
  selectedSkillIds: string[];
  loadedSkillIds: string[];
  failedSkillIds: string[];
  excludedSkillIds: string[];
  selectedCount: number;
  loadedCount: number;
  failedCount: number;
  excludedCount: number;
  conflictCount: number;
}

export interface SkillActivationPlan {
  sourceVersion: 'v22.5.0';
  taskIntent: 'ngobrol' | 'studio' | 'research' | 'voice';
  activationMode: 'task-scoped';
  selectedPacks: SkillActivationSelection[];
  individualSkillIds: string[];
  contentLoaded: boolean;
  resolvedSkills?: SkillActivationResolvedSkill[];
  failedSkillIds?: string[];
  quality?: SkillActivationQuality;
  telemetry?: SkillActivationTelemetry;
  note: string;
}

const PACK_ROUTES: SkillPackRoute[] = [
  { id: 'aas-web-app-builder', name: 'Web App Builder', primaryAgent: 'Studio Engineer', supportingAgents: ['Planner', 'QA Reviewer'], keywords: ['website', 'web app', 'webapp', 'react', 'typescript', 'vite', 'pwa', 'frontend', 'html', 'css'] },
  { id: 'aas-product-design-studio', name: 'Product Design Studio', primaryAgent: 'Studio Engineer', supportingAgents: ['Ngobrol Specialist', 'Planner', 'QA Reviewer'], keywords: ['ui', 'ux', 'design', 'desain', 'mockup', 'prototype', 'wireframe', 'layout', 'design system', 'komponen visual'] },
  { id: 'aas-security-engineer', name: 'Security Engineer', primaryAgent: 'QA Reviewer', supportingAgents: ['Studio Engineer', 'Orchestrator', 'Planner'], keywords: ['security', 'keamanan', 'vulnerability', 'vulnerabilitas', 'threat model', 'penetration test', 'pentest', 'hardening', 'exploit'] },
  { id: 'aas-secure-app-builder', name: 'Secure App Builder', primaryAgent: 'Studio Engineer', supportingAgents: ['QA Reviewer', 'Planner'], keywords: ['authentication', 'authorization', 'auth', 'login', 'permission', 'enkripsi', 'secure', 'oauth', 'session'] },
  { id: 'aas-documents-presentations', name: 'Documents & Presentations', primaryAgent: 'Ngobrol Specialist', supportingAgents: ['Research Agent', 'Studio Engineer', 'QA Reviewer'], keywords: ['dokumen', 'document', 'laporan', 'report', 'proposal', 'presentasi', 'presentation', 'pdf', 'docx', 'memo', 'spesifikasi'] },
  { id: 'aas-data-analytics-bi', name: 'Data Analytics & Business Intelligence', primaryAgent: 'Research Agent', supportingAgents: ['Studio Engineer', 'Ngobrol Specialist', 'QA Reviewer'], keywords: ['analytics', 'analitik', 'analisis data', 'dashboard', 'metrik', 'metrics', 'sql', 'statistik', 'kpi', 'eksperimen'] },
  { id: 'aas-agent-mcp-builder', name: 'Agent & MCP Builder', primaryAgent: 'Studio Engineer', supportingAgents: ['Planner', 'QA Reviewer', 'Orchestrator'], keywords: ['agent', 'multi-agent', 'mcp', 'model context protocol', 'tool calling', 'tools integration', 'rag', 'orchestration', 'orchestrator'] },
  { id: 'aas-qa-test-automation', name: 'QA & Test Automation', primaryAgent: 'QA Reviewer', supportingAgents: ['Studio Engineer', 'Planner'], keywords: ['test', 'testing', 'qa', 'unit test', 'integration test', 'e2e', 'regression', 'debug', 'bug', 'validasi'] },
  { id: 'aas-devops-cloud', name: 'DevOps & Cloud', primaryAgent: 'Studio Engineer', supportingAgents: ['QA Reviewer', 'Orchestrator'], keywords: ['devops', 'ci/cd', 'github actions', 'pipeline', 'deployment', 'deploy', 'cloud', 'docker', 'kubernetes', 'build release'] },
  { id: 'aas-marketing-seo-growth', name: 'Marketing, SEO & Growth', primaryAgent: 'Ngobrol Specialist', supportingAgents: ['Research Agent', 'Planner'], keywords: ['marketing', 'pemasaran', 'seo', 'caption', 'konten', 'content', 'branding', 'growth', 'campaign', 'iklan', 'promosi'] },
  { id: 'aas-automation-builder', name: 'Automation Builder', primaryAgent: 'Studio Engineer', supportingAgents: ['Planner', 'Orchestrator', 'QA Reviewer'], keywords: ['automation', 'otomatisasi', 'workflow', 'trigger', 'webhook', 'integrasi', 'integration', 'schedule task'] },
  { id: 'aas-observability-incident-response', name: 'Observability & Incident Response', primaryAgent: 'QA Reviewer', supportingAgents: ['Studio Engineer', 'Orchestrator', 'Research Agent'], keywords: ['observability', 'monitoring', 'logs', 'logging', 'metrics', 'tracing', 'incident', 'outage', 'postmortem', 'alert'] },
  { id: 'aas-python-development', name: 'Python Development', primaryAgent: 'Studio Engineer', supportingAgents: ['QA Reviewer', 'Planner'], keywords: ['python', 'pip', 'pytest', 'fastapi', 'django', 'pandas', 'script python'] },
  { id: 'aas-mobile-app-builder', name: 'Mobile App Builder', primaryAgent: 'Studio Engineer', supportingAgents: ['QA Reviewer', 'Planner'], keywords: ['android', 'kotlin', 'jetpack compose', 'compose', 'apk', 'mobile app', 'ios', 'capacitor', 'material 3'] },
  { id: 'aas-accessibility-inclusive-ux', name: 'Accessibility & Inclusive UX', primaryAgent: 'QA Reviewer', supportingAgents: ['Studio Engineer', 'Voice Interface Agent'], keywords: ['accessibility', 'aksesibilitas', 'a11y', 'screen reader', 'talkback', 'voiceover', 'wcag', 'inclusive', 'kontras'] },
  { id: 'aas-backend-api-platform', name: 'Backend & API Platform', primaryAgent: 'Studio Engineer', supportingAgents: ['QA Reviewer', 'Planner', 'Orchestrator'], keywords: ['backend', 'api', 'endpoint', 'server', 'database', 'database schema', 'supabase', 'postgres', 'rest api', 'graphql'] },
  { id: 'aas-saas-launch-revenue', name: 'SaaS Launch & Revenue', primaryAgent: 'Ngobrol Specialist', supportingAgents: ['Research Agent', 'Planner'], keywords: ['saas', 'monetisasi', 'monetization', 'pricing', 'harga paket', 'revenue', 'subscription', 'langganan', 'launch', 'go to market'] },
  { id: 'aas-ai-product-evaluation-ops', name: 'AI Product & Evaluation Ops', primaryAgent: 'QA Reviewer', supportingAgents: ['Studio Engineer', 'Research Agent', 'Planner'], keywords: ['ai evaluation', 'evaluasi ai', 'llm', 'model evaluation', 'prompt evaluation', 'prompt test', 'benchmark', 'hallucination', 'model quality'] },
  { id: 'aas-data-engineering-platform', name: 'Data Engineering Platform', primaryAgent: 'Studio Engineer', supportingAgents: ['Research Agent', 'QA Reviewer'], keywords: ['data pipeline', 'etl', 'elt', 'embedding', 'vector database', 'vector search', 'data engineering', 'ingestion', 'transformasi data'] },
  { id: 'aas-privacy-compliance-engineering', name: 'Privacy & Compliance Engineering', primaryAgent: 'QA Reviewer', supportingAgents: ['Orchestrator', 'Memory & Context Agent', 'Studio Engineer'], keywords: ['privacy', 'privasi', 'compliance', 'kepatuhan', 'gdpr', 'consent', 'retention', 'data protection', 'personal data'] },
  { id: 'aas-localization-international-growth', name: 'Localization & International Growth', primaryAgent: 'Ngobrol Specialist', supportingAgents: ['Research Agent', 'Voice Interface Agent', 'QA Reviewer'], keywords: ['localization', 'lokalisasi', 'translation', 'terjemahan', 'multilingual', 'bahasa', 'international', 'i18n', 'l10n'] },
];

const DEFAULT_PACK_BY_INTENT: Record<SkillActivationPlan['taskIntent'], string> = {
  ngobrol: 'aas-documents-presentations',
  studio: 'aas-product-design-studio',
  research: 'aas-data-analytics-bi',
  voice: 'aas-accessibility-inclusive-ux',
};

function scorePack(prompt: string, keywords: string[]): number {
  const tokens = new Set(prompt.match(/[a-z0-9+#./-]+/g) ?? []);
  return keywords.reduce((score, keyword) => {
    const normalized = keyword.toLowerCase();
    const matched = normalized.includes(' ')
      ? prompt.includes(normalized)
      : normalized === 'react'
        ? /\\breact(?![\\s-]*native)\\b/.test(prompt)
        : normalized.length <= 3
          ? tokens.has(normalized)
          : new RegExp(\\`\\\\b${normalized.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\function scorePack(prompt: string, keywords: string[]): number {
  const tokens = new Set(prompt.match(/[a-z0-9+#./-]+/g) ?? []);
  return keywords.reduce((score, keyword) => {
    const normalized = keyword.toLowerCase();
    const matched = normalized.includes(' ')
      ? prompt.includes(normalized)
      : normalized.length <= 3
        ? tokens.has(normalized)
        : prompt.includes(normalized);
    return score + (matched ? (normalized.includes(' ') ? 3 : 2) : 0);
  }, 0);
}')}\\\\b\\`).test(prompt);
    return score + (matched ? (normalized.includes(' ') ? 3 : 2) : 0);
  }, 0);
}

export function planSkillActivation(
  prompt: string,
  taskIntent: SkillActivationPlan['taskIntent'],
  maxPacks = 4
): SkillActivationPlan {
  const normalizedPrompt = prompt.toLowerCase();
  const safeMax = Math.max(1, Math.min(6, Math.floor(maxPacks)));
  const ranked = PACK_ROUTES
    .map((pack, index) => ({ pack, score: scorePack(normalizedPrompt, pack.keywords), index }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, safeMax);

  if (ranked.length === 0) {
    const fallback = PACK_ROUTES.find((pack) => pack.id === DEFAULT_PACK_BY_INTENT[taskIntent]);
    if (fallback) ranked.push({ pack: fallback, score: 1, index: PACK_ROUTES.indexOf(fallback) });
  }

  return {
    sourceVersion: 'v22.5.0',
    taskIntent,
    activationMode: 'task-scoped',
    selectedPacks: ranked.map(({ pack, score }) => ({
      packId: pack.id,
      packName: pack.name,
      primaryAgent: pack.primaryAgent,
      supportingAgents: pack.supportingAgents,
      score,
    })),
    individualSkillIds: [],
    contentLoaded: false,
    note: 'Pack routing metadata selected locally. Individual upstream SKILL.md content has not been fetched or loaded.',
  };
}

export function renderSkillActivationContext(plan: SkillActivationPlan): string {
  if (plan.selectedPacks.length === 0) return '';
  const lines = plan.selectedPacks.map((pack) =>
    `- ${pack.packName} [${pack.packId}]: primary=${pack.primaryAgent}; support=${pack.supportingAgents.join(', ')}`
  );
  return [
    '[NawakAi task-scoped AAS routing context]',
    `Source: Agentic Awesome Skills ${plan.sourceVersion}.`,
    'Use only the following selected capability domains when relevant; do not claim a specific upstream skill file was loaded unless its content is actually supplied.',
    ...lines,
    'Existing NawakAi agents, tool permissions, safety rules and owner-approval gates remain authoritative. AAS guidance does not grant tools or permissions.',
    'OmniRoute remains responsible only for provider/model routing, not agent or skill selection.',
  ].join('\n');
}
