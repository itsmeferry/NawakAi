export type ThemeMode = 'system' | 'light' | 'dark';
export type LanguageCode =
  | 'auto'
  | 'id'
  | 'en'
  | 'ms'
  | 'jv'
  | 'ja'
  | 'ko'
  | 'zh'
  | 'ar'
  | 'es';
export type ResolvedLanguageCode = Exclude<LanguageCode, 'auto'>;
export type FocusArea = 'ngobrol' | 'studio' | 'voice';

export type AppColorThemeId =
  | 'burgundy_klasik'
  | 'burgundy_emas'
  | 'sky'
  | 'slate'
  | 'twilight'
  | 'elan'
  | 'fae_opal'
  | 'material_you'
  | 'sky_cyan'
  | 'periwinkle_indigo'
  | 'aqua_turquoise'
  | 'vibrant_azure'
  | 'mint_seafoam'
  | 'warm_butter'
  | 'coral_salmon'
  | 'burgundy';

export type SurfaceStyle = 'glass' | 'solid';

export interface SemanticTokenSet {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  outline: string;
  outlineVariant: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  scrim: string;
  selected: string;
  focus: string;
  pressed: string;
  disabled: string;
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
  info: string;
  onInfo: string;
  infoContainer: string;
  onInfoContainer: string;
  chatUserBubble: string;
  onChatUserBubble: string;
  chatAssistantSurface: string;
  composerSurface: string;
  navigationContainer: string;
  navigationSelected: string;
  divider: string;
  overlay: string;
  voiceOrbBase: string;
  voiceOrbHighlight: string;
  voiceOrbGlow: string;
  voiceOrbRibbon: string;
  studioStatusDraft: string;
  studioStatusProgress: string;
  studioStatusReview: string;
  studioStatusReady: string;
  bentoVoiceBg: string;
  bentoVoiceFg: string;
  bentoNgobrolBg: string;
  bentoNgobrolFg: string;
  bentoStudioBg: string;
  bentoStudioFg: string;
}

export interface AppColorTheme {
  id: AppColorThemeId;
  name: string;
  subtitle: string;
  swatchHexes: string[];
  swatchGradient: string;
  accentHex: string;
  accentSoftHex: string;
  ringColor: string;
  light: SemanticTokenSet;
  dark: SemanticTokenSet;
}

export type AppIconGroup =
  | 'master'
  | 'sky'
  | 'slate'
  | 'twilight'
  | 'elan'
  | 'unique'
  | 'gradient';

export interface AppIconStyle {
  id: string;
  name: string;
  group: AppIconGroup;
  assetPath: string;
  hex?: string;
}

export type RouteId =
  | 'home'
  | 'ngobrol'
  | 'studio'
  | 'images'
  | 'videos'
  | 'voice'
  | 'skills'
  | 'tasks'
  | 'library'
  | 'history'
  | 'settings'
  | 'profile'
  | 'about';

export interface HubAttachedMedia {
  name: string;
  base64: string;
  mimeType: string;
  previewUrl: string;
}

export interface ImagesHubDraftState {
  activeCategory: string;
  draftPrompt: string;
  activeTemplateId: string | null;
  aspectRatio: '1:1' | '9:16' | '3:4' | '4:3' | '16:9';
  outputFormat: 'image' | 'webp_anim';
  attachedImage?: HubAttachedMedia | null;
}

export interface VideosHubDraftState {
  activeCategory: string;
  draftPrompt: string;
  activeTemplateId: string | null;
  aspectRatio: '16:9' | '9:16' | '1:1';
  outputFormat: 'mp4' | 'webp_clip';
  attachedKeyframe?: HubAttachedMedia | null;
}

export type SettingsSection =
  | 'account'
  | 'personalization'
  | 'language'
  | 'voice'
  | 'notifications'
  | 'data'
  | 'privacy'
  | 'connected'
  | 'about';

