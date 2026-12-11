import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_CONVERSATIONS,
  INITIAL_LIBRARY,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  SKILLS_CATALOG,
  resolveIconStyle,
} from '../data/demoData';
import { routeIntent } from '../services/intentRouter';
import { clearHabitProfile, recordHabitSignal } from '../services/recommendationEngine';
import { resolvePaletteTheme, tokensToCssVariables } from '../theme/tokens';
import type {
  AppColorTheme,
  AppColorThemeId,
  AppIconStyle,
  ArtifactSummary,
  AttachmentItem,
  ChatMessage,
  Conversation,
  FocusArea,
  LanguageCode,
  LibraryItem,
  OnboardingState,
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
} from '../types/nawakai';
import { resolveLanguage } from '../utils/i18n';

const STORAGE_KEY = 'nawakai_vnext_phase1_v4';
const LEGACY_STORAGE_KEYS = ['nawakai_vnext_phase1_v3', 'nawakai_vnext_phase1_v2'];

interface PersistedState {
  onboarding: OnboardingState;
  conversations: Conversation[];
  activeConversationId: string | null;
  projects: StudioProject[];
  activeProjectId: string | null;
  tasks: SharedTask[];
  activeTaskId: string | null;
  library: LibraryItem[];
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
  tasks: INITIAL_TASKS,
  activeTaskId: INITIAL_TASKS[0].id,
  library: INITIAL_LIBRARY,
  settings: {
    preferredVoice: 'Nawak Warm',
    speechRate: 1.0,
    voiceAlwaysOn: false,
    notificationsEnabled: true,
    taskAlertsEnabled: true,
    saveLocalHistory: true,
    dynamicColorPreview: true,
    dynamicSeedHex: '#2563EB',
    micPermissionSimulated: false,
    filesPermissionSimulated: true,
    reducedMotionOverride: false,
    feedbackDrafts: [],
  },
};

