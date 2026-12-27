export type HabitCategory =
  | 'writing'
  | 'summary'
  | 'coding'
  | 'creative'
  | 'planning'
  | 'voice';

export interface HabitProfile {
  categoryScores: Record<HabitCategory, number>;
  keywordHits: Record<string, number>;
  lastClickedIds: string[];
  interactionCount: number;
  updatedAt: number;
}

const HABIT_STORAGE_KEY = 'nawakai_user_habits_v1';

const DEFAULT_HABIT_PROFILE: HabitProfile = {
  categoryScores: {
    writing: 1.5,
    summary: 1.4,
    coding: 1.2,
    creative: 1.3,
    planning: 1.4,
    voice: 1.0,
  },
  keywordHits: {},
  lastClickedIds: [],
  interactionCount: 0,
  updatedAt: Date.now(),
};

export function loadHabitProfile(): HabitProfile {
  try {
    const raw = localStorage.getItem(HABIT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HABIT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<HabitProfile>;
    return {
      categoryScores: {
        ...DEFAULT_HABIT_PROFILE.categoryScores,
        ...(parsed.categoryScores ?? {}),
      },
      keywordHits: { ...(parsed.keywordHits ?? {}) },
      lastClickedIds: Array.isArray(parsed.lastClickedIds) ? parsed.lastClickedIds : [],
      interactionCount: typeof parsed.interactionCount === 'number' ? parsed.interactionCount : 0,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return { ...DEFAULT_HABIT_PROFILE };
  }
}

function saveHabitProfile(profile: HabitProfile): void {
  try {
    localStorage.setItem(HABIT_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors in browser storage
  }
}

export function clearHabitProfile(): void {
  try {
    localStorage.removeItem(HABIT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function inferCategoryFromText(text: string): HabitCategory {
  const lower = text.toLowerCase();
  if (/android|kotlin|compose|kode|code|bug|web|react|studio|aplikasi|apk/.test(lower)) {
    return 'coding';
  }
  if (/pdf|ringkas|rangkum|dokumen|riset|brief|ekstrak/.test(lower)) {
    return 'summary';
  }
  if (/poster|gambar|desain|cerita|visual|warna|ilustrasi|tidur/.test(lower)) {
    return 'creative';
  }
  if (/rencana|jadwal|fokus|bisnis|roadmap|sprint|mvp|checklist/.test(lower)) {
    return 'planning';
  }
  if (/suara|voice|bacakan|rekam/.test(lower)) {
    return 'voice';
  }
  return 'writing';
}

export function recordHabitSignal(params: {
  prompt: string;
  candidateId?: string;
  category?: HabitCategory;
}): HabitProfile {
  const current = loadHabitProfile();
  const cat = params.category ?? inferCategoryFromText(params.prompt);

  // Subtle decay on existing weights so recent habits surface faster
  const nextScores = { ...current.categoryScores };
  (Object.keys(nextScores) as HabitCategory[]).forEach((k) => {
    nextScores[k] = Number((nextScores[k] * 0.94).toFixed(3));
  });
  nextScores[cat] = Number(((nextScores[cat] ?? 1) + 1.4).toFixed(3));

  const nextKeywords = { ...current.keywordHits };
  const tokens = params.prompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3)
    .slice(0, 8);
  tokens.forEach((tok) => {
    nextKeywords[tok] = Math.min(20, (nextKeywords[tok] ?? 0) + 1);
  });

  const nextClicked = params.candidateId
    ? [params.candidateId, ...current.lastClickedIds.filter((id) => id !== params.candidateId)].slice(0, 8)
    : current.lastClickedIds;

  const updated: HabitProfile = {
    categoryScores: nextScores,
    keywordHits: nextKeywords,
    lastClickedIds: nextClicked,
    interactionCount: current.interactionCount + 1,
    updatedAt: Date.now(),
  };

  saveHabitProfile(updated);
  return updated;
}
