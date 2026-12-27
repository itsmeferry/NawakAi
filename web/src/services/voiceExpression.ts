import type { AppColorTheme, VoicePaletteId, VoicePersonaId, VoiceThinkingLevel } from '../types/nawakai';
import { hexToRgbTriplet, mixHexColors } from '../theme/tokens';

export type VoiceIntentIcon =
  | 'ide'
  | 'tanya'
  | 'riset'
  | 'musik'
  | 'cuaca'
  | 'kode'
  | 'gambar'
  | 'dokumen'
  | 'cerita'
  | 'hitung';

export type VoiceThoughtIcon = VoiceIntentIcon | 'gear' | 'tanya';

export type VoiceEyeExpression =
  | 'proud'
  | 'blissful'
  | 'curious'
  | 'deepThinking'
  | 'happy'
  | 'surprised'
  | 'focused'
  | 'cozy'
  | 'aha'
  | 'excited'
  | 'shy';

export interface EyeShapeSpec {
  sx: number;
  sy: number;
  rot: number;
  ty?: number;
  lid?: number;
}

/** Koleksi lengkap 27 file WebP mata transparan — lokasi resmi tunggal /assets/nawakai/eyes/webp-white/ */
export const NAWAK_EYE_ASSETS = [
  '01_happy_squish.webp',
  '02_curious_lean.webp',
  '03_excited_tall.webp',
  '04_cheeky_wink.webp',
  '05_goofy_cross_eyes.webp',
  '06_focused_squint.webp',
  '07_dancing_happy.webp',
  '08_alert_peek.webp',
  '09_cozy_half_lidded.webp',
  '10_joyful_hop.webp',
  '11_playful_wink_tilt.webp',
  '12_relaxed_puddle.webp',
  '13_surprised_wide.webp',
  '14_curious_up_peek.webp',
  '15_proud_steady.webp',
  '16_laughing_out_loud.webp',
  '17_shy_bashful.webp',
  '18_excited_diagonal_jump.webp',
  '19_deep_thinking.webp',
  '20_speedy_determined.webp',
  '21_goofy_mismatched.webp',
  '22_aha_alert.webp',
  '23_cool_smug.webp',
  '24_chubby_bounce.webp',
  '25_sneaky_side_peek.webp',
  '26_laser_focused.webp',
  '27_blissful_smile.webp',
] as const;

export type NawakEyeFile = (typeof NAWAK_EYE_ASSETS)[number];

export function nawakEyeUrl(file: NawakEyeFile): string {
  return `/assets/nawakai/eyes/webp-white/${file}`;
}

/** Mapping 10 intent thought bubble -> pasangan mata WebP asli (Patched Spec v14 §7) */
export const INTENT_EYE_MAP: Record<VoiceIntentIcon, NawakEyeFile> = {
  ide: '22_aha_alert.webp',
  tanya: '02_curious_lean.webp',
  riset: '19_deep_thinking.webp',
  musik: '07_dancing_happy.webp',
  cuaca: '12_relaxed_puddle.webp',
  kode: '26_laser_focused.webp',
  gambar: '14_curious_up_peek.webp',
  dokumen: '20_speedy_determined.webp',
  cerita: '27_blissful_smile.webp',
  hitung: '06_focused_squint.webp',
};

/** Mapping variasi listening, speaking, poke, dan emosi tambahan (Patched Spec v14 §6) */
export const STATE_EYE_MAP = {
  idle: {
    santai: '15_proud_steady.webp' as NawakEyeFile,
    fokus: '06_focused_squint.webp' as NawakEyeFile,
    malam: '09_cozy_half_lidded.webp' as NawakEyeFile,
    relaxed: '12_relaxed_puddle.webp' as NawakEyeFile,
  },
  listening: [
    '02_curious_lean.webp',
    '08_alert_peek.webp',
    '25_sneaky_side_peek.webp',
  ] as const,
  speaking: {
    santai: ['01_happy_squish.webp', '24_chubby_bounce.webp', '10_joyful_hop.webp'] as const,
    fokus: ['20_speedy_determined.webp'] as const,
    malam: ['27_blissful_smile.webp'] as const,
  },
  poke: [
    '13_surprised_wide.webp',
    '04_cheeky_wink.webp',
    '16_laughing_out_loud.webp',
  ] as const,
  pokeWinkAlt: '11_playful_wink_tilt.webp' as NawakEyeFile,
  excited: ['03_excited_tall.webp', '18_excited_diagonal_jump.webp'] as const,
  shy: '17_shy_bashful.webp' as NawakEyeFile,
  cool: '23_cool_smug.webp' as NawakEyeFile,
  goofy: ['05_goofy_cross_eyes.webp', '21_goofy_mismatched.webp'] as const,
} as const;

