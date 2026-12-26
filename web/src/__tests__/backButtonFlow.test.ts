import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveBackAction, resolveEntryTransition, sanitizeRouteHistory,
  isForbiddenBackTarget, type BackContext,
} from '../services/backButtonFlow';

const base: BackContext = {
  destination: 'beranda', hasOverlay: false, loginFormOpen: false,
  onboardingStep: 0, isReplayOnboarding: false, isBerandaRoot: true,
};

test('root Beranda: Back minimize, tidak ke Splash/Login/Onboarding', () => {
  const p = resolveBackAction(base);
  assert.equal(p.action, 'minimize-app');
  assert.equal(p.destinationAfter, null);
  assert.equal(p.handled, true);
});

test('Beranda non-root: serahkan ke goBack lama', () => {
  assert.equal(resolveBackAction({ ...base, isBerandaRoot: false }).action, 'delegate-app');
});

test('overlay/keyboard ditutup dulu di layar mana pun', () => {
  for (const destination of ['splash', 'login', 'onboarding', 'beranda'] as const) {
    assert.equal(
      resolveBackAction({ ...base, destination, hasOverlay: true }).action,
      'close-overlay',
    );
  }
});

test('Splash: Back ditelan selama auth belum resolved', () => {
  const p = resolveBackAction({ ...base, destination: 'splash' });
  assert.equal(p.action, 'stay-splash');
  assert.equal(p.destinationAfter, 'splash');
});

test('Login form terbuka: Back menutup form, tetap di Login', () => {
  const p = resolveBackAction({ ...base, destination: 'login', loginFormOpen: true });
  assert.equal(p.action, 'login-close-form');
  assert.equal(p.destinationAfter, 'login');
});

test('akar Login: Back minimize, tidak ada layar entry di belakang', () => {
  assert.equal(resolveBackAction({ ...base, destination: 'login' }).action, 'minimize-app');
});

test('Onboarding langkah > 0: Back mundur selangkah internal', () => {
  const p = resolveBackAction({ ...base, destination: 'onboarding', onboardingStep: 2 });
  assert.equal(p.action, 'onboarding-prev-step');
  assert.equal(p.destinationAfter, 'onboarding');
});

test('Onboarding langkah pertama: Back ditelan, TIDAK ke Login', () => {
  const p = resolveBackAction({ ...base, destination: 'onboarding', onboardingStep: 0 });
  assert.equal(p.action, 'stay-onboarding');
  assert.notEqual(p.destinationAfter, 'login');
});

test('replay langkah pertama: Back kembali Pengaturan via replace', () => {
  const p = resolveBackAction({
    ...base, destination: 'onboarding', onboardingStep: 0, isReplayOnboarding: true,
  });
  assert.deepEqual(p, {
    action: 'replay-return-settings', handled: true,
    destinationAfter: 'pengaturan', navigation: 'replace',
  });
});

test('replay langkah > 0: tetap mundur internal dulu', () => {
  assert.equal(
    resolveBackAction({
      ...base, destination: 'onboarding', onboardingStep: 1, isReplayOnboarding: true,
    }).action,
    'onboarding-prev-step',
  );
});

test('semua transisi entry = replace + bersihkan riwayat + reset guard', () => {
  for (const [from, to] of [
    ['splash', 'login'], ['login', 'onboarding'], ['login', 'beranda'],
    ['onboarding', 'beranda'], ['onboarding', 'pengaturan'],
  ] as const) {
    assert.deepEqual(resolveEntryTransition(from, to), {
      navigation: 'replace', clearRouteHistory: true, resetHistoryGuard: true,
    });
  }
});

test('riwayat route disaring: entri entry/duplikat/route aktif dibuang', () => {
  assert.deepEqual(
    sanitizeRouteHistory(
      ['splash', 'login', 'onboarding', 'home', 'home', 'settings', 'home'],
      'home',
    ),
    ['settings'],
  );
  assert.equal(isForbiddenBackTarget('login'), true);
  assert.equal(isForbiddenBackTarget('onboarding'), true);
  assert.equal(isForbiddenBackTarget('home'), false);
});

test('header Pengaturan overlay transparan, Beranda mask, footer tipis, Back Profil hierarkis', async () => {
  const { readFileSync } = await import('node:fs');
  const settings = readFileSync(new URL('../components/SettingsViews.tsx', import.meta.url), 'utf8');
  const home = readFileSync(new URL('../components/HomeView.tsx', import.meta.url), 'utf8');
  const profile = readFileSync(new URL('../components/profile/ProfileView.tsx', import.meta.url), 'utf8');
  const shell = readFileSync(new URL('../components/AppShell.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles/nawakai-android17-m3-expressive.css', import.meta.url), 'utf8');
  assert.ok(settings.includes('nawak-header-scrim pointer-events-none absolute inset-x-0 top-0'));
  assert.ok(!settings.includes('Fixed Header (shrink-0'));
  assert.ok(home.includes('nawak-home-scroll-mask'));
  assert.ok(css.includes('.nawak-home-scroll-mask'));
  assert.ok(css.includes('var(--native-nav-bottom, 0px)) + 24px'));
  assert.ok(!css.includes('var(--native-nav-bottom, 0px)) + 52px'));
  assert.ok(profile.includes('registerBackInterceptor'));
  assert.ok(profile.includes("setScreen('menu')"));
  assert.ok(!profile.includes('nawakSheet'));
  assert.ok(shell.includes("route === 'settings' || route === 'profile'"));
});
