import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/nawak-personalization.css';
import type { AppFontFamily } from '../../types/nawakai';
import {
  ALL_THEMES,
  MATERIAL_YOU_SEEDS,
  OFFICIAL_THEMES,
  OTHER_THEMES,
  hexToHsl,
  hslToHex,
  type PaletteCategory,
  type SurfaceStyle,
  type ThemeMode,
  type ThemePaletteCardItem,
} from './paletteData';

export interface PersonalizationViewProps {
  initialThemeId?: string;
  initialMode?: ThemeMode;
  initialSurface?: SurfaceStyle;
  initialSeedHex?: string;
  onBack?: () => void;
  onThemeChange?: (id: string, seedHex?: string) => void;
  onModeChange?: (mode: ThemeMode) => void;
  onSurfaceChange?: (surface: SurfaceStyle) => void;
  /** Set true when mounted inside an app shell that already renders a top header */
  hideHeader?: boolean;
  /** Set true to omit Interaksi & Tata Letak (mis. di Onboarding) */
  hideInteraction?: boolean;
  haptics?: boolean;
  reducedMotion?: boolean;
  splitCompanion?: boolean;
  sendOnEnter?: boolean;
  appFontFamily?: AppFontFamily;
  onAppFontFamilyChange?: (next: AppFontFamily) => void;
  onHapticsChange?: (next: boolean) => void;
  onReducedMotionChange?: (next: boolean) => void;
  onSplitCompanionChange?: (next: boolean) => void;
  onSendOnEnterChange?: (next: boolean) => void;
}


const FONT_OPTIONS: { key: AppFontFamily; label: string; sub: string; previewFont: string }[] = [
  { key: 'brand', label: 'NawakAi', sub: 'Plus Jakarta Sans · DM Sans', previewFont: '"Plus Jakarta Sans", sans-serif' },
  { key: 'google_sans_flex', label: 'Google Sans Flex', sub: 'Gaya Pixel & M3 Expressive', previewFont: '"Google Sans Flex", "Plus Jakarta Sans", sans-serif' },
  { key: 'roboto_flex', label: 'Roboto Flex', sub: 'Gaya sistem Android 17', previewFont: '"Roboto Flex", "DM Sans", sans-serif' },
];

const FILTER_ITEMS: { key: PaletteCategory; label: string }[] = [
  { key: 'all', label: `Semua (${ALL_THEMES.length})` },
  { key: 'official', label: `Official (${OFFICIAL_THEMES.length})` },
  { key: 'warm', label: 'Hangat' },
  { key: 'cool', label: 'Sejuk' },
  { key: 'dynamic', label: 'Dinamis' },
];

