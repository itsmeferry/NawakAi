import {
  AgentPersonaId,
  ConversationItem,
  DockDestinationId,
  DockLabelMode,
  DisplayDensity,
  DockStyleMode,
  LanguageCode,
  MemoryEntryItem,
  NawakExpression,
  NawakLauncherPalette,
  NawakSurfaceStyle,
  NawakThemeMode,
  PersonalityMode,
  SkillModuleItem,
  StudioAgentMode,
  VisualAnswerMode,
  VoiceOrbThemeKey,
  WorkspaceConnectorItem,
  WorkspaceProjectItem,
} from '../types/nawak';
import {
  DEFAULT_CONNECTORS,
  DEFAULT_CONVERSATIONS,
  DEFAULT_MEMORIES,
  DEFAULT_SKILLS,
  DEFAULT_WORKSPACES,
} from '../lib/nawakStrings';

export interface NawakPersistedState {
  onboardingDone: boolean;
  nickname: string;
  handle: string;
  language: LanguageCode;
  personality: PersonalityMode;
  agentPersona: AgentPersonaId;
  themeMode: NawakThemeMode;
  palette: NawakLauncherPalette;
  expression: NawakExpression;
  voiceOrbTheme: VoiceOrbThemeKey;
  surfaceStyle: NawakSurfaceStyle;
  displayDensity: DisplayDensity;
  dockItems: DockDestinationId[];
  dockStyle: DockStyleMode;
  dockLabelMode: DockLabelMode;
  studioMode: StudioAgentMode;
  visualAnswerMode: VisualAnswerMode;
  hapticFeedback: boolean;
  homeSuggestions: boolean;
  googleConnected: boolean;
  crossDeviceHandoff: boolean;
  activeWorkspaceId: string;
  activeConvId: string;
  appBubbles: boolean;
  liveUpdates: boolean;
  handoffApi: boolean;
  lanAccessEnabled: boolean;
  lanServerUrl: string;
  conversations: ConversationItem[];
  workspaces: WorkspaceProjectItem[];
  skills: SkillModuleItem[];
  connectors: WorkspaceConnectorItem[];
  memories: MemoryEntryItem[];
}

export const INITIAL_STATE: NawakPersistedState = {
  onboardingDone: false,
  nickname: 'Ferry',
  handle: '@nawakai.companion · Malang, ID',
  language: 'id',
  personality: 'humble',
  agentPersona: 'santai',
  themeMode: 'dark',
  palette: 'aurora_signature',
  expression: 'hopeful',
  voiceOrbTheme: 'auto',
  surfaceStyle: 'kaca',
  displayDensity: 'comfortable',
  dockItems: ['obrolan', 'studio', 'live', 'workspace'],
  dockStyle: 'glass',
  dockLabelMode: 'icon_label',
  studioMode: 'default',
  visualAnswerMode: 'default',
  hapticFeedback: true,
  homeSuggestions: true,
  googleConnected: true,
  crossDeviceHandoff: true,
  activeWorkspaceId: 'ws-nawakai',
  activeConvId: '',
  appBubbles: true,
  liveUpdates: true,
  handoffApi: true,
  lanAccessEnabled: false,
  lanServerUrl: '',
  conversations: DEFAULT_CONVERSATIONS,
  workspaces: DEFAULT_WORKSPACES,
  skills: DEFAULT_SKILLS,
  connectors: DEFAULT_CONNECTORS,
  memories: DEFAULT_MEMORIES,
};

const DB_NAME = 'nawakai_phase02_db';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'app_state_v3';
const LS_FALLBACK_KEY = 'nawakai_phase03_state';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