export const EXPRESSION_EYE_MAP: Record<VoiceEyeExpression, NawakEyeFile> = {
  proud: '15_proud_steady.webp',
  blissful: '27_blissful_smile.webp',
  curious: '02_curious_lean.webp',
  deepThinking: '19_deep_thinking.webp',
  happy: '01_happy_squish.webp',
  surprised: '13_surprised_wide.webp',
  focused: '06_focused_squint.webp',
  cozy: '09_cozy_half_lidded.webp',
  aha: '22_aha_alert.webp',
  excited: '03_excited_tall.webp',
  shy: '17_shy_bashful.webp',
};

/** Pilih file WebP mata terbaik berdasarkan state, gaya, intent, poke phase, dan variasi. */
export function resolveNawakEyeFile(params: {
  v14State: 'idle' | 'listening' | 'thinking' | 'speaking';
  gaya: VoicePersonaId;
  expression?: VoiceEyeExpression;
  thoughtIcon?: VoiceThoughtIcon | null;
  pokePhase?: 0 | 1 | 2 | 3;
  idleRelaxed?: boolean;
  isError?: boolean;
  variantIdx?: number;
}): NawakEyeFile {
  const {
    v14State,
    gaya,
    expression,
    thoughtIcon,
    pokePhase = 0,
    idleRelaxed = false,
    isError = false,
    variantIdx = 0,
  } = params;

  if (pokePhase === 1) return STATE_EYE_MAP.poke[0];
  if (pokePhase === 2) return variantIdx % 2 === 1 ? STATE_EYE_MAP.pokeWinkAlt : STATE_EYE_MAP.poke[1];
  if (pokePhase === 3) return STATE_EYE_MAP.poke[2];
  if (isError) return STATE_EYE_MAP.goofy[variantIdx % STATE_EYE_MAP.goofy.length];

  if (v14State === 'thinking') {
    if (thoughtIcon && thoughtIcon !== 'gear') {
      return INTENT_EYE_MAP[thoughtIcon];
    }
    if (thoughtIcon === 'gear') return '26_laser_focused.webp';
    return expression ? EXPRESSION_EYE_MAP[expression] : '19_deep_thinking.webp';
  }
  if (v14State === 'listening') {
    return STATE_EYE_MAP.listening[variantIdx % STATE_EYE_MAP.listening.length];
  }
  if (v14State === 'speaking') {
    const pool = STATE_EYE_MAP.speaking[gaya] ?? STATE_EYE_MAP.speaking.santai;
    return pool[variantIdx % pool.length];
  }
  if (idleRelaxed) return STATE_EYE_MAP.idle.relaxed;
  return STATE_EYE_MAP.idle[gaya] ?? STATE_EYE_MAP.idle.santai;
}

export const VOICE_PALETTES: readonly VoicePaletteId[] = [
  'ungu',
  'samudra',
  'hijau',
  'terracotta',
  'burgundy',
] as const;

export const VOICE_PALETTE_META: Record<
  VoicePaletteId,
  { id: VoicePaletteId; label: string; descId: string; descEn: string }
> = {
  ungu: { id: 'ungu', label: 'Ungu', descId: 'Bawaan v14', descEn: 'Default v14' },
  samudra: { id: 'samudra', label: 'Samudra', descId: 'Biru tenang', descEn: 'Calm ocean' },
  hijau: { id: 'hijau', label: 'Hijau', descId: 'Teduh alami', descEn: 'Fresh teal' },
  terracotta: { id: 'terracotta', label: 'Terracotta', descId: 'Hangat senja', descEn: 'Warm clay' },
  burgundy: { id: 'burgundy', label: 'Burgundi', descId: 'Deep wine elegan', descEn: 'Deep burgundy' },
};

