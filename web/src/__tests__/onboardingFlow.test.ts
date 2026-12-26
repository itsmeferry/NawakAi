import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  ONBOARDING_PAGES, ONBOARDING_PALETTES, isOfficialPalette, isValidPalette,
  nextSetupStep, resolveOnboardingFinish, shouldShowOnboarding,
} from '../services/onboardingFlow';

test('4 fitur unggulan saja', () => {
  assert.deepEqual([...ONBOARDING_PAGES], ['NawakVoice', 'NawakImage', 'NawakVideo', 'NawakAgent']);
});
test('16 palet, 2 Official Burgundy di depan', () => {
  assert.equal(ONBOARDING_PALETTES.length, 16);
  assert.equal(ONBOARDING_PALETTES[0], 'burgundy_klasik');
  assert.equal(ONBOARDING_PALETTES[1], 'burgundy_emas');
  assert.ok(isOfficialPalette('burgundy_klasik'));
  assert.ok(!isOfficialPalette('burgundy'));
  assert.ok(isValidPalette('material_you'));
  assert.ok(!isValidPalette('burgundy-klasik'));
});
test('tampil hanya login + belum selesai / replay', () => {
  assert.equal(shouldShowOnboarding({ isAuthResolved: false, isAuthenticated: true, onboardingCompleted: false, isReplayOnboarding: false }), false);
  assert.equal(shouldShowOnboarding({ isAuthResolved: true, isAuthenticated: false, onboardingCompleted: false, isReplayOnboarding: false }), false);
  assert.equal(shouldShowOnboarding({ isAuthResolved: true, isAuthenticated: true, onboardingCompleted: false, isReplayOnboarding: false }), true);
  assert.equal(shouldShowOnboarding({ isAuthResolved: true, isAuthenticated: true, onboardingCompleted: true, isReplayOnboarding: false }), false);
  assert.equal(shouldShowOnboarding({ isAuthResolved: true, isAuthenticated: true, onboardingCompleted: true, isReplayOnboarding: true }), true);
});
test('selesai & lewati menandai completed, replace ke Beranda', () => {
  for (const action of ['selesai', 'lewati'] as const) {
    const p = resolveOnboardingFinish({ action, isReplayOnboarding: false, onboardingCompletedBefore: false });
    assert.equal(p.markCompleted, true);
    assert.equal(p.onboardingCompletedAfter, true);
    assert.equal(p.returnTo, 'beranda');
    assert.equal(p.navigation, 'replace');
  }
});
test('replay tidak mengubah status akun', () => {
  const p = resolveOnboardingFinish({ action: 'selesai', isReplayOnboarding: true, onboardingCompletedBefore: true });
  assert.equal(p.markCompleted, false);
  assert.equal(p.onboardingCompletedAfter, true);
  assert.equal(p.returnTo, 'pengaturan');
});
test('setup bahasa -> warna -> selesai', () => {
  assert.equal(nextSetupStep('language'), 'colour');
  assert.equal(nextSetupStep('colour'), null);
});

test('setup: bahasa berkelompok + Palet Warna reuse Personalisasi & Tema', () => {
  const flow = readFileSync(new URL('../components/OnboardingFlow.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../components/nawak-onboarding.css', import.meta.url), 'utf8');
  assert.ok(flow.includes('PersonalizationView'));
  assert.ok(flow.includes('hideHeader={true}'));
  assert.ok(flow.includes('hideInteraction={true}'));
  assert.ok(!flow.includes('PaletteSelectionCards'));
  assert.ok(flow.indexOf('Bahasa Daerah') < flow.indexOf('Bahasa Negara'));
  assert.ok(!flow.includes('className="tick"'));
  assert.ok(!flow.includes('className="dot"'));
  assert.ok(css.includes('background:rgba(0, 0, 0, 0.34)'));
  assert.ok(css.includes('padding-bottom:calc(112px + env(safe-area-inset-bottom, 0px))'));
  assert.ok(css.includes('.opt-check'));
});
