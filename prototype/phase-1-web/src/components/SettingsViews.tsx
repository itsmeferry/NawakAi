import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bluetooth,
  Check,
  CheckCircle2,
  ChevronRight,
  Columns2,
  Cpu,
  Database,
  Download,
  ExternalLink,
  Globe,
  HelpCircle,
  Info,
  Keyboard,
  Link2,
  MessageSquare,
  Mic,
  Palette,
  Pipette,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { APP_COLOR_THEMES, APP_ICON_STYLES } from '../data/demoData';
import { APP_CURRENT_VERSION, APP_VERSION_CODE } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import { MATERIAL_YOU_WALLPAPER_SEEDS, buildMaterialYouTheme } from '../theme/tokens';
import type { LanguageCode, SettingsSection, ThemeMode } from '../types/nawakai';
import { isNativeApp, openExternalUrl, triggerHapticLight } from '../utils/nativeBridge';
import { NawakAppIcon } from './MascotAvatar';
import { PWAInstallButton } from './PWAInstallBanner';

interface M3SwitchProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  reducedMotion?: boolean;
}

const M3Switch: React.FC<M3SwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  reducedMotion = false,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => {
      void triggerHapticLight(reducedMotion);
      onChange();
    }}
    style={{
      backgroundColor: checked ? 'var(--md-primary)' : 'var(--md-surface-container-highest)',
      borderColor: checked ? 'var(--md-primary)' : 'var(--md-outline)',
    }}
    className="relative w-[52px] h-[32px] rounded-full border inline-flex items-center shrink-0 m3-transition touch-manipulation"
  >
    <span
      style={{
        backgroundColor: checked ? 'var(--md-on-primary)' : 'var(--md-outline)',
        color: 'var(--md-primary)',
        transform: checked
          ? 'translate3d(23px, 0, 0) scale(1)'
          : 'translate3d(3px, 0, 0) scale(0.667)',
        transition: reducedMotion
          ? 'none'
          : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), background-color 180ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="w-6 h-6 rounded-full inline-flex items-center justify-center shadow-xs will-change-transform"
    >
      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
    </span>
  </button>
);