export interface OnboardingState {
  completed: boolean;
  currentStep: number;
  language: LanguageCode;
  nickname: string;
  themeMode: ThemeMode;
  appColorTheme: AppColorThemeId;
  surfaceStyle: SurfaceStyle;
  appIconStyle: string;
  focusAreas: FocusArea[];
  permissionExplainerAck: boolean;
}

export type ComposerToolMode =
  | 'image'
  | 'video'
  | 'canvas'
  | 'research'
  | 'learning'
  | 'pdf'
  | 'summarize'
  | 'studio'
  | 'task_plan';

export type WorkflowType = 'casual_chat' | 'light_task' | 'studio_handoff';
export type ComboTier = 'combo-fast' | 'combo-structured' | 'combo-builder';
export type RoutingStrategy = 'auto-combo' | 'fast' | 'quality';
export type LightTaskSubtype =
  | 'summarize'
  | 'todo_list'
  | 'draft_copy'
  | 'translate_polish'
  | 'brainstorm';
export type RouteSource = 'omniroute' | 'gemini-direct' | 'local-offline' | 'bff';

export interface ThinkingStep {
  id: string;
  title: string;
  detail: string;
  kind: 'intent' | 'context' | 'tool' | 'compose';
}

export interface AttachmentItem {
  id: string;
  name: string;
  type: 'pdf' | 'image' | 'code' | 'doc';
  sizeLabel: string;
  sizeBytes?: number;
  previewSummary: string;
  previewDataUrl?: string;
  mimeType?: string;
  /** Isi teks lampiran yang benar-benar terbaca (dibatasi karakter). */
  extractedText?: string;
  extractionStatus?: 'ready' | 'partial' | 'unavailable' | 'pending' | 'not_applicable';
  extractionNote?: string;
}

export interface ArtifactSummary {
  id: string;
  title: string;
  kind: 'document' | 'image' | 'code' | 'plan';
  summary: string;
  previewContent: string;
  format?: 'pdf' | 'docx' | 'csv' | 'xlsx' | 'md' | 'png' | 'svg';
  downloadUrl?: string;
  sizeLabel?: string;
  mimeType?: string;
}

export interface VerifiedWebCitation {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  verified: boolean;
}

export interface EditorPinPoint {
  id: string;
  xPct: number;
  yPct: number;
  note?: string;
}

export interface ImageRevisionItem {
  id: string;
  url: string;
  prompt: string;
  aspectRatio: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
  createdAt: string;
}

export interface CinematicPromptCardData {
  title: string;
  aspectRatio: string;
  fpsSpec: string;
  promptText: string;
  notes?: string;
  sourceImageUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  attachments?: AttachmentItem[];
  thinkingSteps?: ThinkingStep[];
  thinkingSummary?: string;
  toolMode?: ComposerToolMode | null;
  templateBadge?: string;
  referenceThumbnailUrl?: string;
  mediaAspectRatio?: string;
  mediaOutputFormat?: string;
  activeSkillId?: string | null;
  cinematicPromptCard?: CinematicPromptCardData;
  codeBlock?: {
    language: string;
    code: string;
  };
  artifact?: ArtifactSummary;
  imagePreviewLabel?: string;
  generatedImageUrl?: string;
  generatedImagePreviewDataUrl?: string;
  generatedImageDownloadUrl?: string;
  generatedVideoUrl?: string;
  generatedVideoDownloadUrl?: string;
  generatedVideoPosterUrl?: string;
  citations?: VerifiedWebCitation[];
  feedback?: 'like' | 'dislike' | null;
  isPreview?: boolean;
  isError?: boolean;
  workflow?: WorkflowType;
  comboTier?: ComboTier;
  routeSource?: RouteSource;
  routeLabel?: string;
  lightTaskSubtype?: LightTaskSubtype;
  executionMode?: ExecutionMode;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  previewText: string;
  originSurface: 'Ngobrol' | 'Voice' | 'Home';
  pinned?: boolean;
  archived?: boolean;
  linkedTaskId?: string;
  messages: ChatMessage[];
}

