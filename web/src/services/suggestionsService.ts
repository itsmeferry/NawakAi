import { bffClient } from './bffClient';

export type SuggestionSurface = 'NGOBROL' | 'STUDIO';

export interface SuggestionPill {
  id: string;
  label: string;
  icon: string;
  surface: SuggestionSurface;
  starterText: string;
}

const CACHE_KEY_PREFIX = 'nawakai_suggestions_cache_v1_';

export const DEFAULT_SUGGESTIONS: Record<SuggestionSurface, SuggestionPill[]> = {
  NGOBROL: [
    {
      id: 'seed-ngobrol-rangkum-cepat',
      label: 'Rangkum Cepat',
      icon: 'file-text',
      surface: 'NGOBROL',
      starterText: 'Rangkum poin penting dari: ',
    },
    {
      id: 'seed-ngobrol-susun-todo',
      label: 'Susun To-Do',
      icon: 'check-square',
      surface: 'NGOBROL',
      starterText: 'Susun to-do prioritas untuk: ',
    },
    {
      id: 'seed-ngobrol-bantu-balas',
      label: 'Bantu Balas',
      icon: 'message-square',
      surface: 'NGOBROL',
      starterText: 'Bantu buatkan balasan sopan untuk pesan: ',
    },
    {
      id: 'seed-ngobrol-cek-fakta',
      label: 'Cek Fakta',
      icon: 'search',
      surface: 'NGOBROL',
      starterText: 'Cek kebenaran dan konteks dari: ',
    },
    {
      id: 'seed-ngobrol-tulis-caption',
      label: 'Buat Caption',
      icon: 'lightbulb',
      surface: 'NGOBROL',
      starterText: 'Buatkan 3 caption menarik tentang: ',
    },
  ],
  STUDIO: [
    {
      id: 'seed-studio-buat-webapp',
      label: 'Buat Web App',
      icon: 'globe',
      surface: 'STUDIO',
      starterText: 'Buat aplikasi web untuk ',
    },
    {
      id: 'seed-studio-game-2d',
      label: 'Game 2D Cepat',
      icon: 'gamepad-2',
      surface: 'STUDIO',
      starterText: 'Buat game 2D sederhana bertema ',
    },
    {
      id: 'seed-studio-audit-kode',
      label: 'Audit Kode',
      icon: 'shield-check',
      surface: 'STUDIO',
      starterText: 'Audit dan perbaiki masalah pada kode: ',
    },
    {
      id: 'seed-studio-desain-ui',
      label: 'Desain UI',
      icon: 'layout',
      surface: 'STUDIO',
      starterText: 'Rancang tampilan UI modern untuk ',
    },
    {
      id: 'seed-studio-skema-sql',
      label: 'Skema SQL',
      icon: 'database',
      surface: 'STUDIO',
      starterText: 'Buat skema database SQL untuk ',
    },
  ],
};

export function loadCachedSuggestions(surface: SuggestionSurface): SuggestionPill[] {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${surface}`);
    if (!raw) return DEFAULT_SUGGESTIONS[surface];
    const parsed = JSON.parse(raw) as SuggestionPill[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SUGGESTIONS[surface];
}

export async function fetchSuggestions(surface: SuggestionSurface): Promise<SuggestionPill[]> {
  try {
    const root = bffClient.resolveServerRootUrl();
    const res = await fetch(`${root}/api/suggestions?surface=${surface}`);
    if (!res.ok) return loadCachedSuggestions(surface);
    const data = (await res.json()) as { pills?: SuggestionPill[] };
    if (Array.isArray(data.pills) && data.pills.length > 0) {
      try {
        localStorage.setItem(`${CACHE_KEY_PREFIX}${surface}`, JSON.stringify(data.pills));
      } catch {
        // Ignore quota errors
      }
      return data.pills;
    }
  } catch {
    // Offline/preview fallback
  }
  return loadCachedSuggestions(surface);
}