/**
 * Selalu menurunkan palet NawakVoice 100% dari tema umum aktif (Pengaturan Umum -> Personalisasi & Tema).
 * Argumen pertama dipertahankan opsional untuk kompatibilitas mundur, namun tidak lagi meng-override tema aktif.
 */
export function resolveVoicePalette(
  _voicePalette?: VoicePaletteId,
  appThemeId?: string
): VoicePaletteId {
  const id = (appThemeId || '').toLowerCase();
  if (id === 'burgundy' || id === 'burgundi') return 'burgundy';
  if (id === 'sky' || id === 'sky_cyan' || id === 'vibrant_azure' || id === 'samudra') return 'samudra';
  if (id === 'mint_seafoam' || id === 'aqua_turquoise' || id === 'slate' || id === 'hijau' || id === 'zamrud') return 'hijau';
  if (id === 'warm_butter' || id === 'coral_salmon' || id === 'elan' || id === 'terracotta') return 'terracotta';
  return 'ungu';
}

/**
 * Turunkan CSS custom properties gradien NawakVoice langsung dari tema umum aktif
 * (termasuk tema Burgundi dan Material You custom wallpaper seed) dalam mode Terang/Gelap.
 */
export function deriveVoiceThemeVars(
  theme: AppColorTheme,
  isDark: boolean
): Record<string, string> {
  const tokens = isDark ? theme.dark : theme.light;
  const isBurgundy = theme.id === 'burgundy';

  const g1 = isBurgundy
    ? isDark
      ? '#280713'
      : '#4A0E23'
    : isDark
      ? mixHexColors(tokens.primaryContainer, '#050509', 0.52)
      : mixHexColors(tokens.primary, '#0b1020', 0.56);

  const g2 = isBurgundy
    ? '#7B1E3A'
    : isDark
      ? mixHexColors(tokens.primary, tokens.primaryContainer, 0.48)
      : tokens.primary;

  const g3 = isBurgundy
    ? '#B23A5A'
    : tokens.voiceOrbHighlight || tokens.secondary || tokens.primary;

  const glow = isBurgundy
    ? '#F2B6C6'
    : mixHexColors(tokens.voiceOrbHighlight || tokens.primary, 'white', 0.78);

  const accent = isBurgundy
    ? isDark
      ? '#F2B6C6'
      : '#7B1E3A'
    : tokens.primary;

  const pageBg = tokens.background;
  const pageBg2 = tokens.surfaceContainerLow || tokens.surface;

  return {
    '--nv-g1': g1,
    '--nv-g2': g2,
    '--nv-g3': g3,
    '--nv-glow': glow,
    '--nv-g1-rgb': hexToRgbTriplet(g1),
    '--nv-g2-rgb': hexToRgbTriplet(g2),
    '--nv-g3-rgb': hexToRgbTriplet(g3),
    '--nv-glow-rgb': hexToRgbTriplet(glow),
    '--nv-accent': accent,
    '--nv-page-bg': pageBg,
    '--nv-page-bg-2': pageBg2,
    '--g1': g1,
    '--g2': g2,
    '--g3': g3,
    '--glow': glow,
    '--g1-rgb': hexToRgbTriplet(g1),
    '--g2-rgb': hexToRgbTriplet(g2),
    '--g3-rgb': hexToRgbTriplet(g3),
    '--glow-rgb': hexToRgbTriplet(glow),
    '--accent': accent,
    '--page-bg': pageBg,
    '--page-bg-2': pageBg2,
  };
}

export const VOICE_THINKING_SCALES: Record<VoiceThinkingLevel, number> = {
  minimal: 0.82,
  low: 0.92,
  medium: 1.0,
  high: 1.08,
};

export const VOICE_THINKING_MS: Record<VoiceThinkingLevel, number> = {
  minimal: 650,
  low: 1500,
  medium: 2800,
  high: 4600,
};

export const VOICE_IDLE_LEVEL_SQUINT: Record<VoiceThinkingLevel, number> = {
  minimal: 1,
  low: 0.97,
  medium: 0.9,
  high: 0.8,
};

export const VOICE_SPEAK_BOUNCE_BY_LEVEL: Record<VoiceThinkingLevel, number> = {
  minimal: 0.65,
  low: 0.9,
  medium: 1.15,
  high: 1.35,
};

