// Auto-extracted from approved Canvas prototype (Preview-Personalisasi-Tema-NawakAi.html)
// Grounded directly in https://github.com/itsmeferry/NawakAi web/src/theme/tokens.ts

export type ThemeMode = 'system' | 'light' | 'dark';
export type SurfaceStyle = 'solid' | 'glass';
export type PaletteCategory = 'all' | 'official' | 'warm' | 'cool' | 'dynamic';

export interface ThemePaletteCardItem {
  id: string;
  name: string;
  desc: string;
  cat: Exclude<PaletteCategory, 'all'>;
  deep: string;
  mid: string;
  primary: string;
  sec: string;
  hi: string;
  ring: string;
  darkInk: boolean;
}

export interface WallpaperSeedItem {
  label: string;
  hex: string;
}

export const OFFICIAL_THEMES: ThemePaletteCardItem[] = [
    {
      id: 'burgundy_klasik',
      name: 'Burgundy Klasik',
      desc: 'Burgundy & rose elegan',
      cat: 'official',
      deep: '#2B060E', mid: '#6E0F22', primary: '#9E1B32', sec: '#E5486B', hi: '#FF8FAB', ring: '#FF8FAB', darkInk: true
    },
    {
      id: 'burgundy_emas',
      name: 'Burgundy Emas',
      desc: 'Burgundy & emas mewah',
      cat: 'official',
      deep: '#20060D', mid: '#4A0E1C', primary: '#8C2438', sec: '#E8C476', hi: '#FFF3D6', ring: '#E8C476', darkInk: true
    },
    {
      id: 'burgundy',
      name: 'Burgundi',
      desc: 'Deep Burgundy',
      cat: 'official',
      deep: '#4A0E23', mid: '#7B1E3A', primary: '#B23A5A', sec: '#E06C8E', hi: '#F2B6C6', ring: '#F2B6C6', darkInk: true
    }
  ];

export const OTHER_THEMES: ThemePaletteCardItem[] = [
    { id: 'sky',               name: 'Sky',               desc: 'Udara & Samudra',          cat: 'cool',    deep: '#04202E', mid: '#0F5E83', primary: '#1786B4', sec: '#4FB3DA', hi: '#E1F2FA', ring: '#7DD3FC', darkInk: true },
    { id: 'slate',             name: 'Slate',             desc: 'Obsidian & Platinum',      cat: 'cool',    deep: '#06141B', mid: '#11212D', primary: '#253745', sec: '#4A5C6A', hi: '#CCD0CF', ring: '#9BA8AB', darkInk: true },
    { id: 'twilight',          name: 'Twilight',          desc: 'Indigo & Orchid',          cat: 'cool',    deep: '#0E1B48', mid: '#27425D', primary: '#87A7D0', sec: '#C18DB4', hi: '#E2CAD8', ring: '#C18DB4', darkInk: true },
    { id: 'elan',              name: 'Elan',              desc: 'Burgundy & Ivory',         cat: 'warm',    deep: '#531B24', mid: '#6A2931', primary: '#C6B7A2', sec: '#E7D8C3', hi: '#F3ECE2', ring: '#E7D8C3', darkInk: true },
    { id: 'fae_opal',          name: 'Fae Opal',          desc: 'Opal, Fae Fruit & Thorn',  cat: 'warm',    deep: '#2D1036', mid: '#6B0733', primary: '#6850AD', sec: '#D97352', hi: '#F0B6A2', ring: '#D97352', darkInk: true },
    { id: 'sky_cyan',          name: 'Sky Cyan',          desc: 'Azure Breeze',             cat: 'cool',    deep: '#0A3548', mid: '#7ABDF4', primary: '#7DD6F6', sec: '#7590F7', hi: '#C9EEFC', ring: '#7DD6F6', darkInk: true },
    { id: 'periwinkle_indigo', name: 'Periwinkle Indigo', desc: 'Cosmic Flow',              cat: 'cool',    deep: '#1B1F54', mid: '#6A9AEE', primary: '#797EF6', sec: '#50CDE1', hi: '#D4D6FE', ring: '#797EF6', darkInk: false },
    { id: 'aqua_turquoise',    name: 'Aqua Turquoise',    desc: 'Reef Current',             cat: 'cool',    deep: '#073A3D', mid: '#3FD0E3', primary: '#4ADEDE', sec: '#23B3E8', hi: '#C8F7F7', ring: '#4ADEDE', darkInk: true },
    { id: 'vibrant_azure',     name: 'Vibrant Azure',     desc: 'Electric Deep',            cat: 'cool',    deep: '#0B2152', mid: '#1A87D9', primary: '#1AA7EC', sec: '#2048A8', hi: '#AEE1FA', ring: '#4BC2FF', darkInk: true },
    { id: 'mint_seafoam',      name: 'Mint Seafoam',      desc: 'Botanical Dew',            cat: 'cool',    deep: '#10362D', mid: '#9AE4C3', primary: '#86E3CE', sec: '#BFE8AC', hi: '#DCF7E9', ring: '#86E3CE', darkInk: true },
    { id: 'warm_butter',       name: 'Warm Butter',       desc: 'Sunbeam Peach',            cat: 'warm',    deep: '#472B10', mid: '#FEA084', primary: '#FFDD95', sec: '#FCCB91', hi: '#FFF2CE', ring: '#FFDD95', darkInk: true },
    { id: 'coral_salmon',      name: 'Coral Salmon',      desc: 'Blossom Warmth',           cat: 'warm',    deep: '#451A1C', mid: '#DAA1C2', primary: '#FC887B', sec: '#F2908F', hi: '#FFD1CA', ring: '#FC887B', darkInk: true },
    { id: 'material_you',      name: 'Material You',      desc: 'Wallpaper Dynamic Seed',   cat: 'dynamic', deep: '#1E3A8A', mid: '#2563EB', primary: '#60A5FA', sec: '#93C5FD', hi: '#EFF6FF', ring: '#60A5FA', darkInk: true }
  ];

