import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('paritas v3: hideHeader aktif, CSS AIO bebas fungsi campur CSS & terisolasi, Login bebas emoji dadu', () => {
  const settings = readFileSync(new URL('../components/SettingsViews.tsx', import.meta.url), 'utf8');
  const login = readFileSync(new URL('../components/LoginView.tsx', import.meta.url), 'utf8');
  const profile = readFileSync(new URL('../components/profile/ProfileView.tsx', import.meta.url), 'utf8');
  const persCss = readFileSync(new URL('../styles/nawak-personalization.css', import.meta.url), 'utf8');
  const profCss = readFileSync(new URL('../styles/nawak-profile.css', import.meta.url), 'utf8');
  const splashCss = readFileSync(new URL('../styles/nawak-splash.css', import.meta.url), 'utf8');
  assert.ok(settings.includes('hideHeader={true}'));
  assert.ok(!login.includes('&#127922;') && !login.includes('🎲'));
  assert.ok(profile.includes('pf-signout-card') && profile.includes('pf-ok-pill'));
  assert.ok(!persCss.includes(['color','mix'].join('-') + '(') && !profCss.includes(['color','mix'].join('-') + '(') && !splashCss.includes(['color','mix'].join('-') + '('));
  assert.ok(persCss.includes('.nawak-pers-root.is-embedded'));
  assert.ok(profCss.includes('safe-area-inset-top'));
});

test('personalisasi v4: parity ukuran + smooth 60fps, fitur utuh', () => {
  const view = readFileSync(new URL('../components/theme/PersonalizationView.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles/nawak-personalization.css', import.meta.url), 'utf8');
  // Parity: panah 30x30, Aksi/Kaca-Solid 32px, padding bawah token footer seragam
  assert.ok(css.includes('width: 30px !important') && css.includes('min-height: 30px !important'));
  assert.ok(css.includes('.pers-pv-action') && css.includes('.pers-seg-btn') && css.includes('height: 32px !important'));
  assert.ok(css.includes('padding-bottom: var(--nawak-footer-space,'));
  // Chip nav awal tersembunyi + scroll passive rAF-throttled
  assert.ok(view.includes('chipRowRef.current.scrollLeft = 0'));
  assert.ok(view.includes('updateChipNav()'));
  assert.ok(view.includes("addEventListener('scroll', onChipScroll, { passive: true })"));
  assert.ok(view.includes("addEventListener('scroll', onOfficialScroll, { passive: true })"));
  assert.ok(view.includes('requestAnimationFrame'));
  assert.ok(!view.includes('onScroll='));
  // GPU-only CSS
  assert.ok(css.includes('overscroll-behavior-x: contain'));
  assert.ok(css.includes('-webkit-overflow-scrolling: touch'));
  assert.ok(css.includes('contain: layout style'));
  assert.ok(css.includes('[data-surface="solid"] .pers-card') && css.includes('backdrop-filter: none'));
  assert.ok(css.includes('[data-surface="glass"] .pers-card') && css.includes('backdrop-filter: blur(8px)'));
  assert.ok(!css.includes('transition: all'));
  // Memoize filter + callback pilihan tema
  assert.ok(view.includes('const filteredOther = useMemo'));
  assert.ok(view.includes('const handleSelectTheme = useCallback'));
  // Fitur utuh
  for (const label of ['Sistem', 'Terang', 'Gelap', 'Official NawakAi', 'Material You', 'Kaca', 'Solid',
    'Getar Sentuhan (Haptic Feedback)', 'Kurangi Gerakan (Reduced Motion)',
    'Tampilan Split Companion', 'Kirim Pesan dengan Tombol Enter']) {
    assert.ok(view.includes(label), label);
  }
});

