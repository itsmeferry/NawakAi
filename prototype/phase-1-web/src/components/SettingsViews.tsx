import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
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
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Keyboard,
  Layers,
  Link2,
  MessageSquare,
  MessageSquarePlus,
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
  Wifi,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { APP_COLOR_THEMES, APP_ICON_STYLES } from '../data/demoData';
import { AccountAuthCard } from './AccountAuthCard';
import { AgentPrivacyToolsCard } from './AgentPrivacyToolsCard';
import { APP_CURRENT_VERSION, APP_VERSION_CODE } from '../services/intentRouter';
import {
  getDefaultOmniRouteBaseUrl,
  testOmniRouteConnection,
  type OmniRouteHealthResult,
} from '../services/omnirouteService';
import { useApp } from '../state/AppContext';
import { MATERIAL_YOU_WALLPAPER_SEEDS } from '../theme/tokens';
import type {
  AppIconGroup,
  MascotPalettePreset,
  RoutingStrategy,
  SettingsSection,
  ThemeMode,
  VoicePersonaId,
} from '../types/nawakai';
import { COPY, LANGUAGE_OPTIONS } from '../utils/i18n';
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
      className="w-6 h-6 rounded-full inline-flex items-center justify-center shadow-xs nawak-m3-switch-thumb"
    >
      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
    </span>
  </button>
);