export type StudioProjectType = 'android' | 'web' | 'game' | 'code' | 'import';
export type StudioProjectStatus = 'Draft' | 'In progress' | 'Needs review' | 'Build ready';

export interface StudioFile {
  path: string;
  language: string;
  content: string;
}

export interface StudioProject {
  id: string;
  name: string;
  type: StudioProjectType;
  goal: string;
  template: string;
  status: StudioProjectStatus;
  updatedAt: string;
  planSteps: string[];
  files: StudioFile[];
  logs: string[];
  buildState: 'idle' | 'building' | 'ready' | 'failed';
  linkedTaskId?: string;
  pinned?: boolean;
  archived?: boolean;
  folderTag?: string;
}

export type VoiceState =
  | 'IDLE'
  | 'PERMISSION_EXPLAINER'
  | 'LISTENING'
  | 'TRANSCRIBING'
  | 'THINKING'
  | 'ROUTING'
  | 'WORKING'
  | 'SPEAKING'
  | 'PAUSED'
  | 'CANCELLED'
  | 'ERROR';

export type VoicePersonaId = 'santai' | 'fokus' | 'malam';
export type VoicePresetId = 'nadia' | 'arga' | 'sena';
export type VoiceActivationMode = 'default' | 'isolation' | 'push_to_talk';

export interface VoicePresetConfig {
  id: VoicePresetId;
  label: string;
  descId: string;
  descEn: string;
  ttsPitch: number;
  ttsRateMultiplier: number;
}

export type NawakMascotExpression =
  | 'idle_calm'
  | 'listening_attentive'
  | 'thinking_curious'
  | 'speaking_cheerful'
  | 'speaking_focused'
  | 'speaking_malam'
  | 'barge_in_surprised'
  | 'error_apologetic';

export interface VoicePersonaConfig {
  id: VoicePersonaId;
  label: string;
  shortLabel: string;
  descriptionId: string;
  descriptionEn: string;
  ttsRate: number;
  ttsPitch: number;
  ttsVolume: number;
  systemPromptHint: string;
}

export interface VoiceTranscriptTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  /** Label jujur jalur jawaban (Suara Cepat / Mode Berpikir · BFF / Riset Web · BFF). */
  routeLabel?: string;
}

export interface VoiceActionCardData {
  id: string;
  toolId: string;
  toolName: string;
  status: 'running' | 'completed' | 'error';
  title: string;
  summary: string;
  targetRoute?: RouteId;
  actionLabel?: string;
  a2aStage?: string;
  /** Hasil tugas NawakVoice: pratinjau gambar/video dan unduhan dokumen. */
  imageUrl?: string;
  videoUrl?: string;
  downloadUrl?: string;
  detailText?: string;
}

export type RoutingDestination = 'NGOBROL' | 'STUDIO' | 'NEEDS_CLARIFICATION';

export type ExecutionMode = 'fast_agent' | 'thinking_agent' | 'agentic_full';

export type InputChannel = 'chat' | 'voice' | 'studio';

export type NawakAgentRole = AgentRole;

export interface RoutingResult {
  destination: RoutingDestination;
  reason: string;
  confidence: number;
  suggestedSkills: string[];
  requiresApproval: boolean;
  approvalReason?: string;
  taskPlan: string[];
  executionMode: ExecutionMode;
  activeAgents: NawakAgentRole[];
  isOfflinePreview?: boolean;
  clarificationPrompt?: string;
}

export type TaskStatus =
  | 'Queued'
  | 'Planning'
  | 'Running'
  | 'Waiting for approval'
  | 'Completed'
  | 'Failed'
  | 'Cancelled';

export type AgentRole =
  | 'Orchestrator'
  | 'Intent Analyst'
  | 'Planner'
  | 'Ngobrol Specialist'
  | 'Studio Engineer'
  | 'Voice Interface Agent'
  | 'Research Agent'
  | 'QA Reviewer'
  | 'Memory & Context Agent';

