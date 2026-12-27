// Auto-extracted from approved Canvas prototype (Preview-Profil-NawakAi.html)
// Zero drift between Canvas preview and production React 19 bundle.

export type ProfileScreen = 'menu' | 'detail' | 'security' | 'lang';
export type AvatarMode = 'mascot' | 'initials';
export type AgeGroup = 'under18' | 'adult';

export const AVATAR_PRESET_STORAGE_KEY = 'nawakai_avatar_preset_local';
export const AVATAR_UPDATED_EVENT = 'nawak-avatar-updated';

export interface MascotExprItem {
  key: string;
  label: string;
  whiteSrc: string;
  navySrc: string;
  /** Backwards-compatible alias pointing to white eyes WebP */
  src: string;
}

export interface LanguageItem {
  code: string;
  flag?: string;
  name: string;
  sub: string;
  short: string;
}

export interface CountryItem {
  code: string;
  flag: string;
  name: string;
}

export interface PasswordEval {
  len: boolean;
  up: boolean;
  lo: boolean;
  num: boolean;
  sym: boolean;
  score: number;
  label: string;
  match: boolean;
  valid: boolean;
}


const eyeItem = (key: string, label: string, file: string): MascotExprItem => ({
  key,
  label,
  whiteSrc: `/assets/nawakai/eyes/webp-white/${file}`,
  navySrc: `/assets/nawakai/eyes/webp-navy/${file}`,
  src: `/assets/nawakai/eyes/webp-white/${file}`,
});

export const MASCOT_EXPRS: MascotExprItem[] = [
  eyeItem('happy',    'Ramah',     '01_happy_squish.webp'),
  eyeItem('wink',     'Ceria',     '04_cheeky_wink.webp'),
  eyeItem('curious',  'Penasaran', '02_curious_lean.webp'),
  eyeItem('excited',  'Antusias',  '16_laughing_out_loud.webp'),
  eyeItem('proud',    'Sigap',     '15_proud_steady.webp'),
  eyeItem('cozy',     'Santai',    '09_cozy_half_lidded.webp'),
  eyeItem('thinking', 'Mikir',     '19_deep_thinking.webp'),
  eyeItem('aha',      'Aha!',      '14_curious_up_peek.webp'),
];

const LEGACY_EXPR_ALIASES: Record<string, string> = {
  curiousUp: 'curious',
  blissful: 'cozy',
};

export function normalizeMascotExprKey(exprKey: string | null | undefined): string {
  if (!exprKey) return MASCOT_EXPRS[0].key;
  const mapped = LEGACY_EXPR_ALIASES[exprKey] ?? exprKey;
  return MASCOT_EXPRS.some((e) => e.key === mapped) ? mapped : MASCOT_EXPRS[0].key;
}

export function getMascotExprItem(exprKey: string | null | undefined): MascotExprItem {
  const key = normalizeMascotExprKey(exprKey);
  return MASCOT_EXPRS.find((e) => e.key === key) ?? MASCOT_EXPRS[0];
}

export function parseAvatarPreset(preset: string | null | undefined): {
  avatarMode: AvatarMode;
  mascotExpr: string;
} {
  if (preset === 'initials') {
    return { avatarMode: 'initials', mascotExpr: MASCOT_EXPRS[0].key };
  }
  if (typeof preset === 'string' && preset.startsWith('mascot:')) {
    return { avatarMode: 'mascot', mascotExpr: normalizeMascotExprKey(preset.slice(7)) };
  }
  return { avatarMode: 'mascot', mascotExpr: MASCOT_EXPRS[0].key };
}

export const REGIONAL_LANGS: LanguageItem[] = [
  { code: 'JV', name: 'Basa Jawa', sub: 'Ngoko · Krama · Malangan', short: 'Jawa' }
];

export const NATIONAL_LANGS: LanguageItem[] = [
  { code: 'ID', flag: '🇮🇩', name: 'Bahasa Indonesia', sub: 'Indonesia',        short: 'Indonesia' },
  { code: 'EN', flag: '🇺🇸', name: 'English',          sub: 'English (Global)', short: 'English' },
  { code: 'MS', flag: '🇲🇾', name: 'Bahasa Melayu',    sub: 'Melayu',           short: 'Melayu' },
  { code: 'JA', flag: '🇯🇵', name: 'Bahasa Jepang',    sub: '日本語',            short: 'Jepang' },
  { code: 'KO', flag: '🇰🇷', name: 'Bahasa Korea',     sub: '한국어',            short: 'Korea' },
  { code: 'ZH', flag: '🇨🇳', name: 'Bahasa Mandarin',  sub: '简体中文',          short: 'Mandarin' },
  { code: 'AR', flag: '🇸🇦', name: 'Bahasa Arab',      sub: 'العربية',           short: 'Arab' },
  { code: 'ES', flag: '🇪🇸', name: 'Bahasa Spanyol',   sub: 'Español',          short: 'Spanyol' }
];

export const COUNTRIES: CountryItem[] = [
  { code: '+62',  flag: '🇮🇩', name: 'Indonesia' },
  { code: '+60',  flag: '🇲🇾', name: 'Malaysia' },
  { code: '+65',  flag: '🇸🇬', name: 'Singapura' },
  { code: '+673', flag: '🇧🇳', name: 'Brunei' },
  { code: '+1',   flag: '🇺🇸', name: 'Amerika Serikat' },
  { code: '+44',  flag: '🇬🇧', name: 'Inggris' },
  { code: '+61',  flag: '🇦🇺', name: 'Australia' },
  { code: '+81',  flag: '🇯🇵', name: 'Jepang' },
  { code: '+82',  flag: '🇰🇷', name: 'Korea Selatan' },
  { code: '+966', flag: '🇸🇦', name: 'Arab Saudi' }
];

export function formatLocalGroups(raw: string): string {
  const d = raw.replace(/\D/g, '').replace(/^0+/, '').slice(0, 13);
  if (!d) return '';
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

export function evalPasswordStrength(pw: string, confirm: string): PasswordEval {
  const len = pw.length >= 8;
  const up = /[A-Z]/.test(pw);
  const lo = /[a-z]/.test(pw);
  const num = /\d/.test(pw);
  const sym = /[^A-Za-z0-9]/.test(pw);
  const score = [len, up, lo, num, sym].filter(Boolean).length;
  const labels = ['', 'Sangat Lemah', 'Lemah', 'Cukup', 'Hampir Kuat', 'Kuat'];
  const match = confirm.length > 0 && pw === confirm;
  return {
    len,
    up,
    lo,
    num,
    sym,
    score,
    label: labels[score] || 'Belum diisi',
    match,
    valid: score === 5 && match,
  };
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'FS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
