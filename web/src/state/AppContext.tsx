import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_CONVERSATIONS,
  INITIAL_LIBRARY,
  INITIAL_PROJECTS,
  resolveIconStyle,
} from '../data/appData';
import { NAWAK_CLONE_SUBSKILLS, SKILLS_CATALOG } from '../data/skillRegistry';
import {
  APP_CURRENT_VERSION,
  buildThinkingSteps,
  compareSemVer,
  routeIntent,
} from '../services/intentRouter';
import { classifyNgobrolTimelineTier } from '../services/timeline';
import { runStudioBuildCheck } from '../services/studioBuildCheck';
import { personalSkillToSkillItem, resolveCustomSkill, validatePersonalSkillInput } from '../services/customSkill';
import { shouldPublishTaskAlert } from '../services/profileSettingsHonesty';
import {
  applyAgentTaskEvent,
  createAgentTask,
  isActiveTaskStatus,
  reconcileStaleTasks,
  sanitizeStoredTasks,
  shouldTrackAgentTask,
  visibleTasksForOwner,
  type AgentTaskEvent,
} from '../services/agentTasks';
import { hideKeyboardIfOpen } from '../hooks/useAndroid17System';
import { INITIAL_ENTRY_STATE, resolveEntryDestination } from './entryFlow';
import { SPLASH_UPDATER_IDLE_MS } from '../services/splashFlow';
import { resolveBackAction, sanitizeRouteHistory } from '../services/backButtonFlow';
import { App as CapacitorApp } from '@capacitor/app';
import {
  startFirebaseEntryAuthCheck,
} from '../services/authSession';
import {
  DEFAULT_APP_SLOT,
  disposeFirebaseSlot,
  friendlyFirestoreErrorMessage,
  getOrCreateFirebaseBundle,
  readFirebaseClientConfig,
  type FirebaseBundle,
} from '../services/firebaseClient';
import {
  readDeveloperClaim,
  resendVerificationEmailFirebase,
  changePassword,
  signOutFirebase,
} from '../services/firebaseAuth';
import { createFirebaseLoginAdapter } from '../services/firebaseLoginAdapter';
import {
  allocateNextSlotId,
  buildSavedAccountMeta,
  readActiveAccountUid,
  readTransitionStateForUid,
  readSavedAccounts,
  readUserPrefsCache,
  removeAccountFromRegistry,
  upsertSavedAccount,
  writeActiveAccountUid,
  writeUserPrefsCache,
  type SavedAccountMeta,
} from '../services/multiAccount';
import {
  claimUsernameAtomic,
  completeOnboardingFirestore,
  ensureUserProfile,
  mapProfileToViewModel,
  readProfileCache,
  subscribeUserProfile,
  updateUserProfileSafe,
  uploadUserAvatar,
  writeProfileCache,
  type ActiveProfileViewModel,
  type AllowedProfilePatch,
  type UserProfileDoc,
} from '../services/userProfile';
import { getDoc, doc } from 'firebase/firestore';
import {
  createFirestoreProfileClient,
  flushOnboardingRetry,
  loadOnboardingStatus,
  markOnboardingCompleted,
  readCache,
} from '../services/onboardingSync';
import { idbGet, idbSet } from '../services/idbStore';
import {
  MCP_TOOLS_CATALOG,
  getDefaultOmniRouteState,
  loadCachedOmniRouteState,
  syncOmniRouteCatalogInBackground,
} from '../services/omniRouteMcp';
import {
  bffClient,
  hasBffAuthSession,
  loadStoredBffSession,
  setBffColdStartListener,
  warmUpServer,
} from '../services/bffClient';
import {
  collectExplicitMemoryEpisodes,
  isMemoryConsolidationDue,
  memoryConsolidationStorageKey,
} from '../services/memoryConsolidationTrigger';
import { sendChatViaOmniRoute } from '../services/omnirouteService';
import { clearHabitProfile, recordHabitSignal } from '../services/recommendationEngine';
import { resolveLauncherIconGradient, resolvePaletteTheme, tokensToCssVariables } from '../theme/tokens';
import type {
  AppColorTheme,
  AppColorThemeId,
  AppIconStyle,
  AppUpdateInfo,
  ArtifactSummary,
  AttachmentItem,
  AudioOutputDeviceInfo,
  ChatMessage,
  ComposerToolMode,
  Conversation,
  FocusArea,
  ImagesHubDraftState,
  LanguageCode,
  LibraryItem,
  McpToolDefinition,
  OmniRouteEngineState,
  OnboardingState,
  ResolvedLanguageCode,
  RouteId,
  RoutingResult,
  SemanticTokenSet,
  SettingsSection,
  SettingsState,
  SharedTask,
  SkillItem,
  StudioProject,
  StudioProjectType,
  SurfaceStyle,
  ThemeMode,
  ThinkingStep,
  VideosHubDraftState,
  VoicePersonaId,
  VoiceTranscriptTurn,
} from '../types/nawakai';
import { resolveLanguage } from '../utils/i18n';
import {
  configureAssistantAudioRouting,
  fetchNativeDynamicColors,
  invokeNativeAppFunction,
  isNativeApp,
  publishTaskLiveUpdate,
  queryAvailableAudioDevices,
  selectAudioOutputDevice,
  downloadAndInstallUpdateApk,
  notifyAppUpdateAvailable,
  OtaDownloadProgressEvent,
  setHapticFeedbackEnabled,
  subscribeAppResume,
  subscribeAudioDevicesChanged,
  subscribeNativeSystemEvents,
  subscribeVoiceHardwareEvents,
  syncNativeLauncherIconTheme,
  syncNativeStatusBar,
  triggerHapticLight,
  triggerNativeBackgroundSync,
} from '../utils/nativeBridge';

const STORAGE_KEY = 'nawakai_vnext_phase1_v5';
const LEGACY_STORAGE_KEYS = [
  'nawakai_vnext_phase1_v4',
  'nawakai_vnext_phase1_v3',
  'nawakai_vnext_phase1_v2',
];

const DEFAULT_CHAT_TITLES = new Set(['obrolan baru', 'new chat']);
const GENERIC_STUDIO_TITLES = new Set([
  'project baru',
  'new project',
  'project nawakstudio',
  'workspace studio',
  'untitled',
  'test',
]);

export function isUntouchedEmptyConversation(conv: Pick<Conversation, 'title' | 'messages'>): boolean {
  if (conv.messages.length > 0) return false;
  const normalized = conv.title.trim().toLowerCase();
  return !normalized || DEFAULT_CHAT_TITLES.has(normalized);
}

type UpsertLibraryInput = Omit<LibraryItem, 'id' | 'createdAt'> & {
  id?: string;
  createdAt?: string;
};