/**
 * Label tahap yang ditampilkan ke pengguna. Id peran internal di atas
 * dipertahankan untuk kompatibilitas payload/trace; label ini jujur soal
 * pekerjaan nyata: satu eksekutor LLM, pencarian web sebagai tool, dan
 * tahap lain berupa fungsi deterministik/koordinasi.
 */
export const AGENT_STAGE_LABELS: Record<AgentRole, string> = {
  Orchestrator: 'Koordinasi',
  'Intent Analyst': 'Analisis maksud',
  Planner: 'Penyusunan rencana',
  'Ngobrol Specialist': 'Eksekusi jawaban',
  'Studio Engineer': 'Eksekusi kode',
  'Voice Interface Agent': 'Antarmuka suara',
  'Research Agent': 'Pencarian web',
  'QA Reviewer': 'Pemeriksaan hasil',
  'Memory & Context Agent': 'Konteks & memori',
};

export function agentStageLabel(role: string): string {
  return AGENT_STAGE_LABELS[role as AgentRole] ?? role;
}

export interface AgentTimelineEntry {
  id: string;
  agent: AgentRole;
  action: string;
  timestamp: string;
  state: 'done' | 'active' | 'waiting' | 'error';
}

export interface TaskRetryPayload {
  attachments?: AttachmentItem[];
  history?: { role: 'user' | 'assistant'; content: string }[];
  activeSkillId?: string | null;
  aspectRatio?: string;
  outputFormat?: string;
}

export interface SharedTask {
  id: string;
  title: string;
  prompt: string;
  originSurface: 'Voice' | 'Ngobrol' | 'Studio';
  destination: RoutingDestination;
  status: TaskStatus;
  createdAt: string;
  requiresApproval: boolean;
  approvalReason?: string;
  planSteps: { label: string; done: boolean }[];
  agentTimeline: AgentTimelineEntry[];
  executionMode?: ExecutionMode;
  activeAgents?: NawakAgentRole[];
  conversationId?: string;
  projectId?: string;
  artifactId?: string;
  /** Pemilik tugas (UID Firebase); kosong = tugas lokal sebelum login. */
  ownerUid?: string;
  updatedAt?: string;
  /** Tahap NawakAgent yang sedang/terakhir aktif menurut event nyata. */
  currentStage?: AgentRole;
  toolMode?: ComposerToolMode;
  errorMessage?: string;
  /** Payload eksekusi asli agar approve/retry setara kiriman pertama. */
  retryPayload?: TaskRetryPayload;
}

export type SkillCategory =
  | 'Writing & Communication'
  | 'Documents & PDF'
  | 'Research & Learning'
  | 'Image & Creativity'
  | 'Productivity'
  | 'Coding & Development'
  | 'Data & Analysis'
  | 'Voice & Accessibility';

export type SkillAvailability = 'Built-in' | 'Preview' | 'Coming soon';

export interface SkillSubItem {
  id: string;
  name: string;
  summary: string;
}

export interface SkillItem {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  category: SkillCategory;
  availability: SkillAvailability;
  targetSurface: 'ngobrol' | 'studio' | 'voice';
  samplePrompt: string;
  iconName: string;
  featured?: boolean;
  badge?: string;
  subSkills?: SkillSubItem[];
  handle?: string;
  promptInstruction?: string;
  /** P3 NawakSkill pribadi tersimpan server (opt-in). */
  personal?: boolean;
  enabled?: boolean;
}

export interface LibraryItem {
  id: string;
  title: string;
  kind: 'document' | 'code' | 'image' | 'brief' | 'video';
  sourceSurface: 'Ngobrol' | 'Studio' | 'Voice';
  createdAt: string;
  sizeLabel: string;
  content: string;
  previewUrl?: string;
  downloadUrl?: string;
  mimeType?: string;
  projectId?: string;
  conversationId?: string;
}