function loadInitialState(): PersistedState {
  try {
    const v4Raw = localStorage.getItem(STORAGE_KEY);
    const legacyRaw = !v4Raw
      ? LEGACY_STORAGE_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ?? null
      : null;
    const raw = v4Raw || legacyRaw;
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const isLegacyMigration = !v4Raw && Boolean(legacyRaw);
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const rawOnboarding = parsed.onboarding ?? ({} as Partial<OnboardingState>);
    const mergedSettings: SettingsState = {
      ...DEFAULT_PERSISTED_STATE.settings,
      ...(parsed.settings ?? {}),
    };
    const effectiveThemeId: AppColorThemeId = isLegacyMigration
      ? 'material_you'
      : rawOnboarding.appColorTheme === 'material_you' ||
          (!rawOnboarding.appColorTheme && mergedSettings.dynamicColorPreview)
        ? 'material_you'
        : rawOnboarding.appColorTheme ?? 'material_you';
    const effectiveThemeMode: ThemeMode = isLegacyMigration
      ? 'system'
      : rawOnboarding.themeMode ?? 'system';
    const resolvedTheme = resolvePaletteTheme(effectiveThemeId, mergedSettings.dynamicSeedHex);
    const resolvedIcon = resolveIconStyle(rawOnboarding.appIconStyle);
    const saveHistory = mergedSettings.saveLocalHistory !== false;

    let loadedConversations =
      saveHistory && Array.isArray(parsed.conversations)
        ? parsed.conversations
        : DEFAULT_PERSISTED_STATE.conversations;

    if (isLegacyMigration && saveHistory && Array.isArray(parsed.conversations)) {
      const existingIds = new Set(loadedConversations.map((c) => c.id));
      const missingSeeds = INITIAL_CONVERSATIONS.filter((c) => !existingIds.has(c.id));
      loadedConversations = [...loadedConversations, ...missingSeeds];
    }

    return {
      ...DEFAULT_PERSISTED_STATE,
      ...parsed,
      conversations: loadedConversations,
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
  settingsSection: SettingsSection;
  setSettingsSection: (section: SettingsSection) => void;
  settingsDetailOpen: boolean;
  setSettingsDetailOpen: (open: boolean) => void;
  studioViewMode: 'list' | 'workspace';
  setStudioViewMode: (mode: 'list' | 'workspace') => void;
  splashDone: boolean;
  dismissSplash: () => void;

  onboarding: OnboardingState;
  updateOnboarding: (patch: Partial<OnboardingState>) => void;
  toggleFocusArea: (area: FocusArea) => void;
  completeOnboarding: () => void;
  replayOnboarding: () => void;

  activeLanguage: 'id' | 'en';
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
  deleteConversation: (id: string) => void;
  sendMessageToConversation: (
    conversationId: string,
    text: string,
    attachments?: AttachmentItem[],
    simulateError?: boolean
  ) => void;
  retryLastMessage: (conversationId: string) => void;
  regenerateAssistantMessage: (conversationId: string, messageId: string) => void;
  setMessageFeedback: (conversationId: string, messageId: string, feedback: 'like' | 'dislike' | null) => void;

  habitVersion: number;
  bumpHabitSignal: (prompt: string, candidateId?: string) => void;

  draftComposerText: string;
  setDraftComposerText: (text: string) => void;
  isGeneratingReply: boolean;
  cancelReplyGeneration: () => void;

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
  }) => string;
  updateProjectFile: (projectId: string, filePath: string, content: string) => void;
  addProjectFile: (projectId: string, filePath: string, language: string, content: string) => void;
  updateProjectGoal: (projectId: string, goal: string) => void;
  runSimulatedBuild: (projectId: string) => void;

  tasks: SharedTask[];
  activeTaskId: string | null;
  setActiveTaskId: (id: string | null) => void;
  createRoutedTask: (payload: {
    prompt: string;
    originSurface: 'Voice' | 'Ngobrol' | 'Studio';
    routing: RoutingResult;
    attachments?: AttachmentItem[];
  }) => { taskId: string; conversationId?: string; projectId?: string };
  approveTask: (taskId: string) => void;
  cancelTask: (taskId: string) => void;
  retryTask: (taskId: string) => void;

  library: LibraryItem[];
  addLibraryItem: (item: Omit<LibraryItem, 'id' | 'createdAt'>) => void;
  deleteLibraryItem: (id: string) => void;

  skills: SkillItem[];
  useSkill: (skill: SkillItem) => void;

  settings: SettingsState;
  updateSettings: (patch: Partial<SettingsState>) => void;
  submitFeedback: (message: string) => void;
  exportDemoData: () => string;
  clearAllDemoData: () => void;

  previewArtifact: ArtifactSummary | null;
  setPreviewArtifact: (artifact: ArtifactSummary | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);
  const [route, setRoute] = useState<RouteId>('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('personalization');
  const [settingsDetailOpen, setSettingsDetailOpen] = useState(false);
  const [studioViewMode, setStudioViewMode] = useState<'list' | 'workspace'>('list');
  const [splashDone, setSplashDone] = useState(false);
  const [draftComposerText, setDraftComposerText] = useState('');
  const [isGeneratingReply, setIsGeneratingReply] = useState(false);
  const [habitVersion, setHabitVersion] = useState(0);
  const replyTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const guardPushedRef = useRef<boolean>(false);
  const [previewArtifact, setPreviewArtifact] = useState<ArtifactSummary | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [systemPrefersReducedMotion, setSystemPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setSplashDone(true), 550);
    return () => {
      window.clearTimeout(timer);
      if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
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

  const activeThemeResolved: 'light' | 'dark' =
    persisted.onboarding.themeMode === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : persisted.onboarding.themeMode;

  const effectiveThemeId: AppColorThemeId = persisted.settings.dynamicColorPreview
    ? 'material_you'
    : persisted.onboarding.appColorTheme;

  const activeColorTheme = useMemo(
    () => resolvePaletteTheme(effectiveThemeId, persisted.settings.dynamicSeedHex),
    [effectiveThemeId, persisted.settings.dynamicSeedHex]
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
    const root = document.documentElement;
    if (activeThemeResolved === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const vars = tokensToCssVariables(activeTokens);
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
    root.dataset.surface = persisted.onboarding.surfaceStyle;
    root.dataset.reducedMotion = String(reducedMotion);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', activeTokens.background);
    }
  }, [activeThemeResolved, activeTokens, persisted.onboarding.surfaceStyle, reducedMotion]);

  useEffect(() => {
    try {
      const toStore: PersistedState = persisted.settings.saveLocalHistory
        ? persisted
        : {
            ...persisted,
            conversations: DEFAULT_PERSISTED_STATE.conversations,
            activeConversationId: DEFAULT_PERSISTED_STATE.activeConversationId,
          };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Ignore storage quota errors in preview
    }
  }, [persisted]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMessage(null);
    }, 2800);
  };

  const navigate = (nextRoute: RouteId) => {
    if (nextRoute === 'settings') {
      setSettingsDetailOpen(false);
    }
    if (nextRoute === 'studio') {
      setStudioViewMode('list');
    }
    setRoute(nextRoute);
    setDrawerOpen(false);
  };

  const goBack = (): boolean => {
    if (previewArtifact) {
      setPreviewArtifact(null);
      return true;
    }
    if (drawerOpen) {
      setDrawerOpen(false);
      return true;
    }
    if (!persisted.onboarding.completed) {
      if (persisted.onboarding.currentStep > 0) {
        updateOnboarding({ currentStep: persisted.onboarding.currentStep - 1 });
        return true;
      }
      return false;
    }
    if (route === 'settings' && settingsDetailOpen) {
      setSettingsDetailOpen(false);
      return true;
    }
    if (route === 'studio' && studioViewMode === 'workspace') {
      setStudioViewMode('list');
      return true;
    }
    if (route !== 'home') {
      setRoute('home');
      return true;
    }
    return false;
  };

  const isAtRoot =
    !previewArtifact &&
    !drawerOpen &&
    (persisted.onboarding.completed
      ? route === 'home' && !settingsDetailOpen && studioViewMode === 'list'
      : persisted.onboarding.currentStep === 0);

  const navSnapshotRef = useRef({
    isAtRoot,
    previewArtifact,
    drawerOpen,
    onboardingCompleted: persisted.onboarding.completed,
    onboardingStep: persisted.onboarding.currentStep,
    route,
    settingsDetailOpen,
    studioViewMode,
  });

  navSnapshotRef.current = {
    isAtRoot,
    previewArtifact,
    drawerOpen,
    onboardingCompleted: persisted.onboarding.completed,
    onboardingStep: persisted.onboarding.currentStep,
    route,
    settingsDetailOpen,
    studioViewMode,
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isAtRoot && !guardPushedRef.current) {
      window.history.pushState({ nawakGuard: true }, '');
      guardPushedRef.current = true;
    }
  }, [isAtRoot]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const snap = navSnapshotRef.current;
      if (snap.isAtRoot) {
        guardPushedRef.current = false;
        return;
      }

      let willStillHaveBack = false;
      if (snap.previewArtifact) {
        setPreviewArtifact(null);
        willStillHaveBack =
          snap.drawerOpen ||
          !snap.onboardingCompleted
            ? snap.onboardingStep > 0
            : snap.route !== 'home' || snap.settingsDetailOpen || snap.studioViewMode === 'workspace';
      } else if (snap.drawerOpen) {
        setDrawerOpen(false);
        willStillHaveBack = !snap.onboardingCompleted
          ? snap.onboardingStep > 0
          : snap.route !== 'home' || snap.settingsDetailOpen || snap.studioViewMode === 'workspace';
      } else if (!snap.onboardingCompleted) {
        if (snap.onboardingStep > 0) {
          const nextStep = snap.onboardingStep - 1;
          updateOnboarding({ currentStep: nextStep });
          willStillHaveBack = nextStep > 0;
        }
      } else if (snap.route === 'settings' && snap.settingsDetailOpen) {
        setSettingsDetailOpen(false);
        willStillHaveBack = true;
      } else if (snap.route === 'studio' && snap.studioViewMode === 'workspace') {
        setStudioViewMode('list');
        willStillHaveBack = true;
      } else if (snap.route !== 'home') {
        setRoute('home');
        willStillHaveBack = false;
      }

      if (willStillHaveBack) {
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
    setPersisted((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, completed: true, currentStep: 5 },
    }));
    setRoute('home');
  };

  const replayOnboarding = () => {
    setPersisted((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, completed: false, currentStep: 0 },
    }));
    setDrawerOpen(false);
  };

  const setThemeMode = (themeMode: ThemeMode) => updateOnboarding({ themeMode });
  const setLanguage = (language: LanguageCode) => updateOnboarding({ language });
  const setAppColorTheme = (appColorTheme: AppColorThemeId) => {
    setPersisted((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, appColorTheme },
      settings: {
        ...prev.settings,
        dynamicColorPreview: appColorTheme === 'material_you',
      },
    }));
  };
  const setSurfaceStyle = (surfaceStyle: SurfaceStyle) => updateOnboarding({ surfaceStyle });
  const setAppIconStyle = (appIconStyle: string) => updateOnboarding({ appIconStyle });

  const bumpHabitSignal = (prompt: string, candidateId?: string) => {
    recordHabitSignal({ prompt, candidateId });
    setHabitVersion((v) => v + 1);
  };

  const setActiveConversationId = (id: string | null) => {
    setPersisted((prev) => ({ ...prev, activeConversationId: id }));
  };

  const createNewChat = (prefillPrompt?: string) => {
    const newId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: newId,
      title: prefillPrompt ? prefillPrompt.slice(0, 38) : 'Obrolan Baru',
      updatedAt: 'Baru saja',
      previewText: prefillPrompt || 'Percakapan kosong baru (Demo lokal)',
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
    return newId;
  };

  const togglePinConversation = (id: string) => {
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

  const deleteConversation = (id: string) => {
    setPersisted((prev) => {
      const remaining = prev.conversations.filter((c) => c.id !== id);
      return {
        ...prev,
        conversations: remaining,
        activeConversationId:
          prev.activeConversationId === id ? remaining[0]?.id ?? null : prev.activeConversationId,
      };
    });
    showToast('Obrolan demo dihapus dari penyimpanan lokal.');
  };

  const buildDemoAssistantReply = (prompt: string, attachments?: AttachmentItem[]): ChatMessage => {
    const routing = routeIntent({ text: prompt, originSurface: 'Ngobrol', attachments });
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const lower = prompt.toLowerCase();

    const attachmentNote =
      attachments && attachments.length > 0
        ? `\n\nLampiran yang terbaca (simulasi): ${attachments.map((a) => `\`${a.name}\``).join(', ')}.`
        : '';

    let content = `Berikut contoh respons lokal untuk: "${prompt}".${attachmentNote}\n\n• Langkah 1: Memahami tujuan dan konteks singkat Anda.\n• Langkah 2: Menyusun struktur jawaban yang ringkas dan siap ditindaklanjuti.\n• Langkah 3: Anda bisa menyalin hasil ini, meminta regenerasi, atau melanjutkan ke NawakStudio jika butuh workspace multi-file.`;

    let artifact: ArtifactSummary | undefined;
    let codeBlock: { language: string; code: string } | undefined;
    let imagePreviewLabel: string | undefined;

    if (lower.includes('caption') || lower.includes('instagram')) {
      content = `Berikut 3 variasi caption siap pakai untuk permintaan Anda:${attachmentNote}\n\n1. Ringkas & Hangat\n"Mulai hari dengan langkah kecil yang konsisten. Cerita baru selalu berawal dari kebiasaan sederhana."\n\n2. Informatif\n"Dirancang untuk alur kerja yang lebih tenang—satu tempat untuk ide, catatan, dan eksekusi."\n\n3. Ajakan Interaksi\n"Bagian mana yang paling sering Anda kerjakan lebih dulu pagi ini? Tulis di kolom komentar."`;
      artifact = {
        id: `art-${Date.now()}`,
        title: 'Draf-Caption-Sosmed.md',
        kind: 'document',
        summary: '3 variasi copywriting + saran call-to-action.',
        previewContent: content,
      };
    } else if (lower.includes('pdf') || lower.includes('ringkas')) {
      content = `Ringkasan terstruktur (Contoh Preview Lokal):${attachmentNote}\n\n- Inti Bahasan: Penyelarasan alur kerja percakapan dan workspace project dalam satu konteks tugas.\n- Keputusan Utama: Gunakan konfirmasi eksplisit sebelum aksi berisiko tinggi.\n- Tindak Lanjut: Tinjau draf artifact di bawah atau simpan ke Library lokal.`;
      artifact = {
        id: `art-${Date.now()}`,
        title: 'Ringkasan-Dokumen-Preview.md',
        kind: 'document',
        summary: 'Poin keputusan utama & daftar tindak lanjut.',
        previewContent: content,
      };
    } else if (lower.includes('poster') || lower.includes('gambar') || lower.includes('image')) {
      content = `Konsep visual & tata letak poster telah disiapkan (Pratinjau konsep lokal):${attachmentNote}\n\n- Komposisi: Headline kontras tinggi di sepertiga atas, ilustrasi fokus tengah, CTA jelas di bagian bawah.\n- Palet: Latar netral bersih dengan aksen ${activeColorTheme.name}.`;
      imagePreviewLabel = 'Pratinjau Konsep Poster (Placeholder UI Lokal — bukan generator gambar live)';
    } else if (routing.destination === 'STUDIO') {
      content = `Permintaan ini cocok untuk workspace NawakStudio karena melibatkan struktur kode/project multi-file.${attachmentNote}\n\nAnda dapat melihat potongan rencana awalnya di bawah, atau klik "Lanjutkan di NawakStudio".`;
      codeBlock = {
        language: 'kotlin',
        code: `// Contoh struktur awal (Preview lokal)\ndata class NawakTaskPlan(\n  val title: String,\n  val targetSurface: String = "NawakStudio"\n)`,
      };
    }

    return {
      id: `msg-${Date.now()}-ai`,
      role: 'assistant',
      content,
      createdAt: now,
      artifact,
      codeBlock,
      imagePreviewLabel,
      isPreview: true,
    };
  };

  const sendMessageToConversation = (
    conversationId: string,
    text: string,
    attachments: AttachmentItem[] = [],
    simulateError = false
  ) => {
    const clean = text.trim();
    if (!clean) return;
    bumpHabitSignal(clean);
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: clean,
      createdAt: now,
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              title: c.messages.length === 0 ? clean.slice(0, 40) : c.title,
              updatedAt: 'Baru saja',
              previewText: clean,
              messages: [...c.messages, userMsg],
            }
          : c
      ),
    }));

    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
    }
    setIsGeneratingReply(true);
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      const replyMsg: ChatMessage = simulateError
        ? {
            id: `msg-${Date.now()}-err`,
            role: 'assistant',
            content:
              'Simulasi gagal memuat respons preview. Tekan tombol "Coba lagi" di bawah untuk memulihkan percakapan.',
            createdAt: now,
            isPreview: true,
            isError: true,
          }
        : buildDemoAssistantReply(clean, attachments);

      setPersisted((prev) => {
        const nextLibrary =
          replyMsg.artifact && !simulateError
            ? [
                {
                  id: replyMsg.artifact.id,
                  title: replyMsg.artifact.title,
                  kind: 'document' as const,
                  sourceSurface: 'Ngobrol' as const,
                  createdAt: 'Baru saja',
                  sizeLabel: '1.8 KB',
                  content: replyMsg.artifact.previewContent,
                },
                ...prev.library,
              ]
            : prev.library;

        return {
          ...prev,
          library: nextLibrary,
          conversations: prev.conversations.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: [...c.messages, replyMsg],
                }
              : c
          ),
        };
      });
      setIsGeneratingReply(false);
    }, 520);
  };

  const cancelReplyGeneration = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setIsGeneratingReply(false);
  };

  const retryLastMessage = (conversationId: string) => {
    const conv = persisted.conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const lastUser = [...conv.messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
    }
    setIsGeneratingReply(true);
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      const replyMsg = buildDemoAssistantReply(lastUser.content, lastUser.attachments);
      setPersisted((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                messages: [...c.messages.filter((m) => !m.isError), replyMsg],
              }
            : c
        ),
      }));
      setIsGeneratingReply(false);
    }, 450);
  };

  const regenerateAssistantMessage = (conversationId: string, messageId: string) => {
    setPersisted((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        return {
          ...c,
          messages: c.messages.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  content: `${m.content}\n\n[Versi Alternatif Preview]\nDirapikan dengan struktur poin yang lebih singkat dan langsung ke aksi utama.`,
                }
              : m
          ),
        };
      }),
    }));
    showToast('Contoh respons diperbarui (Preview lokal).');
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
  }) => {
    const projectId = `proj-${Date.now()}`;
    const taskId = `task-${Date.now()}`;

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
              content: `# ${name}\n\n${goal}\n\n> Catatan: File demo lokal Phase 1.`,
            },
          ]
        : type === 'game'
          ? [
              {
                path: 'src/game/Scene.ts',
                language: 'typescript',
                content: `export const gameConfig = {\n  title: "${name}",\n  gravity: 9.8,\n  previewOnly: true\n};`,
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

    const newProject: StudioProject = {
      id: projectId,
      name: name.trim() || 'Project Baru',
      type,
      goal: goal.trim() || 'Workspace demo lokal NawakStudio',
      template,
      status: 'In progress',
      updatedAt: 'Baru saja',
      planSteps,
      files: defaultFiles,
      logs: [
        `[Studio Preview] Project "${name}" dibuat dengan template ${template}.`,
        '[Info] Semua file disimpan di state demo lokal browser.',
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
      status: 'Running',
      createdAt: 'Baru saja',
      requiresApproval: false,
      projectId,
      planSteps: planSteps.map((label, idx) => ({ label, done: idx === 0 })),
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
          action: 'Menyiapkan struktur file demo di NawakStudio.',
          timestamp: 'Baru saja',
          state: 'active',
        },
      ],
    };

    setPersisted((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      activeProjectId: projectId,
      tasks: [newTask, ...prev.tasks],
      activeTaskId: taskId,
    }));
    setStudioViewMode('workspace');
    setRoute('studio');
    return projectId;
  };

  const updateProjectFile = (projectId: string, filePath: string, content: string) => {
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              updatedAt: 'Baru saja',
              files: p.files.map((f) => (f.path === filePath ? { ...f, content } : f)),
            }
          : p
      ),
    }));
  };

  const addProjectFile = (projectId: string, filePath: string, language: string, content: string) => {
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              updatedAt: 'Baru saja',
              files: [...p.files, { path: filePath, language, content }],
              logs: [...p.logs, `[Editor Lokal] Menambahkan file ${filePath}`],
            }
          : p
      ),
    }));
  };

  const updateProjectGoal = (projectId: string, goal: string) => {
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, goal, updatedAt: 'Baru saja' } : p)),
    }));
  };

  const runSimulatedBuild = (projectId: string) => {
    setPersisted((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              buildState: 'building',
              logs: [
                ...p.logs,
                '[Demo Build] Memulai simulasi verifikasi struktur (bukan build APK asli)...',
              ],
            }
          : p
      ),
    }));

    window.setTimeout(() => {
      setPersisted((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                buildState: 'ready',
                status: 'Build ready',
                logs: [
                  ...p.logs,
                  '[Demo Build] Pemeriksaan sintaks & pratinjau lokal selesai. (Demo build — not a real APK)',
                ],
              }
            : p
        ),
      }));
      showToast('Simulasi build selesai (Demo build — bukan APK asli).');
    }, 900);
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
    const taskId = `task-${Date.now()}`;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (routing.destination === 'STUDIO') {
      const projId = `proj-${Date.now()}`;
      const inferredType: StudioProjectType = /android|apk|kotlin/i.test(prompt)
        ? 'android'
        : /game|platformer/i.test(prompt)
          ? 'game'
          : 'web';

      const newProject: StudioProject = {
        id: projId,
        name: prompt.slice(0, 32),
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
            content: `# ${prompt.slice(0, 32)}\n\nAsal tugas: ${originSurface}\nMode: Preview Lokal`,
          },
        ],
        logs: [`[Routing] Diteruskan dari ${originSurface} ke NawakStudio.`],
        buildState: 'idle',
        linkedTaskId: taskId,
      };

      const newTask: SharedTask = {
        id: taskId,
        title: prompt.slice(0, 44),
        prompt,
        originSurface,
        destination: 'STUDIO',
        status: routing.requiresApproval ? 'Waiting for approval' : 'Running',
        createdAt: `Hari ini, ${now}`,
        requiresApproval: routing.requiresApproval,
        approvalReason: routing.approvalReason,
        projectId: projId,
        planSteps: routing.taskPlan.map((label, idx) => ({ label, done: idx === 0 })),
        agentTimeline: [
          {
            id: `ag-${Date.now()}-1`,
            agent: originSurface === 'Voice' ? 'Voice Interface Agent' : 'Orchestrator',
            action: `Menerima permintaan dari ${originSurface}.`,
            timestamp: now,
            state: 'done',
          },
          {
            id: `ag-${Date.now()}-2`,
            agent: 'Intent Analyst',
            action: routing.reason,
            timestamp: now,
            state: 'done',
          },
          {
            id: `ag-${Date.now()}-3`,
            agent: 'Studio Engineer',
            action: routing.requiresApproval
              ? 'Menunggu persetujuan pengguna sebelum melanjutkan.'
              : 'Menyiapkan workspace NawakStudio.',
            timestamp: now,
            state: routing.requiresApproval ? 'waiting' : 'active',
          },
        ],
      };

      setPersisted((prev) => ({
        ...prev,
        projects: [newProject, ...prev.projects],
        activeProjectId: projId,
        tasks: [newTask, ...prev.tasks],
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
    const replyMsg = buildDemoAssistantReply(prompt, attachments);
    const newConv: Conversation = {
      id: convId,
      title: prompt.slice(0, 40),
      updatedAt: 'Baru saja',
      previewText: prompt,
      originSurface: originSurface === 'Voice' ? 'Voice' : 'Ngobrol',
      linkedTaskId: taskId,
      messages: [userMsg, replyMsg],
    };

    const newTask: SharedTask = {
      id: taskId,
      title: prompt.slice(0, 44),
      prompt,
      originSurface,
      destination: 'NGOBROL',
      status: routing.requiresApproval ? 'Waiting for approval' : 'Completed',
      createdAt: `Hari ini, ${now}`,
      requiresApproval: routing.requiresApproval,
      approvalReason: routing.approvalReason,
      conversationId: convId,
      artifactId: replyMsg.artifact?.id,
      planSteps: routing.taskPlan.map((label) => ({ label, done: !routing.requiresApproval })),
      agentTimeline: [
        {
          id: `ag-${Date.now()}-1`,
          agent: originSurface === 'Voice' ? 'Voice Interface Agent' : 'Orchestrator',
          action: `Menerima tugas dari ${originSurface}.`,
          timestamp: now,
          state: 'done',
        },
        {
          id: `ag-${Date.now()}-2`,
          agent: 'Ngobrol Specialist',
          action: 'Menyusun contoh respons lokal di NawakNgobrol.',
          timestamp: now,
          state: routing.requiresApproval ? 'waiting' : 'done',
        },
      ],
    };

    setPersisted((prev) => ({
      ...prev,
      conversations: [newConv, ...prev.conversations],
      activeConversationId: convId,
      tasks: [newTask, ...prev.tasks],
      activeTaskId: taskId,
      library: replyMsg.artifact
        ? [
            {
              id: replyMsg.artifact.id,
              title: replyMsg.artifact.title,
              kind: 'document',
              sourceSurface: originSurface === 'Voice' ? 'Voice' : 'Ngobrol',
              createdAt: `Hari ini, ${now}`,
              sizeLabel: '1.9 KB',
              content: replyMsg.artifact.previewContent,
            },
            ...prev.library,
          ]
        : prev.library,
    }));

    return { taskId, conversationId: convId };
  };

  const approveTask = (taskId: string) => {
    setPersisted((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'Completed',
              requiresApproval: false,
              planSteps: t.planSteps.map((s) => ({ ...s, done: true })),
              agentTimeline: [
                ...t.agentTimeline.map((a) => ({ ...a, state: 'done' as const })),
                {
                  id: `ag-${Date.now()}-ok`,
                  agent: 'QA Reviewer',
                  action: 'Persetujuan pengguna diterima; simulasi tugas ditandai selesai.',
                  timestamp: 'Baru saja',
                  state: 'done' as const,
                },
              ],
            }
          : t
      ),
    }));
    showToast('Tugas disetujui (Simulasi Phase 1).');
  };

  const cancelTask = (taskId: string) => {
    setPersisted((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: 'Cancelled', requiresApproval: false } : t
      ),
    }));
    showToast('Tugas dibatalkan.');
  };

  const retryTask = (taskId: string) => {
    setPersisted((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'Running',
              agentTimeline: [
                ...t.agentTimeline,
                {
                  id: `ag-${Date.now()}-retry`,
                  agent: 'Orchestrator',
                  action: 'Menjalankan ulang langkah tugas pada mode preview.',
                  timestamp: 'Baru saja',
                  state: 'active',
                },
              ],
            }
          : t
      ),
    }));
    showToast('Tugas dijalankan ulang (Preview).');
  };

  const addLibraryItem = (item: Omit<LibraryItem, 'id' | 'createdAt'>) => {
    setPersisted((prev) => ({
      ...prev,
      library: [
        {
          ...item,
          id: `lib-${Date.now()}`,
          createdAt: 'Baru saja',
        },
        ...prev.library,
      ],
    }));
  };

  const deleteLibraryItem = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      library: prev.library.filter((i) => i.id !== id),
    }));
    showToast('Item dihapus dari Library lokal.');
  };

  const useSkill = (skill: SkillItem) => {
    if (skill.availability === 'Coming soon') {
      showToast(`Skill "${skill.name}" belum tersedia di Phase 1 (Coming soon).`);
      return;
    }
    bumpHabitSignal(skill.samplePrompt);
    if (skill.targetSurface === 'studio') {
      setDraftComposerText(skill.samplePrompt);
      setRoute('studio');
    } else if (skill.targetSurface === 'voice') {
      setDraftComposerText(skill.samplePrompt);
      setRoute('voice');
    } else {
      createNewChat(skill.samplePrompt);
    }
    showToast(`Skill "${skill.name}" diisikan ke composer.`);
  };

  const updateSettings = (patch: Partial<SettingsState>) => {
    setPersisted((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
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
          ...prev.settings.feedbackDrafts,
        ],
      },
    }));
    showToast('Masukan disimpan secara lokal di perangkat ini.');
  };

  const exportDemoData = () => JSON.stringify(persisted, null, 2);

  const clearAllDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    clearHabitProfile();
    setHabitVersion((v) => v + 1);
    setPersisted({
      ...DEFAULT_PERSISTED_STATE,
      onboarding: { ...DEFAULT_PERSISTED_STATE.onboarding, completed: true, currentStep: 5 },
    });
    showToast('Data demo lokal berhasil direset ke kondisi awal.');
  };

  const activeLanguage = resolveLanguage(persisted.onboarding.language);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        goBack,
        drawerOpen,
        setDrawerOpen,
        settingsSection,
        setSettingsSection,
        settingsDetailOpen,
        setSettingsDetailOpen,
        studioViewMode,
        setStudioViewMode,
        splashDone,
        dismissSplash: () => setSplashDone(true),
        onboarding: persisted.onboarding,
        updateOnboarding,
        toggleFocusArea,
        completeOnboarding,
        replayOnboarding,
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
        deleteConversation,
        sendMessageToConversation,
        retryLastMessage,
        regenerateAssistantMessage,
        setMessageFeedback,
        habitVersion,
        bumpHabitSignal,
        draftComposerText,
        setDraftComposerText,
        isGeneratingReply,
        cancelReplyGeneration,
        projects: persisted.projects,
        activeProjectId: persisted.activeProjectId,
        setActiveProjectId,
        createStudioProject,
        updateProjectFile,
        addProjectFile,
        updateProjectGoal,
        runSimulatedBuild,
        tasks: persisted.tasks,
        activeTaskId: persisted.activeTaskId,
        setActiveTaskId,
        createRoutedTask,
        approveTask,
        cancelTask,
        retryTask,
        library: persisted.library,
        addLibraryItem,
        deleteLibraryItem,
        skills: SKILLS_CATALOG,
        useSkill,
        settings: persisted.settings,
        updateSettings,
        submitFeedback,
        exportDemoData,
        clearAllDemoData,
        previewArtifact,
        setPreviewArtifact,
        toastMessage,
        showToast,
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