const MASCOT_PALETTE_OPTIONS: {
  id: MascotPalettePreset;
  label: string;
  gradient: string;
}[] = [
  { id: 'auto', label: 'Auto System', gradient: 'linear-gradient(135deg, #4f6df5, #9d50bb)' },
  { id: 'ocean', label: 'ocean', gradient: 'linear-gradient(135deg, #3b82f6, #06b6d4)' },
  { id: 'sakura', label: 'sakura', gradient: 'linear-gradient(135deg, #ec4899, #a855f7)' },
  { id: 'emerald', label: 'emerald', gradient: 'linear-gradient(135deg, #10b981, #14b8a6)' },
  { id: 'amber', label: 'amber', gradient: 'linear-gradient(135deg, #f59e0b, #f97316)' },
  { id: 'plasma', label: 'plasma', gradient: 'linear-gradient(135deg, #7c3aed, #ec4899)' },
];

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
    submitBugReport,
  } = useApp();

  const [confirmClearModal, setConfirmClearModal] = useState(false);
  const [feedbackModalKind, setFeedbackModalKind] = useState<'bug' | 'feedback' | null>(null);
  const [bugCategory, setBugCategory] = useState('UI / Tampilan');
  const [feedbackText, setFeedbackText] = useState('');
  const [iconGroupFilter, setIconGroupFilter] = useState<
    'all' | 'signature' | Extract<AppIconGroup, 'sky' | 'slate' | 'twilight' | 'elan'>
  >('all');
  const [omniUrlDraft, setOmniUrlDraft] = useState(
    () => settings.omniRouteBaseUrl || getDefaultOmniRouteBaseUrl()
  );
  const [omniKeyDraft, setOmniKeyDraft] = useState(() => settings.omniRouteApiKey || '');
  const [showOmniKey, setShowOmniKey] = useState(false);
  const [isTestingOmni, setIsTestingOmni] = useState(false);
  const [omniTestResult, setOmniTestResult] = useState<OmniRouteHealthResult | null>(null);

  const copy = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';

  useEffect(() => {
    setOmniUrlDraft(settings.omniRouteBaseUrl || getDefaultOmniRouteBaseUrl());
  }, [settings.omniRouteBaseUrl]);

  useEffect(() => {
    setOmniKeyDraft(settings.omniRouteApiKey || '');
  }, [settings.omniRouteApiKey]);

  useEffect(() => {
    const tid = window.setTimeout(() => {
      const normalizedDraft = omniUrlDraft.trim();
      if (
        normalizedDraft !== (settings.omniRouteBaseUrl || '').trim() ||
        omniKeyDraft !== (settings.omniRouteApiKey || '')
      ) {
        updateSettings({
          omniRouteBaseUrl: normalizedDraft || getDefaultOmniRouteBaseUrl(),
          omniRouteApiKey: omniKeyDraft,
        });
      }
    }, 350);
    return () => window.clearTimeout(tid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [omniUrlDraft, omniKeyDraft]);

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
    if (!confirmClearModal && !feedbackModalKind) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmClearModal(false);
        setFeedbackModalKind(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearModal, feedbackModalKind]);

  const iconFilterPills: {
    id: typeof iconGroupFilter;
    label: string;
    count: number;
  }[] = useMemo(
    () => [
      { id: 'all', label: copy.allLabel, count: APP_ICON_STYLES.length },
      {
        id: 'signature',
        label: 'Signature',
        count: APP_ICON_STYLES.filter(
          (i) => i.group === 'master' || i.group === 'gradient' || i.group === 'unique'
        ).length,
      },
      {
        id: 'sky',
        label: 'Sky',
        count: APP_ICON_STYLES.filter((i) => i.group === 'sky').length,
      },
      {
        id: 'slate',
        label: 'Slate',
        count: APP_ICON_STYLES.filter((i) => i.group === 'slate').length,
      },
      {
        id: 'twilight',
        label: 'Twilight',
        count: APP_ICON_STYLES.filter((i) => i.group === 'twilight').length,
      },
      {
        id: 'elan',
        label: 'Elan',
        count: APP_ICON_STYLES.filter((i) => i.group === 'elan').length,
      },
    ],
    [copy.allLabel]
  );

  const filteredIcons = useMemo(() => {
    if (iconGroupFilter === 'all') return APP_ICON_STYLES;
    if (iconGroupFilter === 'signature') {
      return APP_ICON_STYLES.filter(
        (i) => i.group === 'master' || i.group === 'gradient' || i.group === 'unique'
      );
    }
    return APP_ICON_STYLES.filter((i) => i.group === iconGroupFilter);
  }, [iconGroupFilter]);

  const selectedLanguageOption = useMemo(
    () => LANGUAGE_OPTIONS.find((opt) => opt.code === onboarding.language) ?? LANGUAGE_OPTIONS[0],
    [onboarding.language]
  );

  const resolvedLanguageOption = useMemo(
    () => LANGUAGE_OPTIONS.find((opt) => opt.code === activeLanguage) ?? LANGUAGE_OPTIONS[1],
    [activeLanguage]
  );

  const categories: { id: SettingsSection; label: string; subtitle: string; icon: React.ReactNode }[] = [
    {
      id: 'account',
      label: copy.settingsAccount,
      subtitle: onboarding.nickname || copy.localMemberLabel,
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
      label: copy.settingsPersonalization,
      subtitle: `${onboarding.themeMode} · ${activeColorTheme.name} · ${activeIconStyle.name}`,
      icon: <Palette className="w-4 h-4" />,
    },
    {
      id: 'language',
      label: copy.languageTitle,
      subtitle:
        onboarding.language === 'auto'
          ? `${copy.smartLanguageTitle} · ${resolvedLanguageOption.name}`
          : selectedLanguageOption.name,
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'voice',
      label: copy.settingsVoice,
      subtitle: `${
        settings.voicePersona === 'fokus'
          ? 'Nawak Fokus'
          : settings.voicePersona === 'malam'
            ? 'Nawak Malam'
            : 'Nawak Santai'
      } (${settings.speechRate.toFixed(1)}x)`,
      icon: <Mic className="w-4 h-4" />,
    },
    {
      id: 'notifications',
      label: copy.settingsNotifications,
      subtitle: settings.notificationsEnabled
        ? `${copy.activeLabel} (${copy.navTasks} & APK OTA)`
        : copy.inactiveLabel,
      icon: <Bell className="w-4 h-4" />,
    },
    {
      id: 'data',
      label: copy.settingsData,
      subtitle: copy.onboardingReplaySubtitle,
      icon: <Database className="w-4 h-4" />,
    },
    {
      id: 'privacy',
      label: copy.settingsPrivacy,
      subtitle: copy.offlineBanner,
      icon: <Shield className="w-4 h-4" />,
    },
    {
      id: 'connected',
      label: copy.settingsConnected,
      subtitle: `${settings.omniRouteEnabled ? (isEn ? 'Gateway ON' : 'Gateway Aktif') : 'Fallback'} · ${settings.routingStrategy}`,
      icon: <Link2 className="w-4 h-4" />,
    },
    {
      id: 'about',
      label: copy.navAbout,
      subtitle: `v${APP_CURRENT_VERSION} · Build ${APP_VERSION_CODE}`,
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
    a.download = `nawakai-workspace-v${APP_CURRENT_VERSION}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(isEn ? 'Workspace data exported.' : 'Data ruang kerja berhasil diekspor.');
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
      className="rounded-[28px] border p-5 sm:p-6 space-y-4 nawak-card-surface"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={48} />
          <div className="min-w-0">
            <div className="font-display font-bold text-base sm:text-lg truncate">
              NawakAi
            </div>
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs font-mono tabular-nums truncate"
            >
              v{APP_CURRENT_VERSION} (Build {APP_VERSION_CODE}) · Target Android 17 (SDK 37)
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
            {updateInfo.isNewer ? `v${updateInfo.latestVersion}` : copy.upToDateLabel}
          </span>
        )}
      </div>

      <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm leading-relaxed">
        {isEn
          ? 'NawakAi is a unified AI productivity & product-building studio crafted with Material You & Material 3 Expressive for Web, PWA, and Android 17 (API 37) with OTA APK updates via GitHub Releases.'
          : 'NawakAi adalah asisten produktivitas & studio pengembangan aplikasi terpadu berbasis AI. Dirancang khusus dengan Material You & Material 3 Expressive agar mulus di Web, PWA, maupun Android 17 (API 37) dengan pembaruan APK via GitHub Releases.'}
      </p>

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
              NawakAi v{updateInfo.latestVersion} {copy.updateAvailableOnGithub}
            </div>
            <div className="text-[11px] opacity-80 truncate">
              {isDownloadingUpdate && otaProgress
                ? otaProgress.message || `${otaProgress.progress}%`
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
              {isDownloadingUpdate ? `${otaProgress?.progress ?? 0}%` : copy.downloadAndInstall}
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
              {copy.downloadApk}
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
        className="text-xs flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t"
      >
        <span className="truncate">{updateStatusLabel}</span>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
            className="min-h-[38px] px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive"
          >
            <span>GitHub Releases</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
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
            <span>{isCheckingUpdate ? copy.checkingUpdate : copy.checkUpdate}</span>
          </button>
        </div>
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

            {/* Color Theme Mode Selector (Auto-hide between Material You Dynamic Seeds vs Fixed Official Palettes) */}
            <AnimatePresence mode="wait" initial={false}>
              {settings.dynamicColorPreview ? (
                <motion.div
                  key="dynamic-seeds-panel"
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-2.5 pt-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold">
                      {isEn
                        ? 'Material You Seed Colors (Dynamic Active)'
                        : 'Pilihan Warna Material You Dinamis'}
                    </span>
                    <span
                      style={{ color: 'var(--md-primary)' }}
                      className="text-[11px] font-mono font-semibold shrink-0"
                    >
                      {settings.dynamicSeedHex.toUpperCase()}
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
                          className="min-h-[58px] px-3 py-2.5 rounded-2xl border flex items-center gap-2.5 text-left m3-transition nawak-row-interactive touch-manipulation"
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

                    {/* Custom Seed Picker Card */}
                    <label
                      style={{
                        backgroundColor: isCustomSeed
                          ? 'var(--md-surface-container-highest)'
                          : 'var(--md-surface-container)',
                        borderColor: isCustomSeed
                          ? 'var(--md-primary)'
                          : 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[58px] px-3 py-2.5 rounded-2xl border flex items-center gap-2.5 text-left m3-transition nawak-row-interactive cursor-pointer touch-manipulation"
                    >
                      <span
                        style={{ backgroundColor: settings.dynamicSeedHex }}
                        className="relative w-9 h-9 rounded-xl shrink-0 inline-flex items-center justify-center shadow-xs overflow-hidden"
                      >
                        {isCustomSeed ? (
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
                </motion.div>
              ) : (
                <motion.div
                  key="static-palettes-panel"
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-3 pt-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3
                        style={{ color: 'var(--md-primary)' }}
                        className="font-display font-semibold text-xs sm:text-sm"
                      >
                        {isEn ? 'NawakAi Official Palettes' : 'Palet Tema Resmi NawakAi'}
                      </h3>
                      <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                        {isEn
                          ? 'Fixed curated themes when Dynamic Color is off.'
                          : 'Palet kurasi tetap saat Material You Dynamic Color dinonaktifkan.'}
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
                    className="p-3 rounded-2xl grid grid-cols-3 sm:grid-cols-4 gap-2.5"
                  >
                    {APP_COLOR_THEMES.filter((ct) => ct.id !== 'material_you').map((ct) => {
                      const selected = activeColorTheme.id === ct.id;
                      return (
                        <button
                          key={ct.id}
                          type="button"
                          onClick={() => setAppColorTheme(ct.id)}
                          className="flex flex-col items-center gap-2 focus:outline-none m3-pressable touch-manipulation py-1"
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
                              style={{ background: ct.swatchGradient }}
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
                            {ct.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mascot Dynamic Palette Selector (sets data-nawak-palette on <html>) */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="pt-4 border-t space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold">
                    {isEn ? 'Mascot Palette Preset' : 'Palet Maskot Android 17'}
                  </div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px]">
                    {isEn
                      ? 'Applies instant expressive accent overrides across NawakAi.'
                      : 'Mengatur palet aksen maskot ekspresif secara instan di seluruh layar.'}
                  </div>
                </div>
                <span
                  style={{ color: 'var(--md-primary)' }}
                  className="text-[11px] font-mono font-semibold shrink-0"
                >
                  {settings.mascotPalette === 'auto' ? 'Auto System' : settings.mascotPalette}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {MASCOT_PALETTE_OPTIONS.map((preset) => {
                  const selected = (settings.mascotPalette ?? 'auto') === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        updateSettings({ mascotPalette: preset.id });
                        showToast(`Palet Maskot: ${preset.label}`);
                      }}
                      style={{
                        backgroundColor: selected
                          ? 'var(--md-surface-container-highest)'
                          : 'var(--md-surface-container)',
                        borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[54px] px-2 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 text-center m3-transition m3-pressable touch-manipulation"
                    >
                      <span
                        className="w-5 h-5 rounded-full shadow-xs shrink-0"
                        style={{ background: preset.gradient }}
                      />
                      <span className="text-[11px] font-medium truncate max-w-full">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Card 2: Live Component Preview, Surface Finish & Interaction Toggles */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-4 sm:p-6 space-y-5 nawak-card-surface"
          >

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

          {/* Card 3: 34 App Icons with Horizontal Category Pills & Horizontal Scroll Strip */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-4 sm:p-6 space-y-4 nawak-card-surface"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base sm:text-lg">
                  App Icon ({APP_ICON_STYLES.length} {isEn ? 'Styles' : 'Gaya'})
                </h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5 truncate">
                  {isEn
                    ? 'Choose NawakAi launcher icon by collection'
                    : 'Pilih ikon peluncur NawakAi berdasarkan kategori'}
                </p>
              </div>
              <span
                style={{
                  backgroundColor: 'var(--md-primary-container)',
                  color: 'var(--md-on-primary-container)',
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
              >
                {activeIconStyle.name}
              </span>
            </div>

            {/* Horizontal Category Pills */}
            <div
              data-no-drawer-swipe="true"
              className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
            >
              {iconFilterPills.map((pill) => {
                const active = iconGroupFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setIconGroupFilter(pill.id);
                    }}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                            borderColor: 'var(--md-primary)',
                          }
                        : {
                            backgroundColor: 'var(--md-surface-container)',
                            color: 'var(--md-on-surface-variant)',
                            borderColor: 'var(--md-outline-variant)',
                          }
                    }
                    className="min-h-[34px] px-3.5 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 m3-transition m3-pressable touch-manipulation"
                  >
                    <span>{pill.label}</span>
                    <span className="text-[10px] opacity-75">{pill.count}</span>
                  </button>
                );
              })}
            </div>

            {/* Tidy Horizontal Icon Strip */}
            <div
              data-no-drawer-swipe="true"
              style={{ backgroundColor: 'var(--md-surface-container)' }}
              className="p-3 rounded-[22px] flex items-stretch gap-2.5 overflow-x-auto snap-x snap-mandatory"
            >
              {filteredIcons.map((iconOpt) => {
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
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--md-surface-container-highest)',
                            borderColor: 'var(--md-primary)',
                          }
                        : {
                            backgroundColor: 'var(--md-surface-container-low)',
                            borderColor: 'var(--md-outline-variant)',
                          }
                    }
                    className="w-[82px] shrink-0 snap-start rounded-2xl border p-2.5 flex flex-col items-center justify-between gap-2 group focus:outline-none m3-transition m3-pressable touch-manipulation"
                  >
                    <div
                      className={`relative m3-transition ${
                        selected ? 'scale-105' : 'group-hover:scale-105'
                      }`}
                    >
                      <NawakAppIcon iconStyleId={iconOpt.id} size={50} />
                      {selected && (
                        <span
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full inline-flex items-center justify-center shadow"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span
                      style={{
                        color: selected ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                      }}
                      className={`text-[11px] leading-tight text-center truncate w-full ${
                        selected ? 'font-semibold' : ''
                      }`}
                    >
                      {iconOpt.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      );
    }

    if (activeSection === 'account') {
      return (
        <div className="space-y-4">
          <AccountAuthCard />
          <AgentPrivacyToolsCard />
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
              onClick={(e) => {
                e.currentTarget.blur();
                void triggerHapticLight(reducedMotion);
                replayOnboarding();
              }}
              style={{
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[44px] px-4 rounded-2xl border text-sm font-medium inline-flex items-center gap-2 nawak-row-interactive m3-transition m3-pressable"
            >
              <RotateCcw style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
              {copy.onboardingReplayTitle}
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
      const smartOption = LANGUAGE_OPTIONS[0];
      const smartActive = onboarding.language === 'auto';
      const selectableLanguages = LANGUAGE_OPTIONS.slice(1);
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
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  style={{ color: 'var(--md-primary)' }}
                  className="font-display font-bold text-sm sm:text-base"
                >
                  {copy.languageTitle}
                </h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
                  {copy.languageSubtitle}
                </p>
              </div>
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
              >
                10 Bahasa
              </span>
            </div>

            {/* Featured Smart Language Card */}
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setLanguage('auto');
                showToast(`${copy.smartLanguageTitle} diaktifkan.`);
              }}
              style={{
                backgroundColor: smartActive
                  ? 'var(--md-primary-container)'
                  : 'var(--md-surface-container)',
                borderColor: smartActive ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                color: smartActive ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
              }}
              className="w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 m3-transition m3-pressable touch-manipulation"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  style={{
                    backgroundColor: smartActive
                      ? 'var(--md-primary)'
                      : 'var(--md-surface-container-high)',
                    color: smartActive ? 'var(--md-on-primary)' : 'var(--md-primary)',
                  }}
                  className="w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0"
                >
                  <Sparkles className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-sm truncate">
                      {smartOption.name}
                    </span>
                    <span
                      style={{
                        backgroundColor: 'var(--md-surface-container-lowest)',
                        color: 'var(--md-primary)',
                      }}
                      className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    >
                      {smartOption.nativeName}
                    </span>
                  </div>
                  <p className="text-xs opacity-80 mt-0.5 line-clamp-2">{copy.smartLanguageDesc}</p>
                </div>
              </div>
              {smartActive && (
                <span
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              )}
            </button>

            <div className="space-y-2.5 pt-1">
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-[11px] font-semibold uppercase tracking-wider"
              >
                {copy.availableLanguagesLabel} ({selectableLanguages.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectableLanguages.map((lang) => {
                  const active = onboarding.language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        setLanguage(lang.code);
                        showToast(`Bahasa diubah ke ${lang.name}.`);
                      }}
                      style={{
                        backgroundColor: active
                          ? 'var(--md-primary-container)'
                          : 'var(--md-surface-container)',
                        borderColor: active ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                        color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                      }}
                      className="min-h-[58px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-2.5 m3-transition m3-pressable touch-manipulation"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          style={{
                            backgroundColor: active
                              ? 'var(--md-primary)'
                              : 'var(--md-surface-container-high)',
                            color: active
                              ? 'var(--md-on-primary)'
                              : 'var(--md-on-surface-variant)',
                          }}
                          className="w-8 h-8 rounded-xl text-[11px] font-bold inline-flex items-center justify-center shrink-0"
                        >
                          {lang.badge}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold truncate">{lang.name}</div>
                          <div className="text-[11px] opacity-75 truncate">{lang.nativeName}</div>
                        </div>
                      </div>
                      {active && (
                        <span
                          style={{ color: 'var(--md-primary)' }}
                          className="w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0"
                        >
                          <Check className="w-4 h-4 stroke-[2.6]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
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
              {copy.settingsVoice}
            </h2>
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
              {isEn
                ? 'Configure voice persona, speaking speed, and Bluetooth routing for NawakVoice.'
                : 'Pengaturan karakter suara, kecepatan bicara, dan routing Bluetooth untuk NawakVoice.'}
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium block">
              {isEn ? 'Voice Persona' : 'Persona Suara NawakVoice'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'santai' as VoicePersonaId,
                    label: 'Nawak Santai',
                    desc: copy.voicePersonaSantaiDesc,
                  },
                  {
                    id: 'fokus' as VoicePersonaId,
                    label: 'Nawak Fokus',
                    desc: copy.voicePersonaFokusDesc,
                  },
                  {
                    id: 'malam' as VoicePersonaId,
                    label: 'Nawak Malam',
                    desc: copy.voicePersonaMalamDesc,
                  },
                ]
              ).map((p) => {
                const active = settings.voicePersona === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      updateSettings({ voicePersona: p.id });
                    }}
                    style={{
                      backgroundColor: active
                        ? 'var(--md-primary-container)'
                        : 'var(--md-surface-container)',
                      borderColor: active ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                      color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                    }}
                    className="min-h-[58px] px-3 py-2.5 rounded-2xl border text-left m3-transition m3-pressable"
                  >
                    <div className="text-sm font-semibold">{p.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5 leading-snug">{p.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{isEn ? 'Speaking rate' : 'Kecepatan bicara'}</span>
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
                  {audioDevices.length}{' '}
                  {isEn ? 'audio outputs detected on device.' : 'output audio terdeteksi di perangkat.'}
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
              <div className="text-sm font-medium">
                {isEn
                  ? 'Assistant Audio Focus (MODE_IN_COMMUNICATION)'
                  : 'Fokus Audio Asisten (MODE_IN_COMMUNICATION)'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                {isEn
                  ? 'Optimizes voice & mic routing during NawakVoice sessions.'
                  : 'Mengoptimalkan routing suara & mikrofon selama sesi NawakVoice.'}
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
                {isEn
                  ? 'Disabled by default for privacy and battery efficiency.'
                  : 'Dinonaktifkan secara default demi privasi & efisiensi daya baterai.'}
              </div>
            </div>
            <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
              {copy.inactiveLabel}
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
            {copy.settingsNotifications}
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">
                {isEn ? 'Notifications Opt-In' : 'Notifikasi Aplikasi'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                {isEn
                  ? 'Shows task progress alerts and latest APK update notices.'
                  : 'Menampilkan peringatan status tugas & pembaruan APK terbaru.'}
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
              ariaLabel={copy.settingsNotifications}
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-4 border-t"
          >
            <div>
              <div className="text-sm font-semibold">
                {isEn ? 'Automatic APK Update Check' : 'Pemeriksaan Update APK Otomatis'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                {isEn
                  ? 'Automatically checks GitHub Releases for newer APK builds.'
                  : 'Memeriksa GitHub Releases secara otomatis untuk rilis APK terbaru.'}
              </div>
            </div>
            <M3Switch
              checked={settings.autoCheckUpdates}
              onChange={() => updateSettings({ autoCheckUpdates: !settings.autoCheckUpdates })}
              ariaLabel="Automatic APK Update Check"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-4 border-t"
          >
            <div>
              <div className="text-sm font-semibold">
                {isEn ? 'Task Approval Alerts' : 'Peringatan Persetujuan Tugas'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                {isEn
                  ? 'Highlights high-impact agent actions requiring manual confirmation.'
                  : 'Tandai tugas berisiko tinggi yang memerlukan konfirmasi manual Anda.'}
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
            {copy.settingsData}
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">
                {isEn ? 'Save Local Conversation History' : 'Simpan Riwayat Percakapan Lokal'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                {isEn
                  ? 'Stores chats, Studio files, and preferences locally on this device.'
                  : 'Menyimpan obrolan, file Studio, dan preferensi di perangkat ini saja.'}
              </div>
            </div>
            <M3Switch
              checked={settings.saveLocalHistory}
              onChange={() => updateSettings({ saveLocalHistory: !settings.saveLocalHistory })}
              ariaLabel="Save Local Conversation History"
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
                <div className="text-sm font-semibold">{copy.onboardingReplayTitle}</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {copy.onboardingReplaySubtitle}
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
                <div className="text-sm font-semibold">
                  {isEn ? 'Export Local Workspace (JSON)' : 'Ekspor Ruang Kerja Lokal (JSON)'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Download a local copy of chats, Studio projects, and theme settings.'
                    : 'Unduh salinan lokal percakapan, project, dan konfigurasi tema.'}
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
                <div className="text-sm font-semibold">
                  {isEn ? 'Reset Workspace Data' : 'Reset Data Ruang Kerja'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Restore chats, tasks, and Studio projects back to default.'
                    : 'Kembalikan seluruh obrolan, tugas & project ruang kerja ke awal.'}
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
              {isEn ? 'Reset Data' : 'Reset Data'}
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
            {copy.settingsPrivacy}
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">
                {isEn ? 'NawakVoice Microphone Permission' : 'Izin Mikrofon NawakVoice'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                {isEn
                  ? 'Active only when you tap the voice orb or microphone button.'
                  : 'Hanya aktif saat Anda mengetuk orb atau tombol mikrofon di NawakVoice.'}
              </div>
            </div>
            <M3Switch
              checked={settings.micPermissionSimulated}
              onChange={() =>
                updateSettings({ micPermissionSimulated: !settings.micPermissionSimulated })
              }
              ariaLabel="NawakVoice Microphone Permission"
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between gap-4 pt-4 border-t"
          >
            <div>
              <div className="text-sm font-semibold">
                {isEn ? 'Files, Gallery & Camera Access' : 'Izin Kamera, Galeri & Pemilih Berkas'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                {isEn
                  ? 'Used only when capturing photos or attaching files from the + menu.'
                  : 'Digunakan hanya ketika mengambil foto atau melampirkan berkas dari tombol +.'}
              </div>
            </div>
            <M3Switch
              checked={settings.filesPermissionSimulated}
              onChange={() =>
                updateSettings({ filesPermissionSimulated: !settings.filesPermissionSimulated })
              }
              ariaLabel="Files & Camera Access"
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
                <div className="text-sm font-semibold">
                  {isEn ? 'Local-First Privacy Mode' : 'Mode Privasi Lokal Utama'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Zero external tracking, no background microphone, explicit user consent.'
                    : 'Tanpa pelacakan eksternal, tanpa mikrofon latar belakang, izin eksplisit sebelum aksi.'}
                </div>
              </div>
            </div>
            <span
              style={{ color: 'var(--md-primary)' }}
              className="text-xs font-semibold shrink-0"
            >
              {copy.activeLabel}
            </span>
          </div>
        </div>
      );
    }

    if (activeSection === 'connected') {
      const routingStrategyOptions: {
        id: RoutingStrategy;
        title: string;
        desc: string;
      }[] = [
        {
          id: 'auto-combo',
          title: 'Auto-Combo',
          desc: isEn
            ? 'Automatically chooses combo-fast, combo-structured, or combo-builder per intent.'
            : 'Otomatis memilih combo-fast, combo-structured, atau combo-builder sesuai task.',
        },
        {
          id: 'fast',
          title: isEn ? 'Fast / Economy' : 'Hemat / Fast',
          desc: isEn
            ? 'Prioritizes low-latency fast tier for casual chat and quick tasks.'
            : 'Prioritas latensi cepat (combo-fast) untuk obrolan dan tugas ringan.',
        },
        {
          id: 'quality',
          title: isEn ? 'Quality First' : 'Prioritas Kualitas',
          desc: isEn
            ? 'Upgrades routing tier for deeper structured reasoning & drafts.'
            : 'Meningkatkan tier routing untuk hasil terstruktur dan analisis lebih detail.',
        },
      ];

      const handleRunConnectionTest = async () => {
        if (isTestingOmni) return;
        void triggerHapticLight(reducedMotion);
        setIsTestingOmni(true);
        try {
          const res = await testOmniRouteConnection(omniUrlDraft, omniKeyDraft);
          setOmniTestResult(res);
          showToast(res.message);
        } finally {
          setIsTestingOmni(false);
        }
      };

      return (
        <div className="space-y-4">
          {/* Card 1: OmniRoute & Workflow Configuration */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[28px] border p-5 sm:p-6 space-y-5 nawak-card-surface"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <Wifi style={{ color: 'var(--md-primary)' }} className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display font-semibold text-sm sm:text-base truncate">
                    OmniRoute &amp; Workflow
                  </h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {isEn
                      ? 'OpenAI-compatible AI gateway with automatic Gemini & local fallback.'
                      : 'Gateway AI OpenAI-compatible dengan fallback otomatis Gemini & mode lokal.'}
                  </p>
                </div>
              </div>
              <M3Switch
                checked={settings.omniRouteEnabled}
                onChange={() =>
                  updateSettings({ omniRouteEnabled: !settings.omniRouteEnabled })
                }
                ariaLabel={isEn ? 'Enable OmniRoute' : 'Aktifkan OmniRoute'}
                reducedMotion={reducedMotion}
              />
            </div>

            <div className="space-y-3.5 pt-1">
              <div className="space-y-1.5">
                <label
                  htmlFor="omniroute-base-url"
                  className="text-xs font-semibold block"
                >
                  {isEn ? 'OmniRoute Base URL' : 'OmniRoute Base URL'}
                </label>
                <input
                  id="omniroute-base-url"
                  type="url"
                  value={omniUrlDraft}
                  onChange={(e) => setOmniUrlDraft(e.target.value)}
                  placeholder="http://localhost:20128/v1"
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl border text-xs sm:text-sm font-mono focus:outline-none focus:border-[var(--md-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="omniroute-api-key"
                  className="text-xs font-semibold block"
                >
                  {isEn ? 'API Key (Optional · Supports comma/newline rotation)' : 'API Key (Opsional · Mendukung rotasi pisah koma)'}
                </label>
                <div className="relative flex items-center">
                  <input
                    id="omniroute-api-key"
                    type={showOmniKey ? 'text' : 'password'}
                    value={omniKeyDraft}
                    onChange={(e) => setOmniKeyDraft(e.target.value)}
                    placeholder={isEn ? 'Enter OmniRoute key(s)...' : 'Masukkan API Key OmniRoute...'}
                    autoComplete="off"
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-full min-h-[44px] pl-3.5 pr-11 rounded-2xl border text-xs sm:text-sm font-mono focus:outline-none focus:border-[var(--md-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOmniKey((prev) => !prev)}
                    aria-label={showOmniKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="absolute right-1.5 w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive"
                  >
                    {showOmniKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Routing Strategy Selector */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="pt-4 border-t space-y-2.5"
            >
              <div className="text-xs font-semibold">
                {isEn ? 'Routing Strategy' : 'Strategi Routing'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {routingStrategyOptions.map((opt) => {
                  const selected = settings.routingStrategy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        updateSettings({ routingStrategy: opt.id });
                      }}
                      style={
                        selected
                          ? {
                              backgroundColor: 'var(--md-primary-container)',
                              borderColor: 'var(--md-primary)',
                              color: 'var(--md-on-primary-container)',
                            }
                          : {
                              backgroundColor: 'var(--md-surface-container)',
                              borderColor: 'var(--md-outline-variant)',
                              color: 'var(--md-on-surface)',
                            }
                      }
                      className="p-3 rounded-2xl border text-left space-y-1 m3-transition m3-pressable touch-manipulation"
                    >
                      <div className="text-xs font-semibold flex items-center justify-between gap-1.5">
                        <span className="truncate">{opt.title}</span>
                        {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                      <p className="text-[11px] opacity-80 leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Show Route Info Toggle */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="flex items-center justify-between gap-4 pt-4 border-t"
            >
              <div>
                <div className="text-sm font-semibold">
                  {isEn ? 'Show Route Info (Test Mode)' : 'Tampilkan Info Route (Mode Uji Coba)'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Displays active gateway, workflow, and combo tier badge on AI replies.'
                    : 'Menampilkan badge jalur AI (OmniRoute/Fallback), workflow, dan combo tier di balasan.'}
                </div>
              </div>
              <M3Switch
                checked={settings.showRouteInfo}
                onChange={() => updateSettings({ showRouteInfo: !settings.showRouteInfo })}
                ariaLabel="Tampilkan Info Route"
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Connection Test Button + Live Status Badge */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="pt-4 border-t flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                {omniTestResult ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      style={
                        omniTestResult.status === 'connected'
                          ? {
                              backgroundColor: 'var(--md-success-container)',
                              color: 'var(--md-on-success-container)',
                            }
                          : omniTestResult.status === 'fallback'
                            ? {
                                backgroundColor: 'var(--md-primary-container)',
                                color: 'var(--md-on-primary-container)',
                              }
                            : {
                                backgroundColor: 'var(--md-error-container)',
                                color: 'var(--md-on-error-container)',
                              }
                      }
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      {omniTestResult.status === 'connected'
                        ? isEn
                          ? 'Connected'
                          : 'Terhubung'
                        : omniTestResult.status === 'fallback'
                          ? isEn
                            ? 'Fallback Active'
                            : 'Fallback Aktif'
                          : isEn
                            ? 'Failed'
                            : 'Gagal'}
                    </span>
                    <span
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs truncate"
                    >
                      {omniTestResult.message}
                    </span>
                  </div>
                ) : (
                  <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                    {isEn
                      ? 'Test endpoint reachability & Gemini fallback readiness.'
                      : 'Uji jangkauan endpoint OmniRoute dan kesiapan fallback Gemini.'}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={isTestingOmni}
                onClick={() => void handleRunConnectionTest()}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[38px] px-4 rounded-full text-xs font-medium inline-flex items-center gap-1.5 shrink-0 m3-transition m3-pressable hover:opacity-95 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTestingOmni ? 'animate-spin' : ''}`} />
                <span>
                  {isTestingOmni
                    ? isEn
                      ? 'Testing...'
                      : 'Menguji...'
                    : isEn
                      ? 'Test Connection'
                      : 'Uji Koneksi'}
                </span>
              </button>
            </div>
          </section>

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
                    className="min-h-[34px] px-3 rounded-xl text-[11px] font-medium inline-flex items-center gap-1 shrink-0 nawak-row-interactive m3-pressable"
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

    const featuredHighlights = [
      {
        title: 'NawakNgobrol & Smart Agent',
        desc: 'Asisten percakapan responsif dengan Thinking Steps, lampiran berkas, & draf artifact instan.',
      },
      {
        title: 'NawakStudio Multi-File',
        desc: 'Workspace pembuatan aplikasi Android Kotlin, Web App, dan editor kode interaktif.',
      },
      {
        title: 'NawakVoice 120Hz',
        desc: 'Komunikasi suara real-time dengan SpeechRecognizer & respons audio natural.',
      },
      {
        title: 'Nawak Clone (11-Stage Pipeline)',
        desc: 'Otomatisasi 11 tahap berurutan dari Recon, Architect, Build, Test hingga Deploy di latar belakang.',
      },
      {
        title: 'Material You & 34 Gaya Ikon',
        desc: 'Tema warna dinamis adaptif Android 17 (API 37) lengkap dengan 10 pilihan Bahasa Pintar.',
      },
    ];

    return (
      <div className="space-y-4">
        {/* Card 1: Tentang NawakAi + APK / PWA Updater */}
        {renderVersionUpdaterCard()}

        {/* Card 2: Fitur Unggulan NawakAi */}
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[28px] border p-5 sm:p-6 space-y-3.5 nawak-card-surface"
        >
          <div className="flex items-center gap-2.5">
            <Layers style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
            <h3
              style={{ color: 'var(--md-primary)' }}
              className="font-display font-semibold text-sm"
            >
              {copy.featuredCapabilities}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {featuredHighlights.map((feat) => (
              <div
                key={feat.title}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-3.5 rounded-2xl border space-y-1"
              >
                <div className="text-xs font-semibold">{feat.title}</div>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Clean FEEDBACK Menu (Report a bug & Send feedback rows) */}
        <div className="space-y-2 pt-1">
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="px-2 text-[11px] font-bold tracking-wider uppercase"
          >
            {copy.feedbackSectionTitle}
          </div>
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[26px] border overflow-hidden nawak-card-surface"
          >
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                void triggerHapticLight(reducedMotion);
                setFeedbackText('');
                setBugCategory('UI / Tampilan');
                setFeedbackModalKind('bug');
              }}
              className="w-full min-h-[58px] px-4 py-3 text-left flex items-center justify-between gap-3 nawak-row-interactive m3-transition m3-pressable touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    color: 'var(--md-error)',
                  }}
                  className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                >
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{copy.reportBugTitle}</div>
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-[11px] truncate"
                  >
                    {copy.reportBugSubtitle}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {(settings.bugReports?.length ?? 0) > 0 && (
                  <span
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs font-mono"
                  >
                    {settings.bugReports?.length}
                  </span>
                )}
                <ChevronRight
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="w-4 h-4 shrink-0"
                />
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                void triggerHapticLight(reducedMotion);
                setFeedbackText('');
                setFeedbackModalKind('feedback');
              }}
              style={{ borderColor: 'var(--md-divider)' }}
              className="w-full min-h-[58px] px-4 py-3 text-left flex items-center justify-between gap-3 border-t nawak-row-interactive m3-transition m3-pressable touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    color: 'var(--md-primary)',
                  }}
                  className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{copy.sendFeedbackTitle}</div>
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-[11px] truncate"
                  >
                    {copy.sendFeedbackSubtitle}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {(settings.feedbackDrafts?.length ?? 0) > 0 && (
                  <span
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs font-mono"
                  >
                    {settings.feedbackDrafts.length}
                  </span>
                )}
                <ChevronRight
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="w-4 h-4 shrink-0"
                />
              </div>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                void triggerHapticLight(reducedMotion);
                replayOnboarding();
              }}
              style={{ borderColor: 'var(--md-divider)' }}
              className="w-full min-h-[58px] px-4 py-3 text-left flex items-center justify-between gap-3 border-t nawak-row-interactive m3-transition m3-pressable touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    color: 'var(--md-success)',
                  }}
                  className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{copy.onboardingReplayTitle}</div>
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-[11px] truncate"
                  >
                    {copy.onboardingReplaySubtitle}
                  </div>
                </div>
              </div>
              <ChevronRight
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="w-4 h-4 shrink-0"
              />
            </button>
          </div>
        </div>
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
        <h1 className="font-display text-[clamp(1.375rem,3vw,1.625rem)] font-bold tracking-tight">
          {copy.settingsTitle}
        </h1>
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
              data-selected={activeSection === 'account' ? 'true' : 'false'}
              onClick={(e) => {
                e.currentTarget.blur();
                handleSelectCategory('account');
              }}
              style={{ color: 'var(--md-on-surface)' }}
              className="w-full min-h-[54px] px-4 py-3 text-left flex items-center justify-between gap-3 m3-transition m3-pressable nawak-row-interactive nawak-settings-row touch-manipulation"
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
                  {onboarding.nickname || copy.localMemberLabel}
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
              data-selected={activeSection === 'personalization' ? 'true' : 'false'}
              onClick={(e) => {
                e.currentTarget.blur();
                handleSelectCategory('personalization');
              }}
              style={{ color: 'var(--md-on-surface)' }}
              className="w-full min-h-[58px] px-4 py-3 text-left flex items-center justify-between gap-3 m3-transition m3-pressable nawak-row-interactive nawak-settings-row touch-manipulation"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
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
                  data-selected={active ? 'true' : 'false'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleSelectCategory(cat.id);
                  }}
                  style={{
                    borderColor: 'var(--md-divider)',
                    color: 'var(--md-on-surface)',
                  }}
                  className={`w-full min-h-[54px] px-4 py-2.5 text-left flex items-center justify-between gap-3 m3-transition m3-pressable nawak-row-interactive nawak-settings-row touch-manipulation ${
                    idx > 0 ? 'border-t' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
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
        </div>

        <div className={`${mobileDetailOpen ? 'block' : 'hidden md:block'} md:col-span-7 space-y-3`}>
          {/* Quick section switcher on mobile so no back arrow is needed */}
          <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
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
              {copy.allLabel}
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

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {confirmClearModal && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                onClick={() => setConfirmClearModal(false)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[120] backdrop-blur-md flex items-center justify-center p-4"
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
                  <h3 className="font-display font-bold text-lg">Reset semua data ruang kerja?</h3>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
                    Seluruh percakapan baru, project NawakStudio, dan riwayat tugas akan dikembalikan
                    ke kondisi awal.
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClearModal(false)}
                      style={{
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[44px] px-4 rounded-xl border text-sm font-medium nawak-row-interactive"
                    >
                      {copy.cancel}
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

            {feedbackModalKind && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                onClick={() => setFeedbackModalKind(null)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[120] backdrop-blur-md flex items-center justify-center p-4"
              >
                <motion.form
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 12 }}
                  transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!feedbackText.trim()) return;
                    if (feedbackModalKind === 'bug') {
                      submitBugReport(bugCategory, feedbackText);
                    } else {
                      submitFeedback(feedbackText);
                    }
                    setFeedbackText('');
                    setFeedbackModalKind(null);
                  }}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full max-w-md rounded-[28px] border p-5 sm:p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        style={{
                          backgroundColor:
                            feedbackModalKind === 'bug'
                              ? 'var(--md-error-container)'
                              : 'var(--md-primary-container)',
                          color:
                            feedbackModalKind === 'bug'
                              ? 'var(--md-on-error-container)'
                              : 'var(--md-on-primary-container)',
                        }}
                        className="w-10 h-10 rounded-2xl inline-flex items-center justify-center shrink-0"
                      >
                        {feedbackModalKind === 'bug' ? (
                          <AlertTriangle className="w-5 h-5" />
                        ) : (
                          <MessageSquarePlus className="w-5 h-5" />
                        )}
                      </span>
                      <div>
                        <h3 className="font-display font-bold text-base">
                          {feedbackModalKind === 'bug'
                            ? copy.reportBugTitle
                            : copy.sendFeedbackTitle}
                        </h3>
                        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                          NawakAi v{APP_CURRENT_VERSION} · Build {APP_VERSION_CODE}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFeedbackModalKind(null)}
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {feedbackModalKind === 'bug' && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold block">Kategori Masalah</span>
                      <div className="flex flex-wrap gap-1.5">
                        {['UI / Tampilan', 'NawakVoice', 'NawakStudio', 'Performa', 'Lainnya'].map(
                          (cat) => {
                            const selected = bugCategory === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setBugCategory(cat)}
                                style={
                                  selected
                                    ? {
                                        backgroundColor: 'var(--md-primary)',
                                        color: 'var(--md-on-primary)',
                                      }
                                    : {
                                        backgroundColor: 'var(--md-surface-container)',
                                        color: 'var(--md-on-surface-variant)',
                                        borderColor: 'var(--md-outline-variant)',
                                      }
                                }
                                className="min-h-[32px] px-3 rounded-full border border-transparent text-xs font-medium m3-transition"
                              >
                                {cat}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  <textarea
                    rows={4}
                    autoFocus
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder={
                      feedbackModalKind === 'bug'
                        ? 'Jelaskan kronologi bug atau bagian layar yang bermasalah...'
                        : 'Bagikan ide fitur baru atau masukan pengalaman Anda...'
                    }
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-full p-3.5 rounded-2xl border text-sm focus:outline-none"
                  />

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setFeedbackModalKind(null)}
                      style={{
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[42px] px-4 rounded-xl border text-xs font-medium nawak-row-interactive"
                    >
                      {copy.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={!feedbackText.trim()}
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="min-h-[42px] px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 m3-pressable"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{copy.sendLabel}</span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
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
    settings,
    updateSettings,
    showToast,
    conversations,
    projects,
    tasks,
    navigate,
    reducedMotion,
    activeLanguage,
  } = useApp();

  const copy = COPY[activeLanguage];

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
              {onboarding.nickname || 'Pengguna NawakAi'}
            </h1>
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5 truncate">
              Palet {activeColorTheme.name} · Ikon {activeIconStyle.name}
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
            className="min-h-[42px] px-4 rounded-2xl border text-xs font-medium inline-flex items-center gap-2 nawak-row-interactive m3-transition m3-pressable"
          >
            <RotateCcw style={{ color: 'var(--md-primary)' }} className="w-3.5 h-3.5" />
            {copy.onboardingReplayTitle}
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

      {/* Palet Maskot Android 17 (ProfileView -> Pengaturan) */}
      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="p-4 sm:p-5 rounded-[26px] border space-y-3 nawak-card-surface"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Palette style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
            <span className="font-display font-semibold text-sm truncate">
              Palet Maskot &amp; Dynamic Color
            </span>
          </div>
          <span
            style={{ color: 'var(--md-primary)' }}
            className="text-[11px] font-mono font-semibold shrink-0"
          >
            {settings.mascotPalette === 'auto' ? 'Auto System' : settings.mascotPalette}
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {MASCOT_PALETTE_OPTIONS.map((preset) => {
            const selected = (settings.mascotPalette ?? 'auto') === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateSettings({ mascotPalette: preset.id });
                  showToast(`Palet Maskot: ${preset.label}`);
                }}
                style={{
                  backgroundColor: selected
                    ? 'var(--md-surface-container-highest)'
                    : 'var(--md-surface-container)',
                  borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[50px] px-2 py-1.5 rounded-2xl border flex flex-col items-center justify-center gap-1 text-center m3-transition m3-pressable touch-manipulation"
              >
                <span
                  className="w-4 h-4 rounded-full shadow-xs shrink-0"
                  style={{ background: preset.gradient }}
                />
                <span className="text-[11px] font-medium truncate max-w-full">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Pengaturan (Settings) di dalam Menu Profile */}
      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          void triggerHapticLight(reducedMotion);
          navigate('settings');
        }}
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="w-full p-4 sm:p-5 rounded-[26px] border flex items-center justify-between gap-3 text-left nawak-row-interactive m3-transition m3-pressable nawak-card-surface"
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
              {copy.settingsTitle}
            </div>
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs truncate mt-0.5"
            >
              Tema Material You, OmniRoute, bahasa, suara, data &amp; pembaruan APK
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
  const { settings, submitFeedback, submitBugReport, replayOnboarding, activeLanguage } = useApp();
  const [feedbackText, setFeedbackText] = useState('');
  const [mode, setMode] = useState<'feedback' | 'bug'>('feedback');
  const copy = COPY[activeLanguage];

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="hidden lg:block">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {copy.navAbout}
        </h1>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm mt-1">
          NawakAi v{APP_CURRENT_VERSION} · Android 17 Material You &amp; Material 3 Expressive.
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
        <h2 className="font-display font-bold text-base">Fitur Unggulan NawakAi</h2>
        <ul
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="space-y-2 text-sm list-disc pl-5"
        >
          <li>NawakNgobrol, NawakStudio multi-file, dan NawakVoice 120Hz terintegrasi.</li>
          <li>Nawak Clone dengan pipeline 11-tahap otomatis dari Recon hingga Deploy.</li>
          <li>Material You Dynamic Color Android 17 (API 37), 34 gaya ikon &amp; 10 Bahasa Pintar.</li>
        </ul>
        <button
          type="button"
          onClick={replayOnboarding}
          style={{
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="min-h-[42px] px-4 rounded-xl border text-xs font-medium nawak-row-interactive m3-transition m3-pressable"
        >
          {copy.onboardingReplayTitle}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!feedbackText.trim()) return;
          if (mode === 'bug') {
            submitBugReport('Umum', feedbackText);
          } else {
            submitFeedback(feedbackText);
          }
          setFeedbackText('');
        }}
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="p-6 rounded-[28px] border space-y-4 nawak-card-surface"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base">
            {mode === 'bug' ? copy.reportBugTitle : copy.sendFeedbackTitle}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode('feedback')}
              style={
                mode === 'feedback'
                  ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                  : { backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface-variant)' }
              }
              className="px-3 py-1 rounded-full text-xs font-medium"
            >
              Masukan
            </button>
            <button
              type="button"
              onClick={() => setMode('bug')}
              style={
                mode === 'bug'
                  ? { backgroundColor: 'var(--md-error)', color: 'var(--md-on-error)' }
                  : { backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface-variant)' }
              }
              className="px-3 py-1 rounded-full text-xs font-medium"
            >
              Bug
            </button>
          </div>
        </div>
        <textarea
          rows={3}
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          placeholder={
            mode === 'bug'
              ? 'Jelaskan detail kendala atau bug yang Anda temui...'
              : 'Tulis masukan, saran fitur, atau catatan pengalaman...'
          }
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
          {mode === 'bug' ? copy.reportBugTitle : copy.sendFeedbackTitle}
        </button>

        {settings.feedbackDrafts.length > 0 && (
          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="pt-3 border-t space-y-2"
          >
            <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
              Masukan terkirim ({settings.feedbackDrafts.length}):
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