export interface AppUpdateInfo {
  latestVersion: string;
  tagName: string;
  releaseName: string;
  releaseUrl: string;
  apkDownloadUrl: string | null;
  apkSizeBytes: number;
  notes: string;
  publishedAt: string;
  isNewer: boolean;
}

export interface McpToolDefinition {
  id: string;
  name: string;
  category: 'system' | 'workspace' | 'voice' | 'files' | 'omniroute';
  description: string;
  androidAppFunction: string;
  enabled: boolean;
}

export interface OmniRouteEngineState {
  agentId: 'agent-itsmefsw';
  endpoint: string;
  activeModel: string;
  availableModels: string[];
  mcpToolsCount: number;
  paletteCount: number;
  lastBackgroundSync: string;
  syncSource: 'workmanager' | 'worker-idle' | 'local-cache';
}

export interface AudioOutputDeviceInfo {
  id: string;
  label: string;
  type: 'speaker' | 'bluetooth' | 'wired' | 'earpiece';
  active: boolean;
}

export interface DynamicSystemColors {
  available: boolean;
  seedHex: string;
  accent1: string;
  accent2: string;
  accent3: string;
  neutralSurface: string;
}

export type VoiceModelEngineId =
  | 'auto'
  | 'combo-fast'
  | 'combo-structured'
  | 'gemini-flash'
  | 'gemini-pro';

export type VoiceThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';
export type VoicePaletteId = 'ungu' | 'samudra' | 'hijau' | 'terracotta' | 'burgundy';

export type AppFontFamily = 'brand' | 'google_sans_flex' | 'roboto_flex';

export interface SettingsState {
  preferredVoice: 'Nawak Warm' | 'Nawak Clear' | 'Nawak Calm';
  voicePersona: VoicePersonaId;
  voicePreset?: VoicePresetId;
  voiceActivationMode?: VoiceActivationMode;
  openAppInVoiceMode?: boolean;
  voiceModelEngine?: VoiceModelEngineId;
  voiceSystemInstructions?: string;
  voiceTtsVoiceUri?: string;
  voiceThinkingLevel?: VoiceThinkingLevel;
  voicePalette?: VoicePaletteId;
  voiceToolsFunctionCalling?: boolean;
  voiceToolsAutoResponse?: boolean;
  voiceToolsWebSearch?: boolean;
  speechRate: number;
  voiceAlwaysOn: boolean;
  notificationsEnabled: boolean;
  taskAlertsEnabled: boolean;
  voiceScheduleRemindersEnabled?: boolean;
  saveLocalHistory: boolean;
  dynamicColorPreview: boolean;
  dynamicSeedHex: string;
  personalIntelligence: boolean;
  /** Opt-in memori pribadi di server (default mati; lihat Pengaturan > Privasi). */
  memoryOptIn?: boolean;
  autoCheckUpdates: boolean;
  micPermissionSimulated: boolean;
  filesPermissionSimulated: boolean;
  appFontFamily?: AppFontFamily;
  reducedMotionOverride: boolean;
  hapticFeedbackEnabled: boolean;
  bluetoothAutoRoute: boolean;
  assistantAudioFocus: boolean;
  companionSplitEnabled: boolean;
  enterToSend: boolean;
  nawakCloneEnabled: boolean;
  /** Legacy tersimpan saja: tidak ada toggle UI dan tidak memengaruhi routing. */
  omniRouteEnabled: boolean;
  omniRouteBaseUrl: string;
  omniRouteApiKey: string;
  routingStrategy: RoutingStrategy;
  showRouteInfo: boolean;
  profileEmail?: string;
  profilePhone?: string;
  profileAgeGroup?: string;
  feedbackDrafts: { id: string; message: string; createdAt: string }[];
  bugReports: {
    id: string;
    category: string;
    message: string;
    version: string;
    createdAt: string;
  }[];
}
