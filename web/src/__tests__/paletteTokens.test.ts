import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_COLOR_THEMES, OFFICIAL_NAWAKAI_COLOR_THEMES, resolvePaletteTheme, resolveLauncherIconGradient } from '../theme/tokens';
test('16 palet utuh, id unik',()=>{assert.equal(ALL_COLOR_THEMES.length,16);assert.equal(new Set(ALL_COLOR_THEMES.map(t=>t.id)).size,16)});
test('official burgundy terpisah di depan',()=>{assert.deepEqual(OFFICIAL_NAWAKAI_COLOR_THEMES.map(t=>t.id),['burgundy_klasik','burgundy_emas']);assert.deepEqual(ALL_COLOR_THEMES.slice(0,2).map(t=>t.id),['burgundy_klasik','burgundy_emas'])});
test('id strip lama onboarding terpetakan',()=>{assert.equal(resolvePaletteTheme('burgundy-klasik').id,'burgundy_klasik');assert.equal(resolvePaletteTheme('burgundy-emas').id,'burgundy_emas')});
test('gradient launcher official',()=>{assert.match(resolveLauncherIconGradient('burgundy_klasik'),/#9E1B32/);assert.match(resolveLauncherIconGradient('burgundy_emas'),/#8C2438/)});
