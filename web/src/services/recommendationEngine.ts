import type { FocusArea, ResolvedLanguageCode } from '../types/nawakai';

export type HabitCategory =
  | 'writing'
  | 'summary'
  | 'coding'
  | 'creative'
  | 'planning'
  | 'voice';

export interface RecommendationCandidate {
  id: string;
  label: string;
  prompt: string;
  category: HabitCategory;
  target?: 'ngobrol' | 'studio' | 'voice';
  keywords: string[];
  timeSlots?: ('morning' | 'afternoon' | 'evening')[];
}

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

const RECOMMENDATION_POOL: RecommendationCandidate[] = [
  {
    id: 'rec-sleep-story',
    label: 'Cerita pengantar tidur',
    prompt: 'Buat cerita pengantar tidur singkat dan menenangkan bernuansa Nusantara',
    category: 'creative',
    keywords: ['cerita', 'tidur', 'story', 'kreatif'],
    timeSlots: ['evening'],
  },
  {
    id: 'rec-coffee-biz',
    label: 'Ide bisnis kopi',
    prompt: 'Susun rencana bisnis kedai kopi lokal modal ringan dan proyeksi BEP',
    category: 'planning',
    keywords: ['kopi', 'bisnis', 'ide', 'usaha'],
    timeSlots: ['morning', 'afternoon'],
  },
  {
    id: 'rec-work-summary',
    label: 'Ringkas kerjaan',
    prompt: 'Ringkas daftar pekerjaan minggu ini menjadi 3 prioritas utama',
    category: 'summary',
    keywords: ['ringkas', 'kerja', 'laporan', 'pdf', 'poin'],
    timeSlots: ['morning', 'afternoon'],
  },
  {
    id: 'rec-ig-caption',
    label: 'Caption Instagram',
    prompt: 'Buatkan 3 variasi caption Instagram yang hangat untuk peluncuran produk',
    category: 'writing',
    keywords: ['caption', 'instagram', 'sosmed', 'copywriting'],
    timeSlots: ['afternoon', 'evening'],
  },
  {
    id: 'rec-daily-focus',
    label: 'Tips fokus harian',
    prompt: 'Bantu buat jadwal fokus harian 90 menit bebas distraksi',
    category: 'planning',
    keywords: ['fokus', 'produktivitas', 'jadwal', 'harian'],
    timeSlots: ['morning'],
  },
  {
    id: 'rec-quick-reply',
    label: 'Draf balasan cepat',
    prompt: 'Susun balasan pesan profesional yang ramah dan langsung ke inti',
    category: 'writing',
    keywords: ['balas', 'email', 'pesan', 'draf', 'memo'],
    timeSlots: ['morning', 'afternoon'],
  },
  {
    id: 'rec-android17-ui',
    label: 'UI Android 17 Compose',
    prompt: 'Buatkan konsep layar Android 17 Material 3 Expressive di Jetpack Compose',
    category: 'coding',
    target: 'studio',
    keywords: ['android', 'compose', 'kotlin', 'material', 'sdk', 'aplikasi'],
  },
  {
    id: 'rec-pdf-extract',
    label: 'Ekstrak inti PDF',
    prompt: 'Ekstrak poin keputusan, risiko, dan tindak lanjut dari dokumen PDF ini',
    category: 'summary',
    keywords: ['pdf', 'dokumen', 'riset', 'brief'],
  },
  {
    id: 'rec-poster-palette',
    label: 'Konsep poster Material You',
    prompt: 'Rancang konsep visual poster modern memakai skema warna dinamis Material You',
    category: 'creative',
    keywords: ['poster', 'desain', 'warna', 'visual', 'gambar'],
  },
  {
    id: 'rec-bug-audit',
    label: 'Audit kode & bug',
    prompt: 'Analisis alur navigasi dan temukan potensi bug layout atau state pada aplikasi',
    category: 'coding',
    target: 'studio',
    keywords: ['bug', 'kode', 'web', 'react', 'kotlin', 'perbaiki'],
  },
  {
    id: 'rec-voice-note',
    label: 'Catatan suara cepat',
    prompt: 'Ubah ide mentah ini menjadi checklist tugas terstruktur untuk hari ini',
    category: 'voice',
    target: 'voice',
    keywords: ['suara', 'voice', 'ide', 'checklist'],
  },
  {
    id: 'rec-sprint-plan',
    label: 'Roadmap MVP 2 minggu',
    prompt: 'Pecah target peluncuran produk 2 minggu menjadi milestone harian',
    category: 'planning',
    keywords: ['roadmap', 'mvp', 'sprint', 'rencana', 'target'],
  },
];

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

