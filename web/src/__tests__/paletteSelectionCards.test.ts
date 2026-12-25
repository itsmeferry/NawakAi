import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ALL_COLOR_THEMES,
  OFFICIAL_NAWAKAI_COLOR_THEMES,
  OFFICIAL_NAWAKAI_THEME_IDS,
} from '../theme/tokens';
import { OTHER_COLOR_THEMES, PALETTE_CARD_OTHER_ORDER } from '../components/PaletteSelectionCards';

test('official 3 + lain 13 = 16 utuh seperti onboarding', () => {
  assert.deepEqual(
    OFFICIAL_NAWAKAI_COLOR_THEMES.map((t) => t.id),
    ['burgundy_klasik', 'burgundy_emas']
  );
  assert.deepEqual(OFFICIAL_NAWAKAI_THEME_IDS,['burgundy_klasik','burgundy_emas','burgundy']);
  assert.equal(OTHER_COLOR_THEMES.length, 13);
  assert.equal(OFFICIAL_NAWAKAI_THEME_IDS.length + OTHER_COLOR_THEMES.length, 16);
  assert.equal(new Set(ALL_COLOR_THEMES.map((t) => t.id)).size, 16);
});

test('urutan 13 palet lain tanpa official', () => {
  assert.deepEqual(OTHER_COLOR_THEMES.map((t) => t.id), PALETTE_CARD_OTHER_ORDER.filter((id) => !OFFICIAL_NAWAKAI_THEME_IDS.includes(id)));
  assert.equal(OTHER_COLOR_THEMES[12].id, 'material_you');
  for (const id of OFFICIAL_NAWAKAI_THEME_IDS) {
    assert.ok(!OTHER_COLOR_THEMES.map((t) => t.id).includes(id));
  }
});

test('Palet Maskot Android 17 sudah tidak ada di Settings/AppContext/CSS', () => {
  const settings = readFileSync(new URL('../components/SettingsViews.tsx', import.meta.url), 'utf8');
  const appContext = readFileSync(new URL('../state/AppContext.tsx', import.meta.url), 'utf8');
  const css = readFileSync(
    new URL('../styles/nawakai-android17-m3-expressive.css', import.meta.url),
    'utf8'
  );
  const voiceCss = readFileSync(new URL('../styles/nawakvoice-v14.css', import.meta.url), 'utf8');
  assert.ok(!settings.includes('Palet Maskot'));
  assert.ok(!settings.includes('mascotPalette'));
  assert.ok(!appContext.includes('MASCOT_PALETTE_TOKENS'));
  assert.ok(!css.includes('data-nawak-palette'));
  assert.ok(!voiceCss.includes('data-nawak-palette'));
  assert.ok(settings.includes('PersonalizationView'));
});