const VALID_LANGUAGES: LanguageCode[] = ['id', 'en', 'jv'];
const VALID_PERSONALITIES: PersonalityMode[] = ['humble', 'ceria', 'studio'];
const VALID_PERSONAS: AgentPersonaId[] = ['santai', 'mikir', 'studio', 'koding'];
const VALID_THEMES: NawakThemeMode[] = ['light', 'dark', 'system'];
const VALID_PALETTES: NawakLauncherPalette[] = [
  'aurora_signature',
  'aurora_light',
  'material_blue',
  'electric_violet',
  'emerald_mint',
  'ocean_teal',
  'sunset_amber',
  'crimson_coral',
  'monochrome_white',
  'monochrome_dark',
  'hyper_lavender',
  'cetacean_indigo',
  'goldenrod_bronze',
  'dinamis',
];
const VALID_EXPRESSIONS: NawakExpression[] = [
  'default',
  'hopeful',
  'proud',
  'curious',
  'joyful',
  'tired',
  'overwhelmed',
  'nostalgic',
  'restless',
  'lonely',
  'frustrated',
  'unsettled',
  'bitter',
];
const VALID_ORB_THEMES: VoiceOrbThemeKey[] = [
  'auto',
  'lavenderIndigo',
  'deepVioletBlue',
  'goldenrodAmber',
  'neonNebula',
];
const VALID_SURFACES: NawakSurfaceStyle[] = ['kaca', 'solid'];
const VALID_DOCK_IDS: DockDestinationId[] = [
  'home',
  'obrolan',
  'studio',
  'live',
  'workspace',
  'explore_skills',
  'settings',
];
const VALID_STUDIO_MODES: StudioAgentMode[] = ['default', 'plan', 'max'];
const VALID_VISUAL_MODES: VisualAnswerMode[] = ['default', 'ringkas', 'selalu_kartu'];

export function normalizePalette(raw?: string): NawakLauncherPalette {
  if (VALID_PALETTES.includes(raw as NawakLauncherPalette)) {
    return raw as NawakLauncherPalette;
  }
  if (raw === 'nebula_lavender') return 'hyper_lavender';
  if (raw === 'deep_indigo') return 'cetacean_indigo';
  if (raw === 'golden_amber' || raw === 'rose') return 'goldenrod_bronze';
  if (raw === 'sky') return 'material_blue';
  return 'aurora_signature';
}

