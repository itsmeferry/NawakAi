import React from 'react';
import { Check } from 'lucide-react';
import {
  ALL_COLOR_THEMES,
  OFFICIAL_NAWAKAI_COLOR_THEMES,
  OFFICIAL_NAWAKAI_THEME_IDS,
  hexToRgbTriplet,
} from '../theme/tokens';
import type { AppColorTheme, AppColorThemeId } from '../types/nawakai';

/**
 * Pilihan warna identik onboarding ACC: kartu 2 kolom, section
 * Official NawakAi (Burgundy Klasik/Emas, badge OFFICIAL) terpisah
 * di atas, 14 palet lain di bawah, preview pill + 3 dot, deskripsi,
 * terpilih = border aksen + check lingkaran kanan atas.
 * Dipakai Settings Personalisasi & Tema; onboarding memakai
 * komponen yang sama (langkah 5) agar tidak drift.
 */

// Urutan 14 palet lain persis mockup onboarding ACC.
export const PALETTE_CARD_OTHER_ORDER: AppColorThemeId[] = [
  'burgundy',
  'sky',
  'slate',
  'twilight',
  'elan',
  'fae_opal',
  'sky_cyan',
  'periwinkle_indigo',
  'aqua_turquoise',
  'vibrant_azure',
  'mint_seafoam',
  'warm_butter',
  'coral_salmon',
  'material_you',
];

export const OTHER_COLOR_THEMES: AppColorTheme[] = PALETTE_CARD_OTHER_ORDER.map(
  (id) => ALL_COLOR_THEMES.find((theme) => theme.id === id) as AppColorTheme
).filter((t) => Boolean(t) && !OFFICIAL_NAWAKAI_THEME_IDS.includes(t.id));

const cleanDescription = (theme: AppColorTheme): string =>
  theme.subtitle.replace(/\s*\([^)]*\)\s*$/, '').trim();

const PaletteCard: React.FC<{
  theme: AppColorTheme;
  official: boolean;
  selected: boolean;
  onSelect: (id: AppColorThemeId) => void;
}> = ({ theme, official, selected, onSelect }) => {
  const description = cleanDescription(theme);
  const [deep, mid, bright] = [
    theme.swatchHexes[0] ?? theme.accentHex,
    theme.swatchHexes[2] ?? theme.accentHex,
    theme.swatchHexes[3] ?? theme.ringColor,
  ];
  const accent = official ? theme.swatchHexes[4] ?? theme.ringColor : theme.ringColor;
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${theme.name}${official ? ' — Official NawakAi' : ''} — ${description}`}
      onClick={() => onSelect(theme.id)}
      className={`nawak-pal-card${selected ? ' nawak-pal-card-on' : ''}`}
      style={
        {
          '--p1': deep,
          '--p2': mid,
          '--p3': bright,
          '--pa': accent,
          '--p2-rgb': hexToRgbTriplet(mid),
          '--pa-rgb': hexToRgbTriplet(accent),
        } as React.CSSProperties
      }
    >
      <span className="nawak-pal-name">{theme.name}</span>
      <span className="nawak-pal-check" aria-hidden="true">
        <Check strokeWidth={3.2} />
      </span>
      {official && <span className="nawak-official-badge">OFFICIAL</span>}
      <span className="nawak-pal-preview" aria-hidden="true">
        <span className="nawak-pal-bar">
          <i />
        </span>
        <span className="nawak-pal-dot" style={{ background: accent }} />
        <span className="nawak-pal-dot" style={{ background: bright }} />
        <span
          className="nawak-pal-dot"
          style={{ background: accent, opacity: .55 }}
        />
      </span>
      <span className="nawak-pal-desc">{description}</span>
    </button>
  );
};

export const PaletteSelectionCards: React.FC<{
  selectedId: AppColorThemeId;
  onSelect: (id: AppColorThemeId) => void;
  isEn?: boolean;
}> = ({ selectedId, onSelect, isEn = false }) => (
  <div>
    <div className="nawak-pal-sec nawak-pal-sec-official">
      <div className="nawak-pal-head">
        <b>Official NawakAi</b>
        <small>{isEn ? '3 official variants' : '3 varian resmi'}</small>
      </div>
      <div className="nawak-pal-grid">
        {ALL_COLOR_THEMES.filter((t) => OFFICIAL_NAWAKAI_THEME_IDS.includes(t.id)).map((theme) => (
          <PaletteCard
            key={theme.id}
            theme={theme}
            official
            selected={selectedId === theme.id}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
    <div className="nawak-pal-sec">
      <div className="nawak-pal-head">
        <b>{isEn ? 'Colour Palettes' : 'Palet Warna'}</b>
        <small>{isEn ? '13 options' : '13 pilihan'}</small>
      </div>
      <div className="nawak-pal-grid">
        {OTHER_COLOR_THEMES.filter(
          (theme) => !OFFICIAL_NAWAKAI_THEME_IDS.includes(theme.id)
        ).map((theme) => (
          <PaletteCard
            key={theme.id}
            theme={theme}
            official={false}
            selected={selectedId === theme.id}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  </div>
);