export const PersonalizationView: React.FC<PersonalizationViewProps> = ({
  initialThemeId = 'burgundy_klasik',
  initialMode = 'system',
  initialSurface = 'solid',
  initialSeedHex = '#2563EB',
  onBack,
  onThemeChange,
  onModeChange,
  onSurfaceChange,
  hideHeader = false,
  hideInteraction = false,
  haptics: hapticsProp,
  reducedMotion: reducedMotionProp,
  splitCompanion: splitCompanionProp,
  sendOnEnter: sendOnEnterProp,
  onHapticsChange,
  onReducedMotionChange,
  onSplitCompanionChange,
  onSendOnEnterChange,
  appFontFamily: appFontFamilyProp,
  onAppFontFamilyChange,
}) => {
  const [themeId, setThemeId] = useState(initialThemeId);
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [surface, setSurface] = useState<SurfaceStyle>(initialSurface);
  const [seedHex, setSeedHex] = useState(initialSeedHex.toUpperCase());
  const [filter, setFilter] = useState<PaletteCategory>('all');
  const [toast, setToast] = useState<string | null>(null);

  const [localHaptics, setLocalHaptics] = useState(false);
  const [localReducedMotion, setLocalReducedMotion] = useState(false);
  const [localSplitCompanion, setLocalSplitCompanion] = useState(false);
  const [localSendOnEnter, setLocalSendOnEnter] = useState(true);
  const [localFontFamily, setLocalFontFamily] = useState<AppFontFamily>('brand');

  const haptics = hapticsProp ?? localHaptics;
  const reducedMotion = reducedMotionProp ?? localReducedMotion;
  const splitCompanion = splitCompanionProp ?? localSplitCompanion;
  const sendOnEnter = sendOnEnterProp ?? localSendOnEnter;
  const activeFontFamily = appFontFamilyProp ?? localFontFamily;

  const setHaptics = useCallback((next: boolean) => {
    setLocalHaptics(next);
    onHapticsChange?.(next);
  }, [onHapticsChange]);
  const setReducedMotion = useCallback((next: boolean) => {
    setLocalReducedMotion(next);
    onReducedMotionChange?.(next);
  }, [onReducedMotionChange]);
  const setSplitCompanion = useCallback((next: boolean) => {
    setLocalSplitCompanion(next);
    onSplitCompanionChange?.(next);
  }, [onSplitCompanionChange]);
  const setSendOnEnter = useCallback((next: boolean) => {
    setLocalSendOnEnter(next);
    onSendOnEnterChange?.(next);
  }, [onSendOnEnterChange]);

  useEffect(() => { setThemeId(initialThemeId); }, [initialThemeId]);
  useEffect(() => { setMode(initialMode); }, [initialMode]);
  useEffect(() => { setSurface(initialSurface); }, [initialSurface]);
  useEffect(() => { setSeedHex(initialSeedHex.toUpperCase()); }, [initialSeedHex]);

  const chipRowRef = useRef<HTMLDivElement>(null);
  const officialRowRef = useRef<HTMLDivElement>(null);
  const [canScrollL, setCanScrollL] = useState(false);
  const [canScrollR, setCanScrollR] = useState(false);

  const updateChipNav = useCallback(() => {
    const el = chipRowRef.current;
    if (!el) return;
    const nextL = el.scrollLeft > 4;
    const nextR = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanScrollL((prev) => (prev === nextL ? prev : nextL));
    setCanScrollR((prev) => (prev === nextR ? prev : nextR));
  }, []);

  useEffect(() => {
    // Posisi awal: panah kiri < benar-benar tersembunyi, tidak menimpa "Semua (16)".
    if (chipRowRef.current) chipRowRef.current.scrollLeft = 0;
    updateChipNav();
    const raf = window.requestAnimationFrame(updateChipNav);
    const ro = typeof ResizeObserver !== 'undefined' && chipRowRef.current
      ? new ResizeObserver(updateChipNav)
      : null;
    if (ro && chipRowRef.current) ro.observe(chipRowRef.current);
    window.addEventListener('resize', updateChipNav, { passive: true });

    // Scroll horizontal: listener passive + throttle requestAnimationFrame,
    // tanpa re-render React 60x/detik saat carousel digeser.
    let chipRaf = 0;
    const onChipScroll = () => {
      if (chipRaf) return;
      chipRaf = window.requestAnimationFrame(() => {
        chipRaf = 0;
        updateChipNav();
      });
    };
    const chipEl = chipRowRef.current;
    chipEl?.addEventListener('scroll', onChipScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      if (chipRaf) window.cancelAnimationFrame(chipRaf);
      ro?.disconnect();
      window.removeEventListener('resize', updateChipNav);
      chipEl?.removeEventListener('scroll', onChipScroll);
    };
  }, [updateChipNav]);

  // Carousel Official bisa unmount saat filter berubah: pasang ulang listener-nya.
  useEffect(() => {
    let officialRaf = 0;
    const onOfficialScroll = () => {
      if (officialRaf) return;
      officialRaf = window.requestAnimationFrame(() => { officialRaf = 0; });
    };
    const officialEl = officialRowRef.current;
    officialEl?.addEventListener('scroll', onOfficialScroll, { passive: true });
    return () => {
      if (officialRaf) window.cancelAnimationFrame(officialRaf);
      officialEl?.removeEventListener('scroll', onOfficialScroll);
    };
  }, [filter]);

  const resolvedMode = useMemo<'light' | 'dark'>(() => {
    if (mode !== 'system') return mode;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  }, [mode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', resolvedMode);
    document.documentElement.setAttribute('data-surface', surface);
  }, [resolvedMode, surface]);

  const activeTheme = useMemo(
    () => ALL_THEMES.find((t) => t.id === themeId) ?? OFFICIAL_THEMES[0],
    [themeId],
  );

  const rootStyle = useMemo(() => {
    const isLight = resolvedMode === 'light';
    const isMy = activeTheme.id === 'material_you';
    const { h, s } = hexToHsl(isMy ? seedHex : activeTheme.ring);
    const chroma = Math.max(42, Math.min(82, s));
    if (isLight) {
      const p = hslToHex(h, Math.min(76, chroma), 36);
      const cont = hslToHex(h, Math.min(72, chroma), 90);
      return {
        '--pers-primary': p,
        '--pers-on-primary': '#FFFFFF',
        '--pers-container': cont,
        '--pers-on-container': hslToHex(h, 45, 16),
        '--pers-secondary': activeTheme.mid,
        '--pers-tertiary': activeTheme.primary,
        '--pers-deep': activeTheme.deep,
        '--pers-mid': isMy ? seedHex : activeTheme.mid,
      } as React.CSSProperties;
    }
    if (isMy) {
      const p = hslToHex(h, Math.min(82, chroma + 8), 78);
      return {
        '--pers-primary': p,
        '--pers-on-primary': hslToHex(h, 48, 16),
        '--pers-container': hslToHex(h, Math.min(72, chroma), 30),
        '--pers-on-container': hslToHex(h, 55, 92),
        '--pers-secondary': hslToHex((h + 24) % 360, 40, 74),
        '--pers-tertiary': hslToHex((h + 58) % 360, 52, 78),
        '--pers-deep': activeTheme.deep,
        '--pers-mid': seedHex,
      } as React.CSSProperties;
    }
    return {
      '--pers-primary': activeTheme.ring,
      '--pers-on-primary': activeTheme.deep,
      '--pers-container': activeTheme.mid,
      '--pers-on-container': '#FFFFFF',
      '--pers-secondary': activeTheme.sec,
      '--pers-tertiary': activeTheme.hi,
      '--pers-deep': activeTheme.deep,
      '--pers-mid': activeTheme.mid,
    } as React.CSSProperties;
  }, [activeTheme, resolvedMode, seedHex]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1900);
  }, []);
  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  const handleSelectTheme = useCallback((t: ThemePaletteCardItem) => {
    setThemeId(t.id);
    onThemeChange?.(t.id, t.id === 'material_you' ? seedHex : undefined);
    showToast(`Tema: ${t.name} diterapkan`);
  }, [onThemeChange, seedHex, showToast]);

  const filteredOther = useMemo(() => {
    if (filter === 'all') return OTHER_THEMES;
    if (filter === 'official') return [];
    return OTHER_THEMES.filter((t) => t.cat === filter);
  }, [filter]);

  const renderPaletteCard = useCallback((t: ThemePaletteCardItem, isOfficial: boolean) => {
    const active = t.id === themeId;
    const isMy = t.id === 'material_you';
    const myHsl = hexToHsl(seedHex);
    const deep = isMy ? hslToHex(myHsl.h, Math.max(42, myHsl.s), 18) : t.deep;
    const mid = isMy ? seedHex : t.mid;
    const ring = isMy ? hslToHex(myHsl.h, Math.max(42, myHsl.s), 76) : t.ring;
    const dot1 = isOfficial ? t.sec : ring;
    const dot2 = t.hi;
    const dot3 = '#FFFFFF';

    return (
      <button
        key={t.id}
        type="button"
        aria-pressed={active}
        className={`pers-pal-card ${active ? 'active' : ''}`}
        style={
          {
            '--pc-deep': deep,
            '--pc-mid': mid,
            '--pc-hi': t.hi,
            '--pc-ring': ring,
          } as React.CSSProperties
        }
        onClick={() => handleSelectTheme(t)}
      >
        <div className="pers-pal-top">
          {isOfficial ? <span className="pers-official-pill">Official</span> : <span className="pers-pal-name">{t.name}</span>}

        </div>
        {isOfficial && <span className="pers-pal-name">{t.name}</span>}
        <div className="pers-swatch" aria-hidden="true">
          <span className="pers-track"><span className="pers-bar" /></span>
          <span className="pers-dots">
            <span className="pers-dot" style={{ background: dot1 }} />
            <span className="pers-dot" style={{ background: dot2 }} />
            <span className="pers-dot" style={{ background: dot3 }} />
          </span>
        </div>
        <span className="pers-pal-sub">{t.desc}</span>
      </button>
    );
  }, [handleSelectTheme, seedHex, themeId]);

  return (
    <div className={`nawak-pers-root${hideHeader ? " is-embedded" : ""}`} data-mode={resolvedMode} data-surface={surface} style={rootStyle}>
      <div className="pers-inner">
        {!hideHeader && (
        <header className="pers-topbar">
          <button type="button" className="pers-icon-pill" aria-label="Kembali" onClick={onBack}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <div className="pers-title-pill">Personalisasi &amp; Tema</div>
          <span className="pers-icon-pill" aria-hidden="true" style={{ visibility: 'hidden' }} />
        </header>
        )}

        <section className="pers-card" aria-label="Mode Tampilan">
          <div className="pers-sec-head" style={{ padding: 0 }}>
            <span className="pers-sec-title">Tampilan &amp; Material You</span>
            <span className="pers-sec-count is-accent">
              {mode === 'system' ? 'Sistem' : mode === 'light' ? 'Terang' : 'Gelap'}
            </span>
          </div>
          <div className="pers-mode-grid">
            {([
              { id: 'system', label: 'Sistem' },
              { id: 'light', label: 'Terang' },
              { id: 'dark', label: 'Gelap' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`pers-mode-btn ${mode === m.id ? 'active' : ''}`}
                onClick={() => {
                  setMode(m.id);
                  onModeChange?.(m.id);
                  showToast(`Tampilan: ${m.label}`);
                }}
              >
                <span className={`pers-mode-phone ${m.id === 'system' ? 'sys' : m.id}`}>
                  {(m.id === 'system' || m.id === 'light') && (
                    <span className="pers-mp-light">
                      <span className="pers-mp-pill" />
                      <span className="pers-mp-card"><span className="pers-mp-line" /><span className="pers-mp-bar" /></span>
                    </span>
                  )}
                  {(m.id === 'system' || m.id === 'dark') && (
                    <span className="pers-mp-dark">
                      <span className="pers-mp-pill" />
                      <span className="pers-mp-card"><span className="pers-mp-line" /><span className="pers-mp-bar" /></span>
                    </span>
                  )}

                </span>
                <span className="pers-mode-label">{m.label}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="pers-chip-carousel">
          <div className={`pers-chip-fade left ${canScrollL ? 'show' : ''}`} />
          <button
            type="button"
            className={`pers-chip-nav left ${canScrollL ? 'show' : ''}`}
            aria-label="Geser filter ke kiri"
            onClick={() => chipRowRef.current?.scrollBy({ left: -160, behavior: 'smooth' })}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <div ref={chipRowRef} className="pers-chip-row">
            {FILTER_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`pers-chip ${filter === item.key ? 'active' : ''}`}
                onClick={(e) => {
                  setFilter(item.key);
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className={`pers-chip-fade right ${canScrollR ? 'show' : ''}`} />
          <button
            type="button"
            className={`pers-chip-nav right ${canScrollR ? 'show' : ''}`}
            aria-label="Geser filter ke kanan"
            onClick={() => chipRowRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        {(filter === 'all' || filter === 'official') && (
          <div>
            <div className="pers-sec-head" style={{ marginBottom: 10 }}>
              <span className="pers-sec-label">Official NawakAi</span>
              <span className="pers-sec-count is-accent">{OFFICIAL_THEMES.length} varian resmi</span>
            </div>
            <div ref={officialRowRef} className="pers-official-row">
              {OFFICIAL_THEMES.map((t) => renderPaletteCard(t, true))}
            </div>
          </div>
        )}

        {filteredOther.length > 0 && (
          <div>
            <div className="pers-sec-head" style={{ marginBottom: 10 }}>
              <span className="pers-sec-label">Palet Warna</span>
              <span className="pers-sec-count">{filteredOther.length} pilihan</span>
            </div>
            <div className="pers-pal-grid">
              {filteredOther.map((t) => renderPaletteCard(t, false))}
            </div>
          </div>
        )}

        <div className={`pers-seed-drawer ${themeId === 'material_you' ? 'open' : ''}`}>
          <div className="pers-seed-top">
            <span className="pers-seed-title">Wallpaper Seed · Material You</span>
            <span className="pers-seed-hex">{seedHex}</span>
          </div>
          <div className="pers-seed-strip">
            {MATERIAL_YOU_SEEDS.map((s) => (
              <button
                key={s.hex}
                type="button"
                className={`pers-seed-dot ${s.hex.toUpperCase() === seedHex ? 'active' : ''}`}
                style={{ background: s.hex }}
                title={s.label}
                onClick={() => {
                  setSeedHex(s.hex.toUpperCase());
                  onThemeChange?.('material_you', s.hex.toUpperCase());
                  showToast(`Seed: ${s.label}`);
                }}
              />
            ))}
          </div>
          <label className="pers-seed-custom">
            <span>Pilih warna seed kustom</span>
            <input
              type="color"
              value={seedHex}
              onChange={(e) => {
                const next = e.target.value.toUpperCase();
                setSeedHex(next);
                onThemeChange?.('material_you', next);
              }}
            />
          </label>
        </div>

        <section className="pers-card" aria-label="Pratinjau Komponen Aktif">
          <div className="pers-pv-head">
            <span className="pers-pv-badge">Pratinjau Komponen Aktif</span>
            <span className="pers-sec-count">{activeTheme.name}</span>
          </div>
          <div className="pers-pv-user">Ringkas rencana sprint hari ini</div>
          <div className="pers-pv-bot">
            <span>Siap! 3 prioritas utama telah dirangkum.</span>
            <button type="button" className="pers-pv-action" onClick={() => showToast('Aksi pratinjau ditekan')}>Aksi</button>
          </div>
          <div className="pers-pv-composer">
            <span>{surface === 'glass' ? 'Composer · Kaca' : 'Composer · Solid'}</span>
            <button type="button" className="pers-pv-send" aria-label="Kirim">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" />
              </svg>
            </button>
          </div>
          <div className="pers-roles">
            <div><span className="pers-role-bar" style={{ background: 'var(--pers-primary)' }} /><span className="pers-role-lbl">Primary</span></div>
            <div><span className="pers-role-bar" style={{ background: 'var(--pers-container)' }} /><span className="pers-role-lbl">Container</span></div>
            <div><span className="pers-role-bar" style={{ background: 'var(--pers-secondary)' }} /><span className="pers-role-lbl">Secondary</span></div>
            <div><span className="pers-role-bar" style={{ background: 'var(--pers-tertiary)' }} /><span className="pers-role-lbl">Tertiary</span></div>
          </div>
          <div className="pers-surf-row">
            <span className="pers-surf-lbl">Gaya permukaan kartu</span>
            <div className="pers-seg">
              <button type="button" className={`pers-seg-btn ${surface === 'glass' ? 'active' : ''}`} onClick={() => { setSurface('glass'); onSurfaceChange?.('glass'); }}>Kaca</button>
              <button type="button" className={`pers-seg-btn ${surface === 'solid' ? 'active' : ''}`} onClick={() => { setSurface('solid'); onSurfaceChange?.('solid'); }}>Solid</button>
            </div>
          </div>
        </section>

        {!hideInteraction && (<>
        <div className="pers-sec-head"><span className="pers-sec-label">Tipografi Aplikasi</span></div>
        <div className="pers-font-grid" role="radiogroup" aria-label="Pilih font aplikasi">
          {FONT_OPTIONS.map((opt) => {
            const active = activeFontFamily === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={active}
                className={`pers-font-tile nk-touchable ${active ? 'active' : ''}`}
                onClick={() => {
                  setLocalFontFamily(opt.key);
                  onAppFontFamilyChange?.(opt.key);
                  if (typeof document !== 'undefined') {
                    document.documentElement.dataset.font = opt.key;
                  }
                }}
              >
                <span className="pers-font-sample" style={{ fontFamily: opt.previewFont }}>Aa</span>
                <span className="pers-font-name">{opt.label}</span>
                <span className="pers-font-sub">{opt.sub}</span>
              </button>
            );
          })}
        </div>

        <div className="pers-sec-head"><span className="pers-sec-label">Interaksi &amp; Tata Letak</span></div>
        <div className="pers-group">
          <div className={`pers-row ${haptics ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setHaptics(!haptics)}>
            <span className="pers-row-ic">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="7.5" y="4" width="9" height="16" rx="2.2" />
                <path d="M11.2 17h1.6" />
                <path d="M4.2 8.2L2.6 10l1.6 1.8L2.6 13.6l1.6 1.8" />
                <path d="M19.8 8.2l1.6 1.8-1.6 1.8 1.6 1.8-1.6 1.8" />
              </svg>
            </span>
            <span className="pers-row-body">
              <span className="pers-row-title">Getar Sentuhan (Haptic Feedback)</span>
              <span className="pers-row-sub">Getaran halus saat mengetuk menu, tab, dan tombol.</span>
            </span>
            <span className={`pers-switch ${haptics ? 'on' : ''}`} />
          </div>

          <div className={`pers-row ${reducedMotion ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setReducedMotion(!reducedMotion)}>
            <span className="pers-row-ic">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="15" cy="12" r="5" />
                <path d="M3 10h4" />
                <path d="M2 14h5" />
                <path d="M4 4l16 16" />
              </svg>
            </span>
            <span className="pers-row-body">
              <span className="pers-row-title">Kurangi Gerakan (Reduced Motion)</span>
              <span className="pers-row-sub">Menonaktifkan transisi pegas dan detak orb.</span>
            </span>
            <span className={`pers-switch ${reducedMotion ? 'on' : ''}`} />
          </div>

          <div className={`pers-row ${splitCompanion ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setSplitCompanion(!splitCompanion)}>
            <span className="pers-row-ic">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
                <path d="M11 4.5v15" />
                <path d="M5.5 9h3" />
                <path d="M5.5 12.5h2.5" />
                <rect x="13.8" y="8.5" width="4.8" height="7" rx="1.2" />
              </svg>
            </span>
            <span className="pers-row-body">
              <span className="pers-row-title">Tampilan Split Companion</span>
              <span className="pers-row-sub">Ngobrol &amp; Studio berdampingan di layar lebar.</span>
            </span>
            <span className={`pers-switch ${splitCompanion ? 'on' : ''}`} />
          </div>

          <div className={`pers-row ${sendOnEnter ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setSendOnEnter(!sendOnEnter)}>
            <span className="pers-row-ic">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4.5" width="18" height="15" rx="3.5" />
                <path d="M15.5 9.2v2.1a1.9 1.9 0 0 1-1.9 1.9H8.5" />
                <path d="m10.8 10.9-2.3 2.3 2.3 2.3" />
              </svg>
            </span>
            <span className="pers-row-body">
              <span className="pers-row-title">Kirim Pesan dengan Tombol Enter</span>
              <span className="pers-row-sub">Desktop: Enter kirim. Layar sentuh: Enter baris baru.</span>
            </span>
            <span className={`pers-switch ${sendOnEnter ? 'on' : ''}`} />
          </div>
        </div>

        </>)}

        {toast &&
          !hideInteraction &&
          typeof document !== 'undefined' &&
          createPortal(
            <div role="status" className="nawak-toast-pill">
              {toast}
            </div>,
            document.body
          )}
      </div>
    </div>
  );
};

export default PersonalizationView;