export const VOICE_DART_MS_BY_LEVEL: Record<VoiceThinkingLevel, number> = {
  minimal: 950,
  low: 760,
  medium: 600,
  high: 380,
};

/** Baseline bentuk mata idle per Gaya Bicara (Mockup v14 exact values). */
export const GAYA_BASE_SHAPES: Record<VoicePersonaId, [EyeShapeSpec, EyeShapeSpec]> = {
  santai: [
    { sx: 1, sy: 1, rot: 0, ty: 0, lid: 0 },
    { sx: 1, sy: 1, rot: 0, ty: 0, lid: 0 },
  ],
  fokus: [
    { sx: 1.16, sy: 0.62, rot: 5, ty: 0, lid: 0.4 },
    { sx: 1.16, sy: 0.62, rot: -5, ty: 0, lid: 0.4 },
  ],
  malam: [
    { sx: 1.24, sy: 0.52, rot: -2, ty: 0, lid: 0.46 },
    { sx: 1.24, sy: 0.52, rot: 2, ty: 0, lid: 0.46 },
  ],
};

/** Ekspresi mata listening per Thinking Level (Mockup v14 exact values). */
export const VOICE_LISTENING_BY_LEVEL: Record<VoiceThinkingLevel, [EyeShapeSpec, EyeShapeSpec]> = {
  minimal: [
    { sx: 1.02, sy: 1.04, rot: -2, ty: 0, lid: 0 },
    { sx: 1.02, sy: 1.04, rot: 2, ty: 0, lid: 0 },
  ],
  low: [
    { sx: 1.02, sy: 1.12, rot: -11, ty: 4, lid: 0 },
    { sx: 0.84, sy: 0.6, rot: 8, ty: -7, lid: 0 },
  ],
  medium: [
    { sx: 1.04, sy: 0.95, rot: -6, ty: 2, lid: 0 },
    { sx: 0.9, sy: 0.74, rot: 7, ty: -4, lid: 0 },
  ],
  high: [
    { sx: 1.14, sy: 0.52, rot: 6, ty: 0, lid: 0.36 },
    { sx: 1.14, sy: 0.52, rot: -6, ty: 0, lid: 0.36 },
  ],
};

export const VOICE_EXPR_DEFS: Record<
  VoiceEyeExpression,
  { shape: [EyeShapeSpec, EyeShapeSpec]; arc: 0 | 1 }
> = {
  proud: {
    shape: [
      { sx: 1, sy: 1, rot: 0, ty: 0, lid: 0 },
      { sx: 1, sy: 1, rot: 0, ty: 0, lid: 0 },
    ],
    arc: 0,
  },
  happy: {
    shape: [
      { sx: 1.02, sy: 0.92, rot: -2, ty: 0, lid: 0 },
      { sx: 1.02, sy: 0.92, rot: 2, ty: 0, lid: 0 },
    ],
    arc: 1,
  },
  blissful: {
    shape: [
      { sx: 1.04, sy: 0.9, rot: -2, ty: 0, lid: 0 },
      { sx: 1.04, sy: 0.9, rot: 2, ty: 0, lid: 0 },
    ],
    arc: 1,
  },
  curious: {
    shape: [
      { sx: 1.02, sy: 1.12, rot: -11, ty: 4, lid: 0 },
      { sx: 0.84, sy: 0.6, rot: 8, ty: -7, lid: 0 },
    ],
    arc: 0,
  },
  deepThinking: {
    shape: [
      { sx: 1.28, sy: 0.3, rot: -6, ty: 6, lid: 0 },
      { sx: 0.94, sy: 0.76, rot: 10, ty: -6, lid: 0 },
    ],
    arc: 0,
  },
  focused: {
    shape: [
      { sx: 1.16, sy: 0.46, rot: 7, ty: 0, lid: 0.42 },
      { sx: 1.16, sy: 0.46, rot: -7, ty: 0, lid: 0.42 },
    ],
    arc: 0,
  },
  cozy: {
    shape: [
      { sx: 1.24, sy: 0.52, rot: -2, ty: 0, lid: 0.46 },
      { sx: 1.24, sy: 0.52, rot: 2, ty: 0, lid: 0.46 },
    ],
    arc: 0,
  },
  surprised: {
    shape: [
      { sx: 1.08, sy: 1.14, rot: -2, ty: 0, lid: 0 },
      { sx: 1.08, sy: 1.14, rot: 2, ty: 0, lid: 0 },
    ],
    arc: 0,
  },
  aha: {
    shape: [
      { sx: 1.08, sy: 1.14, rot: -2, ty: 0, lid: 0 },
      { sx: 1.08, sy: 1.14, rot: 2, ty: 0, lid: 0 },
    ],
    arc: 0,
  },
  excited: {
    shape: [
      { sx: 1.1, sy: 1.12, rot: -3, ty: 0, lid: 0 },
      { sx: 1.1, sy: 1.12, rot: 3, ty: 0, lid: 0 },
    ],
    arc: 1,
  },
  shy: {
    shape: [
      { sx: 1.08, sy: 0.85, rot: -4, ty: 0, lid: 0 },
      { sx: 1.08, sy: 0.85, rot: 4, ty: 0, lid: 0 },
    ],
    arc: 1,
  },
};

