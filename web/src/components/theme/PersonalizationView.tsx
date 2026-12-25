import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../../styles/nawak-personalization.css';
import {
  ALL_THEMES,
  MATERIAL_YOU_SEEDS,
  OFFICIAL_THEMES,
  OTHER_THEMES,
  hexToHsl,
  hexToRgba,
  hslToHex,
  mixHex,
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
}

const CheckIcon = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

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
}) => {
  const [themeId, setThemeId] = useState(initialThemeId);
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [surface, setSurface] = useState<SurfaceStyle>(initialSurface);
  const [seedHex, setSeedHex] = useState(initialSeedHex.toUpperCase());
  const [filter, setFilter] = useState<PaletteCategory>('all');
  const [toast, setToast] = useState<string | null>(null);

  const [haptics, setHaptics] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [splitCompanion, setSplitCompanion] = useState(false);
  const [sendOnEnter, setSendOnEnter] = useState(true);

  const chipRowRef = useRef<HTMLDivElement>(null);
  const [canScrollL, setCanScrollL] = useState(false);
  const [canScrollR, setCanScrollR] = useState(false);

  const updateChipArrows = useCallback(() => {
    const el = chipRowRef.current;
    if (!el) return;
    setCanScrollL(el.scrollLeft > 4);
    setCanScrollR(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateChipArrows();
    window.addEventListener('resize', updateChipArrows);
    return () => window.removeEventListener('resize', updateChipArrows);
  }, [updateChipArrows]);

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

  // Sync dynamic CSS variables
  useEffect(() => {
    const root = document.documentElement.style;
    const isLight = resolvedMode === 'light';
    const isMy = activeTheme.id === 'material_you';
    const { h, s } = hexToHsl(isMy ? seedHex : activeTheme.ring);
    const chroma = Math.max(42, Math.min(82, s));

    if (isLight) {
      const p = hslToHex(h, Math.min(76, chroma), 36);
      const cont = hslToHex(h, Math.min(72, chroma), 90);
      root.setProperty('--primary', p);
      root.setProperty('--on-primary', '#FFFFFF');
      root.setProperty('--container', cont);
      root.setProperty('--on-container', hslToHex(h, 45, 16));
      root.setProperty('--secondary', activeTheme.mid);
      root.setProperty('--tertiary', activeTheme.primary);
    } else if (isMy) {
      const p = hslToHex(h, Math.min(82, chroma + 8), 78);
      const cont = hslToHex(h, Math.min(72, chroma), 30);
      root.setProperty('--primary', p);
      root.setProperty('--on-primary', hslToHex(h, 48, 16));
      root.setProperty('--container', cont);
      root.setProperty('--on-container', hslToHex(h, 55, 92));
      root.setProperty('--secondary', hslToHex((h + 24) % 360, 40, 74));
      root.setProperty('--tertiary', hslToHex((h + 58) % 360, 52, 78));
    } else {
      root.setProperty('--primary', activeTheme.ring);
      root.setProperty('--on-primary', activeTheme.deep);
      root.setProperty('--container', activeTheme.mid);
      root.setProperty('--on-container', '#FFFFFF');
      root.setProperty('--secondary', activeTheme.sec);
      root.setProperty('--tertiary', activeTheme.hi);
    }
    root.setProperty('--deep', activeTheme.deep);
    root.setProperty('--mid', isMy ? seedHex : activeTheme.mid);
    root.setProperty('--ring', isMy ? hslToHex(h, chroma, 76) : activeTheme.ring);
  }, [activeTheme, resolvedMode, seedHex]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1900);
  };

  const handleSelectTheme = (t: ThemePaletteCardItem) => {
    setThemeId(t.id);
    onThemeChange?.(t.id, t.id === 'material_you' ? seedHex : undefined);
    showToast(`Tema: ${t.name} diterapkan`);
  };

  const handleSelectMode = (next: ThemeMode) => {
    setMode(next);
    onModeChange?.(next);
    const lbl = next === 'system' ? 'Sistem' : next === 'light' ? 'Terang' : 'Gelap';
    showToast(`Tampilan: ${lbl}`);
  };

  const handleSelectSurface = (next: SurfaceStyle) => {
    setSurface(next);
    onSurfaceChange?.(next);
    showToast(`Gaya permukaan: ${next === 'glass' ? 'Kaca' : 'Solid'}`);
  };

  const filteredOther = useMemo(() => {
    if (filter === 'all') return OTHER_THEMES;
    if (filter === 'official') return [];
    return OTHER_THEMES.filter((t) => t.cat === filter);
  }, [filter]);

  const showOfficial = filter === 'all' || filter === 'official';

  const renderPaletteCard = (t: ThemePaletteCardItem, isOfficial: boolean) => {
    const isActive = t.id === themeId;
    const isMy = t.id === 'material_you';
    const myHsl = hexToHsl(seedHex);
    const deep = isMy ? hslToHex(myHsl.h, Math.max(42, myHsl.s), 18) : t.deep;
    const mid = isMy ? seedHex : t.mid;
    const primary = isMy ? hslToHex(myHsl.h, Math.max(42, myHsl.s), 72) : t.primary;
    const ring = isMy ? hslToHex(myHsl.h, Math.max(42, myHsl.s), 76) : t.ring;
    const dot1 = isOfficial ? t.sec : ring;
    const dot2 = t.hi;
    const dot3 = mixHex(t.hi, '#FFFFFF', 0.42);

    return (
      <button
        key={t.id}
        type="button"
        aria-pressed={isActive}
        className={`pal-card ${isOfficial ? 'official' : 'compact'} ${isActive ? 'active' : ''}`}
        style={
          {
            '--c-deep': deep,
            '--c-mid': mid,
            '--c-primary': primary,
            '--c-hi': t.hi,
            '--c-ring': ring,
            // Turunan solid/rgba pengganti campur-warna CSS (WebView Android):
            // track tetap berwarna mengikuti palet, tidak hitam pekat.
            '--c-active-bg': mixHex(deep, '#18181F', 0.38),
            '--c-active-bg-light': mixHex(t.hi, '#FFFFFF', 0.42),
            '--c-swatch-bg': mixHex(deep, '#090C12', 0.55),
            '--c-swatch-bg-light': mixHex(t.hi, '#E7E7EE', 0.38),
            '--c-track-bg': mixHex(mid, deep, 0.72),
            '--c-track-bg-light': mixHex(primary, '#FFFFFF', 0.26),
            '--c-official-bg': hexToRgba(primary, 0.22),
            '--c-official-bg-light': hexToRgba(primary, 0.16),
          } as React.CSSProperties
        }
        onClick={() => handleSelectTheme(t)}
      >
        <div className="pal-top">
          <div className="pal-meta-top">
            {isOfficial ? <span className="official-pill">Official</span> : <span className="pal-name">{t.name}</span>}
          </div>
          {isActive && (
            <span className={`pers-ck-badge ${t.darkInk ? 'dark-ink' : 'light-ink'}`}>
              <CheckIcon />
            </span>
          )}
        </div>
        {isOfficial && <span className="pal-name">{t.name}</span>}
        <div className="pal-swatch" aria-hidden="true">
          <span className="pal-track"><span className="pal-bar" /></span>
          <span className="pal-dots">
            <span className="pal-dot" style={{ background: dot1 }} />
            <span className="pal-dot" style={{ background: dot2 }} />
            <span className="pal-dot" style={{ background: dot3 }} />
          </span>
        </div>
        <span className="pal-sub">{t.desc}</span>
      </button>
    );
  };

  return (
    <main className="app nawak-pers-root">
      <header className="topbar">
        <button type="button" className="icon-pill" aria-label="Kembali" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <div className="title-pill">Personalisasi &amp; Tema</div>
        <button
          type="button"
          className="icon-pill"
          aria-label="Acak tema"
          onClick={() => handleSelectTheme(ALL_THEMES[Math.floor(Math.random() * ALL_THEMES.length)])}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
            <path d="m18 2 4 4-4 4" />
            <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
            <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
            <path d="m18 14 4 4-4 4" />
          </svg>
        </button>
      </header>

      {/* Mode Tampilan (Sistem / Terang / Gelap) */}
      <section className="m3-card" aria-label="Mode Tampilan">
        <div className="sec-head" style={{ padding: 0 }}>
          <div className="sec-head-left">
            <span className="sec-label" style={{ textTransform: 'none', fontSize: '0.88rem', color: 'var(--t1)' }}>
              Tampilan &amp; Material You
            </span>
          </div>
          <span className="sec-count accent">
            {mode === 'system' ? 'Sistem' : mode === 'light' ? 'Terang' : 'Gelap'}
          </span>
        </div>
        <div className="mode-grid">
          {([
            { id: 'system', label: 'Sistem' },
            { id: 'light', label: 'Terang' },
            { id: 'dark', label: 'Gelap' },
          ] as const).map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mode-btn ${mode === m.id ? 'active' : ''}`}
              onClick={() => handleSelectMode(m.id)}
            >
              <span className={`mode-phone ${m.id === 'system' ? 'sys' : m.id}`}>
                {(m.id === 'system' || m.id === 'light') && (
                  <span className="mp-light">
                    <span className="mp-pill" />
                    <span className="mp-card"><span className="mp-line-muted" /><span className="mp-bar" /></span>
                  </span>
                )}
                {(m.id === 'system' || m.id === 'dark') && (
                  <span className="mp-dark">
                    <span className="mp-pill" />
                    <span className="mp-card"><span className="mp-line-muted" /><span className="mp-bar" /></span>
                  </span>
                )}
                <span className="mode-check"><CheckIcon size={12} /></span>
              </span>
              <span className="mode-label">{m.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Filter Pill Carousel with Dynamic Auto-Hide < > */}
      <div className="chip-carousel">
        <div className={`chip-fade left ${canScrollL ? 'show' : ''}`} />
        <button
          type="button"
          className={`chip-nav left ${canScrollL ? 'show' : ''}`}
          aria-label="Geser filter ke kiri"
          onClick={() => chipRowRef.current?.scrollBy({ left: -160, behavior: 'smooth' })}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <div ref={chipRowRef} className="chip-row" role="tablist" aria-label="Filter palet" onScroll={updateChipArrows}>
          {FILTER_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`f-chip ${filter === item.key ? 'active' : ''}`}
              onClick={(e) => {
                setFilter(item.key);
                e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className={`chip-fade right ${canScrollR ? 'show' : ''}`} />
        <button
          type="button"
          className={`chip-nav right ${canScrollR ? 'show' : ''}`}
          aria-label="Geser filter ke kanan"
          onClick={() => chipRowRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      {/* Official NawakAi (3 varian resmi — sejajar carousel horizontal) */}
      {showOfficial && (
        <div>
          <div className="sec-head" style={{ marginBottom: 10 }}>
            <span className="sec-label">Official NawakAi</span>
            <span className="sec-count accent">{OFFICIAL_THEMES.length} varian resmi</span>
          </div>
          <div className="official-grid">
            {OFFICIAL_THEMES.map((t) => renderPaletteCard(t, true))}
          </div>
        </div>
      )}

      {/* Palet Warna Lainnya (13 pilihan) */}
      {filteredOther.length > 0 && (
        <div>
          <div className="sec-head" style={{ marginBottom: 10 }}>
            <span className="sec-label">Palet Warna</span>
            <span className="sec-count">{filteredOther.length} pilihan</span>
          </div>
          <div className="pal-grid">
            {filteredOther.map((t) => renderPaletteCard(t, false))}
          </div>
        </div>
      )}

      {/* Material You Seed Drawer */}
      <div className={`seed-drawer ${themeId === 'material_you' ? 'open' : ''}`}>
        <div className="seed-top">
          <span className="seed-title">Wallpaper Seed · Material You</span>
          <span className="seed-hex">{seedHex}</span>
        </div>
        <div className="seed-strip">
          {MATERIAL_YOU_SEEDS.map((s) => (
            <button
              key={s.hex}
              type="button"
              className={`seed-dot ${s.hex.toUpperCase() === seedHex ? 'active' : ''}`}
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
        <label className="seed-custom">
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

      {/* Live Preview */}
      <section className="m3-card" aria-label="Pratinjau Komponen Aktif">
        <div className="pv-head">
          <span className="pv-badge">Pratinjau Komponen Aktif</span>
          <span className="sec-count">{activeTheme.name}</span>
        </div>
        <div className="pv-user">Ringkas rencana sprint hari ini</div>
        <div className="pv-bot">
          <div className="pv-bot-msg"><span>Siap! 3 prioritas utama telah dirangkum.</span></div>
          <button type="button" className="pv-action" onClick={() => showToast('Aksi pratinjau ditekan')}>Aksi</button>
        </div>
        <div className="pv-composer">
          <span>{surface === 'glass' ? 'Composer · Kaca' : 'Composer · Solid'}</span>
          <button type="button" className="pv-send" aria-label="Kirim">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" />
            </svg>
          </button>
        </div>
        <div className="role-strip">
          <div className="role-item"><span className="role-bar" style={{ background: 'var(--primary)' }} /><span className="role-lbl">Primary</span></div>
          <div className="role-item"><span className="role-bar" style={{ background: 'var(--container)' }} /><span className="role-lbl">Container</span></div>
          <div className="role-item"><span className="role-bar" style={{ background: 'var(--secondary)' }} /><span className="role-lbl">Secondary</span></div>
          <div className="role-item"><span className="role-bar" style={{ background: 'var(--tertiary)' }} /><span className="role-lbl">Tertiary</span></div>
        </div>
        <div className="surf-row">
          <span className="surf-lbl">Gaya permukaan kartu</span>
          <div className="seg-pill">
            <button type="button" className={`seg-btn ${surface === 'glass' ? 'active' : ''}`} onClick={() => handleSelectSurface('glass')}>Kaca</button>
            <button type="button" className={`seg-btn ${surface === 'solid' ? 'active' : ''}`} onClick={() => handleSelectSurface('solid')}>Solid</button>
          </div>
        </div>
      </section>

      {/* Unified Preferences Card */}
      <div className="sec-head"><span className="sec-label">Interaksi &amp; Tata Letak</span></div>
      <div className="m3-group">
        <div className={`m3-row ${haptics ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setHaptics((v) => !v)}>
          <span className="row-ic">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="7.5" y="4" width="9" height="16" rx="2.2" />
              <path d="M11.2 17h1.6" />
              <path d="M4.2 8.2L2.6 10l1.6 1.8L2.6 13.6l1.6 1.8" />
              <path d="M19.8 8.2l1.6 1.8-1.6 1.8 1.6 1.8-1.6 1.8" />
            </svg>
          </span>
          <span className="row-body">
            <span className="row-title">Getar Sentuhan (Haptic Feedback)</span>
            <span className="row-sub">Getaran halus saat mengetuk menu, tab, dan tombol.</span>
          </span>
          <span className={`m3-switch ${haptics ? 'on' : ''}`} />
        </div>

        <div className={`m3-row ${reducedMotion ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setReducedMotion((v) => !v)}>
          <span className="row-ic">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="15" cy="12" r="5" />
              <path d="M3 10h4" />
              <path d="M2 14h5" />
              <path d="M4 4l16 16" />
            </svg>
          </span>
          <span className="row-body">
            <span className="row-title">Kurangi Gerakan (Reduced Motion)</span>
            <span className="row-sub">Menonaktifkan transisi pegas dan detak orb.</span>
          </span>
          <span className={`m3-switch ${reducedMotion ? 'on' : ''}`} />
        </div>

        <div className={`m3-row ${splitCompanion ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setSplitCompanion((v) => !v)}>
          <span className="row-ic">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
              <path d="M11 4.5v15" />
              <path d="M5.5 9h3" />
              <path d="M5.5 12.5h2.5" />
              <rect x="13.8" y="8.5" width="4.8" height="7" rx="1.2" />
            </svg>
          </span>
          <span className="row-body">
            <span className="row-title">Tampilan Split Companion</span>
            <span className="row-sub">Ngobrol &amp; Studio berdampingan di layar lebar.</span>
          </span>
          <span className={`m3-switch ${splitCompanion ? 'on' : ''}`} />
        </div>

        <div className={`m3-row ${sendOnEnter ? 'is-on' : ''}`} role="button" tabIndex={0} onClick={() => setSendOnEnter((v) => !v)}>
          <span className="row-ic">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4.5" width="18" height="15" rx="3.5" />
              <path d="M15.5 9.2v2.1a1.9 1.9 0 0 1-1.9 1.9H8.5" />
              <path d="m10.8 10.9-2.3 2.3 2.3 2.3" />
            </svg>
          </span>
          <span className="row-body">
            <span className="row-title">Kirim Pesan dengan Tombol Enter</span>
            <span className="row-sub">Desktop: Enter kirim. Layar sentuh: Enter baris baru.</span>
          </span>
          <span className={`m3-switch ${sendOnEnter ? 'on' : ''}`} />
        </div>
      </div>

      {toast && <div className="toast show">{toast}</div>}
    </main>
  );
};

export default PersonalizationView;
