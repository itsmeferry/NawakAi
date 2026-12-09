import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  AudioWaveform,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Languages,
  Layers,
  Moon,
  Palette,
  RefreshCw,
  Rows3,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { ApkUpdateModal } from '../components/ApkUpdateModal';
import { NawakGroupedItem, NawakSettingsGroup } from '../components/NawakChrome';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { PWAInstallButton } from '../components/PWAControls';
import { NAWAK_APP_VERSION } from '../lib/appVersion';
import {
  EXPRESSION_OPTIONS,
  NawakStrings,
  PALETTE_OPTIONS,
  PERSONALITY_OPTIONS,
} from '../lib/nawakStrings';
import {
  ApkCheckResult,
  ApkDownloadProgress,
  checkForLatestApkRelease,
  downloadApkWithProgress,
  loadAutoCheckApkPref,
  loadCachedApkCheck,
  saveAutoCheckApkPref,
  triggerApkInstall,
} from '../services/apkUpdateService';
import {
  DisplayDensity,
  LanguageCode,
  NawakDestination,
  NawakExpression,
  NawakLauncherPalette,
  NawakSurfaceStyle,
  NawakThemeMode,
  PersonalityMode,
  VisualAnswerMode,
  VoiceOrbThemeKey,
} from '../types/nawak';

interface SettingsScreenProps {
  nickname: string;
  onNicknameChange: (name: string) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  palette: NawakLauncherPalette;
  onPaletteChange: (p: NawakLauncherPalette) => void;
  expression: NawakExpression;
  onExpressionChange: (expr: NawakExpression) => void;
  voiceOrbTheme: VoiceOrbThemeKey;
  onVoiceOrbThemeChange: (theme: VoiceOrbThemeKey) => void;
  themeMode: NawakThemeMode;
  onThemeModeChange: (m: NawakThemeMode) => void;
  surfaceStyle: NawakSurfaceStyle;
  onSurfaceStyleChange: (s: NawakSurfaceStyle) => void;
  displayDensity?: DisplayDensity;
  onDisplayDensityChange?: (d: DisplayDensity) => void;
  personality: PersonalityMode;
  onPersonalityChange: (p: PersonalityMode) => void;
  hapticFeedback: boolean;
  onToggleHapticFeedback: (v: boolean) => void;
  visualAnswerMode: VisualAnswerMode;
  onVisualAnswerModeChange: (m: VisualAnswerMode) => void;
  homeSuggestions: boolean;
  onToggleHomeSuggestions: (v: boolean) => void;
  appBubbles: boolean;
  onToggleAppBubbles: (v: boolean) => void;
  liveUpdates: boolean;
  onToggleLiveUpdates: (v: boolean) => void;
  handoffApi: boolean;
  onToggleHandoffApi: (v: boolean) => void;
  lanAccessEnabled: boolean;
  onToggleLanAccessEnabled: (v: boolean) => void;
  lanServerUrl: string;
  onLanServerUrlChange: (url: string) => void;
  onOpenDestination: (dest: NawakDestination) => void;
  onOpenDockCustomizer: () => void;
  onShowOnboarding: () => void;
  onHandoffShare: () => void;
  onBack: () => void;
  strings: NawakStrings;
}

const ORB_THEME_OPTIONS: Array<{
  id: VoiceOrbThemeKey;
  label: string;
  swatch: string;
}> = [
  { id: 'auto', label: 'Ikuti Palet', swatch: 'linear-gradient(135deg, #B78DF2, #EC4899)' },
  { id: 'lavenderIndigo', label: 'Lavender', swatch: 'linear-gradient(135deg, #B78DF2, #6366F1)' },
  { id: 'deepVioletBlue', label: 'Deep Violet', swatch: 'linear-gradient(135deg, #6863F2, #150259)' },
  { id: 'goldenrodAmber', label: 'Goldenrod', swatch: 'linear-gradient(135deg, #FBBF24, #8C4E03)' },
  { id: 'neonNebula', label: 'Neon Nebula', swatch: 'linear-gradient(135deg, #C084FC, #38BDF8)' },
];

