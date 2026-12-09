export type NawakDestination =
  | 'home'
  | 'obrolan'
  | 'studio'
  | 'workspace'
  | 'explore_skills'
  | 'history'
  | 'settings'
  | 'profile';

export type NawakCoreMode = 'ngobrol' | 'studio' | 'live';

export type BottomSwitchMode = 'obrolan' | 'studio';

export type LanguageCode = 'id' | 'en' | 'jv';

export type PersonalityMode = 'humble' | 'ceria' | 'studio';

export type AgentPersonaId = 'santai' | 'mikir' | 'studio' | 'koding';

export type StudioAgentMode = 'default' | 'plan' | 'max';

export type FlowGenerateKind = 'image' | 'video' | 'pdf';

export type DockDestinationId =
  | 'home'
  | 'obrolan'
  | 'studio'
  | 'live'
  | 'workspace'
  | 'explore_skills'
  | 'settings';

export type DockStyleMode = 'glass' | 'solid';

export type DockLabelMode = 'icon_label' | 'icon_only';

export type VisualAnswerMode = 'default' | 'ringkas' | 'selalu_kartu';

export type NawakThemeMode = 'light' | 'dark' | 'system';

export type NawakLauncherPalette =
  | 'aurora_signature'
  | 'aurora_light'
  | 'material_blue'
  | 'electric_violet'
  | 'emerald_mint'
  | 'ocean_teal'
  | 'sunset_amber'
  | 'crimson_coral'
  | 'monochrome_white'
  | 'monochrome_dark'
  | 'hyper_lavender'
  | 'cetacean_indigo'
  | 'goldenrod_bronze'
  | 'dinamis';

export type NawakExpression =
  | 'default'
  | 'hopeful'
  | 'proud'
  | 'curious'
  | 'joyful'
  | 'tired'
  | 'overwhelmed'
  | 'nostalgic'
  | 'restless'
  | 'lonely'
  | 'frustrated'
  | 'unsettled'
  | 'bitter';

export type VoiceOrbMode = 'idle' | 'listening' | 'thinking' | 'speaking';

export type VoiceOrbThemeKey =
  | 'auto'
  | 'lavenderIndigo'
  | 'deepVioletBlue'
  | 'goldenrodAmber'
  | 'neonNebula';

export type NawakSurfaceStyle = 'kaca' | 'solid';
export type DisplayDensity = 'comfortable' | 'compact';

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

export interface MediaAttachment {
  kind: FlowGenerateKind;
  url: string;
  filename: string;
  mimeType: string;
  title?: string;
  subtitle?: string;
  sizeBytes?: number;
  pageCount?: number;
}

export interface PreviewMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: string;
  agentLabel?: string;
  liveStatus?: string;
  codeSnippet?: {
    lang: string;
    filename: string;
    code: string;
  };
  media?: MediaAttachment;
  noteText?: string;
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
  bucket: 'Hari Ini' | 'Kemarin' | '7 Hari Terakhir' | 'Minggu Ini';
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

export interface WorkspaceConnectorItem {
  id: 'drive' | 'gmail' | 'calendar' | 'keep' | 'termux';
  name: string;
  detail: string;
  scope: string;
  connected: boolean;
}

export interface MemoryEntryItem {
  id: string;
  title: string;
  items: string;
  updated: string;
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
  category: 'Coding' | 'Kreatif' | 'Produktivitas' | 'Dev';
  badge?: string;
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

export interface StudioBuildFile {
  path: string;
  language: string;
  content: string;
}

export interface StudioAgentNote {
  id: string;
  label: string;
  summary: string;
}

export interface StudioBuildResult {
  appTitle: string;
  summary: string;
  previewHtml: string;
  files: StudioBuildFile[];
  agentNotes: StudioAgentNote[];
}
