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
  themeMode: 'light',
  palette: 'aurora_pink',
  surfaceStyle: 'kaca',
  activeWorkspaceId: 'ws-nawakai',
  activeConvId: 'conv-launch',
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

function sanitizeState(raw: Partial<NawakPersistedState>): NawakPersistedState {
  const merged: NawakPersistedState = {
    ...INITIAL_STATE,
    ...raw,
    conversations: Array.isArray(raw.conversations) && raw.conversations.length > 0
      ? raw.conversations.map((c) => ({
          ...c,
          pinned: Boolean(c.pinned),
          messages: Array.isArray(c.messages) ? c.messages : [],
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