const NawakToggle: React.FC<{
  title: string;
  subtitle?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ title, subtitle, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="min-w-0 flex-1">
      <div className="text-xs font-semibold text-[var(--nawak-text)]">{title}</div>
      {subtitle && <div className="mt-0.5 text-[11px] text-[var(--nawak-text-muted)]">{subtitle}</div>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
        checked ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  nickname,
  onNicknameChange,
  language,
  onLanguageChange,
  palette,
  onPaletteChange,
  expression,
  onExpressionChange,
  voiceOrbTheme,
  onVoiceOrbThemeChange,
  themeMode,
  onThemeModeChange,
  surfaceStyle,
  onSurfaceStyleChange,
  displayDensity = 'comfortable',
  onDisplayDensityChange,
  personality,
  onPersonalityChange,
  hapticFeedback,
  onToggleHapticFeedback,
  visualAnswerMode,
  onVisualAnswerModeChange,
  homeSuggestions,
  onToggleHomeSuggestions,
  appBubbles,
  onToggleAppBubbles,
  liveUpdates,
  onToggleLiveUpdates,
  handoffApi,
  onToggleHandoffApi,
  lanAccessEnabled,
  onToggleLanAccessEnabled,
  lanServerUrl,
  onLanServerUrlChange,
  onOpenDestination,
  onOpenDockCustomizer,
  onShowOnboarding,
  onHandoffShare,
  onBack,
  strings,
}) => {
  const [paletteDropdownOpen, setPaletteDropdownOpen] = useState(false);
  const [nicknameModalOpen, setNicknameModalOpen] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(nickname);

  const [autoCheckApk, setAutoCheckApk] = useState<boolean>(() => loadAutoCheckApkPref());
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const [checkingApk, setCheckingApk] = useState(false);
  const [apkCheck, setApkCheck] = useState<ApkCheckResult>(
    () =>
      loadCachedApkCheck() ?? {
        status: 'idle',
        release: null,
        checkedAt: '',
      }
  );
  const [downloadProgress, setDownloadProgress] = useState<ApkDownloadProgress>({
    phase: 'idle',
    percent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    speedBps: 0,
  });
  const downloadAbortRef = useRef<AbortController | null>(null);

  const activePalette = PALETTE_OPTIONS.find((p) => p.id === palette) ?? PALETTE_OPTIONS[0];

  const handleCheckApk = async (openModal = false) => {
    if (checkingApk) return;
    setCheckingApk(true);
    try {
      const res = await checkForLatestApkRelease(NAWAK_APP_VERSION);
      setApkCheck(res);
      if (openModal) setApkModalOpen(true);
    } finally {
      setCheckingApk(false);
    }
  };

  useEffect(() => {
    if (!autoCheckApk) return;
    void handleCheckApk(false);
  }, []);

  const handleStartApkDownload = async () => {
    const release = apkCheck.release;
    if (!release) return;
    const ctrl = new AbortController();
    downloadAbortRef.current = ctrl;
    setDownloadProgress({
      phase: 'downloading',
      percent: 0,
      downloadedBytes: 0,
      totalBytes: release.apkSizeBytes,
      speedBps: 0,
      filename: release.apkName,
    });
    try {
      const { objectUrl, filename } = await downloadApkWithProgress(
        release.apkDownloadUrl,
        release.apkSizeBytes,
        release.apkName,
        (prog) => setDownloadProgress(prog),
        ctrl.signal
      );
      triggerApkInstall(objectUrl, filename);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setDownloadProgress({
          phase: 'idle',
          percent: 0,
          downloadedBytes: 0,
          totalBytes: 0,
          speedBps: 0,
        });
        return;
      }
      setDownloadProgress({
        phase: 'error',
        percent: 0,
        downloadedBytes: 0,
        totalBytes: release.apkSizeBytes,
        speedBps: 0,
        filename: release.apkName,
        errorMessage:
          err instanceof Error ? err.message : 'Gagal mengunduh APK dari GitHub Releases.',
      });
    } finally {
      downloadAbortRef.current = null;
    }
  };

  return (
    <div
      className="mx-auto max-w-[740px] pb-16"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--nawak-section-gap)' }}
    >
      {/* Expressive Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text)] shadow-2xs transition hover:border-[var(--nawak-primary)] cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--nawak-text)]">
              {strings.settingsTitle}
            </h1>
            <p className="text-xs text-[var(--nawak-text-muted)]">
              Tampilan, bahasa &amp; pembaruan NawakAi
            </p>
          </div>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]">
          <NawakMascotAvatar size={34} palette={palette} expression={expression} />
        </div>
      </div>

      {/* GROUP 1: TAMPILAN (LastChat Grouped M3 Expressive Cards) */}
      <NawakSettingsGroup title="Tampilan">
        {/* 1. Mode Tema */}
        <NawakGroupedItem
          position="top"
          title="Mode tema"
          subtitle="Ikuti sistem, terang, atau gelap"
          leading={<Moon className="h-4.5 w-4.5" />}
        >
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: 'system', label: 'Sistem', bg: 'linear-gradient(135deg, #171226 50%, #FBF8FF 50%)' },
                { id: 'light', label: 'Terang', bg: activePalette.lightBg },
                { id: 'dark', label: 'Gelap', bg: activePalette.darkBg },
              ] as const
            ).map((opt) => {
              const selected = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onThemeModeChange(opt.id)}
                  className={`rounded-[18px] border p-2 text-center transition cursor-pointer ${
                    selected
                      ? 'border-2 border-[var(--nawak-primary)] bg-[var(--nawak-surface)]'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)]/70 hover:border-[var(--nawak-primary)]/50'
                  }`}
                >
                  <div
                    className="relative h-11 w-full rounded-xl p-2"
                    style={{ background: opt.bg }}
                  >
                    <span
                      className="block h-1.5 w-2/3 rounded-full"
                      style={{ backgroundColor: activePalette.swatch }}
                    />
                    <span className="mt-1.5 block h-1.5 w-1/2 rounded-full bg-zinc-400/50" />
                    {selected && (
                      <span className="absolute bottom-1.5 right-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                  <span className="mt-1.5 block text-xs font-bold text-[var(--nawak-text)]">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </NawakGroupedItem>

        {/* 2. 13 Palet Warna Resmi (+ Dinamis) */}
        <div className="relative">
          <NawakGroupedItem
            position="middle"
            title="13 Palet warna resmi"
            subtitle={`${activePalette.numberLabel} · ${activePalette.label} & Ikon Launcher`}
            leading={<Palette className="h-4.5 w-4.5" />}
            trailing={
              <button
                type="button"
                onClick={() => setPaletteDropdownOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 py-1.5 text-xs font-bold text-[var(--nawak-text)] cursor-pointer"
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-white/25"
                  style={{ backgroundColor: activePalette.swatch }}
                />
                <span>{activePalette.label}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--nawak-text-muted)]" />
              </button>
            }
            onClick={() => setPaletteDropdownOpen((v) => !v)}
          >
            {/* Swatch Strip */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {PALETTE_OPTIONS.map((pal) => {
                const selected = pal.id === palette;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPaletteChange(pal.id);
                    }}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      selected
                        ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                        : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-white/20"
                      style={{ backgroundColor: pal.swatch }}
                    />
                    <span>{pal.label}</span>
                  </button>
                );
              })}
            </div>
          </NawakGroupedItem>

          {paletteDropdownOpen && (
            <div className="absolute right-3 top-14 z-30 max-h-72 w-68 overflow-y-auto rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-1.5 shadow-2xl">
              {PALETTE_OPTIONS.map((pal) => {
                const selected = pal.id === palette;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => {
                      onPaletteChange(pal.id);
                      setPaletteDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                      selected
                        ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)] font-bold'
                        : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="h-4 w-4 rounded-full border border-white/25"
                        style={{ backgroundColor: pal.swatch }}
                      />
                      <span>
                        {pal.numberLabel} {pal.label}
                      </span>
                    </span>
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Gaya Permukaan: Kaca vs Solid */}
        <NawakGroupedItem
          position="middle"
          title="Gaya permukaan"
          subtitle="Pilih efek Kaca lembut atau Solid tegas"
          leading={<Layers className="h-4.5 w-4.5" />}
        >
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'kaca', label: 'Kaca' },
                { id: 'solid', label: 'Solid' },
              ] as const
            ).map((st) => {
              const sel = surfaceStyle === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSurfaceStyleChange(st.id)}
                  className={`rounded-full py-2 text-xs font-bold transition cursor-pointer ${
                    sel
                      ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                      : 'border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </NawakGroupedItem>

        {/* 4. Kerapatan Tampilan: Comfortable vs Compact */}
        <NawakGroupedItem
          position="middle"
          title="Kerapatan tampilan"
          subtitle="Mengatur jarak antar pesan, padding kartu, dan ukuran composer"
          leading={<Rows3 className="h-4.5 w-4.5" />}
        >
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'comfortable', label: 'Comfortable', desc: 'Lega & ekspresif' },
                { id: 'compact', label: 'Compact', desc: 'Rapat & ringkas' },
              ] as const
            ).map((d) => {
              const sel = displayDensity === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onDisplayDensityChange?.(d.id)}
                  className={`rounded-full px-3 py-2 text-center transition cursor-pointer ${
                    sel
                      ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                      : 'border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                >
                  <div className="text-xs font-bold">{d.label}</div>
                  <div
                    className={`text-[10.5px] ${
                      sel ? 'opacity-85' : 'text-[var(--nawak-text-muted)]'
                    }`}
                  >
                    {d.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </NawakGroupedItem>

        {/* 5. Ekspresi Maskot (12 Pilihan) & Tema VoiceOrb */}
        <NawakGroupedItem
          position="middle"
          title="Ekspresi maskot & VoiceOrb"
          subtitle="12 ekspresi NawakAi & 5 preset bola suara"
          leading={<Smile className="h-4.5 w-4.5" />}
        >
          <div className="flex gap-2 overflow-x-auto pb-1">
            {EXPRESSION_OPTIONS.map((expr) => {
              const sel = expression === expr.id;
              return (
                <button
                  key={expr.id}
                  type="button"
                  onClick={() => onExpressionChange(expr.id)}
                  className={`flex shrink-0 flex-col items-center gap-1 rounded-2xl border px-3 py-2 transition cursor-pointer ${
                    sel
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                >
                  <NawakMascotAvatar size={34} palette={palette} expression={expr.id} />
                  <span className="text-[11px] font-bold">{expr.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ORB_THEME_OPTIONS.map((opt) => {
              const sel = voiceOrbTheme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onVoiceOrbThemeChange(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    sel
                      ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                      : 'border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                >
                  <AudioWaveform className="h-3 w-3" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </NawakGroupedItem>

        {/* 6. Preferensi Visual & Dock Bawah */}
        <NawakGroupedItem
          position="bottom"
          title="Preferensi interaksi & dock"
          subtitle="Jawaban visual, haptik, saran beranda & dock bawah"
          leading={<SlidersHorizontal className="h-4.5 w-4.5" />}
        >
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'default', label: 'Seimbang' },
                { id: 'ringkas', label: 'Ringkas' },
                { id: 'selalu_kartu', label: 'Selalu Kartu' },
              ] as const
            ).map((vm) => {
              const sel = visualAnswerMode === vm.id;
              return (
                <button
                  key={vm.id}
                  type="button"
                  onClick={() => onVisualAnswerModeChange(vm.id)}
                  className={`rounded-full py-2 text-[11px] font-bold transition cursor-pointer ${
                    sel
                      ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                      : 'border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                >
                  {vm.label}
                </button>
              );
            })}
          </div>
          <div className="space-y-3 border-t border-[var(--nawak-border)]/70 pt-3">
            <NawakToggle
              title="Umpan balik haptik"
              subtitle="Getaran halus Expressive saat sentuh navigasi & aksi AI"
              checked={hapticFeedback}
              onChange={onToggleHapticFeedback}
            />
            <NawakToggle
              title="Saran beranda dinamis"
              subtitle="Tampilkan saran prompt cepat di Home Hub"
              checked={homeSuggestions}
              onChange={onToggleHomeSuggestions}
            />
            <button
              type="button"
              onClick={onOpenDockCustomizer}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] py-2 text-xs font-bold text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
              <span>Kustomisasi Dock Bawah</span>
            </button>
          </div>
        </NawakGroupedItem>
      </NawakSettingsGroup>

      {/* GROUP 2: BAHASA & AKSES */}
      <NawakSettingsGroup title="Bahasa & Akses">
        <NawakGroupedItem
          position="top"
          title="Nama panggilan"
          subtitle={nickname}
          leading={<User className="h-4.5 w-4.5" />}
          trailing={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDestination('profile');
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-[11px] font-bold text-[var(--nawak-on-primary-container)] cursor-pointer"
              >
                <span>Profil</span>
              </button>
              <ChevronRight className="h-4 w-4 text-[var(--nawak-text-muted)]" />
            </div>
          }
          onClick={() => {
            setNicknameDraft(nickname);
            setNicknameModalOpen(true);
          }}
        />

        <NawakGroupedItem
          position="middle"
          title="Bahasa antarmuka"
          subtitle="Indonesia (ID), English (EN), atau Basa Jawa (JV)"
          leading={<Languages className="h-4.5 w-4.5" />}
        >
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'id', label: 'ID' },
                { id: 'en', label: 'EN' },
                { id: 'jv', label: 'JV' },
              ] as const
            ).map((l) => {
              const sel = language === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onLanguageChange(l.id)}
                  className={`rounded-full py-2 text-xs font-bold transition cursor-pointer ${
                    sel
                      ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                      : 'border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        </NawakGroupedItem>

        <NawakGroupedItem
          position="middle"
          title="Gaya & kepribadian Nawak"
          subtitle="Pilih karakter respon AI"
          leading={<Brain className="h-4.5 w-4.5" />}
        >
          <div className="space-y-2">
            {PERSONALITY_OPTIONS.map((p) => {
              const sel = personality === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPersonalityChange(p.id)}
                  className={`w-full rounded-2xl border p-3 text-left transition cursor-pointer ${
                    sel
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                >
                  <div className="text-xs font-bold">{p.label}</div>
                  <div className="mt-0.5 text-[11px] opacity-80">{p.desc}</div>
                </button>
              );
            })}
          </div>
        </NawakGroupedItem>

        <NawakGroupedItem
          position="bottom"
          title="Handoff & akses jaringan lokal"
          subtitle="App Bubbles, Live Updates, Handoff lintas perangkat & LAN"
          leading={<Share2 className="h-4.5 w-4.5" />}
        >
          <div className="space-y-3">
            <NawakToggle
              title="App Bubbles"
              subtitle="Tampilkan percakapan dalam jendela gelembung melayang"
              checked={appBubbles}
              onChange={onToggleAppBubbles}
            />
            <NawakToggle
              title="Live Updates"
              subtitle="Notifikasi progres langsung saat NawakStudio & Flow memproses"
              checked={liveUpdates}
              onChange={onToggleLiveUpdates}
            />
            <NawakToggle
              title="Handoff API (Continue On)"
              subtitle="Lanjutkan sesi seketika ke perangkat lain"
              checked={handoffApi}
              onChange={onToggleHandoffApi}
            />
            <div className="border-t border-[var(--nawak-border)]/70 pt-3 space-y-2.5">
              <NawakToggle
                title="Akses LAN Lokal"
                subtitle="Hubungkan ke host jaringan lokal yang sama (opsional)"
                checked={lanAccessEnabled}
                onChange={onToggleLanAccessEnabled}
              />
              {lanAccessEnabled && (
                <input
                  type="url"
                  value={lanServerUrl}
                  onChange={(e) => onLanServerUrlChange(e.target.value)}
                  placeholder="http://192.168.1.10:3000"
                  className="min-h-[40px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-xs text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:border-[var(--nawak-primary)] focus:outline-none"
                />
              )}
            </div>
            <button
              type="button"
              onClick={onHandoffShare}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] py-2 text-xs font-bold text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
              <span>Bagikan Handoff Sesi Sekarang</span>
            </button>
          </div>
        </NawakGroupedItem>
      </NawakSettingsGroup>

      {/* GROUP 3: TENTANG & UPDATE APK */}
      <NawakSettingsGroup title="Tentang & Update APK">
        <NawakGroupedItem
          position="top"
          title={`NawakAi v${NAWAK_APP_VERSION}`}
          subtitle={
            apkCheck.status === 'update-available' && apkCheck.release
              ? `Rilis baru v${apkCheck.release.version} siap · Terpasang v${NAWAK_APP_VERSION}`
              : 'Pembaruan APK otomatis via GitHub Releases'
          }
          leading={
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]">
              <Smartphone className="h-5 w-5" />
            </div>
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checkingApk}
              onClick={() => void handleCheckApk(true)}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingApk ? 'animate-spin' : ''}`} />
              <span>{checkingApk ? 'Mengecek...' : 'Cek Update APK'}</span>
            </button>
            {apkCheck.release && (
              <button
                type="button"
                onClick={() => setApkModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-xs font-bold text-[var(--nawak-text)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                <span>Unduh APK</span>
              </button>
            )}
            <PWAInstallButton />
          </div>
          <label className="flex items-center justify-between gap-3 border-t border-[var(--nawak-border)]/70 pt-3 text-xs cursor-pointer">
            <span className="font-medium text-[var(--nawak-text)]">Cek rilis APK otomatis</span>
            <input
              type="checkbox"
              checked={autoCheckApk}
              onChange={(e) => {
                setAutoCheckApk(e.target.checked);
                saveAutoCheckApkPref(e.target.checked);
              }}
              className="h-4 w-4 accent-[var(--nawak-primary)]"
            />
          </label>
        </NawakGroupedItem>

        <NawakGroupedItem
          position="bottom"
          title="Panduan & pengenalan NawakAi"
          subtitle="Putar ulang tampilan pengenalan awal fitur utama"
          leading={<Sparkles className="h-4.5 w-4.5" />}
          trailing={<ChevronRight className="h-4 w-4 text-[var(--nawak-text-muted)]" />}
          onClick={onShowOnboarding}
        />
      </NawakSettingsGroup>

      {/* Edit Nickname Modal */}
      {nicknameModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ubah Nama Panggilan"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (nicknameDraft.trim()) {
                onNicknameChange(nicknameDraft.trim());
              }
              setNicknameModalOpen(false);
            }}
            className="w-full max-w-sm space-y-3.5 rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--nawak-text)]">Nama panggilan</h2>
              <button
                type="button"
                onClick={() => setNicknameModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={nicknameDraft}
              onChange={(e) => setNicknameDraft(e.target.value)}
              placeholder="Nama panggilan..."
              className="min-h-[44px] w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-sm text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-full bg-[var(--nawak-primary)] text-xs font-bold text-[var(--nawak-on-primary)] cursor-pointer"
            >
              Simpan Panggilan
            </button>
          </form>
        </div>
      )}

      <ApkUpdateModal
        open={apkModalOpen}
        onClose={() => setApkModalOpen(false)}
        checkResult={apkCheck}
        checking={checkingApk}
        downloadProgress={downloadProgress}
        onCheckAgain={() => void handleCheckApk(false)}
        onStartDownload={() => void handleStartApkDownload()}
        onCancelDownload={() => downloadAbortRef.current?.abort()}
      />
    </div>
  );
};