export interface AdaptiveZigZagRow {
  rowIndex: number;
  stagger: 'left' | 'right' | 'center-offset';
  items: {
    id: string;
    label: string;
    prompt: string;
    reasonTag: string;
  }[];
}

function currentTimeSlot(): 'morning' | 'afternoon' | 'evening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function deterministicJitter(id: string, seed: number): number {
  let hash = seed * 31 + 17;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 33 + id.charCodeAt(i)) % 997;
  }
  return (hash % 100) / 100;
}

export function getAdaptiveZigZagRecommendations(params: {
  focusAreas: FocusArea[];
  conversationSnippets: string[];
  projectNames: string[];
  shuffleSeed: number;
  language: ResolvedLanguageCode;
}): { rows: AdaptiveZigZagRow[]; habitSummary: string } {
  const profile = loadHabitProfile();
  const slot = currentTimeSlot();
  const combinedHistory = `${params.conversationSnippets.join(' ')} ${params.projectNames.join(' ')}`.toLowerCase();

  const ranked = RECOMMENDATION_POOL.map((item) => {
    let score = profile.categoryScores[item.category] ?? 1.0;

    if (params.focusAreas.includes('studio') && item.category === 'coding') score += 0.9;
    if (params.focusAreas.includes('ngobrol') && (item.category === 'writing' || item.category === 'summary')) {
      score += 0.7;
    }
    if (params.focusAreas.includes('voice') && item.category === 'voice') score += 0.8;

    if (item.timeSlots?.includes(slot)) score += 0.65;

    for (const kw of item.keywords) {
      if (profile.keywordHits[kw]) score += profile.keywordHits[kw] * 0.45;
      if (combinedHistory.includes(kw)) score += 0.5;
    }

    // Penalize items just clicked so the canvas always rotates fresh suggestions
    const recentIdx = profile.lastClickedIds.indexOf(item.id);
    if (recentIdx !== -1) {
      score -= Math.max(0.4, 2.2 - recentIdx * 0.3);
    }

    // Add deterministic variation based on session interaction count + user shuffle trigger
    const jitter = deterministicJitter(item.id, params.shuffleSeed + profile.interactionCount);
    score += jitter * 1.45;

    const reasonTag =
      profile.interactionCount > 0 && (profile.categoryScores[item.category] ?? 0) >= 2.0
        ? params.language === 'en'
          ? 'Based on your habits'
          : 'Sesuai kebiasaanmu'
        : item.timeSlots?.includes(slot)
          ? params.language === 'en'
            ? 'For right now'
            : 'Pas untuk saat ini'
          : params.language === 'en'
            ? 'Recommended'
            : 'Rekomendasi';

    return { item, score, reasonTag };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  // Also inject 1 contextual dynamic prompt from the latest project if user uses Studio heavily
  const topSix = ranked.map((r) => ({
    id: r.item.id,
    label: r.item.label,
    prompt: r.item.prompt,
    reasonTag: r.reasonTag,
  }));

  // Scramble into 3 alternating zig-zag pairs (2 cards per row)
  const staggers: ('left' | 'right' | 'center-offset')[] =
    params.shuffleSeed % 2 === 0
      ? ['left', 'right', 'center-offset']
      : ['right', 'left', 'center-offset'];

  const rows: AdaptiveZigZagRow[] = [
    { rowIndex: 0, stagger: staggers[0], items: topSix.slice(0, 2) },
    { rowIndex: 1, stagger: staggers[1], items: topSix.slice(2, 4) },
    { rowIndex: 2, stagger: staggers[2], items: topSix.slice(4, 6) },
  ];

  const topCategory = (Object.entries(profile.categoryScores) as [HabitCategory, number][]).sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0];

  const categoryLabels: Record<HabitCategory, { id: string; en: string }> = {
    writing: { id: 'Penulisan & Komunikasi', en: 'Writing & Copy' },
    summary: { id: 'Ringkasan & Riset', en: 'Summaries & Research' },
    coding: { id: 'Coding & Android Studio', en: 'Coding & App Studio' },
    creative: { id: 'Kreatif & Visual', en: 'Creative & Visual' },
    planning: { id: 'Strategi & Fokus', en: 'Planning & Focus' },
    voice: { id: 'Aksi Suara Cepat', en: 'Quick Voice Flows' },
  };

  const habitSummary =
    profile.interactionCount > 0
      ? params.language === 'en'
        ? `Adapted from your cache · ${categoryLabels[topCategory].en}`
        : `Disesuaikan dari kebiasaanmu · ${categoryLabels[topCategory].id}`
      : params.language === 'en'
        ? 'Adapts automatically to your cache & activity'
        : 'Berubah dinamis mengikuti cache & kebiasaanmu';

  return { rows, habitSummary };
}