test('detail: footer seragam, tanpa acak tema, Kreasi expressive, AppLock bertema', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const indexCss = read('../index.css');
  assert.ok(indexCss.includes('--nawak-footer-space: calc(24px +'));
  assert.ok(indexCss.includes('.nawak-footer-pad'));
  for (const rel of ['../components/HomeView.tsx', '../components/SettingsViews.tsx',
    '../components/HistoryLibraryView.tsx', '../components/SkillsView.tsx',
    '../components/TasksView.tsx', '../components/AppShell.tsx']) {
    assert.ok(read(rel).includes('nawak-footer-pad'), rel);
  }
  assert.ok(!read('../components/HomeView.tsx').includes('5rem+max(env(safe-area-inset-bottom'));
  assert.ok(!read('../components/SettingsViews.tsx').includes('Acak tema'));
  assert.ok(!read('../components/theme/PersonalizationView.tsx').includes('Acak tema'));
  const shell = read('../components/AppShell.tsx');
  for (const label of ['ImagePlus', 'Clapperboard', 'AudioLines',
    'var(--md-primary-container)', 'var(--md-secondary-container)', 'var(--md-tertiary-container)',
    "navigate(item.id)"]) {
    assert.ok(shell.includes(label), label);
  }
  const lock = read('../components/AppLockGate.tsx');
  for (const label of ['NawakAi Terkunci', 'NawakAppIcon', 'Keypad PIN', 'Fingerprint',
    'verifyPin(pin)', 'authenticateBiometric()', 'var(--md-primary)']) {
    assert.ok(lock.includes(label), label);
  }
});

test('kreasi seragam, toast pill, padding tanpa dobel, tanpa ikon bintang empat', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const shell = read('../components/AppShell.tsx');
  assert.ok(shell.includes('w-12 h-12 rounded-[16px]'));
  assert.ok(!shell.includes('chipShape') && !shell.includes('rounded-[24px_'));
  for (const chip of ['var(--md-primary)', 'var(--md-secondary)', 'var(--md-tertiary)']) {
    assert.ok(shell.includes(chip), chip);
  }
  const indexCss = read('../index.css');
  assert.ok(indexCss.includes('.nawak-toast-pill'));
  assert.ok(indexCss.includes('border-radius: 999px'));
  assert.ok(indexCss.includes('padding: 8px 16px'));
  assert.ok(indexCss.includes('font-size: 13px'));
  assert.ok(indexCss.includes('white-space: nowrap'));
  assert.ok(indexCss.includes('background: var(--md-surface-container-highest, #242429)'));
  assert.ok(indexCss.includes('color: var(--md-on-surface, #F5F5F7)'));
  const persCss = read('../styles/nawak-personalization.css');
  assert.ok(persCss.includes('.nawak-pers-root.is-embedded .pers-inner'));
  assert.ok(persCss.includes('padding-bottom: 0 !important'));
  assert.ok(persCss.includes('.pers-toast'));
  const profCss = read('../styles/nawak-profile.css');
  assert.ok(profCss.includes('.pf-toast'));
  assert.ok(!profCss.includes('border-radius: 16px !important;\n  padding: 12px 16px'));
  // Ikon bintang empat dilarang di seluruh permukaan yang disentuh.
  for (const rel of ['../components/DynamicSuggestionPills.tsx', '../components/HomeView.tsx',
    '../components/ImagesHubView.tsx', '../components/MediaEditorModal.tsx',
    '../components/NgobrolView.tsx', '../components/OnboardingFlow.tsx',
    '../components/SettingsViews.tsx', '../components/SkillMentionPopover.tsx',
    '../components/SkillsView.tsx', '../components/StudioView.tsx',
    '../components/StudioWorkspaceView.tsx', '../components/VideosHubView.tsx',
    '../components/VoiceOrb.tsx', '../components/VoiceSettingsSheet.tsx',
    '../state/AppContext.tsx', '../services/suggestionsService.ts']) {
    assert.ok(!/sparkle/i.test(read(rel)), rel);
  }
  assert.ok(read('../components/VoiceSettingsSheet.tsx').includes('<Smile'));
});

test('seluruh web/src bebas fungsi campur CSS (solid/rgba fallback WebView)', async () => {
  const { readdirSync, readFileSync: read } = await import('node:fs');
  const banned = ['color', 'mix'].join('-') + '(';
  const srcDir = new URL('../', import.meta.url);
  const offenders: string[] = [];
  const walk = (dir: URL) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const child = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
      if (entry.isDirectory()) walk(child);
      else if (/\.(ts|tsx|css)$/.test(entry.name) && read(child, 'utf8').includes(banned)) offenders.push(entry.name);
    }
  };
  walk(srcDir);
  assert.deepEqual(offenders, []);
});