function sanitizeState(raw: Partial<NawakPersistedState>): NawakPersistedState {
  const dockClean = Array.isArray(raw.dockItems)
    ? raw.dockItems.filter((d) => VALID_DOCK_IDS.includes(d))
    : [];
  const mergedDock = dockClean.length >= 2 && dockClean.length <= 5 ? dockClean : INITIAL_STATE.dockItems;

  return {
    ...INITIAL_STATE,
    ...raw,
    nickname: typeof raw.nickname === 'string' && raw.nickname.trim() ? raw.nickname : INITIAL_STATE.nickname,
    language: VALID_LANGUAGES.includes(raw.language as LanguageCode)
      ? (raw.language as LanguageCode)
      : INITIAL_STATE.language,
    personality: VALID_PERSONALITIES.includes(raw.personality as PersonalityMode)
      ? (raw.personality as PersonalityMode)
      : INITIAL_STATE.personality,
    agentPersona: VALID_PERSONAS.includes(raw.agentPersona as AgentPersonaId)
      ? (raw.agentPersona as AgentPersonaId)
      : INITIAL_STATE.agentPersona,
    themeMode: VALID_THEMES.includes(raw.themeMode as NawakThemeMode)
      ? (raw.themeMode as NawakThemeMode)
      : INITIAL_STATE.themeMode,
    palette: normalizePalette(raw.palette),
    expression: VALID_EXPRESSIONS.includes(raw.expression as NawakExpression)
      ? (raw.expression as NawakExpression)
      : INITIAL_STATE.expression,
    voiceOrbTheme: VALID_ORB_THEMES.includes(raw.voiceOrbTheme as VoiceOrbThemeKey)
      ? (raw.voiceOrbTheme as VoiceOrbThemeKey)
      : INITIAL_STATE.voiceOrbTheme,
    surfaceStyle: VALID_SURFACES.includes(raw.surfaceStyle as NawakSurfaceStyle)
      ? (raw.surfaceStyle as NawakSurfaceStyle)
      : INITIAL_STATE.surfaceStyle,
    dockItems: mergedDock,
    dockStyle: raw.dockStyle === 'solid' ? 'solid' : 'glass',
    dockLabelMode: raw.dockLabelMode === 'icon_only' ? 'icon_only' : 'icon_label',
    studioMode: VALID_STUDIO_MODES.includes(raw.studioMode as StudioAgentMode)
      ? (raw.studioMode as StudioAgentMode)
      : INITIAL_STATE.studioMode,
    visualAnswerMode: VALID_VISUAL_MODES.includes(raw.visualAnswerMode as VisualAnswerMode)
      ? (raw.visualAnswerMode as VisualAnswerMode)
      : INITIAL_STATE.visualAnswerMode,
    hapticFeedback: raw.hapticFeedback ?? INITIAL_STATE.hapticFeedback,
    homeSuggestions: raw.homeSuggestions ?? INITIAL_STATE.homeSuggestions,
    googleConnected: raw.googleConnected ?? INITIAL_STATE.googleConnected,
    crossDeviceHandoff: raw.crossDeviceHandoff ?? INITIAL_STATE.crossDeviceHandoff,
    appBubbles: raw.appBubbles ?? INITIAL_STATE.appBubbles,
    liveUpdates: raw.liveUpdates ?? INITIAL_STATE.liveUpdates,
    handoffApi: raw.handoffApi ?? INITIAL_STATE.handoffApi,
    lanAccessEnabled: raw.lanAccessEnabled ?? INITIAL_STATE.lanAccessEnabled,
    lanServerUrl: typeof raw.lanServerUrl === 'string' ? raw.lanServerUrl : INITIAL_STATE.lanServerUrl,
    conversations:
      Array.isArray(raw.conversations) && raw.conversations.length > 0
        ? raw.conversations.map((c) => ({
            ...c,
            pinned: Boolean(c.pinned),
            messages: Array.isArray(c.messages)
              ? c.messages.map((m) => ({ ...m, isStreaming: false }))
              : [],
          }))
        : INITIAL_STATE.conversations,
    workspaces:
      Array.isArray(raw.workspaces) && raw.workspaces.length > 0
        ? raw.workspaces
        : INITIAL_STATE.workspaces,
    skills:
      Array.isArray(raw.skills) && raw.skills.length > 0
        ? raw.skills
        : INITIAL_STATE.skills,
    connectors:
      Array.isArray(raw.connectors) && raw.connectors.length > 0
        ? raw.connectors
        : INITIAL_STATE.connectors,
    memories:
      Array.isArray(raw.memories) && raw.memories.length > 0
        ? raw.memories
        : INITIAL_STATE.memories,
  };
}

export async function loadNawakState(): Promise<NawakPersistedState> {
  try {
    const db = await openDb();
    const result = await new Promise<NawakPersistedState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => resolve(getReq.result as NawakPersistedState | undefined);
      getReq.onerror = () => reject(getReq.error);
    });
    db.close();
    if (result && typeof result === 'object') {
      return sanitizeState(result);
    }
  } catch {
    // Fallback to localStorage below
  }
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NawakPersistedState>;
      return sanitizeState(parsed);
    }
  } catch {
    // Ignore parse errors
  }
  return INITIAL_STATE;
}

export async function saveNawakState(state: NawakPersistedState): Promise<void> {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(state, STATE_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
    db.close();
  } catch {
    // IndexedDB fallback handled via localStorage
  }
}

export function triggerNawakHaptic(enabled: boolean, pattern: number | number[] = 12): void {
  if (!enabled || typeof navigator === 'undefined') return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Ignore unsupported browsers
  }
}