export const MATERIAL_YOU_SEEDS: WallpaperSeedItem[] = [
    { label: 'Pixel Blue', hex: '#2563EB' },
    { label: 'Sky Cyan', hex: '#7DD6F6' },
    { label: 'Periwinkle Indigo', hex: '#797EF6' },
    { label: 'Aqua Turquoise', hex: '#4ADEDE' },
    { label: 'Vibrant Azure', hex: '#1AA7EC' },
    { label: 'Mint Seafoam', hex: '#86E3CE' },
    { label: 'Emerald Sage', hex: '#10B981' },
    { label: 'Teal Lagoon', hex: '#0D9488' },
    { label: 'Lavender Orchid', hex: '#A855F7' },
    { label: 'Rosewood Berry', hex: '#E11D48' },
    { label: 'Coral Salmon', hex: '#FC887B' },
    { label: 'Amber Sunset', hex: '#F59E0B' },
    { label: 'Warm Butter', hex: '#FFDD95' },
    { label: 'Cobalt Royal', hex: '#4338CA' },
    { label: 'Burgundi', hex: '#7B1E3A' }
  ];

export const ALL_THEMES: ThemePaletteCardItem[] = [...OFFICIAL_THEMES, ...OTHER_THEMES];

/** Campur dua hex solid di JS (pengganti CSS campur-warna CSS yang tidak aman di WebView Android lama). weight = porsi hexA 0..1. */
export function mixHex(hexA: string, hexB: string, weight: number): string {
  const parse = (hex: string) => {
    const c = hex.replace('#', '');
    return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  };
  const a = parse(hexA);
  const b = parse(hexB);
  const w = Math.max(0, Math.min(1, weight));
  return `#${a.map((v, i) => Math.round(v * w + b[i] * (1 - w)).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Hex -> rgba() solid-alpha (pengganti campur-warna CSS ke transparent). */
export function hexToRgba(hex: string, alpha: number): string {
  const c = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const c = hex.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16) / 255;
  const g = parseInt(c.slice(2, 4), 16) / 255;
  const b = parseInt(c.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    const col = lig - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * col).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}