export const SettingsView: React.FC = () => {
  const {
    activeLanguage,
    reducedMotion,
    onboarding,
    updateOnboarding,
    setThemeMode,
    setLanguage,
    setAppColorTheme,
    setSurfaceStyle,
    setAppIconStyle,
    activeColorTheme,
    activeTokens,
    activeIconStyle,
    settings,
    updateSettings,
    exportDemoData,
    clearAllDemoData,
    replayOnboarding,
    showToast,
    settingsSection: activeSection,
    setSettingsSection: setActiveSection,
    settingsDetailOpen: mobileDetailOpen,
    setSettingsDetailOpen: setMobileDetailOpen,
    updateInfo,
    isCheckingUpdate,
    isDownloadingUpdate,
    otaProgress,
    updateStatusLabel,
    checkForAppUpdates,
    installAppUpdate,
    omniRouteState,
    mcpTools,
    refreshOmniRouteBackgroundSync,
    executeMcpTool,
    nativeDynamicSeedHex,
    audioDevices,
    conversations,
    projects,
    tasks,
    submitFeedback,
  } = useApp();

  const [confirmClearModal, setConfirmClearModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const isEn = activeLanguage === 'en';

  const userInitials = useMemo(() => {
    const trimmed = onboarding.nickname.trim();
    if (!trimmed) return 'N';
    const parts = trimmed.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }, [onboarding.nickname]);

  useEffect(() => {
    if (!confirmClearModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmClearModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearModal]);

  const groupedIcons = useMemo(() => {
    const featured = APP_ICON_STYLES.filter(
      (i) => i.group === 'master' || i.group === 'gradient' || i.group === 'unique'
    );
    const groups: { title: string; items: typeof APP_ICON_STYLES }[] = [
      { title: 'Utama & Gradien Signature', items: featured },
      { title: 'Sky Collection', items: APP_ICON_STYLES.filter((i) => i.group === 'sky') },
      { title: 'Slate Collection', items: APP_ICON_STYLES.filter((i) => i.group === 'slate') },
      { title: 'Twilight Collection', items: APP_ICON_STYLES.filter((i) => i.group === 'twilight') },
      { title: 'Elan Collection', items: APP_ICON_STYLES.filter((i) => i.group === 'elan') },
    ];
    return groups.filter((g) => g.items.length > 0);
  }, []);

  const categories: { id: SettingsSection; label: string; subtitle: string; icon: React.ReactNode }[] = [
    {
      id: 'account',
      label: isEn ? 'Account & Profile' : 'Akun & Profil',
      subtitle: onboarding.nickname || 'Pengguna Lokal',
      icon: (
        <span
          style={{
            backgroundColor: 'var(--md-primary)',
            color: 'var(--md-on-primary)',
          }}
          className="w-6 h-6 rounded-full text-[11px] font-bold inline-flex items-center justify-center"
        >
          {userInitials}
        </span>
      ),
    },
    {
      id: 'personalization',
      label: isEn ? 'Personalization' : 'Personalisasi & Tema',
      subtitle: `${onboarding.themeMode} · ${activeColorTheme.name} · ${activeIconStyle.name}`,
      icon: <Palette className="w-4 h-4" />,
    },
    {
      id: 'language',
      label: isEn ? 'App Language' : 'Bahasa Aplikasi',
      subtitle:
        onboarding.language === 'auto'
          ? 'Otomatis'
          : onboarding.language === 'id'
            ? 'Bahasa Indonesia'
            : 'English',
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'voice',
      label: isEn ? 'Voice Preferences' : 'Suara',
      subtitle: `${settings.preferredVoice} (${settings.speechRate.toFixed(1)}x)`,
      icon: <Mic className="w-4 h-4" />,
    },
    {
      id: 'notifications',
      label: isEn ? 'Notifications' : 'Notifikasi',
      subtitle: settings.notificationsEnabled
        ? isEn
          ? 'Active (Real-time & OTA)'
          : 'Aktif (Notifikasi & APK OTA)'
        : isEn
          ? 'Disabled'
          : 'Nonaktif',
      icon: <Bell className="w-4 h-4" />,
    },
    {
      id: 'data',
      label: isEn ? 'Workspace & Data' : 'Riwayat & Data',
      subtitle: isEn ? 'Export, walkthrough & local reset' : 'Ekspor, panduan & reset data lokal',
      icon: <Database className="w-4 h-4" />,
    },
    {
      id: 'privacy',
      label: isEn ? 'Security & Privacy' : 'Keamanan & Privasi',
      subtitle: isEn ? 'Microphone, files & local history' : 'Mikrofon, berkas & riwayat lokal',
      icon: <Shield className="w-4 h-4" />,
    },
    {
      id: 'connected',
      label: 'OmniRoute & Android 17',
      subtitle: `${omniRouteState.agentId} · ${mcpTools.length} MCP Tools`,
      icon: <Link2 className="w-4 h-4" />,
    },
    {
      id: 'about',
      label: isEn ? 'Help, Feedback & About' : 'Bantuan, Masukan & Tentang',
      subtitle: `v${APP_CURRENT_VERSION} · Android 17 (SDK 37)`,
      icon: <HelpCircle className="w-4 h-4" />,
    },
  ];

  const handleSelectCategory = (id: SettingsSection) => {
    void triggerHapticLight(reducedMotion);
    setActiveSection(id);
    setMobileDetailOpen(true);
  };

  const handleCheckUpdates = () => {
    void checkForAppUpdates(true);
  };

  const handleDownloadExport = () => {
    const json = exportDemoData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nawakai-phase1-demo-data.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(isEn ? 'Local demo data exported.' : 'Data demo lokal berhasil diekspor.');
  };

  const isCustomSeed = !MATERIAL_YOU_WALLPAPER_SEEDS.some(
    (s) => s.hex.toUpperCase() === settings.dynamicSeedHex.toUpperCase()
  );

  const renderVersionUpdaterCard = () => (
    <div
      style={{
        backgroundColor: 'var(--md-surface-container-low)',
        borderColor: 'var(--md-outline-variant)',
        color: 'var(--md-on-surface)',
      }}
      className="rounded-[28px] border p-4 space-y-3 nawak-card-surface"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={46} />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm sm:text-base truncate">
              NawakAi
            </div>
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs truncate"
            >
              Versi {APP_CURRENT_VERSION} · Android 17 Material You
            </div>
          </div>
        </div>
        {updateInfo && (
          <span
            style={{
              color: updateInfo.isNewer ? 'var(--md-primary)' : 'var(--md-success)',
            }}
            className="text-xs font-semibold inline-flex items-center gap-1 shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {updateInfo.isNewer ? `v${updateInfo.latestVersion}` : 'Terbaru'}
          </span>
        )}
      </div>

      {updateInfo?.isNewer && (
        <div
          style={{
            backgroundColor: 'var(--md-primary-container)',
            color: 'var(--md-on-primary-container)',
          }}
          className="rounded-2xl p-3 flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate">
              Pembaruan v{updateInfo.latestVersion} tersedia
            </div>
            <div className="text-[11px] opacity-80 truncate">
              {isDownloadingUpdate && otaProgress
                ? otaProgress.message || `Mengunduh (${otaProgress.progress}%)...`
                : updateInfo.apkSizeBytes > 0
                  ? `Release APK (${Math.max(1, Math.round(updateInfo.apkSizeBytes / 1048576))} MB) · GitHub Releases`
                  : 'GitHub Releases APK'}
            </div>
            {isDownloadingUpdate && otaProgress && (
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/15 overflow-hidden">
                <div
                  style={{
                    width: `${Math.max(4, otaProgress.progress)}%`,
                    backgroundColor: 'var(--md-primary)',
                  }}
                  className="h-full rounded-full transition-all duration-200"
                />
              </div>
            )}
          </div>
          {isNativeApp() ? (
            <button
              type="button"
              disabled={isDownloadingUpdate}
              onClick={() => void installAppUpdate()}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 m3-pressable disabled:opacity-60"
            >
              <Download className={`w-3.5 h-3.5 ${isDownloadingUpdate ? 'animate-bounce' : ''}`} />
              {isDownloadingUpdate ? `${otaProgress?.progress ?? 0}%` : 'Unduh & Pasang'}
            </button>
          ) : (
            <a
              href={updateInfo.apkDownloadUrl || updateInfo.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (isNativeApp()) {
                  e.preventDefault();
                  void openExternalUrl(updateInfo.apkDownloadUrl || updateInfo.releaseUrl);
                }
              }}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 m3-pressable"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh APK
            </a>
          )}
        </div>
      )}

      <PWAInstallButton variant="card" />

      <div
        style={{
          color: 'var(--md-on-surface-variant)',
          borderColor: 'var(--md-divider)',
        }}
        className="text-xs flex items-center justify-between gap-2 pt-3 border-t"
      >
        <span className="truncate">{updateStatusLabel}</span>
        <button
          type="button"
          onClick={handleCheckUpdates}
          disabled={isCheckingUpdate}
          style={{
            backgroundColor: 'var(--md-primary)',
            color: 'var(--md-on-primary)',
          }}
          className="min-h-[38px] px-4 rounded-full text-xs font-medium inline-flex items-center gap-1.5 shrink-0 m3-transition m3-pressable hover:opacity-95 disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`}
          />
          <span>{isCheckingUpdate ? 'Memeriksa...' : 'Periksa update'}</span>
        </button>
      </div>
    </div>
  );

  const themeModeDisplayLabel =
    onboarding.themeMode === 'system'
      ? 'System'
      : onboarding.themeMode === 'light'
        ? 'Light'
        : 'Dark';

  const renderDetailContent = () => {
    if (activeSection === 'personalization') {
      return (
        <div className="space-y-4">
          {/* Card 1: Appearance & Material You (Styled to match reference layout for NawakAi) */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-4 sm:p-6 space-y-5 nawak-card-surface"
          >
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Palette style={{ color: 'var(--md-primary)' }} className="w-5 h-5 shrink-0" />
                <h2 className="font-display font-bold text-base sm:text-lg truncate">
                  Appearance &amp; Material You
                </h2>
              </div>
              <span
                style={{ color: 'var(--md-primary)' }}
                className="text-xs sm:text-sm font-semibold shrink-0"
              >
                {themeModeDisplayLabel}
              </span>
            </div>

            {/* 3-Column Phone Wireframe Mode Selector */}
            <div
              style={{ backgroundColor: 'var(--md-surface-container)' }}
              className="p-3 rounded-[22px] grid grid-cols-3 gap-2.5 sm:gap-3"
            >
              {(
                [
                  { id: 'system', label: 'System' },
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark' },
                ] as { id: ThemeMode; label: string }[]
              ).map((item) => {
                const selected = onboarding.themeMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThemeMode(item.id)}
                    className="flex flex-col items-center gap-2 focus:outline-none group m3-pressable touch-manipulation"
                  >
                    <div
                      style={
                        selected
                          ? { borderColor: 'var(--md-primary)' }
                          : { borderColor: 'var(--md-outline-variant)' }
                      }
                      className={`relative w-full aspect-[1/1.06] rounded-[18px] overflow-hidden border-2 m3-transition ${
                        selected ? 'shadow-md scale-[1.02]' : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      {item.id === 'system' && (
                        <div className="w-full h-full flex">
                          <div
                            style={{ backgroundColor: '#F5F7FA' }}
                            className="w-1/2 h-full p-2 flex flex-col justify-between"
                          >
                            <div
                              style={{ backgroundColor: '#1E2430' }}
                              className="ml-auto w-3 h-1 rounded-l-full opacity-75"
                            />
                            <div className="space-y-1.5">
                              <div
                                style={{ backgroundColor: '#E1E6EF' }}
                                className="w-full h-6 rounded-md"
                              />
                              <div
                                style={{ backgroundColor: activeColorTheme.light.primary }}
                                className="w-3/4 h-2 rounded-full opacity-80"
                              />
                            </div>
                          </div>
                          <div
                            style={{ backgroundColor: '#141922' }}
                            className="w-1/2 h-full p-2 flex flex-col justify-between"
                          >
                            <div
                              style={{ backgroundColor: '#4B5565' }}
                              className="mr-auto w-3 h-1 rounded-r-full opacity-75"
                            />
                            <div className="space-y-1.5">
                              <div
                                style={{ backgroundColor: '#232B38' }}
                                className="w-full h-6 rounded-md"
                              />
                              <div
                                style={{ backgroundColor: activeColorTheme.dark.primary }}
                                className="w-3/4 h-2 rounded-full opacity-80"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {item.id === 'light' && (
                        <div
                          style={{ backgroundColor: '#F7F9FC' }}
                          className="w-full h-full p-2.5 flex flex-col justify-between"
                        >
                          <div
                            style={{ backgroundColor: '#1E2430' }}
                            className="mx-auto w-7 h-1.5 rounded-full opacity-85"
                          />
                          <div
                            style={{ backgroundColor: '#E7ECF4' }}
                            className="w-full h-[64%] rounded-xl p-1.5 flex flex-col justify-end"
                          >
                            <div
                              style={{ backgroundColor: activeColorTheme.light.primaryContainer }}
                              className="w-full h-3 rounded-md"
                            />
                          </div>
                        </div>
                      )}

                      {item.id === 'dark' && (
                        <div
                          style={{ backgroundColor: '#141920' }}
                          className="w-full h-full p-2.5 flex flex-col justify-between"
                        >
                          <div
                            style={{ backgroundColor: '#3C4654' }}
                            className="mx-auto w-7 h-1.5 rounded-full opacity-90"
                          />
                          <div
                            style={{ backgroundColor: '#1F2631' }}
                            className="w-full h-[64%] rounded-xl p-1.5 flex flex-col justify-end"
                          >
                            <div
                              style={{ backgroundColor: activeColorTheme.dark.primaryContainer }}
                              className="w-full h-3 rounded-md"
                            />
                          </div>
                        </div>
                      )}

                      {selected && (
                        <motion.span
                          initial={reducedMotion ? false : { scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="absolute bottom-2 left-2 w-5 h-5 rounded-full inline-flex items-center justify-center shadow"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </motion.span>
                      )}
                    </div>
                    <span
                      style={{
                        color: selected ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                      }}
                      className={`text-xs sm:text-sm ${selected ? 'font-semibold' : 'font-medium'}`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Material You Dynamic Color Row with App Icon Squircle + M3 Expressive Switch */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 overflow-hidden shadow-xs"
                >
                  <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={42} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-[15px] font-semibold leading-snug">
                    Material You Dynamic Color
                  </div>
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs leading-relaxed mt-0.5"
                  >
                    {isEn
                      ? 'Syncs wallpaper & NawakAi UI accents automatically'
                      : 'Menyelaraskan warna wallpaper & tema NawakAi secara otomatis'}
                  </div>
                </div>
              </div>
              <M3Switch
                checked={settings.dynamicColorPreview}
                onChange={() =>
                  updateSettings({ dynamicColorPreview: !settings.dynamicColorPreview })
                }
                ariaLabel="Toggle Material You Dynamic Color"
                reducedMotion={reducedMotion}
              />
            </div>

            {/* NawakAi Seed Palette 2-Column Grid (Matches Reference Screenshot) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold">
                  NawakAi Seed Palette (Overrides Dynamic Wallpaper)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {MATERIAL_YOU_WALLPAPER_SEEDS.map((seed) => {
                  const activeSeed =
                    settings.dynamicColorPreview &&
                    settings.dynamicSeedHex.toUpperCase() === seed.hex.toUpperCase();
                  return (
                    <motion.button
                      key={seed.hex}
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        updateSettings({
                          dynamicColorPreview: true,
                          dynamicSeedHex: seed.hex,
                        });
                      }}
                      style={{
                        backgroundColor: activeSeed
                          ? 'var(--md-surface-container-highest)'
                          : 'var(--md-surface-container)',
                        borderColor: activeSeed
                          ? 'var(--md-primary)'
                          : 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[60px] px-3 py-2.5 rounded-2xl border flex items-center gap-2.5 text-left m3-transition hover:bg-[var(--md-selected)] touch-manipulation"
                    >
                      <span
                        style={{ backgroundColor: seed.hex }}
                        className="w-9 h-9 rounded-xl shrink-0 inline-flex items-center justify-center shadow-xs overflow-hidden"
                      >
                        {activeSeed && (
                          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={26} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">{seed.label}</div>
                        <div
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-[11px] font-mono truncate mt-0.5"
                        >
                          {seed.hex}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}

                {/* Custom Seed Picker Card completing balanced 2-column grid */}
                <label
                  style={{
                    backgroundColor:
                      settings.dynamicColorPreview && isCustomSeed
                        ? 'var(--md-surface-container-highest)'
                        : 'var(--md-surface-container)',
                    borderColor:
                      settings.dynamicColorPreview && isCustomSeed
                        ? 'var(--md-primary)'
                        : 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[60px] px-3 py-2.5 rounded-2xl border flex items-center gap-2.5 text-left m3-transition hover:bg-[var(--md-selected)] cursor-pointer touch-manipulation"
                >
                  <span
                    style={{ backgroundColor: settings.dynamicSeedHex }}
                    className="relative w-9 h-9 rounded-xl shrink-0 inline-flex items-center justify-center shadow-xs overflow-hidden"
                  >
                    {settings.dynamicColorPreview && isCustomSeed ? (
                      <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={26} />
                    ) : (
                      <Pipette className="w-4 h-4 text-white drop-shadow" />
                    )}
                    <input
                      type="color"
                      aria-label="Pilih warna seed kustom Material You"
                      value={settings.dynamicSeedHex}
                      onChange={(e) =>
                        updateSettings({
                          dynamicColorPreview: true,
                          dynamicSeedHex: e.target.value.toUpperCase(),
                        })
                      }
                      className="sr-only"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">
                      {isEn ? 'Custom Seed' : 'Kustom Seed'}
                    </div>
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-[11px] font-mono truncate mt-0.5"
                    >
                      {settings.dynamicSeedHex.toUpperCase()}
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </section>

          {/* Card 2: Official NawakAi Palettes, Surface Finish & Live Component Preview */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-4 sm:p-6 space-y-5 nawak-card-surface"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3
                  style={{ color: 'var(--md-primary)' }}
                  className="font-display font-semibold text-xs sm:text-sm"
                >
                  {isEn ? 'NawakAi Signature Palettes' : 'Palet Tema Resmi NawakAi'}
                </h3>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Switch between fixed signature themes or Material You dynamic color.'
                    : 'Pilih tema Signature tetap atau kembali ke Material You dinamis.'}
                </p>
              </div>
              <span
                style={{ color: 'var(--md-primary)' }}
                className="text-xs font-semibold shrink-0"
              >
                {activeColorTheme.name}
              </span>
            </div>

            <div
              style={{ backgroundColor: 'var(--md-surface-container)' }}
              className="p-3 rounded-2xl grid grid-cols-3 sm:grid-cols-5 gap-2.5"
            >
              {APP_COLOR_THEMES.map((ct) => {
                const resolvedOption =
                  ct.id === 'material_you'
                    ? buildMaterialYouTheme(settings.dynamicSeedHex)
                    : ct;
                const selected = activeColorTheme.id === ct.id;
                return (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setAppColorTheme(ct.id)}
                    className="flex flex-col items-center gap-2 focus:outline-none m3-pressable touch-manipulation"
                  >
                    <span
                      className={`p-1 rounded-2xl m3-transition ${
                        selected ? 'scale-105' : 'hover:scale-105 opacity-85'
                      }`}
                      style={
                        selected
                          ? {
                              boxShadow: '0 0 0 2px var(--md-primary)',
                              backgroundColor: 'var(--md-surface-container-lowest)',
                            }
                          : undefined
                      }
                    >
                      <span
                        className="block w-10 h-10 rounded-full shadow-inner"
                        style={{ background: resolvedOption.swatchGradient }}
                      />
                    </span>
                    <span
                      style={{
                        color: selected ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                      }}
                      className={`text-[11px] text-center truncate w-full ${
                        selected ? 'font-semibold' : ''
                      }`}
                    >
                      {resolvedOption.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Real-Component Live Theme Preview */}
            <div
              style={{
                backgroundColor: activeTokens.background,
                borderColor: activeTokens.outlineVariant,
                color: activeTokens.onBackground,
              }}
              className="rounded-2xl border p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  style={{
                    backgroundColor: activeTokens.navigationSelected,
                    color: activeTokens.onPrimaryContainer,
                  }}
                  className="px-3 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isEn ? 'Active Theme Preview' : 'Pratinjau Komponen Aktif'}
                </span>
                <span
                  style={{ color: activeTokens.onSurfaceVariant }}
                  className="text-[11px] font-mono"
                >
                  {activeColorTheme.name}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-end">
                  <span
                    style={{
                      backgroundColor: activeTokens.chatUserBubble,
                      color: activeTokens.onChatUserBubble,
                    }}
                    className="px-3.5 py-2 rounded-2xl rounded-br-sm text-xs font-medium"
                  >
                    Ringkas rencana sprint hari ini
                  </span>
                </div>
                <div
                  style={{
                    backgroundColor: activeTokens.chatAssistantSurface,
                    borderColor: activeTokens.outlineVariant,
                    color: activeTokens.onSurface,
                  }}
                  className="p-3 rounded-2xl border text-xs flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <MessageSquare
                      style={{ color: activeTokens.primary }}
                      className="w-3.5 h-3.5 shrink-0"
                    />
                    <span className="truncate">Siap! 3 prioritas utama telah dirangkum.</span>
                  </span>
                  <span
                    style={{
                      backgroundColor: activeTokens.primary,
                      color: activeTokens.onPrimary,
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0"
                  >
                    Aksi
                  </span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: activeTokens.composerSurface,
                  borderColor: activeTokens.outlineVariant,
                  color: activeTokens.onSurfaceVariant,
                }}
                className="px-3 py-2 rounded-full border flex items-center justify-between text-xs"
              >
                <span>Composer · {onboarding.surfaceStyle === 'glass' ? 'Kaca' : 'Solid'}</span>
                <span
                  style={{
                    backgroundColor: activeTokens.primary,
                    color: activeTokens.onPrimary,
                  }}
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center"
                >
                  <Send className="w-3 h-3" />
                </span>
              </div>
            </div>

            {/* Surface Style Toggle */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs sm:text-sm font-medium">
                {isEn ? 'Card Surface Finish' : 'Gaya permukaan kartu'}
              </span>
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="inline-flex p-1 rounded-full border"
              >
                {(['glass', 'solid'] as const).map((styleVal) => {
                  const active = onboarding.surfaceStyle === styleVal;
                  return (
                    <button
                      key={styleVal}
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        setSurfaceStyle(styleVal);
                      }}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--md-primary)',
                              color: 'var(--md-on-primary)',
                            }
                          : { color: 'var(--md-on-surface-variant)' }
                      }
                      className="min-h-[34px] px-4 rounded-full text-xs font-medium m3-transition"
                    >
                      {styleVal === 'glass' ? 'Kaca' : 'Solid'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Haptic Feedback Toggle */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="flex items-center justify-between gap-3 pt-3 border-t"
            >
              <div>
                <div className="text-sm font-medium">
                  {isEn ? 'Haptic Touch Feedback' : 'Getar Sentuhan (Haptic Feedback)'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Provide gentle vibration when tapping menus, tabs, and buttons.'
                    : 'Berikan getaran halus saat mengetuk menu, tab, dan tombol.'}
                </div>
              </div>
              <M3Switch
                checked={settings.hapticFeedbackEnabled}
                onChange={() =>
                  updateSettings({ hapticFeedbackEnabled: !settings.hapticFeedbackEnabled })
                }
                ariaLabel="Toggle Haptic Feedback"
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Reduced Motion Accessibility Toggle */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="flex items-center justify-between gap-3 pt-3 border-t"
            >
              <div>
                <div className="text-sm font-medium">
                  {isEn ? 'Reduce Motion' : 'Kurangi Gerakan (Reduced Motion)'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Disables spring transitions and ambient orb animations.'
                    : 'Menonaktifkan animasi transisi pegas dan detak orb.'}
                </div>
              </div>
              <M3Switch
                checked={settings.reducedMotionOverride}
                onChange={() =>
                  updateSettings({ reducedMotionOverride: !settings.reducedMotionOverride })
                }
                ariaLabel="Toggle Reduced Motion"
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Companion Split-Screen Toggle */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="flex items-center justify-between gap-3 pt-3 border-t"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Columns2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-sm font-medium">
                    {isEn ? 'Companion Split Mode' : 'Tampilan Split Companion (Desktop/Tablet)'}
                  </div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {isEn
                      ? 'Shows Ngobrol and Studio side-by-side on wide screens (Ctrl+Shift+S).'
                      : 'Tampilkan Ngobrol & Studio berdampingan di layar lebar (Ctrl+Shift+S).'}
                  </div>
                </div>
              </div>
              <M3Switch
                checked={settings.companionSplitEnabled}
                onChange={() =>
                  updateSettings({ companionSplitEnabled: !settings.companionSplitEnabled })
                }
                ariaLabel="Toggle Companion Split Mode"
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Physical Keyboard Enter-to-Send Toggle */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="flex items-center justify-between gap-3 pt-3 border-t"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Keyboard style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-sm font-medium">
                    {isEn ? 'Enter Key Sends Message' : 'Kirim Pesan dengan Tombol Enter'}
                  </div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {isEn
                      ? 'Use Shift+Enter for new line on physical keyboards.'
                      : 'Aktifkan untuk langsung kirim saat tekan Enter (Shift+Enter untuk baris baru).'}
                  </div>
                </div>
              </div>
              <M3Switch
                checked={settings.enterToSend}
                onChange={() => updateSettings({ enterToSend: !settings.enterToSend })}
                ariaLabel="Toggle Enter to Send"
                reducedMotion={reducedMotion}
              />
            </div>
          </section>

          {/* Card 3: 34 Official App Icons */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-4 sm:p-6 space-y-5 nawak-card-surface"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg">
                  App Icon ({APP_ICON_STYLES.length} {isEn ? 'Styles' : 'Gaya'})
                </h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Choose official NawakAi launcher icon (600DPI Drive Collection).'
                    : 'Pilih ikon peluncur resmi NawakAi (600DPI Drive Collection).'}
                </p>
              </div>
              <span
                style={{ color: 'var(--md-primary)' }}
                className="text-xs font-semibold shrink-0"
              >
                {activeIconStyle.name}
              </span>
            </div>

            <div className="space-y-5">
              {groupedIcons.map((grp) => (
                <div key={grp.title} className="space-y-2.5">
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs font-semibold uppercase tracking-wider"
                  >
                    {grp.title}
                  </div>
                  <div className="grid grid-cols-4 gap-x-3 gap-y-4">
                    {grp.items.map((iconOpt) => {
                      const selected = onboarding.appIconStyle === iconOpt.id;
                      return (
                        <button
                          key={iconOpt.id}
                          type="button"
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            setAppIconStyle(iconOpt.id);
                            showToast(`App icon diubah ke ${iconOpt.name}.`);
                          }}
                          className="flex flex-col items-center gap-1.5 group focus:outline-none m3-pressable touch-manipulation"
                        >
                          <div
                            className={`m3-transition ${
                              selected ? 'scale-105' : 'group-hover:scale-105'
                            }`}
                          >
                            <NawakAppIcon iconStyleId={iconOpt.id} size={56} />
                          </div>
                          <span
                            style={{
                              color: selected
                                ? 'var(--md-on-surface)'
                                : 'var(--md-on-surface-variant)',
                            }}
                            className={`text-[11px] truncate max-w-full ${
                              selected ? 'font-semibold' : ''
                            }`}
                          >
                            {iconOpt.name}
                          </span>
                          <div className="h-4 flex items-center justify-center">
                            {selected && (
                              <span
                                style={{
                                  backgroundColor: 'var(--md-primary)',
                                  color: 'var(--md-on-primary)',
                                }}
                                className="w-4 h-4 rounded-full inline-flex items-center justify-center"
                              >
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      );
    }

    if (activeSection === 'account') {
      return (
        <div className="space-y-4">
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-5 sm:p-6 space-y-5 nawak-card-surface"
          >
            <h2
              style={{ color: 'var(--md-primary)' }}
              className="font-display font-semibold text-sm"
            >
              Akun &amp; Profil Lokal
            </h2>
            <div className="flex items-center gap-4">
              <div
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--md-on-surface) 8%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--md-on-surface) 14%, transparent)',
                }}
                className="w-14 h-14 rounded-full border inline-flex items-center justify-center shrink-0"
              >
                <span
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="w-10 h-10 rounded-full text-sm font-bold inline-flex items-center justify-center"
                >
                  {userInitials}
                </span>
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-base truncate">
                  {onboarding.nickname || 'Pengguna Lokal'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                  Palet {activeColorTheme.name} · Ikon {activeIconStyle.name} · Profil Lokal
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="settings-nickname" className="text-sm font-medium block">
                Nama panggilan tampilan
              </label>
              <input
                id="settings-nickname"
                type="text"
                value={onboarding.nickname}
                onChange={(e) => updateOnboarding({ nickname: e.target.value.slice(0, 28) })}
                placeholder="Masukkan nama panggilan..."
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full min-h-[44px] px-4 rounded-2xl border text-sm focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                replayOnboarding();
              }}
              style={{
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[44px] px-4 rounded-2xl border text-sm font-medium inline-flex items-center gap-2 hover:bg-[var(--md-selected)] m3-transition m3-pressable"
            >
              <RotateCcw style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
              Ulangi Onboarding
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {[
              { label: 'Percakapan', value: conversations.filter((c) => !c.archived).length },
              { label: 'Project Studio', value: projects.length },
              { label: 'Tugas Terpadu', value: tasks.length },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="p-3.5 sm:p-4 rounded-[22px] border nawak-card-surface min-w-0"
              >
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-[11px] sm:text-xs truncate"
                >
                  {stat.label}
                </div>
                <div className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-1">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeSection === 'language') {
      return (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-4 nawak-card-surface"
        >
          <h2
            style={{ color: 'var(--md-primary)' }}
            className="font-display font-semibold text-sm"
          >
            App Language
          </h2>
          {(['auto', 'id', 'en'] as LanguageCode[]).map((code) => {
            const active = onboarding.language === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setLanguage(code);
                }}
                style={{
                  backgroundColor: active
                    ? 'var(--md-primary-container)'
                    : 'var(--md-surface-container)',
                  borderColor: active ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                  color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                }}
                className="w-full min-h-[52px] px-4 rounded-2xl border text-left flex items-center justify-between text-sm font-medium m3-transition m3-pressable"
              >
                <span>
                  {code === 'auto'
                    ? 'Otomatis (Ikuti perangkat)'
                    : code === 'id'
                      ? 'Bahasa Indonesia'
                      : 'English'}
                </span>
                {active && (
                  <span style={{ color: 'var(--md-primary)' }} className="font-semibold">
                    Aktif
                  </span>
                )}
              </button>
            );
          })}
        </div>
      );
    }

    if (activeSection === 'voice') {
      return (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-5 nawak-card-surface"
        >
          <div>
            <h2
              style={{ color: 'var(--md-primary)' }}
              className="font-display font-semibold text-sm"
            >
              Voice Preferences
            </h2>
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
              Pengaturan ini untuk NawakVoice Phase 1. Always-on listening dinonaktifkan secara
              default demi privasi.
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium block">Karakter Suara (Demo)</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['Nawak Warm', 'Nawak Clear', 'Nawak Calm'] as const).map((v) => {
                const active = settings.preferredVoice === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      updateSettings({ preferredVoice: v });
                    }}
                    style={{
                      backgroundColor: active
                        ? 'var(--md-primary-container)'
                        : 'var(--md-surface-container)',
                      borderColor: active ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                      color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                    }}
                    className="min-h-[44px] px-3 rounded-2xl border text-sm font-medium m3-transition m3-pressable"
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Kecepatan bicara (Demo)</span>
              <span className="font-mono tabular-nums">{settings.speechRate.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.8}
              max={1.4}
              step={0.1}
              value={settings.speechRate}
              onChange={(e) => updateSettings({ speechRate: parseFloat(e.target.value) })}
              style={{ accentColor: 'var(--md-primary)' }}
              className="w-full"
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-3 border-t"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Bluetooth style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
              <div>
                <div className="text-sm font-medium">Auto-Route Headset Bluetooth (SCO / BLE)</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                  {audioDevices.length} output audio terdeteksi di perangkat.
                </div>
              </div>
            </div>
            <M3Switch
              checked={settings.bluetoothAutoRoute}
              onChange={() =>
                updateSettings({ bluetoothAutoRoute: !settings.bluetoothAutoRoute })
              }
              ariaLabel="Toggle Bluetooth Auto-Route"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-3 border-t"
          >
            <div>
              <div className="text-sm font-medium">Fokus Audio Asisten (MODE_IN_COMMUNICATION)</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Mengoptimalkan routing suara &amp; mikrofon selama sesi NawakVoice.
              </div>
            </div>
            <M3Switch
              checked={settings.assistantAudioFocus}
              onChange={() =>
                updateSettings({ assistantAudioFocus: !settings.assistantAudioFocus })
              }
              ariaLabel="Toggle Assistant Audio Focus"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{
              backgroundColor: 'var(--md-surface-container)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="p-4 rounded-2xl border flex items-center justify-between gap-4 opacity-85"
          >
            <div>
              <div className="text-sm font-medium">Always-on Wake Word</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Dinonaktifkan permanen di Phase 1 untuk privasi &amp; efisiensi baterai.
              </div>
            </div>
            <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
              Disabled
            </span>
          </div>
        </div>
      );
    }

    if (activeSection === 'notifications') {
      return (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-5 nawak-card-surface"
        >
          <h2
            style={{ color: 'var(--md-primary)' }}
            className="font-display font-semibold text-sm"
          >
            Alerts &amp; Real-Time Updates
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">Notifications Opt-In</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Menampilkan peringatan status tugas &amp; pembaruan APK terbaru.
              </div>
            </div>
            <M3Switch
              checked={settings.notificationsEnabled}
              onChange={() => {
                const next = !settings.notificationsEnabled;
                updateSettings({ notificationsEnabled: next });
                if (
                  next &&
                  typeof Notification !== 'undefined' &&
                  Notification.permission === 'default'
                ) {
                  void Notification.requestPermission();
                }
              }}
              ariaLabel="Notifications Opt-In"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-4 border-t"
          >
            <div>
              <div className="text-sm font-semibold">Real-Time APK Auto Check</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Memeriksa GitHub Releases secara otomatis untuk rilis APK terbaru.
              </div>
            </div>
            <M3Switch
              checked={settings.autoCheckUpdates}
              onChange={() => updateSettings({ autoCheckUpdates: !settings.autoCheckUpdates })}
              ariaLabel="Real-Time APK Auto Check"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-4 border-t"
          >
            <div>
              <div className="text-sm font-semibold">Task Approval Alerts</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Tandai tugas berisiko tinggi yang memerlukan konfirmasi manual Anda.
              </div>
            </div>
            <M3Switch
              checked={settings.taskAlertsEnabled}
              onChange={() => updateSettings({ taskAlertsEnabled: !settings.taskAlertsEnabled })}
              ariaLabel="Task Approval Alerts"
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      );
    }

    if (activeSection === 'data') {
      return (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-5 nawak-card-surface"
        >
          <h2
            style={{ color: 'var(--md-primary)' }}
            className="font-display font-semibold text-sm"
          >
            Workspace &amp; Data
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">Simpan Riwayat Percakapan Lokal</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Menyimpan obrolan, file Studio, dan preferensi di perangkat ini saja.
              </div>
            </div>
            <M3Switch
              checked={settings.saveLocalHistory}
              onChange={() => updateSettings({ saveLocalHistory: !settings.saveLocalHistory })}
              ariaLabel="Simpan Riwayat Percakapan Lokal"
              reducedMotion={reducedMotion}
            />
          </div>

          <button
            type="button"
            onClick={replayOnboarding}
            style={{ borderColor: 'var(--md-divider)' }}
            className="w-full pt-4 border-t flex items-center justify-between gap-3 text-left group m3-pressable"
          >
            <div className="flex items-center gap-3 min-w-0">
              <RotateCcw style={{ color: 'var(--md-success)' }} className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Replay Onboarding Walkthrough</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Tinjau ulang 6 langkah pengenalan fitur &amp; privasi NawakAi
                </div>
              </div>
            </div>
            <ChevronRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 m3-transition"
            />
          </button>

          <button
            type="button"
            onClick={handleDownloadExport}
            style={{ borderColor: 'var(--md-divider)' }}
            className="w-full pt-4 border-t flex items-center justify-between gap-3 text-left group m3-pressable"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Download style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Export Local Workspace (JSON)</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Unduh salinan lokal percakapan, project, dan konfigurasi tema
                </div>
              </div>
            </div>
            <ChevronRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 m3-transition"
            />
          </button>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="pt-4 border-t flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Trash2 style={{ color: 'var(--md-error)' }} className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Reset Local Workspace Data</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Kembalikan seluruh obrolan, tugas &amp; project contoh ke awal
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmClearModal(true)}
              style={{
                backgroundColor: 'var(--md-error-container)',
                color: 'var(--md-on-error-container)',
              }}
              className="min-h-[38px] px-4 rounded-full text-xs font-semibold shrink-0 m3-transition m3-pressable hover:opacity-90"
            >
              Reset Data
            </button>
          </div>
        </div>
      );
    }

    if (activeSection === 'privacy') {
      return (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-5 nawak-card-surface"
        >
          <h2
            style={{ color: 'var(--md-primary)' }}
            className="font-display font-semibold text-sm"
          >
            Security &amp; Privacy
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">Izin Mikrofon NawakVoice</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Hanya aktif saat Anda mengetuk orb atau tombol mikrofon di NawakVoice.
              </div>
            </div>
            <M3Switch
              checked={settings.micPermissionSimulated}
              onChange={() =>
                updateSettings({ micPermissionSimulated: !settings.micPermissionSimulated })
              }
              ariaLabel="Izin Mikrofon NawakVoice"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-4 border-t"
          >
            <div>
              <div className="text-sm font-semibold">Izin Pemilih Berkas &amp; Galeri</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Digunakan hanya ketika melampirkan dokumen atau gambar dari tombol +.
              </div>
            </div>
            <M3Switch
              checked={settings.filesPermissionSimulated}
              onChange={() =>
                updateSettings({ filesPermissionSimulated: !settings.filesPermissionSimulated })
              }
              ariaLabel="Izin Pemilih Berkas"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="pt-4 border-t flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <ShieldCheck style={{ color: 'var(--md-primary)' }} className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Local-First Privacy Mode</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Tanpa pelacakan eksternal, tanpa mikrofon latar belakang, izin eksplisit sebelum aksi.
                </div>
              </div>
            </div>
            <span
              style={{ color: 'var(--md-primary)' }}
              className="text-xs font-semibold shrink-0"
            >
              Active
            </span>
          </div>
        </div>
      );
    }

    if (activeSection === 'connected') {
      return (
        <div className="space-y-4">
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-5 sm:p-6 space-y-4 nawak-card-surface"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Cpu style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />
                <div>
                  <h2 className="font-display font-semibold text-sm sm:text-base">
                    OmniRoute &amp; Background Engine
                  </h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                    Agent: {omniRouteState.agentId} · Endpoint {omniRouteState.endpoint}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void refreshOmniRouteBackgroundSync('workmanager');
                  showToast('Sinkronisasi WorkManager & Web Worker dijalankan.');
                }}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[36px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 m3-pressable"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sinkronkan
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {[
                { label: 'MCP Tools', val: String(omniRouteState.mcpToolsCount) },
                { label: 'Palet Tema', val: `${omniRouteState.paletteCount} Resmi` },
                { label: 'Model Aktif', val: omniRouteState.activeModel.split('/').pop() || 'auto' },
                {
                  label: 'Monet Seed',
                  val: nativeDynamicSeedHex || settings.dynamicSeedHex,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="p-3 rounded-2xl border"
                >
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
                    {stat.label}
                  </div>
                  <div className="font-semibold font-mono truncate mt-0.5">{stat.val}</div>
                </div>
              ))}
            </div>
          </section>

          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-5 sm:p-6 space-y-3 nawak-card-surface"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3
                  style={{ color: 'var(--md-primary)' }}
                  className="font-display font-semibold text-sm"
                >
                  Katalog {mcpTools.length} MCP Tools &amp; Android 17 AppFunctions
                </h3>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Tersedia untuk agen OmniRoute &amp; AppFunctions Android 17 (API 37).
                </p>
              </div>
            </div>

            <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1">
              {mcpTools.map((tool) => (
                <div
                  key={tool.id}
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="p-3 rounded-2xl border flex items-center justify-between gap-3 nawak-cv-auto"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold truncate">{tool.name}</span>
                      <span
                        style={{
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                        }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase shrink-0"
                      >
                        {tool.category}
                      </span>
                    </div>
                    <p
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-[11px] mt-0.5 line-clamp-2"
                    >
                      {tool.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void executeMcpTool(tool.id)}
                    aria-label={`Uji ${tool.name}`}
                    style={{
                      backgroundColor: 'var(--md-surface-container-high)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="min-h-[34px] px-3 rounded-xl text-[11px] font-medium inline-flex items-center gap-1 shrink-0 hover:bg-[var(--md-selected)] m3-pressable"
                  >
                    <Play className="w-3 h-3" />
                    Uji
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-4 nawak-card-surface"
        >
          <div className="flex items-center gap-2">
            <Info style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
            <h2
              style={{ color: 'var(--md-primary)' }}
              className="font-display font-semibold text-sm"
            >
              Tentang NawakAi
            </h2>
          </div>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm leading-relaxed">
            Phase 1 Foundation Prototype — dirancang untuk Android 17 (API 37) dengan Material You
            &amp; Material 3 Expressive serta antarmuka Web Preview responsif &amp; pembaruan APK OTA
            via GitHub Releases.
          </p>
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="text-xs font-mono tabular-nums"
          >
            Version: {APP_CURRENT_VERSION} (Build {APP_VERSION_CODE}) · Target Android 17 (SDK 37)
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCheckUpdates}
              disabled={isCheckingUpdate}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 m3-pressable"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
              <span>{isCheckingUpdate ? 'Memeriksa...' : 'Cek Pembaruan APK'}</span>
            </button>
            <a
              href={updateInfo?.releaseUrl || 'https://github.com/itsmeferry/NawakAi/releases'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (isNativeApp()) {
                  e.preventDefault();
                  void openExternalUrl(
                    updateInfo?.releaseUrl || 'https://github.com/itsmeferry/NawakAi/releases'
                  );
                }
              }}
              style={{
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[40px] px-4 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--md-selected)]"
            >
              <span>GitHub Releases</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!feedbackText.trim()) return;
            submitFeedback(feedbackText);
            setFeedbackText('');
          }}
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-4 nawak-card-surface"
        >
          <div className="flex items-center gap-2">
            <HelpCircle style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
            <h3 className="font-display font-bold text-sm sm:text-base">
              Bantuan &amp; Masukan (Lokal)
            </h3>
          </div>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs leading-relaxed">
            Kirim catatan review UI/UX langsung dari perangkat atau putar ulang panduan Onboarding 6
            langkah kapan saja.
          </p>
          <textarea
            rows={3}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Tulis catatan review UI/UX atau masukan..."
            style={{
              backgroundColor: 'var(--md-surface-container)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full p-3.5 rounded-2xl border text-sm focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={!feedbackText.trim()}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[40px] px-4 rounded-full disabled:opacity-40 text-xs font-semibold m3-transition m3-pressable"
            >
              Simpan Masukan
            </button>
            <button
              type="button"
              onClick={replayOnboarding}
              style={{
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[40px] px-4 rounded-full border text-xs font-medium hover:bg-[var(--md-selected)] m3-transition m3-pressable"
            >
              Putar Ulang Onboarding
            </button>
          </div>

          {settings.feedbackDrafts.length > 0 && (
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="pt-3 border-t space-y-2"
            >
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
                Catatan tersimpan ({settings.feedbackDrafts.length}):
              </div>
              {settings.feedbackDrafts.map((fb) => (
                <div
                  key={fb.id}
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                  className="p-3 rounded-xl text-xs flex justify-between gap-3"
                >
                  <span>{fb.message}</span>
                  <span style={{ color: 'var(--md-on-surface-variant)' }} className="shrink-0">
                    {fb.createdAt}
                  </span>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    );
  };

  const accountCat = categories.find((c) => c.id === 'account')!;
  const personalizationCat = categories.find((c) => c.id === 'personalization')!;
  const mainListCategories = categories.filter(
    (c) => c.id !== 'account' && c.id !== 'personalization'
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-5 space-y-4 overflow-x-clip">
      <div className="hidden lg:block">
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
          Android 17 Material You · Material 3 Expressive
        </p>
        <h1 className="font-display text-[clamp(1.375rem,3vw,1.625rem)] font-bold tracking-tight">Pengaturan</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div
          className={`${mobileDetailOpen ? 'hidden md:block' : 'block'} md:col-span-5 space-y-3`}
        >
          {/* Card 1: Akun & Profil (ChatGPT-Style Grouped Top Card) */}
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="rounded-[26px] border overflow-hidden nawak-card-surface"
          >
            <button
              type="button"
              onClick={() => handleSelectCategory('account')}
              style={
                activeSection === 'account'
                  ? {
                      backgroundColor: 'var(--md-navigation-selected)',
                      color: 'var(--md-on-primary-container)',
                    }
                  : { color: 'var(--md-on-surface)' }
              }
              className="w-full min-h-[54px] px-4 py-3 text-left flex items-center justify-between gap-3 m3-transition m3-pressable hover:bg-[var(--md-selected)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="w-8 h-8 rounded-full text-xs font-bold inline-flex items-center justify-center shrink-0"
                >
                  {userInitials}
                </span>
                <span className="text-sm font-medium truncate">{accountCat.label}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 max-w-[46%]">
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs font-medium truncate"
                >
                  {onboarding.nickname || 'Pengguna Lokal'}
                </span>
                <ChevronRight
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="w-4 h-4 shrink-0"
                />
              </div>
            </button>
          </div>

          {/* Card 2: Personalisasi & Tema Material You */}
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="rounded-[26px] border overflow-hidden nawak-card-surface"
          >
            <button
              type="button"
              onClick={() => handleSelectCategory('personalization')}
              style={
                activeSection === 'personalization'
                  ? {
                      backgroundColor: 'var(--md-navigation-selected)',
                      color: 'var(--md-on-primary-container)',
                    }
                  : { color: 'var(--md-on-surface)' }
              }
              className="w-full min-h-[58px] px-4 py-3 text-left flex items-center justify-between gap-3 m3-transition m3-pressable hover:bg-[var(--md-selected)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  style={{
                    color:
                      activeSection === 'personalization'
                        ? 'var(--md-primary)'
                        : 'var(--md-on-surface-variant)',
                  }}
                  className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0"
                >
                  {personalizationCat.icon}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{personalizationCat.label}</div>
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-[11px] truncate"
                  >
                    {personalizationCat.subtitle}
                  </div>
                </div>
              </div>
              <ChevronRight
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="w-4 h-4 shrink-0"
              />
            </button>
          </div>

          {/* Card 3: Grouped Core Settings Rows */}
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="rounded-[26px] border overflow-hidden nawak-card-surface"
          >
            {mainListCategories.map((cat, idx) => {
              const active = activeSection === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  style={{
                    borderColor: 'var(--md-divider)',
                    ...(active
                      ? {
                          backgroundColor: 'var(--md-navigation-selected)',
                          color: 'var(--md-on-primary-container)',
                        }
                      : { color: 'var(--md-on-surface)' }),
                  }}
                  className={`w-full min-h-[54px] px-4 py-2.5 text-left flex items-center justify-between gap-3 m3-transition m3-pressable ${
                    idx > 0 ? 'border-t' : ''
                  } ${active ? 'font-semibold' : 'hover:bg-[var(--md-selected)]'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      style={{
                        color: active ? 'var(--md-primary)' : 'var(--md-on-surface-variant)',
                      }}
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    >
                      {cat.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{cat.label}</div>
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-[11px] truncate"
                      >
                        {cat.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="w-4 h-4 shrink-0"
                  />
                </button>
              );
            })}
          </div>

          {renderVersionUpdaterCard()}
        </div>

        <div className={`${mobileDetailOpen ? 'block' : 'hidden md:block'} md:col-span-7 space-y-3`}>
          {/* Quick section switcher on mobile so no back arrow is needed */}
          <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setMobileDetailOpen(false);
              }}
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 m3-transition m3-pressable"
            >
              Semua Menu
            </button>
            {categories.map((cat) => {
              const active = activeSection === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--md-primary-container)',
                          borderColor: 'var(--md-primary)',
                          color: 'var(--md-on-primary-container)',
                        }
                      : {
                          backgroundColor: 'var(--md-surface-container-low)',
                          borderColor: 'var(--md-outline-variant)',
                          color: 'var(--md-on-surface-variant)',
                        }
                  }
                  className="px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 m3-transition m3-pressable"
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <motion.div
            key={activeSection}
            initial={reducedMotion ? false : { opacity: 0.85, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderDetailContent()}
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {confirmClearModal && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            onClick={() => setConfirmClearModal(false)}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-sm rounded-[28px] border p-6 space-y-4 shadow-2xl"
            >
              <h3 className="font-display font-bold text-lg">Reset semua data demo?</h3>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
                Seluruh percakapan baru, project editor lokal, dan riwayat tugas akan direset ke
                data contoh awal.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearModal(false)}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[44px] px-4 rounded-xl border text-sm font-medium hover:bg-[var(--md-selected)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAllDemoData();
                    setConfirmClearModal(false);
                  }}
                  style={{
                    backgroundColor: 'var(--md-error)',
                    color: 'var(--md-on-error)',
                  }}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-medium"
                >
                  Ya, Reset Data
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const ProfileView: React.FC = () => {
  const {
    onboarding,
    updateOnboarding,
    replayOnboarding,
    activeColorTheme,
    activeIconStyle,
    conversations,
    projects,
    tasks,
    navigate,
    reducedMotion,
  } = useApp();

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
      {/* Header Profil Pengguna */}
      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="p-5 sm:p-6 rounded-[28px] border space-y-5 nawak-card-surface"
      >
        <div className="flex items-center gap-4 min-w-0">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold truncate">
              {onboarding.nickname || 'Pengguna Lokal'}
            </h1>
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5 truncate">
              Palet {activeColorTheme.name} · Ikon {activeIconStyle.name} · Profil Lokal
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-nickname" className="text-xs font-semibold block">
            Nama Panggilan Tampilan
          </label>
          <input
            id="profile-nickname"
            type="text"
            value={onboarding.nickname}
            onChange={(e) => updateOnboarding({ nickname: e.target.value.slice(0, 28) })}
            placeholder="Masukkan nama panggilan..."
            style={{
              backgroundColor: 'var(--md-surface-container)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full min-h-[44px] px-4 rounded-2xl border text-sm focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              replayOnboarding();
            }}
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[42px] px-4 rounded-2xl border text-xs font-medium inline-flex items-center gap-2 hover:bg-[var(--md-selected)] m3-transition m3-pressable"
          >
            <RotateCcw style={{ color: 'var(--md-primary)' }} className="w-3.5 h-3.5" />
            Ulangi Onboarding
          </button>
        </div>
      </div>

      {/* Ringkasan Aktivitas */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {[
          { label: 'Percakapan', value: conversations.filter((c) => !c.archived).length },
          { label: 'Project Studio', value: projects.length },
          { label: 'Tugas Terpadu', value: tasks.length },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="p-3.5 sm:p-4 rounded-[22px] border nawak-card-surface min-w-0"
          >
            <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px] sm:text-xs truncate">
              {stat.label}
            </div>
            <div className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-1">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Menu Pengaturan (Settings) di dalam Menu Profile */}
      <button
        type="button"
        onClick={() => {
          void triggerHapticLight(reducedMotion);
          navigate('settings');
        }}
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="w-full p-4 sm:p-5 rounded-[26px] border flex items-center justify-between gap-3 text-left hover:bg-[var(--md-selected)] m3-transition m3-pressable nawak-card-surface"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0"
          >
            <Settings className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="font-display font-semibold text-sm sm:text-base truncate">
              Pengaturan
            </div>
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs truncate mt-0.5"
            >
              Tema Material You, bahasa, suara, data, privasi &amp; pembaruan APK
            </div>
          </div>
        </div>
        <ChevronRight
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="w-5 h-5 shrink-0"
        />
      </button>
    </div>
  );
};

export const AboutHelpView: React.FC = () => {
  const { settings, submitFeedback, replayOnboarding } = useApp();
  const [feedbackText, setFeedbackText] = useState('');

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="hidden lg:block">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Help &amp; Feedback
        </h1>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm mt-1">
          Panduan singkat penggunaan NawakAi v{APP_CURRENT_VERSION} (Android 17 Material You).
        </p>
      </div>

      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="p-6 rounded-[28px] border space-y-4 nawak-card-surface"
      >
        <h2 className="font-display font-bold text-base">Apa yang bisa diuji di Phase 1?</h2>
        <ul
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="space-y-2 text-sm list-disc pl-5"
        >
          <li>
            Alur Onboarding 6 langkah beserta pilihan 13 palet (termasuk Material You) &amp; 34 ikon
            peluncur.
          </li>
          <li>Router deterministik di Beranda &amp; NawakVoice ke Ngobrol atau Studio.</li>
          <li>Editor file lokal dan simulasi build di NawakStudio (ditandai Demo build).</li>
        </ul>
        <button
          type="button"
          onClick={replayOnboarding}
          style={{
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="min-h-[42px] px-4 rounded-xl border text-xs font-medium hover:bg-[var(--md-selected)] m3-transition m3-pressable"
        >
          Putar ulang Onboarding
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!feedbackText.trim()) return;
          submitFeedback(feedbackText);
          setFeedbackText('');
        }}
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="p-6 rounded-[28px] border space-y-4 nawak-card-surface"
      >
        <h2 className="font-display font-bold text-base">Kirim Catatan / Feedback (Lokal)</h2>
        <textarea
          rows={3}
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          placeholder="Tulis catatan review UI/UX untuk milestone Phase 1..."
          style={{
            backgroundColor: 'var(--md-surface-container)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="w-full p-3.5 rounded-2xl border text-sm focus:outline-none"
        />
        <button
          type="submit"
          disabled={!feedbackText.trim()}
          style={{
            backgroundColor: 'var(--md-primary)',
            color: 'var(--md-on-primary)',
          }}
          className="min-h-[44px] px-5 rounded-2xl disabled:opacity-40 text-sm font-medium m3-transition m3-pressable"
        >
          Simpan Feedback Lokal
        </button>

        {settings.feedbackDrafts.length > 0 && (
          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="pt-3 border-t space-y-2"
          >
            <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
              Catatan tersimpan ({settings.feedbackDrafts.length}):
            </div>
            {settings.feedbackDrafts.map((fb) => (
              <div
                key={fb.id}
                style={{ backgroundColor: 'var(--md-surface-container)' }}
                className="p-3 rounded-xl text-xs flex justify-between gap-3"
              >
                <span>{fb.message}</span>
                <span style={{ color: 'var(--md-on-surface-variant)' }} className="shrink-0">
                  {fb.createdAt}
                </span>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};