export const THINKING_DESCRIPTIONS: Record<VoiceThinkingLevel, { title: string; body: string }> = {
  minimal: {
    title: 'Minimal — instan.',
    body: 'Kilasan bubble kecil, mata proud → happy, jawaban satu kalimat.',
  },
  low: {
    title: 'Low — singkat.',
    body: 'Satu icon, mata curious, jawaban ringkas.',
  },
  medium: {
    title: 'Medium — dua tahap.',
    body: 'Icon perintah → bola lampu, deep-thinking → aha, jawaban lebih lengkap.',
  },
  high: {
    title: 'High — mendalam.',
    body: 'Rantai icon perintah → ? → gear → bola lampu, ekspresi bersiklus, teks bertahap di atas mata, jawaban paling detail.',
  },
};

const INTENT_RULES: Array<{
  icon: VoiceIntentIcon;
  pattern: RegExp;
  expression: VoiceEyeExpression;
  thinkStatus: string;
}> = [
  { icon: 'musik', pattern: /\b(musik|lagu|nyanyi|playlist|dengarkan|putar)\b/i, expression: 'blissful', thinkStatus: 'Memilih musik' },
  { icon: 'cuaca', pattern: /\b(cuaca|hujan|panas|mendung|dingin|suhu|ramalan)\b/i, expression: 'cozy', thinkStatus: 'Mengecek cuaca' },
  { icon: 'kode', pattern: /\b(kode|coding|program|aplikasi|website|bug|error|script|studio|bangun|buat app)\b/i, expression: 'focused', thinkStatus: 'Meracik kode' },
  { icon: 'gambar', pattern: /\b(gambar|foto|lukis|ilustrasi|poster|desain|visual)\b/i, expression: 'excited', thinkStatus: 'Melukis gambar' },
  { icon: 'dokumen', pattern: /\b(dokumen|pdf|ringkas|ringkasan|artikel|file|laporan|surat)\b/i, expression: 'deepThinking', thinkStatus: 'Membaca dokumen' },
  { icon: 'riset', pattern: /\b(riset|cari|carikan|berita|info|informasi|sumber|referensi|terbaru)\b/i, expression: 'focused', thinkStatus: 'Meriset sumber' },
  { icon: 'hitung', pattern: /\b(hitung|berapa|kalkulator|tambah|kurang|kali|bagi|persen)\b|%|\d+\s*[+\-x*/]/i, expression: 'focused', thinkStatus: 'Menghitung' },
  { icon: 'cerita', pattern: /\b(cerita|dongeng|kisah|cinta|puisi|syair)\b/i, expression: 'shy', thinkStatus: 'Mengarang cerita' },
  { icon: 'ide', pattern: /\b(ide|konten|rencana|gagasan|brainstorm|saran|usul)\b/i, expression: 'aha', thinkStatus: 'Meramu ide' },
  { icon: 'tanya', pattern: /\b(kenapa|mengapa|bagaimana|apa|siapa|kapan|dimana|di mana)\b|\?/i, expression: 'curious', thinkStatus: 'Mencari jawaban' },
];