export function upsertLibraryItems(
  existing: LibraryItem[],
  additions: UpsertLibraryInput[]
): LibraryItem[] {
  if (additions.length === 0) return existing;
  let next = [...existing];
  for (const raw of additions) {
    const cleanTitle = raw.title.trim() || 'Artifact NawakAi';
    const normTitle = cleanTitle.toLowerCase();
    const normUrl = raw.downloadUrl?.trim() || '';
    const matchIdx = next.findIndex(
      (item) =>
        (raw.id && item.id === raw.id) ||
        (raw.projectId && item.projectId === raw.projectId) ||
        (normUrl.length > 0 && item.downloadUrl?.trim() === normUrl) ||
        (item.kind === raw.kind && item.title.trim().toLowerCase() === normTitle)
    );
    const merged: LibraryItem = {
      ...(matchIdx >= 0 ? next[matchIdx] : {}),
      ...raw,
      title: cleanTitle,
      id:
        matchIdx >= 0
          ? next[matchIdx].id
          : raw.id || `lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: raw.createdAt || 'Baru saja',
    };
    if (matchIdx >= 0) {
      next.splice(matchIdx, 1);
    }
    next = [merged, ...next];
  }
  return next;
}

export function deriveSmartTitle(
  rawPrompt: string,
  fallback = 'Obrolan Baru',
  maxLength = 40
): string {
  const withoutSkillTags = rawPrompt
    .replace(/(?:^|\s)@[a-z0-9_-]+\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const collapsed = withoutSkillTags || rawPrompt.replace(/\s+/g, ' ').trim();
  if (!collapsed) return fallback;

  let stripped = collapsed;
  const leadingPrefixRe =
    /^(?:halo+|hai+|hi+|hey+|selamat\s+(?:pagi|siang|sore|malam)|permisi|tolong|mohon|bisa(?:\s+tolong)?|coba|please|can\s+you|could\s+you|help\s+me(?:\s+to)?|buatkan(?:\s+saya)?|buat(?:kan)?|bikin(?:kan)?|tuliskan|tulis|carikan|cari|jelaskan)\b[\s,.:;!?-]*/i;
  for (let i = 0; i < 4; i += 1) {
    const next = stripped.replace(leadingPrefixRe, '').trim();
    if (!next || next === stripped) break;
    stripped = next;
  }

  const candidate = stripped || collapsed;
  const words = candidate.split(/\s+/).filter(Boolean).slice(0, 6);
  let title = words.join(' ');
  if (title.length > maxLength) {
    const sliced = title.slice(0, maxLength);
    const lastSpace = sliced.lastIndexOf(' ');
    title = (lastSpace >= 12 ? sliced.slice(0, lastSpace) : sliced).trim();
  }
  title = title.replace(/[\s,.:;!?-]+$/, '').trim();
  if (!title) return fallback;
  return title.charAt(0).toUpperCase() + title.slice(1);
}

interface PersistedState {
  onboarding: OnboardingState;
  conversations: Conversation[];
  activeConversationId: string | null;
  projects: StudioProject[];
  activeProjectId: string | null;
  tasks: SharedTask[];
  activeTaskId: string | null;
  library: LibraryItem[];
  customSkills: SkillItem[];
  settings: SettingsState;
}

const DEFAULT_PERSISTED_STATE: PersistedState = {
  onboarding: {
    completed: false,
    currentStep: 0,
    language: 'auto',
    nickname: '',
    themeMode: 'system',
    appColorTheme: 'material_you',
    surfaceStyle: 'glass',
    appIconStyle: '00_default_master_icon',
    focusAreas: ['ngobrol', 'studio'],
    permissionExplainerAck: false,
  },
  conversations: INITIAL_CONVERSATIONS,
  activeConversationId: INITIAL_CONVERSATIONS[0].id,
  projects: INITIAL_PROJECTS,
  activeProjectId: INITIAL_PROJECTS[0].id,
  tasks: [],
  activeTaskId: null,
  library: INITIAL_LIBRARY,
  customSkills: [],
  settings: {
    preferredVoice: 'Nawak Warm',
    voicePersona: 'santai',
    voicePreset: 'nadia',
    voiceActivationMode: 'default',
    openAppInVoiceMode: false,
    voiceModelEngine: 'auto',
    voiceSystemInstructions: '',
    voiceTtsVoiceUri: '',
    voiceThinkingLevel: 'minimal',
    voiceToolsFunctionCalling: true,
    voiceToolsAutoResponse: true,
    voiceToolsWebSearch: false,
    speechRate: 1.0,
    voiceAlwaysOn: false,
    notificationsEnabled: true,
    taskAlertsEnabled: true,
    voiceScheduleRemindersEnabled: true,
    saveLocalHistory: true,
    dynamicColorPreview: true,
    dynamicSeedHex: '#2563EB',
    personalIntelligence: true,
    memoryOptIn: false,
    autoCheckUpdates: true,
    micPermissionSimulated: false,
    filesPermissionSimulated: true,
    appFontFamily: 'brand',
    reducedMotionOverride: false,
    hapticFeedbackEnabled: false,
    bluetoothAutoRoute: true,
    assistantAudioFocus: true,
    companionSplitEnabled: false,
    enterToSend: true,
    nawakCloneEnabled: false,
    omniRouteEnabled: true,
    omniRouteBaseUrl: '',
    omniRouteApiKey: '',
    routingStrategy: 'auto-combo',
    showRouteInfo: true,
    profileEmail: '',
    profilePhone: '',
    profileAgeGroup: '',
    feedbackDrafts: [],
    bugReports: [],
  },
};

function resolveVoicePersonaFromPreferred(
  preferred?: SettingsState['preferredVoice'],
  explicit?: VoicePersonaId
): VoicePersonaId {
  if (explicit === 'santai' || explicit === 'fokus' || explicit === 'malam') return explicit;
  if (preferred === 'Nawak Clear') return 'fokus';
  if (preferred === 'Nawak Calm') return 'malam';
  return 'santai';
}

function preferredVoiceFromPersona(persona: VoicePersonaId): SettingsState['preferredVoice'] {
  if (persona === 'fokus') return 'Nawak Clear';
  if (persona === 'malam') return 'Nawak Calm';
  return 'Nawak Warm';
}

function loadInitialState(): PersistedState {
  try {
    const v5Raw = localStorage.getItem(STORAGE_KEY);
    const v4Raw = !v5Raw ? localStorage.getItem('nawakai_vnext_phase1_v4') : null;
    const legacyRaw = !v5Raw && !v4Raw
      ? ['nawakai_vnext_phase1_v3', 'nawakai_vnext_phase1_v2']
          .map((k) => localStorage.getItem(k))
          .find(Boolean) ?? null
      : null;
    const raw = v5Raw || v4Raw || legacyRaw;
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const isOldLegacyMigration = !v5Raw && !v4Raw && Boolean(legacyRaw);
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const rawOnboarding = parsed.onboarding ?? ({} as Partial<OnboardingState>);
    const resolvedVoicePersona = resolveVoicePersonaFromPreferred(
      parsed.settings?.preferredVoice,
      parsed.settings?.voicePersona
    );
    const rawOmniUrl =
      typeof parsed.settings?.omniRouteBaseUrl === 'string'
        ? parsed.settings.omniRouteBaseUrl.trim()
        : '';
    const isStaleLocalOmni =
      !rawOmniUrl || /^https?:\/\/(localhost|127\.0\.0\.1):20128(\/v1)?$/i.test(rawOmniUrl);
    const mergedSettings: SettingsState = {
      ...DEFAULT_PERSISTED_STATE.settings,
      ...(parsed.settings ?? {}),
      voicePersona: resolvedVoicePersona,
      preferredVoice: preferredVoiceFromPersona(resolvedVoicePersona),
      omniRouteBaseUrl: isStaleLocalOmni ? '' : rawOmniUrl,
      feedbackDrafts: Array.isArray(parsed.settings?.feedbackDrafts)
        ? parsed.settings.feedbackDrafts
        : [],
      bugReports: Array.isArray(parsed.settings?.bugReports) ? parsed.settings.bugReports : [],
    };
    // Palet Maskot Android 17 dihapus: buang field lama dari storage
    // agar aksen lama tidak pernah diterapkan lagi.
    delete (mergedSettings as SettingsState & { mascotPalette?: unknown }).mascotPalette;
    const effectiveThemeId: AppColorThemeId = isOldLegacyMigration
      ? 'material_you'
      : rawOnboarding.appColorTheme === 'material_you' ||
          (!rawOnboarding.appColorTheme && mergedSettings.dynamicColorPreview)
        ? 'material_you'
        : rawOnboarding.appColorTheme ?? 'material_you';
    const effectiveThemeMode: ThemeMode = isOldLegacyMigration
      ? 'system'
      : rawOnboarding.themeMode ?? 'system';
    const resolvedTheme = resolvePaletteTheme(effectiveThemeId, mergedSettings.dynamicSeedHex);
    const resolvedIcon = resolveIconStyle(rawOnboarding.appIconStyle);
    const saveHistory = mergedSettings.saveLocalHistory !== false;
    const isLegacyMigration = !v5Raw && Boolean(v4Raw || legacyRaw);

    let loadedConversations =
      saveHistory && Array.isArray(parsed.conversations)
        ? parsed.conversations
        : DEFAULT_PERSISTED_STATE.conversations;

    if (isLegacyMigration && saveHistory && Array.isArray(parsed.conversations)) {
      const existingIds = new Set(loadedConversations.map((c) => c.id));
      const missingSeeds = INITIAL_CONVERSATIONS.filter((c) => !existingIds.has(c.id));
      loadedConversations = [...loadedConversations, ...missingSeeds];
    }

    // Remove duplicate untouched empty "Obrolan Baru" entries (keep at most active one)
    let keptOneEmpty = false;
    loadedConversations = loadedConversations.filter((c) => {
      if (!isUntouchedEmptyConversation(c)) return true;
      if (c.id === parsed.activeConversationId && !keptOneEmpty) {
        keptOneEmpty = true;
        return true;
      }
      return false;
    });

    const loadedTasks = reconcileStaleTasks(sanitizeStoredTasks(parsed.tasks));
    return {
      ...DEFAULT_PERSISTED_STATE,
      ...parsed,
      tasks: loadedTasks,
      activeTaskId:
        parsed.activeTaskId && loadedTasks.some((t) => t.id === parsed.activeTaskId)
          ? parsed.activeTaskId
          : (loadedTasks[0]?.id ?? null),
      conversations: loadedConversations,
      customSkills: Array.isArray(parsed.customSkills) ? parsed.customSkills : [],
      activeConversationId:
        saveHistory && parsed.activeConversationId
          ? parsed.activeConversationId
          : loadedConversations[0]?.id ?? null,
      onboarding: {
        ...DEFAULT_PERSISTED_STATE.onboarding,
        ...rawOnboarding,
        themeMode: effectiveThemeMode,
        appColorTheme: resolvedTheme.id,
        appIconStyle: resolvedIcon.id,
      },
      settings: {
        ...mergedSettings,
        dynamicColorPreview: resolvedTheme.id === 'material_you',
      },
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

interface AppContextValue {
  route: RouteId;
  navigate: (route: RouteId) => void;
  goBack: () => boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  accountSheetOpen: boolean;
  setAccountSheetOpen: (open: boolean) => void;
  settingsSection: SettingsSection;
  setSettingsSection: (section: SettingsSection) => void;
  settingsDetailOpen: boolean;
  setSettingsDetailOpen: (open: boolean) => void;
  studioViewMode: 'list' | 'workspace';
  setStudioViewMode: (mode: 'list' | 'workspace') => void;
  splashDone: boolean;
  dismissSplash: () => void;
  isAuthResolved: boolean;
  isAuthenticated: boolean;
  emailVerified: boolean;
  isReplayOnboarding: boolean;
  onboardingCompleted: boolean;
  entryUserId: string | null;
  entryAuthClient: import('../services/loginFlow').LoginClientLike | null;
  firebaseConfigured: boolean;
  activeUserProfile: ActiveProfileViewModel | null;
  savedAccounts: SavedAccountMeta[];
  addAccountFlowOpen: boolean;
  addAccountAuthClient: import('../services/loginFlow').LoginClientLike | null;
  openAddAccountFlow: () => { ok: boolean; error?: string };
  closeAddAccountFlow: () => void;
  completeAddAccount: (uid: string) => Promise<void>;
  switchAccount: (uid: string) => Promise<{ ok: boolean; error?: string }>;
  removeAccountFromDevice: (uid: string) => Promise<void>;
  updateActiveProfile: (patch: AllowedProfilePatch) => Promise<{ ok: boolean; error?: string }>;
  uploadActiveAvatar: (file: File) => Promise<{ ok: boolean; error?: string }>;
  removeActiveAvatar: () => Promise<{ ok: boolean; error?: string }>;
  claimActiveUsername: (username: string) => Promise<{ ok: boolean; error?: string }>;
  resendActiveEmailVerification: () => Promise<{ ok: boolean; error?: string }>;
  changeActivePassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  refreshActiveClaims: () => Promise<boolean>;
  setEntryAuth: (auth: { isAuthenticated: boolean }) => void;

  onboarding: OnboardingState;
  updateOnboarding: (patch: Partial<OnboardingState>) => void;
  toggleFocusArea: (area: FocusArea) => void;
  completeOnboarding: () => void;
  replayOnboarding: () => void;
  logoutLocalSession: () => void;

  activeLanguage: ResolvedLanguageCode;
  activeThemeResolved: 'light' | 'dark';
  activeColorTheme: AppColorTheme;
  activeTokens: SemanticTokenSet;
  activeIconStyle: AppIconStyle;
  reducedMotion: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setLanguage: (lang: LanguageCode) => void;
  setAppColorTheme: (id: AppColorThemeId) => void;
  setSurfaceStyle: (style: SurfaceStyle) => void;
  setAppIconStyle: (id: string) => void;

  conversations: Conversation[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  createNewChat: (prefillPrompt?: string) => string;
  togglePinConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;
  archiveConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  deleteConversations: (ids: string[]) => void;
  sendMessageToConversation: (
    conversationId: string,
    text: string,
    attachments?: AttachmentItem[],
    simulateError?: boolean,
    toolMode?: ComposerToolMode | null,
    suggestionId?: string,
    options?: {
      templateBadge?: string;
      referenceThumbnailUrl?: string;
      aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
      outputFormat?: 'image' | 'webp_anim' | 'mp4' | 'webp_clip';
    }
  ) => void;
  updateChatMessageImage: (
    conversationId: string,
    messageId: string,
    update: {
      url: string;
      downloadUrl: string;
      previewDataUrl?: string;
      title?: string;
      aspectRatio?: string;
    }
  ) => void;
  retryLastMessage: (conversationId: string) => void;
  regenerateAssistantMessage: (conversationId: string, messageId: string) => void;
  editUserMessageAndResend: (
    conversationId: string,
    messageId: string,
    newContent: string,
    attachments?: AttachmentItem[],
    toolMode?: ComposerToolMode | null
  ) => void;
  setMessageFeedback: (conversationId: string, messageId: string, feedback: 'like' | 'dislike' | null) => void;
  toggleChecklistItemInMessage: (conversationId: string, messageId: string, lineIndex: number) => void;

  habitVersion: number;
  bumpHabitSignal: (prompt: string, candidateId?: string) => void;

  draftComposerText: string;
  setDraftComposerText: (text: string) => void;
  draftAttachments: AttachmentItem[];
  setDraftAttachments: React.Dispatch<React.SetStateAction<AttachmentItem[]>>;
  activeToolMode: ComposerToolMode | null;
  setActiveToolMode: (mode: ComposerToolMode | null) => void;
  activeSkillId: string | null;
  setActiveSkillId: (id: string | null) => void;
  generatingByConvId: Record<string, boolean>;
  generatingToolMode: ComposerToolMode | null;
  isGeneratingReply: boolean;
  liveThinkingSteps: ThinkingStep[];
  activeThinkingStepIndex: number;
  cancelReplyGeneration: (conversationId?: string) => void;

  updateInfo: AppUpdateInfo | null;
  isCheckingUpdate: boolean;
  isDownloadingUpdate: boolean;
  otaProgress: OtaDownloadProgressEvent | null;
  updateStatusLabel: string;
  updateBannerDismissed: boolean;
  dismissUpdateBanner: () => void;
  checkForAppUpdates: (manual?: boolean) => Promise<void>;
  installAppUpdate: () => Promise<void>;

  projects: StudioProject[];
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  createStudioProject: (payload: {
    name: string;
    type: StudioProjectType;
    goal: string;
    template: string;
    planSteps: string[];
    originSurface?: 'Studio' | 'Voice' | 'Ngobrol';
    /** false = proyek dibuat tanpa langsung membuka workspace (mis. dari Voice). */
    openWorkspace?: boolean;
  }) => string;
  updateProjectFile: (projectId: string, filePath: string, content: string) => void;
  addProjectFile: (projectId: string, filePath: string, language: string, content: string) => void;
  replaceProjectFiles: (
    projectId: string,
    files: Array<{ path: string; language: string; content: string }>
  ) => void;
  updateProjectGoal: (projectId: string, goal: string) => void;
  renameStudioProject: (projectId: string, name: string) => void;
  togglePinStudioProject: (projectId: string) => void;
  archiveStudioProject: (projectId: string) => void;
  deleteStudioProject: (projectId: string) => void;
  deleteStudioProjects: (projectIds: string[]) => void;
  runStudioBuildCheck: (projectId: string) => void;

  tasks: SharedTask[];
  activeTaskId: string | null;
  setActiveTaskId: (id: string | null) => void;
  createRoutedTask: (payload: {
    prompt: string;
    originSurface: 'Voice' | 'Ngobrol' | 'Studio';
    routing: RoutingResult;
    attachments?: AttachmentItem[];
  }) => { taskId: string; conversationId?: string; projectId?: string };
  saveVoiceExchangeToHistory: (payload: {
    conversationId?: string | null;
    userText: string;
    assistantText: string;
    personaLabel?: string;
    routeLabel?: string;
  }) => string;
  handoffVoiceToNgobrol: (conversationId?: string | null, turns?: VoiceTranscriptTurn[]) => void;
  handoffVoiceToStudio: (turns: VoiceTranscriptTurn[], fallbackTopic?: string) => string;
  approveTask: (taskId: string) => void;
  cancelTask: (taskId: string) => void;
  retryTask: (taskId: string) => void;
  /** Registry NawakAgent: permukaan melaporkan event lifecycle nyata. */
  startAgentTask: (payload: {
    title: string;
    prompt: string;
    originSurface: 'Voice' | 'Ngobrol' | 'Studio';
    destination: 'NGOBROL' | 'STUDIO' | 'NEEDS_CLARIFICATION';
    executionMode?: SharedTask['executionMode'];
    toolMode?: ComposerToolMode | null;
    conversationId?: string;
    projectId?: string;
    planSteps?: string[];
    requiresApproval?: boolean;
    approvalReason?: string;
    retryPayload?: SharedTask['retryPayload'];
  }) => string;
  reportAgentTaskEvent: (taskId: string, event: AgentTaskEvent) => void;
  registerAgentTaskAbort: (taskId: string, controller: AbortController | null) => void;
  studioAgentRunRequest: { projectId: string; prompt: string; taskId: string; nonce: number } | null;
  clearStudioAgentRunRequest: (nonce: number) => void;

  library: LibraryItem[];
  addLibraryItem: (item: Omit<LibraryItem, 'id' | 'createdAt'>) => void;
  deleteLibraryItem: (id: string) => void;

  skills: SkillItem[];
  personalSkillsEnabled: boolean | null;
  personalSkillsEligible: boolean;
  refreshPersonalSkills: () => Promise<void>;
  setPersonalSkillsEnabled: (enabled: boolean) => Promise<boolean>;
  addCustomSkill: (payload: {
    name: string;
    handle: string;
    category: SkillItem['category'];
    shortDescription: string;
    promptInstruction: string;
  }) => Promise<SkillItem | null>;
  updateCustomSkill: (id: string, payload: {
    name: string; handle: string; category: SkillItem['category'];
    shortDescription: string; promptInstruction: string; enabled?: boolean;
  }) => Promise<boolean>;
  deleteCustomSkill: (id: string) => Promise<boolean>;
  useSkill: (skill: SkillItem) => void;
  toggleNawakClone: (enabled?: boolean) => void;
  triggerNawakClonePipeline: (
    prompt: string,
    originSurface?: 'Studio' | 'Ngobrol' | 'Voice'
  ) => string;

  settings: SettingsState;
  updateSettings: (patch: Partial<SettingsState>) => void;
  submitFeedback: (message: string) => void;
  submitBugReport: (category: string, message: string) => void;
  exportAppData: () => string;
  clearAllAppData: () => void;

  previewArtifact: ArtifactSummary | null;
  setPreviewArtifact: (artifact: ArtifactSummary | null) => void;
  toastMessage: string | null;
  coldStartMessage: string | null;
  showToast: (msg: string) => void;

  omniRouteState: OmniRouteEngineState;
  mcpTools: McpToolDefinition[];
  refreshOmniRouteBackgroundSync: (source?: OmniRouteEngineState['syncSource']) => Promise<void>;
  executeMcpTool: (toolId: string, args?: Record<string, unknown>) => Promise<string>;
  nativeDynamicSeedHex: string | null;
  audioDevices: AudioOutputDeviceInfo[];
  selectedAudioDeviceId: string;
  refreshAudioDevices: () => Promise<void>;
  selectAudioDevice: (id: string) => Promise<void>;
  imagesHubDraft: ImagesHubDraftState;
  updateImagesHubDraft: (patch: Partial<ImagesHubDraftState>) => void;
  videosHubDraft: VideosHubDraftState;
  updateVideosHubDraft: (patch: Partial<VideosHubDraftState>) => void;
  registerBackInterceptor: (handler: () => boolean) => () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);
  const [route, setRoute] = useState<RouteId>(() =>
    persisted.onboarding.completed && persisted.settings.openAppInVoiceMode ? 'voice' : 'home'
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('personalization');
  const [settingsDetailOpen, setSettingsDetailOpen] = useState(false);
  const [studioViewMode, setStudioViewMode] = useState<'list' | 'workspace'>('list');
  const [splashDone, setSplashDone] = useState(false);
  const [isAuthResolved, setIsAuthResolved] = useState(INITIAL_ENTRY_STATE.isAuthResolved);
  const [isAuthenticated, setIsAuthenticated] = useState(INITIAL_ENTRY_STATE.isAuthenticated);
  const [emailVerified, setEmailVerified] = useState(true);
  const [isReplayOnboarding, setIsReplayOnboarding] = useState(
    INITIAL_ENTRY_STATE.isReplayOnboarding
  );
  const [entryUserId, setEntryUserId] = useState<string | null>(null);
  const [onboardingCompleted, setOnboardingCompleted] = useState(
    () => persisted.onboarding.completed
  );
  const firebaseConfig = useMemo(
    () => readFirebaseClientConfig(import.meta.env as Record<string, string | undefined>),
    []
  );
  const firebaseConfigured = Boolean(firebaseConfig);
  const activeBundleRef = useRef<FirebaseBundle | null>(null);
  const profileUnsubRef = useRef<(() => void) | null>(null);
  const addAccountSlotRef = useRef<string | null>(null);
  const addAccountBundleRef = useRef<FirebaseBundle | null>(null);
  const [activeSlotId, setActiveSlotId] = useState<string>(() => {
    const accounts = readSavedAccounts(window.localStorage);
    const activeUid = readActiveAccountUid(window.localStorage);
    const found = accounts.find((a) => a.uid === activeUid);
    return found?.slotId ?? DEFAULT_APP_SLOT;
  });
  const [savedAccounts, setSavedAccounts] = useState<SavedAccountMeta[]>(() =>
    readSavedAccounts(window.localStorage)
  );
  const [profileDoc, setProfileDoc] = useState<UserProfileDoc | null>(null);
  const [profileSyncStatus, setProfileSyncStatus] =
    useState<ActiveProfileViewModel['syncStatus']>(firebaseConfigured ? 'loading' : 'local');
  const [isDeveloperClaim, setIsDeveloperClaim] = useState(false);
  const [addAccountFlowOpen, setAddAccountFlowOpen] = useState(false);
  const [entryAuthClient, setEntryAuthClient] =
    useState<import('../services/loginFlow').LoginClientLike | null>(null);
  const [addAccountAuthClient, setAddAccountAuthClient] =
    useState<import('../services/loginFlow').LoginClientLike | null>(null);
  const legacyOnboardingCompletedRef = useRef(persisted.onboarding.completed);
  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;

  const setEntryAuth = useCallback((auth: { isAuthenticated: boolean }) => {
    setIsAuthenticated(auth.isAuthenticated);
    setIsAuthResolved(true);
  }, []);

  const stopProfileListener = useCallback(() => {
    if (profileUnsubRef.current) {
      profileUnsubRef.current();
      profileUnsubRef.current = null;
    }
  }, []);

  const attachProfileListener = useCallback(
    (bundle: FirebaseBundle, uid: string, claimVerified: boolean) => {
      stopProfileListener();
      // Tampilkan cache per-uid lebih dulu supaya offline tetap utuh
      const cached = readProfileCache(window.localStorage, uid);
      if (cached) {
        setProfileDoc(cached);
        setProfileSyncStatus('offline');
      } else {
        setProfileSyncStatus('loading');
      }

      const prefs = readUserPrefsCache(window.localStorage, uid);
      if (prefs?.language || prefs?.colorTheme) {
        setPersisted((prev) => ({
          ...prev,
          onboarding: {
            ...prev.onboarding,
            ...(prefs.language ? { language: prefs.language as LanguageCode } : {}),
            ...(prefs.colorTheme ? { appColorTheme: prefs.colorTheme as AppColorThemeId } : {}),
          },
        }));
      }

      profileUnsubRef.current = subscribeUserProfile(
        bundle.db,
        bundle.auth,
        uid,
        (docData) => {
          if (!docData) {
            setProfileSyncStatus('offline');
            return;
          }
          setProfileDoc(docData);
          setProfileSyncStatus('synced');
          writeProfileCache(window.localStorage, docData);
          // Sinkron onboardingCompleted: server true menang atas cache false
          if (docData.onboardingCompleted) {
            setOnboardingCompleted(true);
            setPersisted((prev) => ({
              ...prev,
              onboarding: {
                ...prev.onboarding,
                completed: true,
                currentStep: 5,
                ...(docData.displayName ? { nickname: docData.displayName } : {}),
              },
            }));
          } else if (docData.displayName) {
            setPersisted((prev) => ({
              ...prev,
              onboarding: { ...prev.onboarding, nickname: docData.displayName },
            }));
          }
          if (docData.language || docData.colorTheme) {
            writeUserPrefsCache(window.localStorage, uid, {
              language: docData.language ?? undefined,
              colorTheme: docData.colorTheme ?? undefined,
            });
            setPersisted((prev) => ({
              ...prev,
              onboarding: {
                ...prev.onboarding,
                ...(docData.language ? { language: docData.language as LanguageCode } : {}),
                ...(docData.colorTheme ? { appColorTheme: docData.colorTheme as AppColorThemeId } : {}),
              },
            }));
          }
          // Sinkron metadata multi-akun perangkat (tanpa password/token!)
          const res = upsertSavedAccount(
            window.localStorage,
            buildSavedAccountMeta({
              uid: docData.uid,
              slotId: bundle.slotId,
              displayName: docData.displayName,
              username: docData.username,
              email: docData.email,
              photoURL: docData.photoURL,
              isDeveloperClaim: claimVerified,
              providerIds: docData.providerIds,
            })
          );
          if (res.ok) setSavedAccounts(res.accounts);
        },
        () => {
          setProfileSyncStatus('offline');
        }
      );
    },
    [stopProfileListener]
  );

  // Boot Firebase Auth + listener profil aktif selama splash (zero-flicker)
  useEffect(() => {
    if (!firebaseConfig) {
      activeBundleRef.current = null;
      setEntryAuthClient(null);
      setProfileSyncStatus('local');
      setIsAuthenticated(true);
      setEmailVerified(true);
      setIsAuthResolved(true);
      return;
    }

    let cancelled = false;
    const bundle = getOrCreateFirebaseBundle(firebaseConfig, activeSlotId);
    activeBundleRef.current = bundle;
    setEntryAuthClient(
      createFirebaseLoginAdapter(bundle, {
        getLanguage: () => persistedRef.current.onboarding.language,
        getColorTheme: () => persistedRef.current.onboarding.appColorTheme,
      })
    );

    const stopAuth = startFirebaseEntryAuthCheck({
      auth: bundle.auth,
      onUpdate: (update) => {
        if (cancelled) return;
        setIsAuthenticated(update.isAuthenticated);
        setEmailVerified(update.emailVerified);
        setEntryUserId(update.userId);
        setIsAuthResolved(true);

        if (!update.userId) {
          stopProfileListener();
          setProfileDoc(null);
          setIsDeveloperClaim(false);
          setProfileSyncStatus('local');
          return;
        }

        const user = bundle.auth.currentUser;
        if (!user) return;
        writeActiveAccountUid(window.localStorage, user.uid);

        void (async () => {
          const claimVerified = await readDeveloperClaim(user, false);
          if (cancelled) return;
          setIsDeveloperClaim(claimVerified);

          try {
            await ensureUserProfile(bundle.db, bundle.auth, user);
          } catch {
            // Offline / transient error: lanjut pakai cache + onSnapshot retry
          }
          if (cancelled) return;

          const profileClient = createFirestoreProfileClient(bundle.db, bundle.auth, {
            getProfileDoc: async (db, uid) => {
              const snap = await getDoc(doc(db, 'users', uid));
              if (!snap.exists()) return null;
              const data = snap.data();
              return {
                onboardingCompleted: data.onboardingCompleted === true,
                onboardingCompletedAt: data.onboardingCompletedAt?.toDate?.()?.toISOString?.() ?? null,
              };
            },
            markCompletedDoc: (db, auth, uid) =>
              completeOnboardingFirestore(db, auth, uid, {
                language: persistedRef.current.onboarding.language,
                colorTheme: persistedRef.current.onboarding.appColorTheme,
              }),
          });

          if (
            legacyOnboardingCompletedRef.current &&
            !readCache(window.localStorage, user.uid)
          ) {
            await markOnboardingCompleted({
              storage: window.localStorage,
              client: profileClient,
              userId: user.uid,
            }).catch(() => {});
          }

          const status = await loadOnboardingStatus({
            storage: window.localStorage,
            client: profileClient,
            userId: user.uid,
          }).catch(() => ({ onboardingCompleted: false, onboardingCompletedAt: null }));

          if (!cancelled) {
            setOnboardingCompleted(status.onboardingCompleted);
          }

          attachProfileListener(bundle, user.uid, claimVerified);
        })();
      },
    });

    return () => {
      cancelled = true;
      stopAuth();
      stopProfileListener();
    };
  }, [activeSlotId, attachProfileListener, firebaseConfig, stopProfileListener]);

  useEffect(() => {
    if (!entryUserId || !firebaseConfig) return;
    const onOnline = () => {
      const bundle = activeBundleRef.current;
      if (!bundle) return;
      const profileClient = createFirestoreProfileClient(bundle.db, bundle.auth, {
        getProfileDoc: async (db, uid) => {
          const snap = await getDoc(doc(db, 'users', uid));
          if (!snap.exists()) return null;
          const data = snap.data();
          return {
            onboardingCompleted: data.onboardingCompleted === true,
            onboardingCompletedAt: data.onboardingCompletedAt?.toDate?.()?.toISOString?.() ?? null,
          };
        },
        markCompletedDoc: (db, auth, uid) =>
          completeOnboardingFirestore(db, auth, uid, {
            language: persistedRef.current.onboarding.language,
            colorTheme: persistedRef.current.onboarding.appColorTheme,
          }),
      });
      void flushOnboardingRetry({
        storage: window.localStorage,
        client: profileClient,
        userId: entryUserId,
      }).catch(() => {});
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [entryUserId, firebaseConfig]);

  const [personalSkillsEnabled, setPersonalSkillsEnabledState] = useState<boolean | null>(null);
  const personalSkillsEligible = hasBffAuthSession();
  const refreshPersonalSkills = useCallback(async () => {
    if (!hasBffAuthSession()) { setPersonalSkillsEnabledState(false); return; }
    try {
      const out = await bffClient.listPersonalSkills();
      setPersonalSkillsEnabledState(out.enabled);
      if (out.enabled) {
        const serverSkills = out.skills.map(personalSkillToSkillItem);
        setPersisted((prev) => ({ ...prev, customSkills: serverSkills }));
      }
    } catch { /* offline/server tidur: status lama dipertahankan */ }
  }, []);
  useEffect(() => { if (splashDone) void refreshPersonalSkills(); }, [splashDone, refreshPersonalSkills]);

  // Fase 2: trigger konsolidasi memory terjadwal dari app. Hanya bila
  // opt-in menyala + sesi akun BFF terdaftar; yang dikirim hanya pesan user
  // berpola eksplisit, maks 1x/24 jam (due-check lokal + server dueOnly).
  const memoryConsolidationAttemptRef = useRef<string | null>(null);
  useEffect(() => {
    if (!splashDone || !persisted.settings.memoryOptIn) return;
    if (!hasBffAuthSession()) return;
    const userId = loadStoredBffSession()?.user.id;
    if (!userId || memoryConsolidationAttemptRef.current === userId) return;
    const storageKey = memoryConsolidationStorageKey(userId);
    let lastAttempt: string | null = null;
    try {
      lastAttempt = window.localStorage.getItem(storageKey);
    } catch {
      // storage tidak tersedia: server dueOnly tetap membatasi
    }
    if (!isMemoryConsolidationDue(lastAttempt)) return;
    memoryConsolidationAttemptRef.current = userId;
    const timer = window.setTimeout(() => {
      const episodes = collectExplicitMemoryEpisodes(persistedRef.current.conversations);
      void bffClient
        .consolidateMemory(episodes)
        .then(() => {
          try {
            window.localStorage.setItem(storageKey, new Date().toISOString());
          } catch {
            // abaikan: server dueOnly adalah penjaga utama
          }
        })
        .catch(() => {
          // Gagal (offline/server tidur): coba lagi pada buka app berikutnya.
          memoryConsolidationAttemptRef.current = null;
        });
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [splashDone, persisted.settings.memoryOptIn]);

  const activeUserProfile: ActiveProfileViewModel | null = useMemo(() => {
    if (!profileDoc) return null;
    return mapProfileToViewModel({
      profile: profileDoc,
      isDeveloperClaim,
      syncStatus: profileSyncStatus,
      lang: persisted.onboarding.language === 'en' ? 'en' : 'id',
    });
  }, [isDeveloperClaim, persisted.onboarding.language, profileDoc, profileSyncStatus]);

  const openAddAccountFlow = useCallback((): { ok: boolean; error?: string } => {
    if (!firebaseConfig) {
      return {
        ok: false,
        error: 'Konfigurasi Firebase belum aktif. Isi VITE_FIREBASE_* terlebih dahulu.',
      };
    }
    const nextSlot = allocateNextSlotId(readSavedAccounts(window.localStorage));
    if (!nextSlot) {
      return { ok: false, error: 'Batas maksimal 5 akun di perangkat ini sudah tercapai.' };
    }
    const nextBundle = getOrCreateFirebaseBundle(firebaseConfig, nextSlot);
    addAccountSlotRef.current = nextSlot;
    addAccountBundleRef.current = nextBundle;
    setAddAccountAuthClient(
      createFirebaseLoginAdapter(nextBundle, {
        getLanguage: () => persistedRef.current.onboarding.language,
        getColorTheme: () => persistedRef.current.onboarding.appColorTheme,
      })
    );
    setAddAccountFlowOpen(true);
    return { ok: true };
  }, [firebaseConfig]);

  const closeAddAccountFlow = useCallback(() => {
    setAddAccountFlowOpen(false);
    addAccountSlotRef.current = null;
    addAccountBundleRef.current = null;
    setAddAccountAuthClient(null);
  }, []);

  const completeAddAccount = useCallback(
    async (uid: string) => {
      const slot = addAccountSlotRef.current;
      if (!slot) {
        closeAddAccountFlow();
        return;
      }
      stopProfileListener();
      const transition = readTransitionStateForUid(window.localStorage, uid);
      writeActiveAccountUid(window.localStorage, uid);
      setIsDeveloperClaim(transition.isDeveloperClaim);
      setOnboardingCompleted(transition.onboardingCompleted);
      setProfileDoc(readProfileCache(window.localStorage, uid));
      setAddAccountFlowOpen(false);
      addAccountSlotRef.current = null;
      addAccountBundleRef.current = null;
      setAddAccountAuthClient(null);
      setActiveSlotId(slot);
      showToast('Akun baru ditambahkan dan diaktifkan.');
    },
    [closeAddAccountFlow, stopProfileListener]
  );

  const switchAccount = useCallback(
    async (targetUid: string): Promise<{ ok: boolean; error?: string }> => {
      if (!firebaseConfig) return { ok: false, error: 'Firebase belum dikonfigurasi.' };
      if (targetUid === entryUserId) return { ok: true };
      const accounts = readSavedAccounts(window.localStorage);
      const target = accounts.find((a) => a.uid === targetUid);
      if (!target) return { ok: false, error: 'Akun tidak ditemukan di perangkat ini.' };

      const targetBundle = getOrCreateFirebaseBundle(firebaseConfig, target.slotId);
      try {
        await targetBundle.auth.authStateReady();
      } catch {
        // Ignore readiness errors
      }
      if (!targetBundle.auth.currentUser || targetBundle.auth.currentUser.uid !== targetUid) {
        return {
          ok: false,
          error: 'Sesi akun ini sudah kedaluwarsa. Tambahkan/masuk ulang akun ini.',
        };
      }

      stopProfileListener();
      const transition = readTransitionStateForUid(window.localStorage, targetUid);
      writeActiveAccountUid(window.localStorage, targetUid);
      setIsDeveloperClaim(transition.isDeveloperClaim);
      setOnboardingCompleted(transition.onboardingCompleted);
      setProfileDoc(readProfileCache(window.localStorage, targetUid));
      setActiveSlotId(target.slotId);
      showToast(`Beralih ke ${target.username ? '@' + target.username : target.displayName}.`);
      return { ok: true };
    },
    [entryUserId, firebaseConfig, stopProfileListener]
  );

  const removeAccountFromDevice = useCallback(
    async (targetUid: string) => {
      const accounts = readSavedAccounts(window.localStorage);
      const target = accounts.find((a) => a.uid === targetUid);
      if (target && firebaseConfig) {
        const bundle = getOrCreateFirebaseBundle(firebaseConfig, target.slotId);
        await signOutFirebase(bundle.auth).catch(() => {});
        if (target.slotId !== DEFAULT_APP_SLOT && targetUid !== entryUserId) {
          await disposeFirebaseSlot(target.slotId);
        }
      }
      const { remaining, nextActiveUid } = removeAccountFromRegistry(
        window.localStorage,
        targetUid,
        true
      );
      setSavedAccounts(remaining);

      if (targetUid === entryUserId) {
        stopProfileListener();
        if (nextActiveUid) {
          const nextMeta = remaining.find((a) => a.uid === nextActiveUid);
          if (nextMeta) {
            const transition = readTransitionStateForUid(window.localStorage, nextActiveUid);
            setIsDeveloperClaim(transition.isDeveloperClaim);
            setOnboardingCompleted(transition.onboardingCompleted);
            setProfileDoc(readProfileCache(window.localStorage, nextActiveUid));
            setActiveSlotId(nextMeta.slotId);
            showToast('Akun dihapus dari perangkat. Beralih ke akun tersimpan berikutnya.');
            return;
          }
        }
        setProfileDoc(null);
        setIsDeveloperClaim(false);
        setEntryUserId(null);
        setIsAuthenticated(false);
        setIsAuthResolved(true);
        setRoute('home');
        showToast('Akun dihapus dari perangkat ini.');
      } else {
        showToast('Akun dihapus dari daftar perangkat ini.');
      }
    },
    [entryUserId, firebaseConfig, stopProfileListener]
  );

  const updateActiveProfile = useCallback(
    async (patch: AllowedProfilePatch): Promise<{ ok: boolean; error?: string }> => {
      const bundle = activeBundleRef.current;
      if (!bundle || !entryUserId) {
        // Mode lokal: avatar tetap persist di localStorage per perangkat.
        if (patch.avatarPreset !== undefined) {
          try {
            window.localStorage.setItem('nawakai_avatar_preset_local', patch.avatarPreset ?? '');
            window.dispatchEvent(new CustomEvent('nawak-avatar-updated', { detail: patch.avatarPreset ?? null }));
          } catch {}
          setProfileDoc((prev) => prev ? { ...prev, avatarPreset: patch.avatarPreset ?? null } : prev);
          return { ok: true };
        }
        return { ok: false, error: 'Mode lokal: belum terhubung ke Firebase.' };
      }
      const prevDoc = profileDoc;
      if (patch.avatarPreset !== undefined) {
        try {
          window.localStorage.setItem('nawakai_avatar_preset_local', patch.avatarPreset ?? '');
          window.dispatchEvent(new CustomEvent('nawak-avatar-updated', { detail: patch.avatarPreset ?? null }));
        } catch {}
      }
      if (prevDoc) {
        // Optimistic update (rollback di catch bila Firestore menolak)
        setProfileDoc({
          ...prevDoc,
          ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
          ...(patch.photoURL !== undefined ? { photoURL: patch.photoURL } : {}),
          ...(patch.avatarPreset !== undefined ? { avatarPreset: patch.avatarPreset } : {}),
          ...(patch.phoneNumber !== undefined ? { phoneNumber: patch.phoneNumber } : {}),
          ...(patch.ageGroup !== undefined ? { ageGroup: patch.ageGroup } : {}),
          ...(patch.language !== undefined ? { language: patch.language } : {}),
          ...(patch.colorTheme !== undefined ? { colorTheme: patch.colorTheme } : {}),
        });
      }
      try {
        await updateUserProfileSafe(bundle.db, bundle.auth, entryUserId, patch);
        if (prevDoc) writeProfileCache(window.localStorage, { ...prevDoc, ...(patch.avatarPreset !== undefined ? { avatarPreset: patch.avatarPreset } : {}), ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}) });
        return { ok: true };
      } catch (err) {
        // Avatar tetap tersimpan di perangkat (localStorage + cache per UID)
        // walau sinkronisasi cloud ditolak; field lain di-rollback.
        if (prevDoc && patch.avatarPreset !== undefined) {
          try { window.localStorage.setItem('nawakai_avatar_preset_local', patch.avatarPreset ?? ''); } catch {}
          writeProfileCache(window.localStorage, { ...prevDoc, avatarPreset: patch.avatarPreset });
        } else if (prevDoc) {
          setProfileDoc(prevDoc);
        }
        return {
          ok: false,
          error: friendlyFirestoreErrorMessage(err),
        };
      }
    },
    [entryUserId, profileDoc]
  );

  const uploadActiveAvatar = useCallback(
    async (file: File): Promise<{ ok: boolean; error?: string }> => {
      const bundle = activeBundleRef.current;
      if (!bundle || !entryUserId) {
        return { ok: false, error: 'Unggah foto memerlukan akun Firebase aktif.' };
      }
      try {
        await uploadUserAvatar(bundle.storage, bundle.db, bundle.auth, entryUserId, file);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: friendlyFirestoreErrorMessage(err),
        };
      }
    },
    [entryUserId]
  );

  const removeActiveAvatar = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    return updateActiveProfile({ photoURL: null });
  }, [updateActiveProfile]);

  const claimActiveUsername = useCallback(
    async (username: string): Promise<{ ok: boolean; error?: string }> => {
      const bundle = activeBundleRef.current;
      const user = bundle?.auth.currentUser;
      if (!bundle || !user) {
        return { ok: false, error: 'Akun Firebase belum aktif.' };
      }
      try {
        await claimUsernameAtomic(bundle.db, bundle.auth, user, username);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: friendlyFirestoreErrorMessage(err),
        };
      }
    },
    []
  );

  const resendActiveEmailVerification = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const user = activeBundleRef.current?.auth.currentUser;
    if (!user) return { ok: false, error: 'Akun Firebase belum aktif.' };
    const res = await resendVerificationEmailFirebase(user);
    return res.ok ? { ok: true } : { ok: false, error: res.error };
  }, []);

  const changeActivePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const bundle = activeBundleRef.current; const user = bundle?.auth.currentUser;
    if (!bundle || !user) return { ok: false, error: 'Akun Firebase belum aktif.' };
    const res = await changePassword(bundle.auth, user, currentPassword, newPassword);
    return res.ok ? { ok: true, message: res.message } : { ok: false, error: res.error };
  }, []);

  const refreshActiveClaims = useCallback(async (): Promise<boolean> => {
    const bundle = activeBundleRef.current;
    const user = bundle?.auth.currentUser;
    if (!bundle || !user) return false;
    await user.reload().catch(() => {});
    const verified = await readDeveloperClaim(user, true);
    setIsDeveloperClaim(verified);
    // Sinkronkan emailVerified / providerIds terbaru ke dokumen Firestore users/{uid}
    await ensureUserProfile(bundle.db, bundle.auth, user).catch(() => {});
    return verified;
  }, []);
  const [draftComposerText, setDraftComposerText] = useState('');
  const [draftAttachments, setDraftAttachments] = useState<AttachmentItem[]>([]);
  const [activeToolMode, setActiveToolMode] = useState<ComposerToolMode | null>(null);
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);
  const [generatingByConvId, setGeneratingByConvId] = useState<Record<string, boolean>>({});
  const [generatingToolModeByConvId, setGeneratingToolModeByConvId] = useState<
    Record<string, ComposerToolMode | null>
  >({});
  const [thinkingStepsByConvId, setThinkingStepsByConvId] = useState<Record<string, ThinkingStep[]>>({});
  const [activeStepIdxByConvId, setActiveStepIdxByConvId] = useState<Record<string, number>>({});
  const [habitVersion, setHabitVersion] = useState(0);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [isDownloadingUpdate, setIsDownloadingUpdate] = useState(false);
  const [otaProgress, setOtaProgress] = useState<OtaDownloadProgressEvent | null>(null);
  const autoOtaStartedRef = useRef<string | null>(null);
  const autoUpdateCheckedRef = useRef(false);
  const [updateStatusLabel, setUpdateStatusLabel] = useState('Belum diperiksa sesi ini');
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const replyTimersByConvRef = useRef<Record<string, number[]>>({});
  const replyAbortByConvRef = useRef<Record<string, AbortController>>({});
  const taskAbortRef = useRef<Record<string, AbortController>>({});
  const [studioAgentRunRequest, setStudioAgentRunRequest] = useState<{
    projectId: string;
    prompt: string;
    taskId: string;
    nonce: number;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const imagesDraftTimerRef = useRef<number | null>(null);
  const videosDraftTimerRef = useRef<number | null>(null);
  const guardPushedRef = useRef<boolean>(false);
  const [previewArtifact, setPreviewArtifact] = useState<ArtifactSummary | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [coldStartMessage, setColdStartMessage] = useState<string | null>(null);
  useEffect(() => {
    setBffColdStartListener((msg) => setColdStartMessage(msg));
    return () => setBffColdStartListener(null);
  }, []);
  const [omniRouteState, setOmniRouteState] = useState<OmniRouteEngineState>(getDefaultOmniRouteState);
  const [nativeDynamicSeedHex, setNativeDynamicSeedHex] = useState<string | null>(null);
  const [audioDevices, setAudioDevices] = useState<AudioOutputDeviceInfo[]>([
    {
      id: 'default-speaker',
      label: 'Speaker Utama Perangkat',
      type: 'speaker',
      active: true,
    },
  ]);
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<string>('default-speaker');
  const lastLauncherThemeRef = useRef<string | null>(null);
  const backInterceptorsRef = useRef<Set<() => boolean>>(new Set());
  const [backInterceptorCount, setBackInterceptorCount] = useState(0);
  const routeHistoryRef = useRef<RouteId[]>([]);

  const [imagesHubDraft, setImagesHubDraft] = useState<ImagesHubDraftState>(() => {
    try {
      const raw = localStorage.getItem('nawakai_images_draft_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ImagesHubDraftState>;
        return {
          activeCategory: parsed.activeCategory || 'Unggulan',
          draftPrompt: parsed.draftPrompt || '',
          activeTemplateId: parsed.activeTemplateId ?? null,
          aspectRatio: parsed.aspectRatio || '1:1',
          outputFormat: parsed.outputFormat || 'image',
        };
      }
    } catch {
      // Ignore storage error
    }
    return {
      activeCategory: 'Unggulan',
      draftPrompt: '',
      activeTemplateId: null,
      aspectRatio: '1:1',
      outputFormat: 'image',
    };
  });

  const [videosHubDraft, setVideosHubDraft] = useState<VideosHubDraftState>(() => {
    try {
      const raw = localStorage.getItem('nawakai_videos_draft_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<VideosHubDraftState>;
        return {
          activeCategory: parsed.activeCategory || 'Semua',
          draftPrompt: parsed.draftPrompt || '',
          activeTemplateId: parsed.activeTemplateId ?? null,
          aspectRatio: parsed.aspectRatio || '9:16',
          outputFormat: parsed.outputFormat || 'mp4',
        };
      }
    } catch {
      // Ignore storage error
    }
    return {
      activeCategory: 'Semua',
      draftPrompt: '',
      activeTemplateId: null,
      aspectRatio: '9:16',
      outputFormat: 'mp4',
    };
  });

  // Defer heavy IndexedDB reads until splash screen finishes so startup stays 60/120fps
  useEffect(() => {
    if (!splashDone) return;
    let active = true;
    void idbGet<ImagesHubDraftState>('creative_images_draft_v1').then((stored) => {
      if (active && stored) {
        setImagesHubDraft((prev) => ({
          ...prev,
          ...stored,
        }));
      }
    });
    void idbGet<VideosHubDraftState>('creative_videos_draft_v1').then((stored) => {
      if (active && stored) {
        setVideosHubDraft((prev) => ({
          ...prev,
          ...stored,
        }));
      }
    });
    return () => {
      active = false;
    };
  }, [splashDone]);

  const updateImagesHubDraft = useCallback((patch: Partial<ImagesHubDraftState>) => {
    setImagesHubDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        const compact: ImagesHubDraftState = {
          activeCategory: next.activeCategory,
          draftPrompt: next.draftPrompt,
          activeTemplateId: next.activeTemplateId,
          aspectRatio: next.aspectRatio,
          outputFormat: next.outputFormat,
        };
        localStorage.setItem('nawakai_images_draft_v1', JSON.stringify(compact));
      } catch {
        // Ignore storage errors
      }
      if (imagesDraftTimerRef.current !== null) {
        window.clearTimeout(imagesDraftTimerRef.current);
      }
      imagesDraftTimerRef.current = window.setTimeout(() => {
        imagesDraftTimerRef.current = null;
        void idbSet('creative_images_draft_v1', next);
      }, 350);
      return next;
    });
  }, []);

  const updateVideosHubDraft = useCallback((patch: Partial<VideosHubDraftState>) => {
    setVideosHubDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        const compact: VideosHubDraftState = {
          activeCategory: next.activeCategory,
          draftPrompt: next.draftPrompt,
          activeTemplateId: next.activeTemplateId,
          aspectRatio: next.aspectRatio,
          outputFormat: next.outputFormat,
        };
        localStorage.setItem('nawakai_videos_draft_v1', JSON.stringify(compact));
      } catch {
        // Ignore storage errors
      }
      if (videosDraftTimerRef.current !== null) {
        window.clearTimeout(videosDraftTimerRef.current);
      }
      videosDraftTimerRef.current = window.setTimeout(() => {
        videosDraftTimerRef.current = null;
        void idbSet('creative_videos_draft_v1', next);
      }, 350);
      return next;
    });
  }, []);

  const registerBackInterceptor = (handler: () => boolean) => {
    backInterceptorsRef.current.add(handler);
    setBackInterceptorCount(backInterceptorsRef.current.size);
    return () => {
      backInterceptorsRef.current.delete(handler);
      setBackInterceptorCount(backInterceptorsRef.current.size);
    };
  };
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [systemPrefersReducedMotion, setSystemPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const clearConvReplyTimers = (convId: string) => {
    const timers = replyTimersByConvRef.current[convId];
    if (timers && timers.length > 0) {
      for (const tid of timers) {
        window.clearTimeout(tid);
      }
    }
    delete replyTimersByConvRef.current[convId];
  };

  const clearConvGenerationState = (convId: string) => {
    clearConvReplyTimers(convId);
    setGeneratingByConvId((prev) => {
      if (!prev[convId]) return prev;
      const next = { ...prev };
      delete next[convId];
      return next;
    });
    setGeneratingToolModeByConvId((prev) => {
      if (!(convId in prev)) return prev;
      const next = { ...prev };
      delete next[convId];
      return next;
    });
    setThinkingStepsByConvId((prev) => {
      if (!(convId in prev)) return prev;
      const next = { ...prev };
      delete next[convId];
      return next;
    });
    setActiveStepIdxByConvId((prev) => {
      if (!(convId in prev)) return prev;
      const next = { ...prev };
      delete next[convId];
      return next;
    });
  };


  useEffect(() => {
    return () => {
      for (const convId of Object.keys(replyTimersByConvRef.current)) {
        clearConvReplyTimers(convId);
      }
      for (const ctrl of Object.values(replyAbortByConvRef.current)) {
        ctrl.abort();
      }
      replyAbortByConvRef.current = {};
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (imagesDraftTimerRef.current !== null) window.clearTimeout(imagesDraftTimerRef.current);
      if (videosDraftTimerRef.current !== null) window.clearTimeout(videosDraftTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const refreshAudioDevices = async () => {
    const devices = await queryAvailableAudioDevices();
    setAudioDevices(devices);
    const activeDev = devices.find((d) => d.active) ?? devices[0];
    if (activeDev) {
      setSelectedAudioDeviceId(activeDev.id);
    }
  };

  const selectAudioDevice = async (id: string) => {
    const ok = await selectAudioOutputDevice(id);
    setSelectedAudioDeviceId(id);
    setAudioDevices((prev) =>
      prev.map((d) => ({ ...d, active: d.id === id }))
    );
    const chosen = audioDevices.find((d) => d.id === id);
    if (chosen) showToast(ok ? `Audio NawakVoice dialihkan ke ${chosen.label}` : `Perangkat ${chosen.label} tidak dapat dipilih di browser ini; audio tetap di keluaran bawaan.`);
  };

  // Device audio dicabut/dipasang tengah sesi: native me-reroute,
  // daftar di web disegarkan tanpa mengubah tampilan.
  useEffect(() => subscribeAudioDevicesChanged(() => void refreshAudioDevices()), []);

  const refreshOmniRouteBackgroundSync = async (
    source: OmniRouteEngineState['syncSource'] = 'worker-idle'
  ) => {
    const next = await syncOmniRouteCatalogInBackground(source);
    setOmniRouteState(next);
    if (source === 'workmanager') {
      await triggerNativeBackgroundSync();
    }
  };

  // 1) Lightweight native listeners registered immediately (insets, deep links, resume)
  useEffect(() => {
    const unsubscribeNative = subscribeNativeSystemEvents({
      onDynamicColor: (colors) => {
        if (colors.available && colors.seedHex) {
          setNativeDynamicSeedHex(colors.seedHex);
        }
      },
      onWindowInsets: (insets) => {
        document.documentElement.style.setProperty('--native-nav-top', `${insets.top}px`);
        document.documentElement.style.setProperty('--native-nav-bottom', `${insets.bottom}px`);
        document.documentElement.style.setProperty('--native-ime-bottom', `${insets.imeBottom}px`);
      },
      onOtaProgress: (evt) => {
        setOtaProgress(evt);
        if (evt.status === 'downloading') {
          setIsDownloadingUpdate(true);
        } else if (
          evt.status === 'installing' ||
          evt.status === 'permission_required' ||
          evt.status === 'error'
        ) {
          setIsDownloadingUpdate(false);
        }
      },
    });

    const unsubscribeVoiceShortcut = subscribeVoiceHardwareEvents({
      onVoiceShortcutLaunched: () => {
        setDrawerOpen(false);
        setAccountSheetOpen(false);
        setSettingsDetailOpen(false);
        setRoute('voice');
      },
    });

    const unsubscribeAppResume = subscribeAppResume(() => {
      void warmUpServer();
    });

    return () => {
      unsubscribeNative();
      unsubscribeVoiceShortcut();
      unsubscribeAppResume();
    };
  }, []);

  // 2) Heavy background pre-warming (IDB cache, Monet sync, OmniRoute, BFF) deferred until splash finishes
  useEffect(() => {
    if (!splashDone) return;
    let cancelled = false;

    void loadCachedOmniRouteState().then((cached) => {
      if (!cancelled) setOmniRouteState(cached);
    });

    const runIdleWarmup = async () => {
      const [monet] = await Promise.all([
        fetchNativeDynamicColors(),
        refreshAudioDevices(),
        refreshOmniRouteBackgroundSync('worker-idle'),
        triggerNativeBackgroundSync(),
      ]);
      if (!cancelled && monet?.available && monet.seedHex) {
        setNativeDynamicSeedHex(monet.seedHex);
      }
      if (!cancelled && persisted.settings.assistantAudioFocus) {
        void configureAssistantAudioRouting({
          enabled: true,
          preferBluetooth: persisted.settings.bluetoothAutoRoute,
        });
      }
    };

    void warmUpServer(true);

    const win =
      typeof window !== 'undefined'
        ? (window as Window & {
            requestIdleCallback?: (cb: () => void) => number;
            cancelIdleCallback?: (id: number) => void;
          })
        : null;

    if (win?.requestIdleCallback) {
      const idleId = win.requestIdleCallback(() => void runIdleWarmup());
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(idleId);
      };
    }

    const tid = globalThis.setTimeout(() => void runIdleWarmup(), 300);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(tid);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splashDone]);

  const activeThemeResolved: 'light' | 'dark' =
    persisted.onboarding.themeMode === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : persisted.onboarding.themeMode;

  const effectiveThemeId: AppColorThemeId = persisted.settings.dynamicColorPreview
    ? 'material_you'
    : persisted.onboarding.appColorTheme;

  const effectiveDynamicSeedHex =
    persisted.settings.dynamicColorPreview && nativeDynamicSeedHex
      ? nativeDynamicSeedHex
      : persisted.settings.dynamicSeedHex;

  const activeColorTheme = useMemo(
    () => resolvePaletteTheme(effectiveThemeId, effectiveDynamicSeedHex),
    [effectiveThemeId, effectiveDynamicSeedHex]
  );

  const activeTokens: SemanticTokenSet = useMemo(
    () => (activeThemeResolved === 'dark' ? activeColorTheme.dark : activeColorTheme.light),
    [activeThemeResolved, activeColorTheme]
  );

  const activeIconStyle = useMemo(
    () => resolveIconStyle(persisted.onboarding.appIconStyle),
    [persisted.onboarding.appIconStyle]
  );

  const reducedMotion = persisted.settings.reducedMotionOverride || systemPrefersReducedMotion;

  useEffect(() => {
    setHapticFeedbackEnabled(Boolean(persisted.settings.hapticFeedbackEnabled) && !reducedMotion);
  }, [persisted.settings.hapticFeedbackEnabled, reducedMotion]);

  useEffect(() => {
    const root = document.documentElement;
    if (activeThemeResolved === 'dark') {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
    } else {
      root.classList.remove('dark');
      root.dataset.theme = 'light';
    }
    const vars = tokensToCssVariables(activeTokens);
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
    root.style.setProperty(
      '--md-launcher-bg',
      resolveLauncherIconGradient(activeColorTheme.id, activeTokens)
    );
    root.dataset.surface = persisted.onboarding.surfaceStyle;
    root.dataset.font = persisted.settings.appFontFamily || 'brand';
    root.dataset.reducedMotion = String(reducedMotion);
    // Override Palet Maskot dihapus; bersihkan dataset lama bila ada.
    delete root.dataset.nawakPalette;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', activeTokens.background);
    }
    void syncNativeStatusBar(activeThemeResolved === 'dark', activeTokens.background);
    if (lastLauncherThemeRef.current === null) {
      lastLauncherThemeRef.current = activeColorTheme.id;
    } else if (lastLauncherThemeRef.current !== activeColorTheme.id) {
      lastLauncherThemeRef.current = activeColorTheme.id;
      void syncNativeLauncherIconTheme(activeColorTheme.id);
    }
  }, [
    activeColorTheme.id,
    activeThemeResolved,
    activeTokens,
    persisted.onboarding.surfaceStyle,
    persisted.settings.appFontFamily,
    reducedMotion,
  ]);

  useEffect(() => {
    const tid = window.setTimeout(() => {
      const toStore: PersistedState = persisted.settings.saveLocalHistory
        ? persisted
        : {
            ...persisted,
            conversations: DEFAULT_PERSISTED_STATE.conversations,
            activeConversationId: DEFAULT_PERSISTED_STATE.activeConversationId,
          };
      void idbSet('persisted_workspace_v1', toStore);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
      } catch {
        // Fallback: strip large inline data URLs from localStorage snapshot while IndexedDB retains full assets
        try {
          const compact: PersistedState = {
            ...toStore,
            conversations: toStore.conversations.map((conv) => ({
              ...conv,
              messages: conv.messages.map((msg) =>
                msg.generatedImagePreviewDataUrl
                  ? { ...msg, generatedImagePreviewDataUrl: undefined }
                  : msg
              ),
            })),
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
        } catch {
          // Ignore storage quota errors in preview
        }
      }
    }, 350);
    return () => window.clearTimeout(tid);
  }, [persisted]);

  const showToast = (_msg: string) => {
    // Global floating capsule toast disabled per v0.11.40-beta UX polish.
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
  };

  // Langkah 6: transisi entry selalu replace + riwayat dibersihkan,
  // supaya Back Beranda tidak pernah pop ke Splash/Login/Onboarding.
  const resetEntryHistory = () => {
    routeHistoryRef.current = sanitizeRouteHistory(routeHistoryRef.current, 'home');
    routeHistoryRef.current = [];
    if (typeof window !== 'undefined' && !isNativeApp()) {
      window.history.replaceState({ nawakGuard: true }, '');
      guardPushedRef.current = false;
    }
  };
  const entryDestinationNow = () =>
    resolveEntryDestination({
      splashDone,
      isAuthResolved,
      isAuthenticated,
      emailVerified,
      onboardingCompleted,
      isReplayOnboarding,
    });

  const navigate = (nextRoute: RouteId) => {
    if (nextRoute === 'settings') {
      setSettingsDetailOpen(false);
    }
    if (nextRoute === 'studio') {
      setStudioViewMode('list');
    }
    if (nextRoute === 'home') {
      routeHistoryRef.current = [];
    } else if (nextRoute !== route) {
      const stack = routeHistoryRef.current;
      if (stack[stack.length - 1] !== route) {
        stack.push(route);
        if (stack.length > 24) {
          stack.shift();
        }
      }
    }
    setRoute(nextRoute);
    setDrawerOpen(false);
  };

  const goBack = (): boolean => {
    if (hideKeyboardIfOpen()) {
      return true;
    }
    // 1. Active bottom sheet / modal / viewer / picker / lightbox (LIFO order)
    const interceptors = Array.from(backInterceptorsRef.current);
    for (let i = interceptors.length - 1; i >= 0; i -= 1) {
      if (interceptors[i]()) {
        return true;
      }
    }
    if (previewArtifact) {
      setPreviewArtifact(null);
      return true;
    }
    if (accountSheetOpen) {
      setAccountSheetOpen(false);
      return true;
    }
    // 2. App Drawer
    if (drawerOpen) {
      setDrawerOpen(false);
      return true;
    }
    // Langkah 6: layar entry + root Beranda SELALU ditangani di sini,
    // sehingga listener backButton tidak pernah jatuh ke
    // window.history.back() dari sana (celah lama ke Login/Onboarding).
    // Langkah internal onboarding/form login sudah ditangani
    // back interceptor komponen di atas.
    const entryDestination = entryDestinationNow();
    if (entryDestination !== 'beranda') {
      const plan = resolveBackAction({
        destination: entryDestination,
        hasOverlay: false,
        loginFormOpen: false,
        onboardingStep: 0,
        isReplayOnboarding,
        isBerandaRoot: false,
      });
      if (plan.action === 'minimize-app') {
        void CapacitorApp.minimizeApp().catch(() => undefined);
      } else if (plan.action === 'replay-return-settings') {
        setIsReplayOnboarding(false);
        resetEntryHistory();
        setRoute('settings');
      }
      // stay-splash / stay-onboarding: telan Back.
      return true;
    }
    // 3. In-route sub-views (Settings detail, Studio workspace)
    if (route === 'settings' && settingsDetailOpen) {
      setSettingsDetailOpen(false);
      return true;
    }
    if (route === 'studio' && studioViewMode === 'workspace') {
      setStudioViewMode('list');
      return true;
    }
    // 4. Return to previous route from history stack
    while (routeHistoryRef.current.length > 0) {
      const prevRoute = routeHistoryRef.current.pop()!;
      if (prevRoute !== route) {
        setRoute(prevRoute);
        return true;
      }
    }
    // 5. Fallback from sub-tab to Home root; only Home root exits app
    if (route !== 'home') {
      setRoute('home');
      return true;
    }
    // Root Beranda: minimize, tidak pernah kembali ke layar entry.
    void CapacitorApp.minimizeApp().catch(() => undefined);
    return true;
  };

  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;

  const entryDestinationForRoot = entryDestinationNow();
  const isAtRoot =
    !previewArtifact &&
    !accountSheetOpen &&
    !drawerOpen &&
    (entryDestinationForRoot !== 'beranda'
      ? backInterceptorCount <= 1
      : backInterceptorCount === 0 &&
        route === 'home' && !settingsDetailOpen && studioViewMode === 'list');

  const isAtRootRef = useRef(isAtRoot);
  isAtRootRef.current = isAtRoot;

  useEffect(() => {
    if (typeof window === 'undefined' || isNativeApp()) return;
    if (!isAtRoot && !guardPushedRef.current) {
      window.history.pushState({ nawakGuard: true }, '');
      guardPushedRef.current = true;
    }
  }, [isAtRoot]);

  useEffect(() => {
    if (typeof window === 'undefined' || isNativeApp()) return;

    const handlePopState = () => {
      const handled = goBackRef.current();
      if (handled) {
        window.history.pushState({ nawakGuard: true }, '');
        guardPushedRef.current = true;
      } else {
        guardPushedRef.current = false;
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const updateOnboarding = (patch: Partial<OnboardingState>) => {
    setPersisted((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, ...patch },
    }));
  };

  const toggleFocusArea = (area: FocusArea) => {
    setPersisted((prev) => {
      const exists = prev.onboarding.focusAreas.includes(area);
      const next = exists
        ? prev.onboarding.focusAreas.filter((f) => f !== area)
        : [...prev.onboarding.focusAreas, area];
      return {
        ...prev,
        onboarding: { ...prev.onboarding, focusAreas: next },
      };
    });
  };

  const completeOnboarding = () => {
    setIsReplayOnboarding(false);
    setOnboardingCompleted(true);
    setPersisted((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, completed: true, currentStep: 5 },
    }));
    if (entryUserId) {
      const bundle = activeBundleRef.current;
      const profileClient = bundle
        ? createFirestoreProfileClient(bundle.db, bundle.auth, {
            getProfileDoc: async (db, uid) => {
              const snap = await getDoc(doc(db, 'users', uid));
              if (!snap.exists()) return null;
              const data = snap.data();
              return {
                onboardingCompleted: data.onboardingCompleted === true,
                onboardingCompletedAt: data.onboardingCompletedAt?.toDate?.()?.toISOString?.() ?? null,
              };
            },
            markCompletedDoc: (db, auth, uid) =>
              completeOnboardingFirestore(db, auth, uid, {
                language: persistedRef.current.onboarding.language,
                colorTheme: persistedRef.current.onboarding.appColorTheme,
              }),
          })
        : null;
      void markOnboardingCompleted({
        storage: window.localStorage,
        client: profileClient,
        userId: entryUserId,
      }).catch(() => {});
    }
    resetEntryHistory();
    setRoute('home');
  };

  const replayOnboarding = () => {
    // Replay memory-only: status akun tidak diubah.
    setIsReplayOnboarding(true);
    setPersisted((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, currentStep: 0 },
    }));
    setDrawerOpen(false);
  };

  const logoutLocalSession = () => {
    void triggerHapticLight(reducedMotion);
    const activeUid = entryUserId;
    const bundle = activeBundleRef.current;
    // Hentikan listener Firestore seketika agar tidak bocor / permission error
    stopProfileListener();
    setIsReplayOnboarding(false);
    setDrawerOpen(false);
    setAccountSheetOpen(false);
    setSettingsDetailOpen(false);

    void (async () => {
      let networkWarn = false;
      if (bundle) {
        const res = await signOutFirebase(bundle.auth);
        if (!res.ok) networkWarn = true;
      }

      if (activeUid) {
        const { remaining, nextActiveUid } = removeAccountFromRegistry(
          window.localStorage,
          activeUid,
          false // Pertahankan cache onboarding server/per-uid saat logout biasa
        );
        setSavedAccounts(remaining);
        if (nextActiveUid) {
          const nextMeta = remaining.find((a) => a.uid === nextActiveUid);
          if (nextMeta) {
            const transition = readTransitionStateForUid(window.localStorage, nextActiveUid);
            setIsDeveloperClaim(transition.isDeveloperClaim);
            setOnboardingCompleted(transition.onboardingCompleted);
            setProfileDoc(readProfileCache(window.localStorage, nextActiveUid));
            setActiveSlotId(nextMeta.slotId);
            setRoute('home');
            showToast(
              networkWarn
                ? 'Keluar dari sesi lokal (server belum terkonfirmasi). Beralih ke akun lain.'
                : `Keluar berhasil. Beralih ke ${nextMeta.username ? '@' + nextMeta.username : nextMeta.displayName}.`
            );
            return;
          }
        }
      }

      setProfileDoc(null);
      setIsDeveloperClaim(false);
      setIsAuthenticated(false);
      setEntryUserId(null);
      setIsAuthResolved(true);
      setRoute('home');
      showToast(
        networkWarn
          ? 'Keluar dari perangkat selesai (pencabutan sesi server belum terkonfirmasi karena jaringan).'
          : 'Anda telah keluar dari akun.'
      );
    })();
  };

  const setThemeMode = (themeMode: ThemeMode) => {
    void triggerHapticLight(reducedMotion);
    updateOnboarding({ themeMode });
  };
  const setLanguage = (language: LanguageCode) => {
    updateOnboarding({ language });
    if (entryUserId) {
      writeUserPrefsCache(window.localStorage, entryUserId, {
        language,
        colorTheme: persistedRef.current.onboarding.appColorTheme,
      });
      const bundle = activeBundleRef.current;
      if (bundle) {
        void updateUserProfileSafe(bundle.db, bundle.auth, entryUserId, { language }).catch(() => {});
      }
    }
  };
  const setAppColorTheme = (appColorTheme: AppColorThemeId) => {
    void triggerHapticLight(reducedMotion);
    setPersisted((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, appColorTheme },
      settings: {
        ...prev.settings,
        dynamicColorPreview: appColorTheme === 'material_you',
      },
    }));
    if (entryUserId) {
      writeUserPrefsCache(window.localStorage, entryUserId, {
        language: persistedRef.current.onboarding.language,
        colorTheme: appColorTheme,
      });
      const bundle = activeBundleRef.current;
      if (bundle) {
        void updateUserProfileSafe(bundle.db, bundle.auth, entryUserId, { colorTheme: appColorTheme }).catch(() => {});
      }
    }
  };
  const setSurfaceStyle = (style: SurfaceStyle) => updateOnboarding({ surfaceStyle: style });
  const setAppIconStyle = (appIconStyle: string) => updateOnboarding({ appIconStyle });

  const bumpHabitSignal = (prompt: string, candidateId?: string) => {
    recordHabitSignal({ prompt, candidateId });
    setHabitVersion((v) => v + 1);
  };

  const setActiveConversationId = (id: string | null) => {
    setPersisted((prev) => ({ ...prev, activeConversationId: id }));
  };

  const createNewChat = (prefillPrompt?: string) => {
    void triggerHapticLight(reducedMotion);
    const activeConv = persisted.conversations.find(
      (c) => c.id === persisted.activeConversationId && !c.archived
    );
    const existingEmpty =
      activeConv && activeConv.messages.length === 0
        ? activeConv
        : persisted.conversations.find((c) => !c.archived && isUntouchedEmptyConversation(c));

    if (existingEmpty) {
      setPersisted((prev) => ({
        ...prev,
        activeConversationId: existingEmpty.id,
      }));
      if (prefillPrompt) {
        setDraftComposerText(prefillPrompt);
      }
      setRoute('ngobrol');
      setDrawerOpen(false);
      setAccountSheetOpen(false);
      return existingEmpty.id;
    }

    const newId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: newId,
      title: 'Obrolan Baru',
      updatedAt: 'Baru saja',
      previewText: prefillPrompt || 'Percakapan baru siap dimulai',
      originSurface: 'Ngobrol',
      pinned: false,
      messages: [],
    };
    setPersisted((prev) => ({
      ...prev,
      conversations: [newConv, ...prev.conversations],
      activeConversationId: newId,
    }));
    if (prefillPrompt) {
      setDraftComposerText(prefillPrompt);
    }
    setRoute('ngobrol');
    setDrawerOpen(false);
    setAccountSheetOpen(false);
    return newId;
  };

  const togglePinConversation = (id: string) => {
    void triggerHapticLight(reducedMotion);
    let nowPinned = false;
    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== id) return c;
        nowPinned = !c.pinned;
        return { ...c, pinned: nowPinned };
      }),
    }));
    showToast(nowPinned ? 'Obrolan disematkan ke atas.' : 'Sematkan obrolan dilepas.');
  };

  const renameConversation = (id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    void triggerHapticLight(reducedMotion);
    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === id ? { ...c, title: trimmed } : c
      ),
    }));
    showToast('Nama obrolan diperbarui.');
  };

  const archiveConversation = (id: string) => {
    void triggerHapticLight(reducedMotion);
    setPersisted((prev) => {
      const nextList = prev.conversations.map((c) =>
        c.id === id ? { ...c, archived: true, pinned: false } : c
      );
      const fallback = nextList.find((c) => !c.archived)?.id ?? null;
      return {
        ...prev,
        conversations: nextList,
        activeConversationId:
          prev.activeConversationId === id ? fallback : prev.activeConversationId,
      };
    });
    showToast('Obrolan diarsipkan.');
  };

  const deleteConversation = (id: string) => {
    void triggerHapticLight(reducedMotion);
    replyAbortByConvRef.current[id]?.abort();
    delete replyAbortByConvRef.current[id];
    clearConvGenerationState(id);
    setPersisted((prev) => {
      const remaining = prev.conversations.filter((c) => c.id !== id);
      return {
        ...prev,
        conversations: remaining,
        activeConversationId:
          prev.activeConversationId === id ? remaining[0]?.id ?? null : prev.activeConversationId,
      };
    });
    showToast('Riwayat obrolan berhasil dihapus.');
  };

  const deleteConversations = (ids: string[]) => {
    if (ids.length === 0) return;
    void triggerHapticLight(reducedMotion);
    for (const id of ids) {
      replyAbortByConvRef.current[id]?.abort();
      delete replyAbortByConvRef.current[id];
      clearConvGenerationState(id);
    }
    const idSet = new Set(ids);
    setPersisted((prev) => {
      const remaining = prev.conversations.filter((c) => !idSet.has(c.id));
      const activeDeleted = prev.activeConversationId ? idSet.has(prev.activeConversationId) : false;
      return {
        ...prev,
        conversations: remaining,
        activeConversationId: activeDeleted ? remaining[0]?.id ?? null : prev.activeConversationId,
      };
    });
    showToast(
      ids.length === 1
        ? '1 riwayat obrolan berhasil dihapus.'
        : `${ids.length} riwayat obrolan berhasil dihapus.`
    );
  };

  const checkForAppUpdates = async (manual = false) => {
    if (isCheckingUpdate) return;
    setIsCheckingUpdate(true);
    const RELEASE_CACHE_KEY = 'nawakai_last_release_cache';
    try {
      type GhRelease = {
        tag_name?: string;
        name?: string;
        html_url?: string;
        body?: string;
        published_at?: string;
        draft?: boolean;
        assets?: Array<{
          name?: string;
          browser_download_url?: string;
          size?: number;
        }>;
      };
      let latest: GhRelease | undefined;
      const latestRes = await fetch(
        'https://api.github.com/repos/itsmeferry/NawakAi/releases/latest',
        { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } }
      );
      if (latestRes.ok) {
        const one = (await latestRes.json()) as GhRelease;
        if (one && !one.draft && one.tag_name) latest = one;
      }
      if (!latest) {
        const res = await fetch(
          'https://api.github.com/repos/itsmeferry/NawakAi/releases?per_page=8',
          { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const releases = (await res.json()) as GhRelease[];
        latest = releases.find((r) => !r.draft && Boolean(r.tag_name));
      }
      if (!latest || !latest.tag_name) {
        setUpdateStatusLabel('Belum ada rilis GitHub ditemukan');
        if (manual) showToast('Belum ada rilis APK tersedia di GitHub.');
        return;
      }
      const latestClean = latest.tag_name.replace(/^v/i, '');
      const apkAssets = (latest.assets ?? []).filter((a) =>
        a.name?.toLowerCase().endsWith('.apk')
      );
      const apkAsset =
        apkAssets.find((a) => {
          const n = a.name?.toLowerCase() ?? '';
          return n.includes('-release') && !n.includes('debug');
        }) ??
        apkAssets.find((a) => !(a.name?.toLowerCase() ?? '').includes('debug')) ??
        apkAssets[0] ??
        null;
      const isNewer = compareSemVer(latestClean, APP_CURRENT_VERSION) > 0;
      const info: AppUpdateInfo = {
        latestVersion: latestClean,
        tagName: latest.tag_name,
        releaseName: latest.name || latest.tag_name,
        releaseUrl:
          latest.html_url || 'https://github.com/itsmeferry/NawakAi/releases',
        apkDownloadUrl: apkAsset?.browser_download_url ?? null,
        apkSizeBytes: apkAsset?.size ?? 0,
        notes: latest.body || 'Pembaruan NawakAi tersedia di GitHub Releases.',
        publishedAt: latest.published_at || '',
        isNewer,
      };
      setUpdateInfo(info);
      try {
        window.localStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify(info));
      } catch {
        // ignore storage quota errors
      }
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setUpdateStatusLabel(
        isNewer
          ? `Versi ${latestClean} tersedia · ${timeLabel}`
          : `Sudah versi terbaru (${APP_CURRENT_VERSION}) · ${timeLabel}`
      );
      if (isNewer) {
        setUpdateBannerDismissed(false);
        void notifyAppUpdateAvailable({
          version: latestClean,
          title: `Update NawakAi v${latestClean} tersedia`,
          body: 'Ketuk untuk membuka aplikasi dan mengunduh APK terbaru dari GitHub Releases.',
        });
        const willAutoDownloadSilently =
          !manual && isNativeApp() && Boolean(info.apkDownloadUrl);
        if (willAutoDownloadSilently && autoOtaStartedRef.current !== latestClean) {
          autoOtaStartedRef.current = latestClean;
          void triggerApkDownloadInstall(info, true);
        }
      }
    } catch {
      try {
        const cachedRaw = window.localStorage.getItem(RELEASE_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as AppUpdateInfo;
          if (cached?.tagName) {
            // isNewer cache bisa basi (mis. APK baru saja dipasang manual):
            // hitung ulang terhadap versi terpasang, jangan tawarkan
            // versi yang sama/lebih lama sebagai update.
            const cachedVersion = (cached.latestVersion || cached.tagName).replace(/^v/i, '');
            const cachedIsNewer = compareSemVer(cachedVersion, APP_CURRENT_VERSION) > 0;
            setUpdateInfo({ ...cached, isNewer: cachedIsNewer });
            setUpdateStatusLabel(
              cachedIsNewer
                ? `Mode offline · cache ${cached.tagName}`
                : `Sudah versi terbaru (${APP_CURRENT_VERSION}) · cache offline`
            );
            if (manual) showToast('Offline — menampilkan cache rilis terakhir.');
            return;
          }
        }
      } catch {
        // ignore invalid cache
      }
      setUpdateStatusLabel('Gagal memeriksa GitHub Releases');
      if (manual) {
        showToast('Tidak dapat menghubungi GitHub Releases saat ini.');
      }
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const triggerApkDownloadInstall = async (
    targetInfo: AppUpdateInfo | null = updateInfo,
    silent = false
  ) => {
    if (!targetInfo || isDownloadingUpdate) return;
    const targetUrl = targetInfo.apkDownloadUrl || targetInfo.releaseUrl;
    if (!targetUrl) return;
    setIsDownloadingUpdate(true);
    setOtaProgress({
      status: 'downloading',
      progress: 0,
      downloadedBytes: 0,
      totalBytes: targetInfo.apkSizeBytes,
      message: `Mengunduh NawakAi v${targetInfo.latestVersion}...`,
    });
    try {
      const res = await downloadAndInstallUpdateApk({
        url: targetUrl,
        version: targetInfo.latestVersion,
        expectedBytes: targetInfo.apkSizeBytes,
      });
      if (res.status === 'permission_required') {
        showToast('Aktifkan izin "Install unknown apps" untuk NawakAi lalu ketuk Pasang lagi.');
      } else if (!silent && res.status === 'installing') {
        showToast(`Membuka pemasang NawakAi v${targetInfo.latestVersion}...`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunduh APK pembaruan.';
      setOtaProgress({
        status: 'error',
        progress: 0,
        downloadedBytes: 0,
        totalBytes: 0,
        message: msg,
      });
      if (!silent) {
        showToast(msg);
      }
    } finally {
      setIsDownloadingUpdate(false);
    }
  };

  const installAppUpdate = async () => {
    await triggerApkDownloadInstall(updateInfo, false);
  };

  // Update checker otomatis TIDAK jalan selama splash (jaringan/CPU splash
  // harus bersih): tunggu splash unmount (splashDone + auth resolved =
  // gerbang entryFlow sudah pindah), lalu idle 1500ms, sekali per sesi.
  useEffect(() => {
    if (!persisted.settings.autoCheckUpdates) return;
    if (!splashDone || !isAuthResolved) return;
    if (autoUpdateCheckedRef.current) return;
    let idleId: number | null = null;
    const tid = window.setTimeout(() => {
      const run = () => {
        if (autoUpdateCheckedRef.current) return;
        autoUpdateCheckedRef.current = true;
        void checkForAppUpdates(false);
      };
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      };
      if (win.requestIdleCallback) {
        idleId = win.requestIdleCallback(run, { timeout: SPLASH_UPDATER_IDLE_MS });
      } else {
        run();
      }
    }, SPLASH_UPDATER_IDLE_MS);
    return () => {
      window.clearTimeout(tid);
      if (idleId !== null) {
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        win.cancelIdleCallback?.(idleId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splashDone, isAuthResolved]);


  // ── Registry NawakAgent ─────────────────────────────────────────────
  // Tugas lahir dari event nyata permukaan, bukan data contoh/timer.
  const startAgentTask: AppContextValue['startAgentTask'] = (payload) => {
    const task = createAgentTask({
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ownerUid: entryUserId,
      ...payload,
    });
    setPersisted((prev) => ({
      ...prev,
      tasks: [task, ...prev.tasks].slice(0, 120),
      activeTaskId: task.id,
    }));
    return task.id;
  };

  const reportAgentTaskEvent: AppContextValue['reportAgentTaskEvent'] = (taskId, event) => {
    setPersisted((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? applyAgentTaskEvent(t, event) : t)),
    }));
    // Consumer nyata toggle "Status NawakAgent": notifikasi saat tugas
    // selesai/gagal/menunggu persetujuan (menghormati toggle utama).
    if (event.status && shouldPublishTaskAlert(persistedRef.current.settings, event.status)) {
      const task = persistedRef.current.tasks.find((t) => t.id === taskId);
      const title =
        event.status === 'Completed'
          ? 'Tugas NawakAgent selesai'
          : event.status === 'Failed'
            ? 'Tugas NawakAgent gagal'
            : 'Tugas NawakAgent menunggu persetujuan';
      void publishTaskLiveUpdate({
        id: 1703,
        title,
        body: task?.title || event.action || title,
        progress: event.status === 'Completed' ? 100 : 0,
        max: 100,
        done: event.status !== 'Waiting for approval',
      });
    }
  };

  const registerAgentTaskAbort: AppContextValue['registerAgentTaskAbort'] = (
    taskId,
    controller
  ) => {
    if (controller) taskAbortRef.current[taskId] = controller;
    else delete taskAbortRef.current[taskId];
  };

  const clearStudioAgentRunRequest = (nonce: number) => {
    setStudioAgentRunRequest((prev) => (prev?.nonce === nonce ? null : prev));
  };

  const runProgressiveReply = (params: {
    conversationId: string;
    prompt: string;
    attachments: AttachmentItem[];
    toolMode: ComposerToolMode | null;
    simulateError: boolean;
    filterOldErrors?: boolean;
    replaceMessageId?: string;
    historyOverride?: { role: 'user' | 'assistant'; content: string }[];
    suggestionId?: string;
    aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
    outputFormat?: 'image' | 'webp_anim' | 'mp4' | 'webp_clip';
    /** Pakai tugas NawakAgent yang sudah ada (approve/retry/routed). */
    agentTaskId?: string;
    activeSkillId?: string | null;
  }) => {
    const convId = params.conversationId;
    const effectiveSkillId = params.activeSkillId !== undefined ? params.activeSkillId : activeSkillId;
    const customSkill = personalSkillsEnabled
      ? resolveCustomSkill(persisted.customSkills, {
          activeSkillId: effectiveSkillId,
          prompt: params.prompt,
        })
      : null;
    clearConvReplyTimers(convId);
    replyAbortByConvRef.current[convId]?.abort();
    const abortController = new AbortController();
    replyAbortByConvRef.current[convId] = abortController;
    replyTimersByConvRef.current[convId] = [];

    const timelineTier = classifyNgobrolTimelineTier({
      prompt: params.prompt,
      attachmentsCount: params.attachments.length,
      toolMode: params.toolMode,
      hasSkillMention: /@[A-Za-z]/.test(params.prompt),
    });
    const liveSteps: ThinkingStep[] =
      timelineTier === 0
        ? []
        : buildThinkingSteps({
            prompt: params.prompt,
            attachments: params.attachments,
            toolMode: params.toolMode,
            personalIntelligence: persisted.settings.personalIntelligence,
            nickname: persisted.onboarding.nickname,
          });

    // Tugas NawakAgent otomatis: Tier 0 sapaan tidak dibuatkan tugas.
    const agentTaskId = params.agentTaskId ?? (shouldTrackAgentTask({
      tier: timelineTier,
      prompt: params.prompt,
      toolMode: params.toolMode,
      hasSkillMention: /@[A-Za-z]/.test(params.prompt),
      hasActiveSkill: Boolean(effectiveSkillId),
      attachmentsCount: params.attachments.length,
    })
      ? startAgentTask({
          title: deriveSmartTitle(params.prompt, 'Tugas NawakNgobrol', 44),
          prompt: params.prompt,
          originSurface: 'Ngobrol',
          destination: 'NGOBROL',
          toolMode: params.toolMode,
          executionMode:
            params.toolMode === 'research' || params.toolMode === 'video' || params.toolMode === 'studio'
              ? 'agentic_full'
              : params.toolMode
                ? params.toolMode === 'image'
                  ? 'fast_agent'
                  : 'thinking_agent'
                : routeIntent({ text: params.prompt, originSurface: 'Ngobrol', attachments: params.attachments }).executionMode,
          conversationId: convId,
          planSteps: liveSteps.map((st) => st.title),
          retryPayload: {
            attachments: params.attachments,
            history: params.historyOverride ?? [],
            activeSkillId: customSkill?.id ?? effectiveSkillId,
            aspectRatio: params.aspectRatio,
            outputFormat: params.outputFormat,
          },
        })
      : null);
    if (agentTaskId) {
      registerAgentTaskAbort(agentTaskId, abortController);
      reportAgentTaskEvent(agentTaskId, {
        status: 'Planning',
        stage: 'Intent Analyst',
        action: 'NawakAgent membaca maksud dan menyusun rencana.',
      });
    }

    setThinkingStepsByConvId((prev) => ({ ...prev, [convId]: liveSteps }));
    setActiveStepIdxByConvId((prev) => ({ ...prev, [convId]: 0 }));
    setGeneratingToolModeByConvId((prev) => ({ ...prev, [convId]: params.toolMode ?? null }));
    setGeneratingByConvId((prev) => ({ ...prev, [convId]: true }));

    // Node timeline hanya maju dari milestone nyata (onStepProgress), tanpa timer palsu.

    if (params.simulateError) {
      const totalDelay = reducedMotion ? 100 : 220;
      const finishTimer = window.setTimeout(() => {
        if (abortController.signal.aborted) return;
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const replyMsg: ChatMessage = {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          content:
            'Gagal memuat respons saat ini. Tekan tombol "Coba lagi" di bawah untuk memulihkan percakapan.',
          createdAt: now,
          isPreview: true,
          isError: true,
        };
        setPersisted((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: [
                    ...(params.filterOldErrors
                      ? c.messages.filter((m) => !m.isError)
                      : c.messages),
                    replyMsg,
                  ],
                }
              : c
          ),
        }));
        if (agentTaskId) {
          reportAgentTaskEvent(agentTaskId, {
            status: 'Failed',
            stage: 'QA Reviewer',
            action: 'Generasi gagal; tugas ditandai gagal.',
            errorMessage: 'Gagal memuat respons.',
          });
          registerAgentTaskAbort(agentTaskId, null);
        }
        if (replyAbortByConvRef.current[convId] === abortController) {
          delete replyAbortByConvRef.current[convId];
          clearConvGenerationState(convId);
        }
      }, totalDelay);
      replyTimersByConvRef.current[convId]?.push(finishTimer);
      return;
    }

    const existingConv = persisted.conversations.find((c) => c.id === convId);
    const historyTurns =
      params.historyOverride ??
      (existingConv?.messages ?? [])
        .filter((m) => !m.isError)
        .slice(-14)
        .map((m) => ({ role: m.role, content: m.content }));

    void (async () => {
      try {
        const result = await sendChatViaOmniRoute({
          prompt: params.prompt,
          history: historyTurns,
          attachments: params.attachments,
          toolMode: params.toolMode,
          originSurface: 'Ngobrol',
          activeSkillId: effectiveSkillId,
          customSkill: customSkill ?? undefined,
          aspectRatio: params.aspectRatio,
          outputFormat: params.outputFormat,
          settings: persisted.settings,
          language: resolveLanguage(persisted.onboarding.language),
          nickname: persisted.onboarding.nickname,
          themeName: activeColorTheme.name,
          signal: abortController.signal,
          conversationId: convId,
          suggestionId: params.suggestionId,
          onStepProgress: (stepIdx, customTitle) => {
            if (
              abortController.signal.aborted ||
              replyAbortByConvRef.current[convId] !== abortController
            ) {
              return;
            }
            if (customTitle) {
              setThinkingStepsByConvId((prev) => {
                const list = prev[convId];
                if (!list || !list[stepIdx]) return prev;
                const nextList = list.map((s, idx) =>
                  idx === stepIdx ? { ...s, title: customTitle } : s
                );
                return { ...prev, [convId]: nextList };
              });
            }
            setActiveStepIdxByConvId((prev) => ({
              ...prev,
              [convId]: Math.max(prev[convId] ?? 0, stepIdx),
            }));
            if (agentTaskId && customTitle) {
              reportAgentTaskEvent(agentTaskId, {
                status: 'Running',
                stage: /riset|mencari|sumber|referensi/i.test(customTitle)
                  ? 'Research Agent'
                  : /periksa|validasi|cek/i.test(customTitle)
                    ? 'QA Reviewer'
                    : 'Ngobrol Specialist',
                action: customTitle,
              });
            }
          },
        });

        if (abortController.signal.aborted) return;
        clearConvReplyTimers(convId);
        if (result.destination === 'STUDIO') {
          if (agentTaskId) {
            reportAgentTaskEvent(agentTaskId, {
              status: 'Completed',
              stage: 'Planner',
              action: 'Dialihkan ke NawakStudio sebagai proyek.',
              executionMode: 'agentic_full',
            });
          }
          createStudioProject({
            name: (result.studioPrompt || params.prompt).replace(/\s+/g, ' ').slice(0, 32),
            type: /android|apk|kotlin|compose/i.test(params.prompt) ? 'android' : /game|tetris|arcade|2d/i.test(params.prompt) ? 'game' : 'web',
            goal: result.studioPrompt || params.prompt,
            template: 'Web App Modern',
            planSteps: ['Analisa Kebutuhan & Arsitektur', 'Implementasi Kode Multi-File', 'Review & Preview Interaktif'],
            originSurface: 'Ngobrol',
          });
          return;
        }

        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const replyMsg: ChatMessage = {
          id: params.replaceMessageId || `msg-${Date.now()}-ai`,
          role: 'assistant',
          content: result.content,
          createdAt: now,
          thinkingSteps: result.isError || timelineTier === 0 ? undefined : result.thinkingSteps,
          thinkingSummary: result.thinkingSummary,
          toolMode: params.toolMode ?? null,
          artifact: result.artifact,
          codeBlock: result.codeBlock,
          imagePreviewLabel: result.imagePreviewLabel,
          generatedImageUrl: result.generatedImageUrl,
          generatedImagePreviewDataUrl: result.generatedImagePreviewDataUrl,
          generatedImageDownloadUrl: result.generatedImageDownloadUrl,
          generatedVideoUrl: result.generatedVideoUrl,
          generatedVideoDownloadUrl: result.generatedVideoDownloadUrl,
          generatedVideoPosterUrl: result.generatedVideoPosterUrl,
          mediaAspectRatio: result.mediaAspectRatio || params.aspectRatio,
          mediaOutputFormat: result.mediaOutputFormat || params.outputFormat,
          cinematicPromptCard: result.cinematicPromptCard,
          citations: result.citations,
          isPreview: result.routeSource === 'local-offline',
          isError: Boolean(result.isError),
          workflow: result.workflow,
          comboTier: result.comboTier,
          routeSource: result.routeSource,
          routeLabel: result.routeLabel,
          lightTaskSubtype: result.lightTaskSubtype,
          executionMode: result.executionMode,
        };

        if (agentTaskId) {
          reportAgentTaskEvent(agentTaskId, {
            status: result.isError ? 'Failed' : 'Completed',
            stage: 'QA Reviewer',
            action: result.isError
              ? 'Hasil gagal diperiksa; tugas ditandai gagal.'
              : 'Hasil selesai dan tersimpan di percakapan.',
            executionMode: result.executionMode,
            artifactId: result.artifact?.id,
            errorMessage: result.isError ? 'Generasi mengembalikan error.' : undefined,
            planSteps: liveSteps.map((st) => ({ label: st.title, done: !result.isError })),
          });
        }
        setPersisted((prev) => {
          const libAdditions: UpsertLibraryInput[] = [];
          if (replyMsg.artifact) {
            libAdditions.push({
              id: replyMsg.artifact.id,
              title: replyMsg.artifact.title,
              kind: replyMsg.artifact.kind === 'plan' ? 'brief' : replyMsg.artifact.kind,
              sourceSurface: 'Ngobrol',
              sizeLabel: replyMsg.artifact.sizeLabel || '1.8 KB',
              content: replyMsg.artifact.previewContent,
              downloadUrl: replyMsg.artifact.downloadUrl,
              mimeType: replyMsg.artifact.mimeType,
              conversationId: convId,
            });
          }
          if (replyMsg.generatedImageUrl || replyMsg.generatedImagePreviewDataUrl) {
            libAdditions.push({
              id: `lib-img-${replyMsg.id}`,
              title:
                replyMsg.imagePreviewLabel ||
                deriveSmartTitle(params.prompt, 'Gambar NawakAi', 42),
              kind: 'image',
              sourceSurface: 'Ngobrol',
              sizeLabel: 'Gambar AI',
              content: replyMsg.content || params.prompt,
              previewUrl: replyMsg.generatedImagePreviewDataUrl || replyMsg.generatedImageUrl,
              downloadUrl:
                replyMsg.generatedImageDownloadUrl ||
                replyMsg.generatedImageUrl ||
                replyMsg.generatedImagePreviewDataUrl,
              mimeType: 'image/png',
              conversationId: convId,
            });
          }
          if (replyMsg.generatedVideoUrl) {
            libAdditions.push({
              id: `lib-vid-${replyMsg.id}`,
              title:
                replyMsg.imagePreviewLabel ||
                deriveSmartTitle(params.prompt, 'Video NawakAi', 42),
              kind: 'video',
              sourceSurface: 'Ngobrol',
              sizeLabel: 'Video AI',
              content: replyMsg.content || params.prompt,
              previewUrl: replyMsg.generatedVideoPosterUrl || replyMsg.generatedVideoUrl,
              downloadUrl: replyMsg.generatedVideoDownloadUrl || replyMsg.generatedVideoUrl,
              mimeType: 'video/mp4',
              conversationId: convId,
            });
          }
          const nextLibrary = upsertLibraryItems(prev.library, libAdditions);

          return {
            ...prev,
            library: nextLibrary,
            conversations: prev.conversations.map((c) => {
              if (c.id !== convId) return c;
              const baseMessages = params.filterOldErrors
                ? c.messages.filter((m) => !m.isError)
                : c.messages;
              const updatedMessages = params.replaceMessageId
                ? baseMessages.map((m) => (m.id === params.replaceMessageId ? replyMsg : m))
                : [...baseMessages, replyMsg];
              return {
                ...c,
                updatedAt: 'Baru saja',
                messages: updatedMessages,
              };
            }),
          };
        });
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          if (agentTaskId) {
            reportAgentTaskEvent(agentTaskId, {
              status: 'Cancelled',
              stage: 'Orchestrator',
              action: 'Generasi dibatalkan sebelum selesai.',
            });
          }
          return;
        }
        if (agentTaskId) {
          reportAgentTaskEvent(agentTaskId, {
            status: 'Failed',
            stage: 'QA Reviewer',
            action: 'Generasi gagal di tengah jalan.',
            errorMessage: err instanceof Error ? err.message : 'Gangguan sementara.',
          });
        }
        clearConvReplyTimers(convId);
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const fallbackErrMsg: ChatMessage = {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          content:
            err instanceof Error && err.message
              ? err.message
              : 'Terjadi gangguan sementara saat memproses pesan. Tekan "Coba lagi" untuk mengulang.',
          createdAt: now,
          isPreview: true,
          isError: true,
        };
        setPersisted((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === convId
              ? { ...c, messages: [...c.messages, fallbackErrMsg] }
              : c
          ),
        }));
      } finally {
        if (agentTaskId) registerAgentTaskAbort(agentTaskId, null);
        if (replyAbortByConvRef.current[convId] === abortController) {
          delete replyAbortByConvRef.current[convId];
          clearConvGenerationState(convId);
        }
      }
    })();
  };

  const sendMessageToConversation = (
    conversationId: string,
    text: string,
    attachments: AttachmentItem[] = [],
    simulateError = false,
    toolMode?: ComposerToolMode | null,
    suggestionId?: string,
    options?: {
      templateBadge?: string;
      referenceThumbnailUrl?: string;
      aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
      outputFormat?: 'image' | 'webp_anim' | 'mp4' | 'webp_clip';
    }
  ) => {
    const SKILL_MAP: Record<string, ComposerToolMode> = {
      risetweb: 'research',
      buatgambar: 'image',
      buatvideo: 'video',
      buatpdf: 'pdf',
      ringkasdokumen: 'summarize',
      studiobuilder: 'studio',
      rencanatugas: 'task_plan',
    };
    const mentionMatch = text.match(
      /(?:^|\s)@(risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\b/i
    );
    const inferredMentionTool: ComposerToolMode | null = mentionMatch
      ? SKILL_MAP[mentionMatch[1].toLowerCase()] ?? null
      : null;
    const clean = text
      .replace(
        /(?:^|\s)@(?:risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\b\s*/gi,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;
    void triggerHapticLight(reducedMotion);
    // toolMode null eksplisit = tanpa mode (mis. lampiran dokumen membatalkan
    // mode media lama); jangan hidupkan lagi activeToolMode yang tertinggal.
    const effectiveTool =
      toolMode !== undefined ? toolMode : (activeToolMode ?? inferredMentionTool);
    bumpHabitSignal(clean);
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const existingConv = persisted.conversations.find((c) => c.id === conversationId);
    const priorHistory = (existingConv?.messages ?? [])
      .filter((m) => !m.isError)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));
    const autoRefThumb =
      options?.referenceThumbnailUrl ||
      attachments.find((a) => a.type === 'image' && Boolean(a.previewDataUrl))?.previewDataUrl;

    const mentionedCustomSkill = personalSkillsEnabled
      ? resolveCustomSkill(persisted.customSkills, { activeSkillId, prompt: clean })
      : null;
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: clean,
      createdAt: now,
      attachments: attachments.length > 0 ? attachments : undefined,
      toolMode: effectiveTool ?? null,
      templateBadge: options?.templateBadge,
      referenceThumbnailUrl: autoRefThumb,
      mediaAspectRatio: options?.aspectRatio,
      mediaOutputFormat: options?.outputFormat,
      activeSkillId: mentionedCustomSkill?.id ?? activeSkillId,
    };

    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        const normalizedTitle = c.title.trim().toLowerCase();
        const shouldAutoTitle =
          c.messages.length === 0 || !normalizedTitle || DEFAULT_CHAT_TITLES.has(normalizedTitle);
        return {
          ...c,
          title: shouldAutoTitle ? deriveSmartTitle(clean, 'Obrolan Baru', 40) : c.title,
          updatedAt: 'Baru saja',
          previewText: clean,
          messages: [...c.messages, userMsg],
        };
      }),
    }));

    setActiveToolMode(null);
    setActiveSkillId(null);
    // Gerbang approval universal: aksi berdampak tinggi dari Ngobrol
    // tidak dieksekusi sebelum pengguna menyetujui di NawakAgent.
    const approvalRoute = routeIntent({
      text: clean,
      originSurface: 'Ngobrol',
      attachments,
      toolMode: effectiveTool ?? null,
    });
    if (approvalRoute.requiresApproval) {
      startAgentTask({
        title: deriveSmartTitle(clean, 'Tugas NawakAgent', 44),
        prompt: clean,
        originSurface: 'Ngobrol',
        destination: approvalRoute.destination,
        executionMode: approvalRoute.executionMode,
        toolMode: effectiveTool ?? null,
        conversationId,
        planSteps: approvalRoute.taskPlan,
        requiresApproval: true,
        approvalReason: approvalRoute.approvalReason,
        retryPayload: {
          attachments,
          history: priorHistory,
          activeSkillId: mentionedCustomSkill?.id ?? activeSkillId,
          aspectRatio: options?.aspectRatio,
          outputFormat: options?.outputFormat,
        },
      });
      showToast('Menunggu persetujuan di NawakAgent sebelum dijalankan.');
      return;
    }
    runProgressiveReply({
      conversationId,
      prompt: clean,
      attachments,
      toolMode: effectiveTool ?? null,
      simulateError,
      historyOverride: priorHistory,
      suggestionId,
      aspectRatio: options?.aspectRatio,
      outputFormat: options?.outputFormat,
      activeSkillId: mentionedCustomSkill?.id ?? activeSkillId,
    });
  };

  const updateChatMessageImage: AppContextValue['updateChatMessageImage'] = (
    conversationId,
    messageId,
    update
  ) => {
    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== conversationId
          ? c
          : {
              ...c,
              updatedAt: 'Baru saja',
              messages: c.messages.map((m) =>
                m.id !== messageId
                  ? m
                  : {
                      ...m,
                      generatedImageUrl: update.url,
                      generatedImageDownloadUrl: update.downloadUrl,
                      generatedImagePreviewDataUrl:
                        update.previewDataUrl ?? m.generatedImagePreviewDataUrl,
                      imagePreviewLabel: update.title ?? m.imagePreviewLabel,
                      mediaAspectRatio: update.aspectRatio ?? m.mediaAspectRatio,
                    }
              ),
            }
      ),
    }));
  };

  const cancelReplyGeneration = (conversationId?: string) => {
    const targetId = conversationId ?? persisted.activeConversationId;
    if (!targetId) return;
    replyAbortByConvRef.current[targetId]?.abort();
    delete replyAbortByConvRef.current[targetId];
    clearConvGenerationState(targetId);
  };

  const retryLastMessage = (conversationId: string) => {
    const conv = persisted.conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const lastUser = [...conv.messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    runProgressiveReply({
      conversationId,
      prompt: lastUser.content,
      attachments: lastUser.attachments ?? [],
      toolMode: lastUser.toolMode ?? null,
      simulateError: false,
      filterOldErrors: true,
      historyOverride: conv.messages
        .slice(0, conv.messages.findIndex((m) => m.id === lastUser.id))
        .filter((m) => !m.isError)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content })),
      activeSkillId: lastUser.activeSkillId ?? null,
      aspectRatio: lastUser.mediaAspectRatio as '16:9' | '4:3' | '1:1' | '3:4' | '9:16' | undefined,
      outputFormat: lastUser.mediaOutputFormat as 'image' | 'webp_anim' | 'mp4' | 'webp_clip' | undefined,
    });
  };

  const regenerateAssistantMessage = (conversationId: string, messageId: string) => {
    const conv = persisted.conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const targetIdx = conv.messages.findIndex((m) => m.id === messageId);
    const precedingUser =
      targetIdx > 0
        ? [...conv.messages.slice(0, targetIdx)].reverse().find((m) => m.role === 'user')
        : [...conv.messages].reverse().find((m) => m.role === 'user');
    if (!precedingUser) return;

    runProgressiveReply({
      conversationId,
      prompt: precedingUser.content,
      attachments: precedingUser.attachments ?? [],
      toolMode: precedingUser.toolMode ?? null,
      simulateError: false,
      replaceMessageId: messageId,
      historyOverride: conv.messages
        .slice(0, Math.max(0, conv.messages.findIndex((m) => m.id === precedingUser.id)))
        .filter((m) => !m.isError)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content })),
      activeSkillId: precedingUser.activeSkillId ?? null,
      aspectRatio: precedingUser.mediaAspectRatio as '16:9' | '4:3' | '1:1' | '3:4' | '9:16' | undefined,
      outputFormat: precedingUser.mediaOutputFormat as 'image' | 'webp_anim' | 'mp4' | 'webp_clip' | undefined,
    });
    showToast('Membuat ulang respons lewat routing aktif...');
  };

  const editUserMessageAndResend: AppContextValue['editUserMessageAndResend'] = (
    conversationId,
    messageId,
    newContent,
    attachments,
    toolMode
  ) => {
    const conv = persisted.conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const msgIdx = conv.messages.findIndex((m) => m.id === messageId && m.role === 'user');
    if (msgIdx < 0) return;

    const clean = newContent
      .replace(/(?:^|\s)@[a-z0-9_-]+\b\s*/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const targetMsg = conv.messages[msgIdx];
    const finalAttachments =
      attachments && attachments.length > 0 ? attachments : (targetMsg.attachments ?? []);
    if (!clean && finalAttachments.length === 0) return;

    void triggerHapticLight(reducedMotion);
    const effectiveTool = toolMode !== undefined ? toolMode : (targetMsg.toolMode ?? null);
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const priorHistory = conv.messages
      .slice(0, msgIdx)
      .filter((m) => !m.isError)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));

    const updatedUserMsg: ChatMessage = {
      ...targetMsg,
      content: clean || targetMsg.content,
      createdAt: now,
      attachments: finalAttachments.length > 0 ? finalAttachments : undefined,
      toolMode: effectiveTool,
    };

    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        const truncated = c.messages.slice(0, msgIdx);
        return {
          ...c,
          title:
            msgIdx === 0 || DEFAULT_CHAT_TITLES.has(c.title.trim().toLowerCase())
              ? deriveSmartTitle(updatedUserMsg.content, 'Obrolan Baru', 40)
              : c.title,
          updatedAt: 'Baru saja',
          previewText: updatedUserMsg.content,
          messages: [...truncated, updatedUserMsg],
        };
      }),
    }));

    setActiveToolMode(null);
    runProgressiveReply({
      conversationId,
      prompt: updatedUserMsg.content,
      attachments: finalAttachments,
      toolMode: effectiveTool,
      simulateError: false,
      filterOldErrors: true,
      historyOverride: priorHistory,
      activeSkillId: targetMsg.activeSkillId ?? null,
    });
  };

  const setMessageFeedback = (
    conversationId: string,
    messageId: string,
    feedback: 'like' | 'dislike' | null
  ) => {
    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: c.messages.map((m) => (m.id === messageId ? { ...m, feedback } : m)),
            }
          : c
      ),
    }));
  };

  const toggleChecklistItemInMessage = (
    conversationId: string,
    messageId: string,
    lineIndex: number
  ) => {
    void triggerHapticLight(reducedMotion);
    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== messageId) return m;
            const lines = m.content.split('\n');
            const target = lines[lineIndex];
            if (typeof target !== 'string') return m;
            const match = target.match(/^(\s*-\s*\[)([ xX])(\]\s+.*)$/);
            if (!match) return m;
            const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
            lines[lineIndex] = `${match[1]}${nextMark}${match[3]}`;
            return { ...m, content: lines.join('\n') };
          }),
        };
      }),
    }));
  };

  const setActiveProjectId = (id: string | null) => {
    setPersisted((prev) => ({ ...prev, activeProjectId: id }));
  };

  const createStudioProject: AppContextValue['createStudioProject'] = ({
    name,
    type,
    goal,
    template,
    planSteps,
    originSurface = 'Studio',
    openWorkspace = true,
  }) => {
    const projectId = `proj-${Date.now()}`;
    const taskId = `task-${Date.now()}`;
    const routing = routeIntent({ text: goal, originSurface, forcedMode: 'STUDIO' });

    const defaultFiles =
      type === 'android'
        ? [
            {
              path: 'app/src/main/java/com/nawak/app/MainActivity.kt',
              language: 'kotlin',
              content: `package com.nawak.app\n\nclass MainActivity {\n  val title = "${name}"\n  val goal = "${goal}"\n}`,
            },
            {
              path: 'README.md',
              language: 'markdown',
              content: `# ${name}\n\n${goal}\n\n> Workspace aktif di NawakStudio.`,
            },
          ]
        : type === 'game'
          ? [
              {
                path: 'src/game/Scene.ts',
                language: 'typescript',
                content: `export const gameConfig = {\n  title: "${name}",\n  gravity: 9.8,\n};`,
              },
              {
                path: 'README.md',
                language: 'markdown',
                content: `# ${name}\n\n${goal}`,
              },
            ]
          : [
              {
                path: 'src/App.tsx',
                language: 'tsx',
                content: `export default function App() {\n  return (\n    <main className="p-8">\n      <h1>${name}</h1>\n      <p>${goal}</p>\n    </main>\n  );\n}`,
              },
              {
                path: 'README.md',
                language: 'markdown',
                content: `# ${name}\n\nTemplate: ${template}\n\n${goal}`,
              },
            ];

    const trimmedName = name.trim();
    const isGenericName =
      !trimmedName || GENERIC_STUDIO_TITLES.has(trimmedName.toLowerCase());
    const resolvedProjectName = isGenericName
      ? deriveSmartTitle(goal, 'Workspace Studio', 36)
      : trimmedName;

    const newProject: StudioProject = {
      id: projectId,
      name: resolvedProjectName,
      type,
      goal: goal.trim() || 'Workspace project terstruktur NawakStudio',
      template,
      status: routing.requiresApproval ? 'Needs review' : 'In progress',
      updatedAt: 'Baru saja',
      planSteps,
      files: defaultFiles,
      logs: [
        `[Studio] Project "${resolvedProjectName}" dibuat dengan template ${template}.`,
        '[Workspace] Struktur file project tersimpan otomatis.',
      ],
      buildState: 'idle',
      linkedTaskId: taskId,
    };

    const newTask: SharedTask = {
      id: taskId,
      title: name,
      prompt: goal,
      originSurface,
      destination: 'STUDIO',
      status: routing.requiresApproval ? 'Waiting for approval' : 'Queued',
      createdAt: 'Baru saja',
      ownerUid: entryUserId ?? undefined,
      executionMode: 'agentic_full',
      currentStage: 'Planner',
      requiresApproval: routing.requiresApproval,
      approvalReason: routing.approvalReason,
      projectId,
      planSteps: planSteps.map((label) => ({ label, done: false })),
      agentTimeline: [
        {
          id: `ag-${Date.now()}-1`,
          agent: 'Planner',
          action: `Menyusun ${planSteps.length} langkah rencana untuk ${name}.`,
          timestamp: 'Baru saja',
          state: 'done',
        },
        {
          id: `ag-${Date.now()}-2`,
          agent: 'Studio Engineer',
          action: 'Workspace siap; menunggu generate Studio dimulai.',
          timestamp: 'Baru saja',
          state: 'waiting',
        },
      ],
    };

    setPersisted((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      activeProjectId: projectId,
      tasks: [newTask, ...prev.tasks],
      activeTaskId: taskId,
      library: upsertLibraryItems(prev.library, [
        {
          id: `lib-proj-${projectId}`,
          title: resolvedProjectName,
          kind: 'code',
          sourceSurface: originSurface === 'Voice' ? 'Voice' : 'Studio',
          sizeLabel: `${defaultFiles.length} file`,
          content: defaultFiles.map((f) => `// ${f.path}\n${f.content}`).join('\n\n'),
          projectId,
        },
      ]),
    }));
    if (openWorkspace) {
      setStudioViewMode('workspace');
      setRoute('studio');
    }
    return projectId;
  };

  const updateProjectFile = (projectId: string, filePath: string, content: string) => {
    setPersisted((prev) => {
      const nextProjects = prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              updatedAt: 'Baru saja',
              files: p.files.map((f) => (f.path === filePath ? { ...f, content } : f)),
            }
          : p
      );
      const updatedProj = nextProjects.find((p) => p.id === projectId);
      const nextLibrary = updatedProj
        ? upsertLibraryItems(prev.library, [
            {
              id: `lib-proj-${projectId}`,
              title: updatedProj.name,
              kind: 'code',
              sourceSurface: 'Studio',
              sizeLabel: `${updatedProj.files.length} file`,
              content: updatedProj.files.map((f) => `// ${f.path}\n${f.content}`).join('\n\n'),
              projectId,
            },
          ])
        : prev.library;
      return {
        ...prev,
        projects: nextProjects,
        library: nextLibrary,
      };
    });
  };

  const addProjectFile = (projectId: string, filePath: string, language: string, content: string) => {
    setPersisted((prev) => {
      const nextProjects = prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              updatedAt: 'Baru saja',
              files: [...p.files, { path: filePath, language, content }],
              logs: [...p.logs, `[Editor Lokal] Menambahkan file ${filePath}`],
            }
          : p
      );
      const updatedProj = nextProjects.find((p) => p.id === projectId);
      const nextLibrary = updatedProj
        ? upsertLibraryItems(prev.library, [
            {
              id: `lib-proj-${projectId}`,
              title: updatedProj.name,
              kind: 'code',
              sourceSurface: 'Studio',
              sizeLabel: `${updatedProj.files.length} file`,
              content: updatedProj.files.map((f) => `// ${f.path}\n${f.content}`).join('\n\n'),
              projectId,
            },
          ])
        : prev.library;
      return {
        ...prev,
        projects: nextProjects,
        library: nextLibrary,
      };
    });
  };

  // P1 Berkas Proyek: ganti seluruh berkas proyek dari hasil server
  // (rollback versi / patch terapkan), termasuk berkas tambah/hapus.
  const replaceProjectFiles = (
    projectId: string,
    files: Array<{ path: string; language: string; content: string }>
  ) => {
    setPersisted((prev) => {
      const nextProjects = prev.projects.map((p) =>
        p.id === projectId
          ? { ...p, updatedAt: 'Baru saja', files: files.map((f) => ({ ...f })) }
          : p
      );
      const updatedProj = nextProjects.find((p) => p.id === projectId);
      const nextLibrary = updatedProj
        ? upsertLibraryItems(prev.library, [
            {
              id: `lib-proj-${projectId}`,
              title: updatedProj.name,
              kind: 'code',
              sourceSurface: 'Studio',
              sizeLabel: `${updatedProj.files.length} file`,
              content: updatedProj.files.map((f) => `// ${f.path}\n${f.content}`).join('\n\n'),
              projectId,
            },
          ])
        : prev.library;
      return { ...prev, projects: nextProjects, library: nextLibrary };
    });
  };

  const updateProjectGoal = (projectId: string, goal: string) => {
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, goal, updatedAt: 'Baru saja' } : p)),
    }));
  };

  const renameStudioProject = (projectId: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    void triggerHapticLight(reducedMotion);
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, name: clean, updatedAt: 'Baru saja' } : p
      ),
    }));
    showToast('Nama proyek Studio diperbarui.');
  };

  const togglePinStudioProject = (projectId: string) => {
    void triggerHapticLight(reducedMotion);
    let nowPinned = false;
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        nowPinned = !p.pinned;
        return { ...p, pinned: nowPinned, updatedAt: p.updatedAt };
      }),
    }));
    showToast(nowPinned ? 'Proyek Studio disematkan.' : 'Semat proyek Studio dilepas.');
  };

  const archiveStudioProject = (projectId: string) => {
    void triggerHapticLight(reducedMotion);
    setPersisted((prev) => {
      const nextProjects = prev.projects.map((p) =>
        p.id === projectId ? { ...p, archived: true, pinned: false } : p
      );
      const fallback = nextProjects.find((p) => !p.archived)?.id ?? null;
      return {
        ...prev,
        projects: nextProjects,
        activeProjectId: prev.activeProjectId === projectId ? fallback : prev.activeProjectId,
      };
    });
    showToast('Proyek Studio diarsipkan.');
  };

  const deleteStudioProjects = (projectIds: string[]) => {
    const idSet = new Set(projectIds);
    if (idSet.size === 0) return;
    void triggerHapticLight(reducedMotion);
    for (const pid of idSet) {
      try {
        localStorage.removeItem(`nawakai_studio_messages_v1_${pid}`);
        localStorage.removeItem(`nawakai_studio_autorun_done_v1_${pid}`);
      } catch {
        // Ignore storage error
      }
    }
    setPersisted((prev) => {
      const remaining = prev.projects.filter((p) => !idSet.has(p.id));
      const nextActive =
        prev.activeProjectId && idSet.has(prev.activeProjectId)
          ? (remaining[0]?.id ?? null)
          : prev.activeProjectId;
      return {
        ...prev,
        projects: remaining,
        activeProjectId: nextActive,
      };
    });
    setStudioViewMode('list');
  };

  const deleteStudioProject = (projectId: string) => {
    try {
      localStorage.removeItem(`nawakai_studio_messages_v1_${projectId}`);
      localStorage.removeItem(`nawakai_studio_autorun_done_v1_${projectId}`);
    } catch {
      // Ignore storage error
    }
    setPersisted((prev) => {
      const remaining = prev.projects.filter((p) => p.id !== projectId);
      const nextActive =
        prev.activeProjectId === projectId ? (remaining[0]?.id ?? null) : prev.activeProjectId;
      return {
        ...prev,
        projects: remaining,
        activeProjectId: nextActive,
      };
    });
    setStudioViewMode('list');
  };

  const runStudioBuildCheckAction = (projectId: string) => {
    const project = persisted.projects.find((p) => p.id === projectId);
    if (!project) return;
    // Pemeriksaan nyata struktur & sintaks lokal atas berkas proyek saat ini;
    // hasilnya bisa gagal dan dilaporkan apa adanya (bukan simulasi sukses).
    const result = runStudioBuildCheck(project);
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              buildState: result.ok ? 'ready' : 'failed',
              status: result.ok ? 'Build ready' : 'Needs review',
              logs: [
                ...p.logs,
                `[Build Check] ${result.summary}`,
                ...result.issues.map((issue) => `[Build Check] Masalah: ${issue}`),
              ],
            }
          : p
      ),
    }));
    if (result.ok && persisted.settings.notificationsEnabled) {
      void publishTaskLiveUpdate({
        id: 1702,
        title: 'NawakStudio Build Check Lolos',
        body: result.summary,
        progress: 100,
        max: 100,
        done: true,
      });
    }
    showToast(
      result.ok
        ? 'Build Check lolos: struktur & sintaks lokal aman.'
        : `Build Check menemukan ${result.issues.length} masalah — lihat log proyek.`
    );
  };

  const setActiveTaskId = (id: string | null) => {
    setPersisted((prev) => ({ ...prev, activeTaskId: id }));
  };

  const createRoutedTask: AppContextValue['createRoutedTask'] = ({
    prompt,
    originSurface,
    routing,
    attachments,
  }) => {
    const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const baseTask: SharedTask = {
      id: taskId,
      title: deriveSmartTitle(prompt, 'Tugas NawakAgent', 44),
      prompt,
      originSurface,
      destination: routing.destination,
      status: routing.requiresApproval ? 'Waiting for approval' : 'Queued',
      createdAt: `Hari ini, ${now}`,
      updatedAt: now,
      ownerUid: entryUserId ?? undefined,
      requiresApproval: routing.requiresApproval,
      approvalReason: routing.approvalReason,
      executionMode: routing.executionMode,
      activeAgents: routing.activeAgents,
      currentStage: 'Intent Analyst',
      planSteps: routing.taskPlan.map((label) => ({ label, done: false })),
      retryPayload: { attachments: attachments ?? [] },
      agentTimeline: [
        {
          id: `ag-${taskId}-0`,
          agent: 'Intent Analyst',
          action: routing.reason,
          timestamp: now,
          state: routing.requiresApproval ? 'waiting' : 'active',
        },
      ],
    };

    if (routing.destination === 'STUDIO') {
      const projId = `proj-${Date.now()}`;
      const inferredType: StudioProjectType = /android|apk|kotlin/i.test(prompt)
        ? 'android'
        : /game|platformer/i.test(prompt)
          ? 'game'
          : 'web';
      const derivedProjectTitle = deriveSmartTitle(prompt, 'Workspace Studio', 36);
      const newProject: StudioProject = {
        id: projId,
        name: derivedProjectTitle,
        type: inferredType,
        goal: prompt,
        template: inferredType === 'android' ? 'Material 3 Expressive Starter' : 'Responsive App Starter',
        status: routing.requiresApproval ? 'Needs review' : 'In progress',
        updatedAt: 'Baru saja',
        planSteps: routing.taskPlan,
        files: [
          {
            path: inferredType === 'android' ? 'app/MainActivity.kt' : 'src/App.tsx',
            language: inferredType === 'android' ? 'kotlin' : 'tsx',
            content: `// Dibuat dari ${originSurface} -> NawakStudio\n// Tujuan: ${prompt}\n`,
          },
          {
            path: 'README.md',
            language: 'markdown',
            content: `# ${derivedProjectTitle}\n\nAsal tugas: ${originSurface}`,
          },
        ],
        logs: [`[Routing] Diteruskan dari ${originSurface} ke NawakStudio.`],
        buildState: 'idle',
        linkedTaskId: taskId,
      };
      setPersisted((prev) => ({
        ...prev,
        projects: [newProject, ...prev.projects],
        activeProjectId: projId,
        tasks: [{ ...baseTask, projectId: projId }, ...prev.tasks],
        activeTaskId: taskId,
      }));
      return { taskId, projectId: projId };
    }

    const convId = `conv-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: prompt,
      createdAt: now,
      attachments,
    };
    const newConv: Conversation = {
      id: convId,
      title: deriveSmartTitle(prompt, 'Obrolan Baru', 40),
      updatedAt: 'Baru saja',
      previewText: prompt,
      originSurface: originSurface === 'Voice' ? 'Voice' : 'Ngobrol',
      linkedTaskId: taskId,
      messages: [userMsg],
    };
    setPersisted((prev) => ({
      ...prev,
      conversations: [newConv, ...prev.conversations],
      activeConversationId: convId,
      tasks: [{ ...baseTask, conversationId: convId }, ...prev.tasks],
      activeTaskId: taskId,
    }));
    if (!routing.requiresApproval) {
      runProgressiveReply({
        conversationId: convId,
        prompt,
        attachments: attachments ?? [],
        toolMode: null,
        simulateError: false,
        historyOverride: [],
        agentTaskId: taskId,
      });
    }
    return { taskId, conversationId: convId };
  };

  const saveVoiceExchangeToHistory: AppContextValue['saveVoiceExchangeToHistory'] = ({
    conversationId,
    userText,
    assistantText,
    personaLabel,
    routeLabel,
  }) => {
    const cleanUser = userText.trim();
    const cleanAssistant = assistantText.trim();
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const targetId = conversationId || `conv-voice-${Date.now()}`;

    const userMsg: ChatMessage | null = cleanUser
      ? {
          id: `msg-v-u-${Date.now()}`,
          role: 'user',
          content: cleanUser,
          createdAt: now,
        }
      : null;

    const assistantMsg: ChatMessage | null = cleanAssistant
      ? {
          id: `msg-v-ai-${Date.now() + 1}`,
          role: 'assistant',
          content: cleanAssistant,
          createdAt: now,
          thinkingSummary: personaLabel ? `NawakVoice · ${personaLabel}` : 'NawakVoice',
          routeLabel: routeLabel || 'NawakVoice Streaming',
        }
      : null;

    const appendedMsgs = [userMsg, assistantMsg].filter((m): m is ChatMessage => Boolean(m));
    if (appendedMsgs.length === 0) return targetId;

    setPersisted((prev) => {
      const exists = prev.conversations.some((c) => c.id === targetId);
      if (exists) {
        return {
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === targetId
              ? {
                  ...c,
                  updatedAt: 'Baru saja',
                  previewText: cleanAssistant || cleanUser || c.previewText,
                  originSurface: 'Voice',
                  messages: [...c.messages, ...appendedMsgs],
                }
              : c
          ),
        };
      }

      const titleSeed = cleanUser || cleanAssistant || 'Sesi NawakVoice';
      const newVoiceConv: Conversation = {
        id: targetId,
        title: titleSeed.slice(0, 42),
        updatedAt: 'Baru saja',
        previewText: cleanAssistant || cleanUser,
        originSurface: 'Voice',
        messages: appendedMsgs,
      };
      return {
        ...prev,
        conversations: [newVoiceConv, ...prev.conversations],
      };
    });

    return targetId;
  };

  const handoffVoiceToNgobrol: AppContextValue['handoffVoiceToNgobrol'] = (
    conversationId,
    turns = []
  ) => {
    void triggerHapticLight(reducedMotion);
    if (conversationId && persisted.conversations.some((c) => c.id === conversationId)) {
      setPersisted((prev) => ({
        ...prev,
        activeConversationId: conversationId,
      }));
      setRoute('ngobrol');
      return;
    }

    const newId = `conv-voice-${Date.now()}`;
    const mappedMsgs: ChatMessage[] = turns.map((turn, idx) => ({
      id: `msg-vh-${Date.now()}-${idx}`,
      role: turn.role,
      content: turn.text,
      createdAt: turn.createdAt,
    }));
    const firstUser = turns.find((t) => t.role === 'user')?.text ?? 'Lanjutan NawakVoice';
    const lastTurn = turns[turns.length - 1]?.text ?? 'Percakapan dilanjutkan dari NawakVoice.';
    const newConv: Conversation = {
      id: newId,
      title: firstUser.slice(0, 42),
      updatedAt: 'Baru saja',
      previewText: lastTurn,
      originSurface: 'Voice',
      messages: mappedMsgs,
    };
    setPersisted((prev) => ({
      ...prev,
      conversations: [newConv, ...prev.conversations],
      activeConversationId: newId,
    }));
    setRoute('ngobrol');
  };

  const handoffVoiceToStudio: AppContextValue['handoffVoiceToStudio'] = (
    turns,
    fallbackTopic
  ) => {
    void triggerHapticLight(reducedMotion);
    const summaryText =
      turns
        .map((t) => `${t.role === 'user' ? 'User' : 'NawakVoice'}: ${t.text}`)
        .join('\n') ||
      fallbackTopic ||
      'Workspace dari transkrip NawakVoice';
    const topicTitle =
      turns.find((t) => t.role === 'user')?.text.slice(0, 34) ||
      fallbackTopic?.slice(0, 34) ||
      'Voice Studio Brief';
    const inferredType: StudioProjectType = /android|apk|kotlin/i.test(summaryText)
      ? 'android'
      : /game|platformer/i.test(summaryText)
        ? 'game'
        : 'web';

    return createStudioProject({
      name: topicTitle,
      type: inferredType,
      goal: summaryText.slice(0, 480),
      template:
        inferredType === 'android'
          ? 'Material 3 Expressive Starter'
          : 'Responsive App Starter',
      planSteps: [
        'Tinjau ringkasan transkrip NawakVoice',
        'Rancang struktur komponen & alur utama',
        'Bangun kode awal dan uji pratinjau',
      ],
      originSurface: 'Voice',
    });
  };

  const dispatchAgentTask = (task: SharedTask, reopen: boolean) => {
    reportAgentTaskEvent(task.id, {
      status: 'Queued',
      stage: 'Orchestrator',
      action: reopen
        ? 'Pengguna menjalankan ulang tugas; NawakAgent mengantrekan eksekusi baru.'
        : 'Persetujuan diterima; NawakAgent mulai menjalankan tugas.',
      requiresApproval: false,
      reopen,
      approved: true,
    });
    if (task.projectId) {
      setPersisted((prev) => ({ ...prev, activeProjectId: task.projectId! }));
      setStudioViewMode('workspace');
      setRoute('studio');
      setStudioAgentRunRequest({
        projectId: task.projectId,
        prompt: task.prompt,
        taskId: task.id,
        nonce: Date.now(),
      });
      return true;
    }
    if (task.conversationId) {
      const payload = task.retryPayload;
      const conv = persistedRef.current.conversations.find((c) => c.id === task.conversationId);
      const originMsg = [...(conv?.messages ?? [])].reverse().find((m) => m.role === 'user' && m.content === task.prompt);
      runProgressiveReply({
        conversationId: task.conversationId,
        prompt: task.prompt,
        attachments: payload?.attachments ?? originMsg?.attachments ?? [],
        toolMode: task.toolMode ?? originMsg?.toolMode ?? null,
        simulateError: false,
        historyOverride: payload?.history ?? (conv && originMsg
          ? conv.messages.slice(0, conv.messages.findIndex((m) => m.id === originMsg.id)).filter((m) => !m.isError).slice(-12).map((m) => ({ role: m.role, content: m.content }))
          : []),
        agentTaskId: task.id,
        activeSkillId: payload?.activeSkillId ?? originMsg?.activeSkillId ?? null,
        aspectRatio: (payload?.aspectRatio ?? originMsg?.mediaAspectRatio) as '16:9' | '4:3' | '1:1' | '3:4' | '9:16' | undefined,
        outputFormat: (payload?.outputFormat ?? originMsg?.mediaOutputFormat) as 'image' | 'webp_anim' | 'mp4' | 'webp_clip' | undefined,
      });
      return true;
    }
    return false;
  };

  const approveTask = (taskId: string) => {
    const task = persistedRef.current.tasks.find((t) => t.id === taskId);
    if (!task || task.status !== 'Waiting for approval') return;
    if (!dispatchAgentTask(task, false)) {
      showToast('Tugas ini tidak punya permukaan tujuan untuk dilanjutkan.');
      return;
    }
    showToast('Disetujui — NawakAgent menjalankan tugasnya sekarang.');
  };

  const cancelTask = (taskId: string) => {
    const task = persistedRef.current.tasks.find((t) => t.id === taskId);
    if (!task || !isActiveTaskStatus(task.status)) return;
    const controller = taskAbortRef.current[taskId];
    if (controller) {
      // Abort nyata: handler generasi menandai tugas Cancelled.
      controller.abort();
      showToast('Membatalkan generasi NawakAgent…');
      return;
    }
    if (task.status === 'Running' || task.status === 'Planning') {
      // Sesi eksekusi sudah tidak hidup (mis. setelah restart): batalkan
      // secara terminal agar status tidak Running selamanya.
      reportAgentTaskEvent(taskId, {
        status: 'Cancelled',
        stage: 'Orchestrator',
        action: 'Tugas dibatalkan pengguna; sesi eksekusi lama sudah tidak aktif.',
        requiresApproval: false,
      });
      showToast('Tugas dibatalkan.');
      return;
    }
    reportAgentTaskEvent(taskId, {
      status: 'Cancelled',
      stage: 'Orchestrator',
      action: 'Tugas dibatalkan pengguna sebelum eksekusi berjalan.',
      requiresApproval: false,
    });
    showToast('Tugas dibatalkan.');
  };

  const retryTask = (taskId: string) => {
    const task = persistedRef.current.tasks.find((t) => t.id === taskId);
    if (!task || (task.status !== 'Failed' && task.status !== 'Cancelled')) return;
    if (!dispatchAgentTask(task, true)) {
      showToast('Tugas ini tidak punya permukaan tujuan untuk dijalankan ulang.');
      return;
    }
    showToast('NawakAgent menjalankan ulang tugasnya.');
  };

  const addLibraryItem = (item: Omit<LibraryItem, 'id' | 'createdAt'>) => {
    setPersisted((prev) => ({
      ...prev,
      library: upsertLibraryItems(prev.library, [item]),
    }));
  };

  const deleteLibraryItem = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      library: prev.library.filter((i) => i.id !== id),
    }));
    showToast('Item dihapus dari Library lokal.');
  };

  const toggleNawakClone = (enabled?: boolean) => {
    void triggerHapticLight(reducedMotion);
    setPersisted((prev) => {
      const nextVal = enabled !== undefined ? enabled : !prev.settings.nawakCloneEnabled;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          nawakCloneEnabled: nextVal,
        },
      };
    });
  };

  const triggerNawakClonePipeline = (
    _prompt: string,
    _originSurface: 'Studio' | 'Ngobrol' | 'Voice' = 'Studio'
  ): string => {
    // Timer simulasi 11 tahap dihapus: Nawak Clone berjalan sebagai tugas
    // Studio nyata (generate + timeline), bukan progres karangan.
    updateSettings({ nawakCloneEnabled: true });
    return '';
  };

  const setPersonalSkillsEnabled = async (enabled: boolean): Promise<boolean> => {
    if (!hasBffAuthSession()) {
      showToast('NawakSkill pribadi hanya untuk akun terdaftar, bukan tamu.');
      return false;
    }
    try {
      await bffClient.setPersonalSkillConsent(enabled);
      setPersonalSkillsEnabledState(enabled);
      if (enabled) {
        // Legacy skill lokal baru diunggah setelah opt-in eksplisit ini.
        const legacy = (persistedRef.current.customSkills ?? []).filter((sk) => !sk.personal);
        for (const sk of legacy) {
          if (!sk.handle || !sk.promptInstruction) continue;
          if (validatePersonalSkillInput({ handle: sk.handle, name: sk.name, description: sk.shortDescription, instruction: sk.promptInstruction })) continue;
          try {
            await bffClient.createPersonalSkill({
              handle: sk.handle, name: sk.name, description: sk.shortDescription,
              category: sk.category, instruction: sk.promptInstruction, enabled: true,
            });
          } catch { /* duplikat/sensitif dilewati, server yang memutuskan */ }
        }
        await refreshPersonalSkills();
      }
      showToast(enabled ? 'NawakSkill pribadi aktif.' : 'NawakSkill pribadi nonaktif. Skill tetap tersimpan dan bisa dihapus.');
      return true;
    } catch {
      showToast('Gagal mengubah opt-in NawakSkill pribadi. Coba lagi saat server bangun.');
      return false;
    }
  };

  const addCustomSkill = async (payload: {
    name: string; handle: string; category: SkillItem['category'];
    shortDescription: string; promptInstruction: string;
  }): Promise<SkillItem | null> => {
    if (!hasBffAuthSession()) { showToast('NawakSkill pribadi hanya untuk akun terdaftar, bukan tamu.'); return null; }
    if (!personalSkillsEnabled) { showToast('Aktifkan NawakSkill pribadi dulu (opt-in).'); return null; }
    const invalid = validatePersonalSkillInput({
      handle: payload.handle, name: payload.name,
      description: payload.shortDescription, instruction: payload.promptInstruction,
    });
    if (invalid) { showToast(invalid); return null; }
    try {
      const out = await bffClient.createPersonalSkill({
        handle: payload.handle, name: payload.name, description: payload.shortDescription,
        category: payload.category, instruction: payload.promptInstruction, enabled: true,
      });
      const skill = personalSkillToSkillItem(out.skill);
      setPersisted((prev) => ({ ...prev, customSkills: [skill, ...(prev.customSkills ?? []).filter((sk) => sk.id !== skill.id)] }));
      showToast(`Skill "${skill.name}" (@${skill.handle}) tersimpan.`);
      return skill;
    } catch (err) {
      showToast(err instanceof Error && err.message ? err.message : 'Gagal menyimpan skill pribadi.');
      return null;
    }
  };

  const updateCustomSkill: AppContextValue['updateCustomSkill'] = async (id, payload) => {
    const invalid = validatePersonalSkillInput({
      handle: payload.handle, name: payload.name,
      description: payload.shortDescription, instruction: payload.promptInstruction,
    });
    if (invalid) { showToast(invalid); return false; }
    try {
      const out = await bffClient.updatePersonalSkill(id, {
        handle: payload.handle, name: payload.name, description: payload.shortDescription,
        category: payload.category, instruction: payload.promptInstruction,
        enabled: payload.enabled !== false,
      });
      const skill = personalSkillToSkillItem(out.skill);
      setPersisted((prev) => ({ ...prev, customSkills: (prev.customSkills ?? []).map((sk) => sk.id === id ? skill : sk) }));
      showToast(`Skill "${skill.name}" diperbarui.`);
      return true;
    } catch (err) {
      showToast(err instanceof Error && err.message ? err.message : 'Gagal memperbarui skill pribadi.');
      return false;
    }
  };

  const deleteCustomSkill = async (id: string): Promise<boolean> => {
    try {
      await bffClient.deletePersonalSkill(id);
      setPersisted((prev) => ({ ...prev, customSkills: (prev.customSkills ?? []).filter((sk) => sk.id !== id) }));
      showToast('Skill pribadi dihapus.');
      return true;
    } catch {
      showToast('Gagal menghapus skill pribadi.');
      return false;
    }
  };

  const useSkill = (skill: SkillItem) => {
    bumpHabitSignal(skill.samplePrompt);
    // Metadata registry skill bawaan dipakai dispatch pesan berikutnya;
    // skill kustom diselesaikan dari customSkills + instruksinya dikirim.
    setActiveSkillId(skill.targetSurface === 'ngobrol' ? skill.id : null);
    if (skill.id === 'skill-nawak-clone') {
      updateSettings({ nawakCloneEnabled: true });
      createStudioProject({
        name: 'Nawak Clone · 11 Aspek Panduan',
        type: 'web',
        goal: `Gunakan skill Nawak Clone (11 aspek panduan) untuk: ${skill.samplePrompt}`,
        template: 'Modern Storefront Web',
        planSteps: NAWAK_CLONE_SUBSKILLS.map((sub, idx) => `${String(idx + 1).padStart(2, '0')} ${sub.name} — ${sub.summary}`),
        originSurface: 'Studio',
      });
      return;
    }
    if (skill.targetSurface === 'studio') {
      setDraftComposerText(skill.samplePrompt);
      setRoute('studio');
    } else if (skill.targetSurface === 'voice') {
      setDraftComposerText(skill.samplePrompt);
      setRoute('voice');
    } else {
      createNewChat(skill.samplePrompt);
    }
    showToast(`Skill "${skill.name}" siap dipakai di composer.`);
  };

  const updateSettings = (patch: Partial<SettingsState>) => {
    if (patch.voiceActivationMode) {
      try {
        const vadVal =
          patch.voiceActivationMode === 'isolation'
            ? 0.62
            : patch.voiceActivationMode === 'push_to_talk'
              ? 0.45
              : 0.35;
        localStorage.setItem('nawakai_voice_vad_threshold_v1', String(vadVal));
      } catch {
        // Ignore storage error
      }
    }
    setPersisted((prev) => {
      const nextSettings: SettingsState = { ...prev.settings, ...patch };
      if (patch.voicePersona && !patch.preferredVoice) {
        nextSettings.preferredVoice = preferredVoiceFromPersona(patch.voicePersona);
      } else if (patch.preferredVoice && !patch.voicePersona) {
        nextSettings.voicePersona = resolveVoicePersonaFromPreferred(patch.preferredVoice);
      }
      let nextTheme = prev.onboarding.appColorTheme;
      if (patch.dynamicColorPreview === true) {
        nextTheme = 'material_you';
      } else if (patch.dynamicColorPreview === false && prev.onboarding.appColorTheme === 'material_you') {
        nextTheme = 'sky';
      }
      return {
        ...prev,
        onboarding: { ...prev.onboarding, appColorTheme: nextTheme },
        settings: nextSettings,
      };
    });
  };

  const submitFeedback = (message: string) => {
    const clean = message.trim();
    if (!clean) return;
    setPersisted((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        feedbackDrafts: [
          { id: `fb-${Date.now()}`, message: clean, createdAt: 'Baru saja' },
          ...(prev.settings.feedbackDrafts ?? []),
        ],
      },
    }));
    showToast('Terima kasih! Masukan Anda berhasil dikirim.');
  };

  const submitBugReport = (category: string, message: string) => {
    const clean = message.trim();
    if (!clean) return;
    setPersisted((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        bugReports: [
          {
            id: `bug-${Date.now()}`,
            category: category || 'UI / Tampilan',
            message: clean,
            version: `v${APP_CURRENT_VERSION}`,
            createdAt: 'Baru saja',
          },
          ...(prev.settings.bugReports ?? []),
        ],
      },
    }));
    showToast('Laporan bug tersimpan & siap ditindaklanjuti.');
  };

  const exportAppData = () => JSON.stringify(persisted, null, 2);

  const clearAllAppData = () => {
    localStorage.removeItem(STORAGE_KEY);
    clearHabitProfile();
    setHabitVersion((v) => v + 1);
    setPersisted({
      ...DEFAULT_PERSISTED_STATE,
      onboarding: { ...DEFAULT_PERSISTED_STATE.onboarding, completed: true, currentStep: 5 },
    });
    showToast('Data ruang kerja berhasil direset ke kondisi awal.');
  };

  const activeLanguage = resolveLanguage(persisted.onboarding.language);

  const executeMcpTool = async (
    toolId: string,
    args?: Record<string, unknown>
  ): Promise<string> => {
    const tool = MCP_TOOLS_CATALOG.find((t) => t.id === toolId);
    if (!tool) return 'Alat aksi tidak ditemukan.';
    if (tool.id === 'mcp-25-workmanager-sync') {
      await refreshOmniRouteBackgroundSync('workmanager');
    } else if (tool.id === 'mcp-24-ota-check') {
      await checkForAppUpdates(true);
    } else if (tool.id === 'mcp-14-monet-sync') {
      const monet = await fetchNativeDynamicColors();
      if (monet?.available && monet.seedHex) {
        setNativeDynamicSeedHex(monet.seedHex);
      }
    } else if (tool.id === 'mcp-19-bluetooth-route') {
      await refreshAudioDevices();
    }
    const res = await invokeNativeAppFunction(tool.androidAppFunction, args);
    showToast(`${tool.name}: ${res.result}`);
    return res.result;
  };

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        goBack,
        drawerOpen,
        setDrawerOpen,
        accountSheetOpen,
        setAccountSheetOpen,
        settingsSection,
        setSettingsSection,
        settingsDetailOpen,
        setSettingsDetailOpen,
        studioViewMode,
        setStudioViewMode,
        splashDone,
        dismissSplash: () => { resetEntryHistory(); setSplashDone(true); },
        isAuthResolved,
        isAuthenticated,
        emailVerified,
        isReplayOnboarding,
        onboardingCompleted,
        entryUserId,
        entryAuthClient,
        firebaseConfigured,
        activeUserProfile,
        savedAccounts,
        addAccountFlowOpen,
        addAccountAuthClient,
        openAddAccountFlow,
        closeAddAccountFlow,
        completeAddAccount,
        switchAccount,
        removeAccountFromDevice,
        updateActiveProfile,
        uploadActiveAvatar,
        removeActiveAvatar,
        claimActiveUsername,
        resendActiveEmailVerification,
        changeActivePassword,
        refreshActiveClaims,
        setEntryAuth,
        onboarding: persisted.onboarding,
        updateOnboarding,
        toggleFocusArea,
        completeOnboarding,
        replayOnboarding,
        logoutLocalSession,
        activeLanguage,
        activeThemeResolved,
        activeColorTheme,
        activeTokens,
        activeIconStyle,
        reducedMotion,
        setThemeMode,
        setLanguage,
        setAppColorTheme,
        setSurfaceStyle,
        setAppIconStyle,
        conversations: persisted.conversations,
        activeConversationId: persisted.activeConversationId,
        setActiveConversationId,
        createNewChat,
        togglePinConversation,
        renameConversation,
        archiveConversation,
        deleteConversation,
        deleteConversations,
        sendMessageToConversation,
        updateChatMessageImage,
        retryLastMessage,
        regenerateAssistantMessage,
        editUserMessageAndResend,
        setMessageFeedback,
        toggleChecklistItemInMessage,
        habitVersion,
        bumpHabitSignal,
        draftComposerText,
        setDraftComposerText,
        draftAttachments,
        setDraftAttachments,
        activeToolMode,
        setActiveToolMode,
        activeSkillId,
        setActiveSkillId,
        generatingByConvId,
        generatingToolMode: persisted.activeConversationId
          ? (generatingToolModeByConvId[persisted.activeConversationId] ?? null)
          : null,
        isGeneratingReply: Boolean(
          persisted.activeConversationId && generatingByConvId[persisted.activeConversationId]
        ),
        liveThinkingSteps: persisted.activeConversationId
          ? (thinkingStepsByConvId[persisted.activeConversationId] ?? [])
          : [],
        activeThinkingStepIndex: persisted.activeConversationId
          ? (activeStepIdxByConvId[persisted.activeConversationId] ?? 0)
          : 0,
        cancelReplyGeneration,
        updateInfo,
        isCheckingUpdate,
        isDownloadingUpdate,
        otaProgress,
        updateStatusLabel,
        updateBannerDismissed,
        dismissUpdateBanner: () => setUpdateBannerDismissed(true),
        checkForAppUpdates,
        installAppUpdate,
        projects: persisted.projects,
        activeProjectId: persisted.activeProjectId,
        setActiveProjectId,
        createStudioProject,
        updateProjectFile,
        addProjectFile,
        replaceProjectFiles,
        updateProjectGoal,
        renameStudioProject,
        togglePinStudioProject,
        archiveStudioProject,
        deleteStudioProject,
        deleteStudioProjects,
        runStudioBuildCheck: runStudioBuildCheckAction,
        tasks: visibleTasksForOwner(persisted.tasks, entryUserId),
        activeTaskId:
          persisted.activeTaskId &&
          visibleTasksForOwner(persisted.tasks, entryUserId).some(
            (t) => t.id === persisted.activeTaskId
          )
            ? persisted.activeTaskId
            : (visibleTasksForOwner(persisted.tasks, entryUserId)[0]?.id ?? null),
        setActiveTaskId,
        createRoutedTask,
        saveVoiceExchangeToHistory,
        handoffVoiceToNgobrol,
        handoffVoiceToStudio,
        approveTask,
        cancelTask,
        retryTask,
        startAgentTask,
        reportAgentTaskEvent,
        registerAgentTaskAbort,
        studioAgentRunRequest,
        clearStudioAgentRunRequest,
        library: persisted.library,
        addLibraryItem,
        deleteLibraryItem,
        skills: [...(persisted.customSkills ?? []), ...SKILLS_CATALOG],
        personalSkillsEnabled,
        personalSkillsEligible,
        refreshPersonalSkills,
        setPersonalSkillsEnabled,
        addCustomSkill,
        updateCustomSkill,
        deleteCustomSkill,
        useSkill,
        toggleNawakClone,
        triggerNawakClonePipeline,
        settings: persisted.settings,
        updateSettings,
        submitFeedback,
        submitBugReport,
        exportAppData,
        clearAllAppData,
        previewArtifact,
        setPreviewArtifact,
        toastMessage,
        coldStartMessage,
        showToast,
        omniRouteState,
        mcpTools: MCP_TOOLS_CATALOG,
        refreshOmniRouteBackgroundSync,
        executeMcpTool,
        nativeDynamicSeedHex,
        audioDevices,
        selectedAudioDeviceId,
        refreshAudioDevices,
        selectAudioDevice,
        imagesHubDraft,
        updateImagesHubDraft,
        videosHubDraft,
        updateVideosHubDraft,
        registerBackInterceptor,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
