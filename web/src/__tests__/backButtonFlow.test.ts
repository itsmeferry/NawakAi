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
