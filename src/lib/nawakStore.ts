import {
  ConversationItem,
  LanguageCode,
  NawakLauncherPalette,
  NawakSurfaceStyle,
  NawakThemeMode,
  PersonalityMode,
  SkillModuleItem,
  WorkspaceProjectItem,
} from '../types/nawak';
import {
  DEFAULT_CONVERSATIONS,
  DEFAULT_SKILLS,
  DEFAULT_WORKSPACES,
} from './nawakStrings';

export interface NawakPersistedState {
  onboardingDone: boolean;
  language: LanguageCode;
  personality: PersonalityMode;
  themeMode: NawakThemeMode;
  palette: NawakLauncherPalette;
  surfaceStyle: NawakSurfaceStyle;
  activeWorkspaceId: string;
  activeConvId: string;
  customGatewayUrl: string;
  conversations: ConversationItem[];
  workspaces: WorkspaceProjectItem[];
  skills: SkillModuleItem[];
}

export const INITIAL_STATE: NawakPersistedState = {
  onboardingDone: false,
  language: 'id',
  personality: 'humble',
  themeMode: 'dark',
  palette: 'nebula_lavender',
  surfaceStyle: 'kaca',
  activeWorkspaceId: 'ws-nawakai',
  activeConvId: '',
  customGatewayUrl: '',
  conversations: DEFAULT_CONVERSATIONS,
  workspaces: DEFAULT_WORKSPACES,
  skills: DEFAULT_SKILLS,
};

const DB_NAME = 'nawakai_phase02_db';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'app_state_v2';
const LS_FALLBACK_KEY = 'nawakai_phase02_state';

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
const VALID_THEMES: NawakThemeMode[] = ['light', 'dark', 'system'];
const VALID_PALETTES: NawakLauncherPalette[] = [
  'nebula_lavender',
  'golden_amber',
  'deep_indigo',
  'dinamis',
];
const VALID_SURFACES: NawakSurfaceStyle[] = ['kaca', 'solid'];

function normalizePalette(raw?: string): NawakLauncherPalette {
  if (VALID_PALETTES.includes(raw as NawakLauncherPalette)) {
    return raw as NawakLauncherPalette;
  }
  if (raw === 'rose') return 'golden_amber';
  if (raw === 'sky') return 'deep_indigo';
  return 'nebula_lavender';
}

function sanitizeState(raw: Partial<NawakPersistedState>): NawakPersistedState {
  const merged: NawakPersistedState = {
    ...INITIAL_STATE,
    ...raw,
    language: VALID_LANGUAGES.includes(raw.language as LanguageCode)
      ? (raw.language as LanguageCode)
      : INITIAL_STATE.language,
    personality: VALID_PERSONALITIES.includes(raw.personality as PersonalityMode)
      ? (raw.personality as PersonalityMode)
      : INITIAL_STATE.personality,
    themeMode: VALID_THEMES.includes(raw.themeMode as NawakThemeMode)
      ? (raw.themeMode as NawakThemeMode)
      : INITIAL_STATE.themeMode,
    palette: normalizePalette(raw.palette),
    surfaceStyle: VALID_SURFACES.includes(raw.surfaceStyle as NawakSurfaceStyle)
      ? (raw.surfaceStyle as NawakSurfaceStyle)
      : INITIAL_STATE.surfaceStyle,
    conversations: Array.isArray(raw.conversations) && raw.conversations.length > 0
      ? raw.conversations.map((c) => ({
          ...c,
          pinned: Boolean(c.pinned),
          messages: Array.isArray(c.messages)
            ? c.messages.map((m) => ({ ...m, isStreaming: false }))
            : [],
        }))
      : INITIAL_STATE.conversations,
    workspaces: Array.isArray(raw.workspaces) && raw.workspaces.length > 0
      ? raw.workspaces
      : INITIAL_STATE.workspaces,
    skills: Array.isArray(raw.skills) && raw.skills.length > 0
      ? raw.skills
      : INITIAL_STATE.skills,
  };
  return merged;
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
