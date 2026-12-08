import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { ApkUpdateModal } from '../components/ApkUpdateModal';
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
  const [mascotSheetOpen, setMascotSheetOpen] = useState(false);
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
    if (autoCheckApk && apkCheck.status === 'idle') {
      void handleCheckApk(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartApkDownload = async () => {
    const release = apkCheck.release;
    if (!release || downloadProgress.phase === 'downloading') return;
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
    <div className="mx-auto w-full max-w-[740px] space-y-5 pb-8">
      {/* Mockup 08 Clean Minimalis Header: ← | Umum | Avatar */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <h1 className="text-lg font-bold tracking-tight text-[var(--nawak-text)]">
          {strings.settingsTitle}
        </h1>

        <button
          type="button"
          onClick={() => onOpenDestination('profile')}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] shadow-xs cursor-pointer"
          aria-label="Buka Profil"
        >
          <NawakMascotAvatar size={28} palette={palette} expression={expression} />
        </button>
      </div>

      {/* Section: Tampilan (3 Mini Preview Cards + Floating 13-Palette Dropdown) */}
      <section className="space-y-3">
        <div className="px-1 text-xs font-semibold text-[var(--nawak-text-muted)]">Tampilan</div>

        <div className="relative rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-4">
          {/* 3 Visual Theme Mini-Previews: System | Light | Dark */}
          <div className="grid grid-cols-3 gap-2.5">
            {([
              { id: 'system', label: 'System' },
              { id: 'light', label: 'Light' },
              { id: 'dark', label: 'Dark' },
            ] as const).map((mode) => {
              const selected = themeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onThemeModeChange(mode.id)}
                  className={`flex flex-col items-center gap-2 rounded-[22px] border-2 p-2.5 transition cursor-pointer ${
                    selected
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)] shadow-sm'
                      : 'border-[var(--nawak-border)]/70 bg-[var(--nawak-surface)]/50 hover:border-[var(--nawak-border)]'
                  }`}
                >
                  {/* Mini Phone Preview Box */}
                  <div className="relative h-14 w-full overflow-hidden rounded-2xl border border-[var(--nawak-border)]/60">
                    {mode.id === 'system' ? (
                      <div className="flex h-full w-full">
                        <div className="flex-1 bg-[#F8FAFC] p-1.5">
                          <div className="h-1.5 w-5 rounded-full bg-slate-300" />
                          <div className="mt-1.5 h-3 w-7 rounded-md bg-slate-200" />
                        </div>
                        <div className="flex-1 bg-[#0C0D14] p-1.5">
                          <div className="ml-auto h-1.5 w-4 rounded-full bg-slate-600" />
                          <div
                            className="mt-1.5 ml-auto h-3 w-6 rounded-md"
                            style={{ backgroundColor: activePalette.swatch }}
                          />
                        </div>
                      </div>
                    ) : mode.id === 'light' ? (
                      <div className="h-full w-full bg-[#F8FAFC] p-2">
                        <div className="h-1.5 w-7 rounded-full bg-slate-300" />
                        <div className="mt-2 h-4 w-full rounded-lg bg-white shadow-2xs ring-1 ring-slate-200" />
                      </div>
                    ) : (
                      <div className="h-full w-full bg-[#0C0D14] p-2">
                        <div className="h-1.5 w-7 rounded-full bg-slate-700" />
                        <div
                          className="mt-2 h-4 w-full rounded-lg opacity-85"
                          style={{ backgroundColor: activePalette.swatch }}
                        />
                      </div>
                    )}

                    {selected && (
                      <span className="absolute right-1.5 bottom-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <span
                    className={`text-xs font-bold ${
                      selected ? 'text-[var(--nawak-primary)]' : 'text-[var(--nawak-text)]'
                    }`}
                  >
                    {mode.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Warna aksen Row + Floating 13-Palette Dropdown (Mockup 08.2) */}
          <div className="relative border-t border-[var(--nawak-border)]/70 pt-3">
            <button
              type="button"
              onClick={() => setPaletteDropdownOpen((v) => !v)}
              className="flex min-h-[42px] w-full items-center justify-between gap-3 rounded-2xl px-2 py-1 text-left transition hover:bg-[var(--nawak-surface)]/70 cursor-pointer"
              aria-expanded={paletteDropdownOpen}
            >
              <div>
                <div className="text-sm font-semibold text-[var(--nawak-text)]">Warna aksen</div>
                <div className="text-[11px] text-[var(--nawak-text-muted)]">
                  13 Palet Resmi Launcher + Material You Dinamis
                </div>
              </div>

              <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--nawak-text)]">
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: activePalette.swatch }}
                />
                <span>{activePalette.fullName}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--nawak-text-muted)] transition-transform ${
                    paletteDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {paletteDropdownOpen && (
              <div className="mt-2 max-h-72 space-y-1 overflow-y-auto rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-2xl">
                {PALETTE_OPTIONS.map((opt) => {
                  const selected = palette === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onPaletteChange(opt.id);
                        setPaletteDropdownOpen(false);
                      }}
                      className={`flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-2xl px-3 py-1.5 text-left transition cursor-pointer ${
                        selected
                          ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                          : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span className="font-mono text-[11px] opacity-70">{opt.numberLabel}</span>
                        <span className="truncate text-xs font-bold">{opt.fullName}</span>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Clean Minimalis Pill Rows (Mockup 08) */}
      <section className="space-y-2.5">
        <button
          type="button"
          onClick={() => {
            setNicknameDraft(nickname);
            setNicknameModalOpen(true);
          }}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div>
            <div className="text-sm font-semibold text-[var(--nawak-text)]">Nama panggilan</div>
            <div className="text-xs text-[var(--nawak-text-muted)]">{nickname}</div>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--nawak-text-muted)]" />
        </button>

        <div className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4">
          <div className="text-sm font-semibold text-[var(--nawak-text)]">Bahasa aplikasi</div>
          <div className="inline-flex gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-1">
            {([
              { id: 'id', label: 'ID' },
              { id: 'en', label: 'EN' },
              { id: 'jv', label: 'JV' },
            ] as const).map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => onLanguageChange(lang.id)}
                className={`min-h-[30px] rounded-full px-3 text-xs font-bold transition cursor-pointer ${
                  language === lang.id
                    ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                    : 'text-[var(--nawak-text-muted)]'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMascotSheetOpen((v) => !v)}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-2xs">
              <NawakMascotAvatar size={28} palette={palette} expression={expression} />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--nawak-text)]">
                Foto referensi &amp; maskot
              </div>
              <div className="text-xs text-[var(--nawak-text-muted)]">
                Ekspresi {EXPRESSION_OPTIONS.find((e) => e.id === expression)?.label ?? 'Hopeful'} · VoiceOrb 3D
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--nawak-primary)]">
            <span>Tambahkan</span>
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>

        {mascotSheetOpen && (
          <div className="rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[var(--nawak-text)]">
                12 Ekspresi Maskot &amp; Gaya Permukaan
              </div>
              <div className="inline-flex gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-1">
                {(['kaca', 'solid'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSurfaceStyleChange(s)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize cursor-pointer ${
                      surfaceStyle === s
                        ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                        : 'text-[var(--nawak-text-muted)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {EXPRESSION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onExpressionChange(opt.id)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border p-2 transition cursor-pointer ${
                    expression === opt.id
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)] shadow-xs'
                      : 'border-[var(--nawak-border)]/70 bg-[var(--nawak-surface)]/55'
                  }`}
                >
                  <NawakMascotAvatar size={40} palette={palette} expression={opt.id} animated />
                  <span className="text-[10.5px] font-semibold text-[var(--nawak-text)]">
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-2 border-t border-[var(--nawak-border)]/70 pt-3">
              <div className="text-xs font-bold text-[var(--nawak-text)]">
                Tema VoiceOrb 3D NawakLive
              </div>
              <div className="flex flex-wrap gap-2">
                {ORB_THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onVoiceOrbThemeChange(opt.id)}
                    className={`inline-flex min-h-[34px] items-center gap-2 rounded-full border px-3 text-xs font-semibold cursor-pointer ${
                      voiceOrbTheme === opt.id
                        ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                        : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)]/55 text-[var(--nawak-text-muted)]'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ background: opt.swatch }} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4">
          <div className="text-sm font-semibold text-[var(--nawak-text)]">Umpan balik haptik</div>
          <button
            type="button"
            role="switch"
            aria-checked={hapticFeedback}
            onClick={() => onToggleHapticFeedback(!hapticFeedback)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
              hapticFeedback ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                hapticFeedback ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Section: Kecerdasan */}
      <section className="space-y-2.5">
        <div className="px-1 text-xs font-semibold text-[var(--nawak-text-muted)]">Kecerdasan</div>

        <div className="rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[var(--nawak-text)]">Jawaban visual</div>
              <div className="text-xs text-[var(--nawak-text-muted)]">
                Format kartu langkah, snippet kode, &amp; ringkasan otomatis
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'default', label: 'Default' },
              { id: 'ringkas', label: 'Ringkas' },
              { id: 'selalu_kartu', label: 'Selalu Kartu' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onVisualAnswerModeChange(opt.id)}
                className={`min-h-[36px] rounded-full border text-xs font-bold transition cursor-pointer ${
                  visualAnswerMode === opt.id
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text-muted)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4">
          <div className="text-sm font-semibold text-[var(--nawak-text)]">Saran beranda</div>
          <button
            type="button"
            role="switch"
            aria-checked={homeSuggestions}
            onClick={() => onToggleHomeSuggestions(!homeSuggestions)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
              homeSuggestions ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                homeSuggestions ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-2.5">
          <div className="text-sm font-semibold text-[var(--nawak-text)]">Kepribadian NawakAi</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {PERSONALITY_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPersonalityChange(p.id)}
                className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                  personality === p.id
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)]'
                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)]/55'
                }`}
              >
                <div className="text-xs font-bold text-[var(--nawak-primary)]">{p.label}</div>
                <p className="mt-1 text-[11px] text-[var(--nawak-text-muted)]">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section: Android 17 Native */}
      <section className="space-y-2.5">
        <div className="px-1 text-xs font-semibold text-[var(--nawak-text-muted)]">
          Android 17 Native (API 37)
        </div>

        <div className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-3">
          {([
            {
              title: 'App Bubbles',
              desc: 'Tampilkan percakapan NawakNgobrol dalam jendela gelembung melayang.',
              checked: appBubbles,
              onToggle: onToggleAppBubbles,
            },
            {
              title: 'Live Updates (ProgressStyle)',
              desc: 'Notifikasi progres langsung saat NawakStudio atau Google Flow memproses tugas.',
              checked: liveUpdates,
              onToggle: onToggleLiveUpdates,
            },
            {
              title: 'Handoff API (Continue On)',
              desc: 'Lanjutkan sesi secara instan ke perangkat tablet atau desktop terhubung.',
              checked: handoffApi,
              onToggle: onToggleHandoffApi,
            },
          ] as const).map((item) => (
            <div
              key={item.title}
              className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--nawak-border)]/60 pb-3 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--nawak-text)]">{item.title}</div>
                <div className="text-xs text-[var(--nawak-text-muted)]">{item.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.checked}
                onClick={() => item.onToggle(!item.checked)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                  item.checked ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    item.checked ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}

          <div className="border-t border-[var(--nawak-border)]/60 pt-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--nawak-text)]">
                  Akses LAN Lokal
                </div>
                <div className="text-xs text-[var(--nawak-text-muted)]">
                  Hubungkan aplikasi Android ke host lokal jaringan yang sama (opsional).
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lanAccessEnabled}
                onClick={() => onToggleLanAccessEnabled(!lanAccessEnabled)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer ${
                  lanAccessEnabled ? 'bg-[var(--nawak-primary)]' : 'bg-[var(--nawak-border)]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    lanAccessEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            {lanAccessEnabled && (
              <input
                type="url"
                value={lanServerUrl}
                onChange={(e) => onLanServerUrlChange(e.target.value)}
                placeholder="http://192.168.1.10:3000"
                className="min-h-[42px] w-full rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-xs text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:border-[var(--nawak-primary)] focus:outline-none"
              />
            )}
          </div>
        </div>
      </section>

      {/* Android Release APK & Aksi Sistem */}
      <section className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--nawak-text)]">Update APK Android</h2>
              <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)] tabular-nums">
                {apkCheck.status === 'update-available' && apkCheck.release
                  ? `Rilis baru v${apkCheck.release.version} siap · Terpasang v${NAWAK_APP_VERSION}`
                  : `NawakAi v${NAWAK_APP_VERSION} · GitHub Releases`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checkingApk}
              onClick={() => void handleCheckApk(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingApk ? 'animate-spin' : ''}`} />
              <span>{checkingApk ? 'Mengecek...' : 'Cek Update APK'}</span>
            </button>
            {apkCheck.release && (
              <button
                type="button"
                onClick={() => setApkModalOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-3.5 text-xs font-bold text-[var(--nawak-on-primary)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh APK</span>
              </button>
            )}
          </div>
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

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenDockCustomizer}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
            <span>Kustomisasi Dock Bawah</span>
          </button>
          <button
            type="button"
            onClick={onShowOnboarding}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
            <span>Tampilkan Onboarding</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenDestination('profile')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
          >
            <User className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
            <span>Profil &amp; Akun</span>
          </button>
          <button
            type="button"
            onClick={onHandoffShare}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Handoff Sesi</span>
          </button>
          <PWAInstallButton />
        </div>
      </section>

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
