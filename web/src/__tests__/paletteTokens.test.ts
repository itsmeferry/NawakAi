import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_COLOR_THEMES, LAUNCHER_ICON_GRADIENTS, OFFICIAL_NAWAKAI_COLOR_THEMES, OFFICIAL_NAWAKAI_THEME_IDS, resolvePaletteTheme, resolveLauncherIconGradient } from '../theme/tokens';
test('16 palet utuh, id unik',()=>{assert.equal(ALL_COLOR_THEMES.length,16);assert.equal(new Set(ALL_COLOR_THEMES.map(t=>t.id)).size,16)});
test('official burgundy terpisah di depan',()=>{assert.deepEqual(OFFICIAL_NAWAKAI_COLOR_THEMES.map(t=>t.id),['burgundy_klasik','burgundy_emas']);assert.deepEqual(OFFICIAL_NAWAKAI_THEME_IDS,['burgundy_klasik','burgundy_emas','burgundy']);assert.deepEqual(ALL_COLOR_THEMES.slice(0,2).map(t=>t.id),['burgundy_klasik','burgundy_emas'])});
test('id strip lama onboarding terpetakan',()=>{assert.equal(resolvePaletteTheme('burgundy-klasik').id,'burgundy_klasik');assert.equal(resolvePaletteTheme('burgundy-emas').id,'burgundy_emas')});
test('gradient launcher official',()=>{assert.match(resolveLauncherIconGradient('burgundy_klasik'),/#9E1B32/);assert.match(resolveLauncherIconGradient('burgundy_emas'),/#8C2438/)});
test('gradient launcher 16 palet lengkap',()=>{for(const t of ALL_COLOR_THEMES){assert.ok(LAUNCHER_ICON_GRADIENTS[t.id],t.id);assert.match(resolveLauncherIconGradient(t.id),/linear-gradient/)}assert.equal(Object.keys(LAUNCHER_ICON_GRADIENTS).length,16)});
