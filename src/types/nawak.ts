export type NawakDestination =
  | 'obrolan'
  | 'studio'
  | 'workspace'
  | 'explore_skills'
  | 'omnibrain'
  | 'history'
  | 'settings';

export type BottomSwitchMode = 'obrolan' | 'studio';

export type LanguageCode = 'id' | 'en' | 'jv';

export type PersonalityMode = 'humble' | 'ceria' | 'studio';

export type NawakThemeMode = 'light' | 'dark' | 'system';

export type NawakLauncherPalette =
  | 'nebula_lavender'
  | 'golden_amber'
  | 'deep_indigo'
  | 'dinamis';

export type NawakSurfaceStyle = 'kaca' | 'solid';

export type HistoryFilter = 'semua' | 'obrolan' | 'studio' | 'pin';

export type MessageRole = 'user' | 'assistant';

export type MessageFeedback = 'none' | 'helpful' | 'needs_work';

export interface PlanStepItem {
  number: string;
  title: string;
  subtitle: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface PreviewMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: string;
  modelLabel?: string;
  latencyMs?: number;
  steps?: PlanStepItem[];
  attachmentLabel?: string;
  groundingSources?: GroundingSource[];
  isStreaming?: boolean;
  hasError?: boolean;
  feedback?: MessageFeedback;
}

export interface ConversationItem {
  id: string;
  title: string;
  mode: BottomSwitchMode;
  pinned: boolean;
  bucket: 'Hari Ini' | 'Minggu Ini';
  messages: PreviewMessage[];
}

export interface WorkspaceProjectItem {
  id: string;
  name: string;
  subtitle: string;
  status: string;
  brief: string;
  paletteBadge: string;
}

export interface SavedPromptItem {
  id: string;
  title: string;
  prompt: string;
  systemInstruction: string;
}

export interface SkillModuleItem {
  id: string;
  name: string;
  description: string;
  category: 'Coding' | 'Kreatif' | 'Produktivitas';
  active: boolean;
  instruction: string;
}

export interface StudioAgentResultItem {
  id: string;
  label: string;
  model: string;
  latencyMs: number;
  text: string;
  sources?: GroundingSource[];
}

export interface OmniBrainStatusResponse {
  ok: boolean;
  gateway: string;
  geminiConfigured: boolean;
  circuitState: 'CLOSED' | 'HALF_OPEN' | 'OPEN';
  activeRoute: string;
  totalRequests: number;
  successCount: number;
  errorCount: number;
  successRate: number;
  avgLatencyMs: number;
  comboScore: number;
  mcpToolsCount: number;
  recentEvents: Array<{
    id: string;
    endpoint: string;
    model: string;
    latencyMs: number;
    ok: boolean;
    timestamp: string;
  }>;
}