export function detectVoiceIntent(prompt: string): {
  icon: VoiceIntentIcon;
  expression: VoiceEyeExpression;
  thinkStatus: string;
} {
  const text = prompt.trim();
  for (const rule of INTENT_RULES) {
    if (rule.pattern.test(text)) {
      return { icon: rule.icon, expression: rule.expression, thinkStatus: rule.thinkStatus };
    }
  }
  return { icon: 'tanya', expression: 'curious', thinkStatus: 'Mencari jawaban' };
}

export interface ThinkingStep {
  label: string;
  icon: VoiceThoughtIcon;
  expression: VoiceEyeExpression;
  holdMs: number;
}

/** Rantai berpikir per Thinking Level sesuai Mockup v14. */
export function thinkingChain(
  level: VoiceThinkingLevel | undefined,
  intent: { icon: VoiceIntentIcon; expression: VoiceEyeExpression; thinkStatus?: string }
): ThinkingStep[] {
  const baseStatus = intent.thinkStatus || 'Memikirkan';
  switch (level) {
    case 'high':
      return [
        { label: 'Memahami perintah…', icon: intent.icon, expression: 'deepThinking', holdMs: 1200 },
        { label: 'Menimbang pilihan…', icon: 'tanya', expression: 'focused', holdMs: 1200 },
        { label: 'Menyusun jawaban…', icon: 'gear', expression: 'deepThinking', holdMs: 1200 },
        { label: 'Aha, ketemu!', icon: 'ide', expression: 'excited', holdMs: 1000 },
      ];
    case 'medium':
      return [
        { label: `${baseStatus} · Medium`, icon: intent.icon, expression: 'deepThinking', holdMs: 1500 },
        { label: 'Menyusun jawaban…', icon: 'ide', expression: 'aha', holdMs: 1300 },
      ];
    case 'low':
      return [
        { label: `${baseStatus} · Low`, icon: intent.icon, expression: 'curious', holdMs: 1500 },
      ];
    default:
      return [
        { label: `${baseStatus} · Minimal`, icon: intent.icon, expression: 'proud', holdMs: 650 },
      ];
  }
}

export function voiceGreeting(nickname: string, date = new Date()): { headline: string; sub: string } {
  const hour = date.getHours();
  const part =
    hour < 11
      ? 'Selamat pagi'
      : hour < 15
        ? 'Selamat siang'
        : hour < 19
          ? 'Selamat sore'
          : 'Selamat malam';
  const name = nickname.trim() || 'Ferry';
  const variants = [
    'Mau ngobrol apa hari ini?',
    'Ada yang bisa kubantu?',
    'Ceritakan saja, aku mendengarkan.',
    'Mau mulai dari mana?',
  ];
  const sub = variants[date.getDate() % variants.length];
  return { headline: `${part}, ${name}.`, sub };
}

/**
 * Potong subtitle menjadi chunk pendek bergantian (Mockup v14 exact algorithm):
 * - maksimal 7 kata per chunk
 * - pecah di akhir kalimat (. ! ? …) jika chunk >= 4 kata
 * - rebalance orphan: jika chunk terakhir <= 2 kata dan chunk sebelumnya > 4 kata,
 *   tarik kata dari akhir chunk sebelumnya agar seimbang.
 */
export function chunkSubtitle(text: string, maxWords = 7): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const chunks: string[][] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= maxWords || (/[.!?…]$/.test(w) && cur.length >= 4)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) {
    if (cur.length <= 2 && chunks.length && chunks[chunks.length - 1].length > 4) {
      const prev = chunks[chunks.length - 1];
      const move = Math.ceil((prev.length + cur.length) / 2) - cur.length;
      if (move > 0) {
        cur = prev.splice(prev.length - move, move).concat(cur);
      }
    }
    chunks.push(cur);
  }
  return chunks.map((c) => c.join(' '));
}

/** Hitung durasi jeda karaoke per kata mengikuti tempo suara dan tanda baca (v14). */
export function stageWordDelayMs(word: string, mode: 'listen' | 'speak', rate = 1): number {
  const safeRate = Math.max(0.7, Math.min(1.6, rate || 1));
  let d = mode === 'listen' ? 460 : (330 + word.length * 26) / safeRate;
  if (/\.\.\.$|…$/.test(word)) d += 460 / safeRate;
  else if (/[.!?]$/.test(word)) d += 420 / safeRate;
  else if (/,$/.test(word)) d += 210 / safeRate;
  return d;
}