test('uiux: applock OLED, kreasi/nav, password bersama, blur profil, smooth global', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  // 1. AppLock OLED solid, tanpa gradasi/kartu/input duplikat
  const lock = read('../components/AppLockGate.tsx');
  assert.ok(lock.includes("backgroundColor: 'var(--md-background)'"));
  assert.ok(!lock.includes('md-launcher-bg') && !lock.includes('linear-gradient'));
  assert.ok(!lock.includes('<input'));
  assert.ok(lock.includes('size={76}') && lock.includes('nawak-pin-dot-filled'));
  assert.ok(lock.includes("'#141418'") && lock.includes('safe-area-inset-top'));
  assert.ok(lock.includes('verifyPin(pin)') && lock.includes('authenticateBiometric()'));
  // 2. Kreasi aktif tanpa border/check; nav idle/active pill filled
  const shell = read('../components/AppShell.tsx');
  assert.ok(!shell.includes("boxShadow: 'inset 0 0 0 2px var(--md-primary)'"));
  assert.ok(shell.includes('nawak-nav-icon') && shell.includes('is-active'));
  assert.ok(!shell.includes('w-[52px] h-[32px] rounded-full'));
  assert.ok(shell.includes('nawak-nav-pill') && shell.includes('NavHomeIcon') && shell.includes('NavLibraryIcon') && shell.includes('NavSkillsIcon') && shell.includes('NavTasksIcon') && shell.includes('NavHistoryIcon'));
  // 3. PasswordStrengthCard bersama Profil + Sign Up, eye inline, blur profil
  const card = read('../components/PasswordStrengthCard.tsx');
  for (const label of ['Wajib memenuhi semua syarat:', 'Minimal 8 karakter', 'Huruf besar (A–Z)',
    'Huruf kecil (a–z)', 'Angka (0–9)', 'Simbol (!@#$...)']) assert.ok(card.includes(label), label);
  const profile = read('../components/profile/ProfileView.tsx');
  assert.ok(profile.includes('<PasswordStrengthCard evaluation={pwEval} />'));
  assert.ok(profile.includes('pf-eye') && !profile.includes('Tampilkan sandi'));
  const login = read('../components/LoginView.tsx');
  assert.ok(login.includes('<PasswordStrengthCard evaluation={strength} />'));
  assert.ok(login.includes("mode === 'daftar' && !strength.valid"));
  const profCss = read('../styles/nawak-profile.css');
  assert.ok(profCss.includes('.nawak-profile-root.pf-portal-root'));
  assert.ok(profCss.includes('z-index:9998') && profCss.includes('pointer-events:none'));
  assert.ok(profCss.includes('rgba(0,0,0,0.50) !important'));
  assert.ok(profCss.includes('blur(12px) saturate(1.15) !important'));
  assert.ok(profCss.includes('backdrop-filter:none !important'));
  assert.ok(profile.includes("has-sheet") && profile.includes("pf-page-content"));
  assert.ok(!profile.includes('id="screenLang"') && !profile.includes("setScreen('lang')"));
  assert.ok(profCss.includes('filter: blur(8px) brightness(0.72)'));
  assert.ok(profCss.includes('rgba(0, 0, 0, 0.36) !important'));
  const settings = read('../components/SettingsViews.tsx');
  assert.ok(settings.includes('Bahasa Daerah (') && settings.includes('Bahasa Negara ('));
  const banner = read('../components/PWAInstallBanner.tsx');
  assert.ok(banner.includes("top: 'calc(env(safe-area-inset-top, 0px) + 8px)'"));
  // 4. Global smooth/touch, tanpa fungsi campur CSS
  const indexCss = read('../index.css');
  for (const label of ['-webkit-tap-highlight-color: transparent', 'touch-action: manipulation',
    'transform: scale(0.965)', 'overscroll-behavior: contain',
    '.nawak-nav-icon.is-active svg { fill: currentColor; }',
    '@keyframes nawak-pin-pop', '.nawak-pw-card']) assert.ok(indexCss.includes(label), label);
});

test('polish v0.11.91: Profil pakai DM Sans/Plus Jakarta, capsule tanpa border, toast minimalis', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const profCss = read('../styles/nawak-profile.css');
  const indexCss = read('../index.css');
  const shell = read('../components/AppShell.tsx');
  const settings = read('../components/SettingsViews.tsx');
  const hist = read('../components/HistoryLibraryView.tsx');
  assert.ok(!profCss.includes('"Inter"'));
  assert.ok(profCss.includes('var(--font-sans') && profCss.includes('var(--font-display'));
  assert.ok(profCss.includes('text-transform: none'));
  const bannedMix = ['color', 'mix'].join('-') + '(';
  assert.ok(!profCss.includes(bannedMix) && !indexCss.includes(bannedMix));
  assert.ok(shell.includes('nawak-capsule-btn') && shell.includes('w-[40px] h-[40px]'));
  assert.ok(indexCss.includes('padding: 8px 16px') && indexCss.includes('translate3d(-50%, 8px, 0)'));
  assert.ok(!settings.includes('text-emerald-400 shrink-0') || !settings.includes('nawak-toast-pill inline-flex'));
  assert.ok(!hist.includes('nawak-toast-pill inline-flex'));
});

