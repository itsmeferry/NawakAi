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

test('drawer polish: wordmark Ai aksen, ikon Beranda exact, pin disematkan, fade bawah tipis', async () => {
  const { readFileSync } = await import('node:fs');
  const shell = readFileSync(new URL('../components/AppShell.tsx', import.meta.url), 'utf8');
  const history = readFileSync(new URL('../components/HistoryLibraryView.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  // Wordmark: Nawak on-surface, Ai aksen tema aktif
  assert.ok(shell.includes("Nawak<span style={{ color: 'var(--md-primary)' }}>Ai</span>"));
  assert.ok(shell.includes("letterSpacing: '-0.02em'"));
  // Ikon Beranda exact referensi (outline pintu pil + active filled evenodd)
  assert.ok(shell.includes('M4.2 10.7C4.2 9.85 4.58 9.05 5.24 8.51L10.35 4.33'));
  assert.ok(shell.includes('<line x1="12" y1="14.2" x2="12" y2="16.8" />'));
  assert.ok(shell.includes('M13.65 3.63C12.69 2.85 11.31 2.85 10.35 3.63L4.84 8.13'));
  // Pin 14px aksen di Disematkan drawer + pencarian + Riwayat
  assert.ok(shell.includes('function PinnedMark'));
  assert.ok((shell.match(/<PinnedMark label=\{t\.pinLabel\} \/>/g) ?? []).length >= 4);
  assert.ok((history.match(/w-\[14px\] h-\[14px\] shrink-0/g) ?? []).length >= 2);
  assert.ok(!history.includes('w-3 h-3 shrink-0 opacity-60'));
  // Item bawah drawer: fade maks 20px + padding scroll di atas footer overlay
  assert.ok(shell.includes('pt-5 nawak-drawer-bottom-fade'));
  assert.ok(!shell.includes('pt-14 nawak-drawer-bottom-fade'));
  assert.ok(shell.includes('calc(88px + max(env(safe-area-inset-bottom, 0px)'));
  assert.ok(css.includes('calc(100% - 20px)'));
  // Touch feel spec + zero color mix di CSS global
  assert.ok(css.includes('transition: transform 130ms cubic-bezier(0.22, 1, 0.36, 1)'));
  assert.ok(!css.includes('color-' + 'mix('));
});