test('avatar v0.11.94: 16 WebP mata resmi, sync Home, zero checklist, changelog realtime', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const profCss = read('../styles/nawak-profile.css');
  const persCss = read('../styles/nawak-personalization.css');
  const voiceCss = read('../styles/nawakvoice-v14.css');
  const profile = read('../components/profile/ProfileView.tsx');
  const profileData = read('../components/profile/profileData.ts');
  const home = read('../components/HomeView.tsx');
  const userAvatar = read('../components/UserAvatar.tsx');
  const settings = read('../components/SettingsViews.tsx');
  const appCtx = read('../state/AppContext.tsx');
  const i18n = read('../utils/i18n.ts');
  const persView = read('../components/theme/PersonalizationView.tsx');
  const palCards = read('../components/PaletteSelectionCards.tsx');
  const bannedMix = ['color', 'mix'].join('-') + '(';
  assert.ok(!profCss.includes('"Inter"') && !persCss.includes('"Inter"'));
  assert.ok(!profCss.includes(bannedMix) && !persCss.includes(bannedMix) && !voiceCss.includes(bannedMix));
  assert.ok(!profile.includes('pf-av-check'));
  assert.ok(!persView.includes('pers-ck') && !persView.includes('pers-mode-check'));
  assert.ok(!palCards.includes('nawak-pal-check'));
  assert.ok(userAvatar.includes('AVATAR_UPDATED_EVENT') && userAvatar.includes('64%') && home.includes('<UserAvatar'));
  assert.ok(appCtx.includes('releases/latest') && appCtx.includes("cache: 'no-store'") && appCtx.includes('nawakai_last_release_cache'));
  assert.ok(settings.includes('nawakai_last_release_cache') && settings.includes('pt-6 pb-1 px-3'));
  assert.ok(i18n.includes("feedbackSectionTitle: 'Masukan',"));
  const files = [
    '01_happy_squish.webp', '04_cheeky_wink.webp', '02_curious_lean.webp', '16_laughing_out_loud.webp',
    '15_proud_steady.webp', '09_cozy_half_lidded.webp', '19_deep_thinking.webp', '14_curious_up_peek.webp'
  ];
  for (const f of files) {
    assert.ok(profileData.includes(f), f);
    assert.ok(existsSync(new URL(`../../public/assets/nawakai/eyes/webp-white/${f}`, import.meta.url)), 'white/' + f);
    assert.ok(existsSync(new URL(`../../public/assets/nawakai/eyes/webp-navy/${f}`, import.meta.url)), 'navy/' + f);
  }
});

test('popup Profil: font ramping, aktif tonal lembut, spring sentuh', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const css = read('../styles/nawak-profile.css');
  const block = css.slice(css.indexOf('Popup/Bottom Sheet Profil'));
  assert.ok(block.length > 0);
  for (const label of [
    'font-size: 1.03rem', 'letter-spacing: -0.01em',
    'font-size: 0.81rem', 'line-height: 1.45',
    'font-size: 0.86rem', 'font-size: 0.75rem', 'padding: 3px 9px',
    'font-size: 0.85rem', 'padding: 11px 14px',
    'min-height: 44px', 'height: 44px',
    'rgba(var(--md-primary-rgb, 155, 29, 58), 0.24)',
    'border-radius: 14px !important',
    'background: rgba(255, 255, 255, 0.12)',
    'border: 1px solid rgba(255, 255, 255, 0.06)',
    'transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
    'transition: filter 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    'transition: transform 130ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms ease',
    'transform: scale(0.968)',
    '-webkit-overflow-scrolling: touch', 'overscroll-behavior: contain',
  ]) assert.ok(block.includes(label), label);
  const bannedMix = ['color', 'mix'].join('-') + '(';
  assert.ok(!css.includes(bannedMix));
});
