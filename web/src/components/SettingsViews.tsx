import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleUser,
  Columns2,
  Database,
  Download,
  ExternalLink,
  Globe,
  HelpCircle,
  History,
  Keyboard,
  Layers,
  Link2,
  ListFilter,
  Lock,
  LogOut,
  MessageSquare,
  MessageSquarePlus,
  Mic,
  Palette,
  Pencil,
  Phone,
  Pipette,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SquarePlus,
  SunMoon,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { APP_COLOR_THEMES, APP_ICON_STYLES } from '../data/appData';
import { APP_CURRENT_VERSION, APP_VERSION_CODE } from '../services/intentRouter';
import {
  getDefaultOmniRouteBaseUrl,
  testOmniRouteConnection,
  type OmniRouteHealthResult,
} from '../services/omnirouteService';
import {
  bffClient,
  hasBffAuthSession,
  type MemoryStatus,
} from '../services/bffClient';
import { useApp } from '../state/AppContext';
import { MATERIAL_YOU_WALLPAPER_SEEDS } from '../theme/tokens';
import type {
  AppIconGroup,
  MascotPalettePreset,
  RoutingStrategy,
  SettingsSection,
  ThemeMode,
} from '../types/nawakai';
import { COPY, LANGUAGE_OPTIONS } from '../utils/i18n';
import { isNativeApp, openExternalUrl, triggerHapticLight } from '../utils/nativeBridge';
import { NawakAppIcon } from './MascotAvatar';
import { PWAInstallButton } from './PWAInstallBanner';
import { VoiceSettingsContent } from './VoiceSettingsSheet';

interface M3SwitchProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  reducedMotion?: boolean;
  disabled?: boolean;
}

const M3Switch: React.FC<M3SwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  reducedMotion = false,
  disabled = false,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    aria-disabled={disabled || undefined}
    disabled={disabled}
    onClick={() => {
      if (disabled) return;
      void triggerHapticLight(reducedMotion);
      onChange();
    }}
    style={{
      backgroundColor: checked ? 'var(--md-primary)' : 'var(--md-surface-container-highest)',
      borderColor: checked ? 'var(--md-primary)' : 'var(--md-outline)',
    }}
    className={`relative w-[52px] h-[32px] rounded-full border inline-flex items-center shrink-0 m3-transition touch-manipulation ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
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
  { id: 'auto', label: 'Otomatis Sistem', gradient: 'linear-gradient(135deg, #4f6df5, #9d50bb)' },
  { id: 'ocean', label: 'Samudra', gradient: 'linear-gradient(135deg, #3b82f6, #06b6d4)' },
  { id: 'sakura', label: 'Sakura', gradient: 'linear-gradient(135deg, #ec4899, #a855f7)' },
  { id: 'emerald', label: 'Zamrud', gradient: 'linear-gradient(135deg, #10b981, #14b8a6)' },
  { id: 'amber', label: 'Amber', gradient: 'linear-gradient(135deg, #f59e0b, #f97316)' },
  { id: 'plasma', label: 'Plasma', gradient: 'linear-gradient(135deg, #7c3aed, #ec4899)' },
  { id: 'burgundy', label: 'Burgundi', gradient: 'linear-gradient(135deg, #4A0E23, #B23A5A, #F2B6C6)' },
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
    exportAppData,
    clearAllAppData,
    replayOnboarding,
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
    conversations,
    projects,
    tasks,
    submitFeedback,
    submitBugReport,
    navigate,
    goBack,
    registerBackInterceptor,
  } = useApp();

  const [confirmClearModal, setConfirmClearModal] = useState(false);
  const [notifConfirmSheet, setNotifConfirmSheet] = useState(false);
  const [priorityInfoModal, setPriorityInfoModal] = useState(false);
  const [feedbackModalKind, setFeedbackModalKind] = useState<'bug' | 'feedback' | null>(null);
  const [bugCategory, setBugCategory] = useState('UI / Tampilan');
  const [feedbackText, setFeedbackText] = useState('');
  const [iconGroupFilter, setIconGroupFilter] = useState<
    'all' | 'signature' | Extract<AppIconGroup, 'sky' | 'slate' | 'twilight' | 'elan'>
  >('all');
  const [isTestingOmni, setIsTestingOmni] = useState(false);
  const [omniTestResult, setOmniTestResult] = useState<OmniRouteHealthResult | null>(null);
  const [settingsSearchMode, setSettingsSearchMode] = useState(false);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');
  const [memoryEligible, setMemoryEligible] = useState<boolean>(() => hasBffAuthSession());
  const [memoryStatus, setMemoryStatus] = useState<MemoryStatus | null>(null);
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memoryBusy, setMemoryBusy] = useState(false);
  const [memoryDeletingId, setMemoryDeletingId] = useState<string | null>(null);
  const [memoryClearArmed, setMemoryClearArmed] = useState(false);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const settingsSearchInputRef = useRef<HTMLInputElement | null>(null);
  const settingsScrollRef = useRef<HTMLDivElement | null>(null);

  const copy = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';
  const [inlineStatus, setInlineStatus] = useState<string | null>(null);
  const inlineStatusTimerRef = useRef<number | null>(null);
  const flashInlineStatus = useCallback((msg: string) => {
    setInlineStatus(msg);
    if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    inlineStatusTimerRef.current = window.setTimeout(() => setInlineStatus(null), 2600);
  }, []);
  useEffect(() => {
    return () => {
      if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    settingsScrollRef.current?.scrollTo({ top: 0 });
  }, [mobileDetailOpen, activeSection]);

  const memoryErrorMessage = useCallback(
    (err: unknown): string => {
      if (err instanceof Error && err.message === 'AUTH_REQUIRED') {
        return isEn
          ? 'Sign in with an account to use personal memory.'
          : 'Masuk dengan akun untuk mengaktifkan memori pribadi.';
      }
      if (err instanceof Error && err.message.trim()) return err.message;
      return isEn
        ? 'Could not reach the memory service. Please try again.'
        : 'Layanan memori tidak terjangkau. Silakan coba lagi.';
    },
    [isEn]
  );

  // Muat status memori setiap bagian Privasi dibuka (sesi bisa berubah).
  // updateSettings sengaja tidak jadi dependensi: fungsinya dibuat ulang tiap
  // render dan akan memicu fetch berulang.
  useEffect(() => {
    if (activeSection !== 'privacy') return;
    const eligible = hasBffAuthSession();
    setMemoryEligible(eligible);
    setMemoryClearArmed(false);
    if (!eligible) {
      setMemoryStatus(null);
      setMemoryError(null);
      return;
    }
    let cancelled = false;
    setMemoryLoading(true);
    setMemoryError(null);
    bffClient
      .getMemory()
      .then((status) => {
        if (cancelled) return;
        setMemoryStatus(status);
        updateSettings({ memoryOptIn: status.enabled });
      })
      .catch((err: unknown) => {
        if (!cancelled) setMemoryError(memoryErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setMemoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const memoryEnabled = memoryStatus?.enabled ?? settings.memoryOptIn ?? false;

  const handleToggleMemory = async () => {
    if (!memoryEligible || memoryBusy || memoryLoading) return;
    const next = !memoryEnabled;
    setMemoryBusy(true);
    setMemoryError(null);
    setMemoryClearArmed(false);
    try {
      const consent = await bffClient.setMemoryConsent(next);
      updateSettings({ memoryOptIn: consent.enabled });
      if (consent.enabled) {
        const status = await bffClient.getMemory().catch(
          (): MemoryStatus => ({
            enabled: consent.enabled,
            storage: consent.storage,
            items: memoryStatus?.items ?? [],
          })
        );
        setMemoryStatus(status);
      } else {
        setMemoryStatus({ enabled: false, storage: consent.storage, items: [] });
      }
    } catch (err) {
      // Toggle tidak berubah (tetap pada nilai sebelum ketuk) bila gagal.
      setMemoryError(memoryErrorMessage(err));
    } finally {
      setMemoryBusy(false);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    if (memoryDeletingId || memoryBusy) return;
    setMemoryDeletingId(id);
    setMemoryError(null);
    try {
      await bffClient.deleteMemory(id);
      setMemoryStatus((prev) =>
        prev ? { ...prev, items: prev.items.filter((item) => item.id !== id) } : prev
      );
    } catch (err) {
      setMemoryError(memoryErrorMessage(err));
    } finally {
      setMemoryDeletingId(null);
    }
  };

  const handleClearMemories = async () => {
    if (memoryBusy || memoryDeletingId) return;
    if (!memoryClearArmed) {
      setMemoryClearArmed(true);
      return;
    }
    setMemoryBusy(true);
    setMemoryError(null);
    try {
      const res = await bffClient.clearMemories();
      setMemoryStatus((prev) => ({
        enabled: prev?.enabled ?? memoryEnabled,
        storage: res.storage,
        items: [],
      }));
      setMemoryClearArmed(false);
    } catch (err) {
      setMemoryError(memoryErrorMessage(err));
      setMemoryClearArmed(false);
    } finally {
      setMemoryBusy(false);
    }
  };

  useEffect(() => {
    if (!settingsSearchMode) return;
    const timer = window.setTimeout(() => {
      settingsSearchInputRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [settingsSearchMode]);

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
    if (!confirmClearModal && !feedbackModalKind && !notifConfirmSheet && !priorityInfoModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmClearModal(false);
        setFeedbackModalKind(null);
        setNotifConfirmSheet(false);
        setPriorityInfoModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearModal, feedbackModalKind, notifConfirmSheet, priorityInfoModal]);

  useEffect(() => {
    if (
      !confirmClearModal &&
      !feedbackModalKind &&
      !notifConfirmSheet &&
      !priorityInfoModal &&
      !settingsSearchMode
    ) {
      return;
    }
    return registerBackInterceptor(() => {
      if (confirmClearModal) {
        setConfirmClearModal(false);
        return true;
      }
      if (feedbackModalKind) {
        setFeedbackModalKind(null);
        return true;
      }
      if (notifConfirmSheet) {
        setNotifConfirmSheet(false);
        return true;
      }
      if (priorityInfoModal) {
        setPriorityInfoModal(false);
        return true;
      }
      if (settingsSearchMode) {
        setSettingsSearchMode(false);
        setSettingsSearchQuery('');
        return true;
      }
      return false;
    });
  }, [
    confirmClearModal,
    feedbackModalKind,
    notifConfirmSheet,
    priorityInfoModal,
    settingsSearchMode,
    registerBackInterceptor,
  ]);

  const iconFilterPills: {
    id: typeof iconGroupFilter;
    label: string;
    count: number;
  }[] = useMemo(
    () => [
      { id: 'all', label: copy.allLabel, count: APP_ICON_STYLES.length },
      {
        id: 'signature',
        label: 'Khas',
        count: APP_ICON_STYLES.filter(
          (i) => i.group === 'master' || i.group === 'gradient' || i.group === 'unique'
        ).length,
      },
      {
        id: 'sky',
        label: 'Langit',
        count: APP_ICON_STYLES.filter((i) => i.group === 'sky').length,
      },
      {
        id: 'slate',
        label: 'Batu',
        count: APP_ICON_STYLES.filter((i) => i.group === 'slate').length,
      },
      {
        id: 'twilight',
        label: 'Senja',
        count: APP_ICON_STYLES.filter((i) => i.group === 'twilight').length,
      },
      {
        id: 'elan',
        label: 'Elegan',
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
      subtitle: `${onboarding.themeMode === 'system' ? 'Sistem' : onboarding.themeMode === 'light' ? 'Terang' : 'Gelap'} · ${activeColorTheme.name} · ${activeIconStyle.name}`,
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
      subtitle: settings.omniRouteEnabled
        ? isEn
          ? 'Smart Routing On'
          : 'Routing Otomatis · Siap'
        : isEn
          ? 'Fallback Mode'
          : 'Mode Cadangan',
      icon: <Link2 className="w-4 h-4" />,
    },
    {
      id: 'about',
      label: copy.navAbout,
      subtitle: `v${APP_CURRENT_VERSION.replace(/-beta$/i, '')} · Build ${APP_VERSION_CODE}`,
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
    const json = exportAppData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nawakai-workspace-v${APP_CURRENT_VERSION}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashInlineStatus(isEn ? 'Workspace data exported.' : 'Data ruang kerja berhasil diekspor.');
  };

  const isCustomSeed = !MATERIAL_YOU_WALLPAPER_SEEDS.some(
    (s) => s.hex.toUpperCase() === settings.dynamicSeedHex.toUpperCase()
  );

  const cleanVersionLabel = `v${APP_CURRENT_VERSION.replace(/-beta$/i, '')} (Build ${APP_VERSION_CODE})`;

  const releaseNotesBullets = useMemo(() => {
    if (updateInfo?.isNewer && updateInfo.notes?.trim()) {
      const parsed = updateInfo.notes
        .split(/\r?\n/)
        .map((line) => line.replace(/^[\s\-*•]+/, '').trim())
        .filter((line) => line.length >= 6 && !line.startsWith('#') && !line.startsWith('http'))
        .slice(0, 4);
      if (parsed.length > 0) return parsed;
    }
    return isEn
      ? [
          'Clean About NawakAi redesign with live Android update notifications',
          'Divider-free Settings cards with soft rounded press feedback',
          'Centered Settings header & static in-flow search bar',
          'Pinned Studio projects unified in Pinned & full LIFO swipe-back',
        ]
      : [
          'Desain ulang Tentang NawakAi & notifikasi update APK di notification bar',
          'Menu Pengaturan bersih tanpa garis pemisah dengan highlight membulat halus',
          'Header Pengaturan simetris & search bar statis di dalam alur scroll',
          'Proyek Studio tersemat masuk ke Disematkan & perbaikan LIFO swipe-back',
        ];
  }, [isEn, updateInfo]);

  const lastCheckedDisplay = useMemo(() => {
    const match = updateStatusLabel.match(/·\s*(.+)$/);
    if (match?.[1]) return match[1].trim();
    if (isCheckingUpdate) return isEn ? 'Checking...' : 'Memeriksa...';
    return isEn ? 'Not checked yet' : 'Belum diperiksa';
  }, [isCheckingUpdate, isEn, updateStatusLabel]);

  const renderVersionUpdaterCard = () => {
    const hasUpdate = Boolean(updateInfo?.isNewer);
    const whatsNewVersion = hasUpdate && updateInfo
      ? `v${updateInfo.latestVersion}`
      : `v${APP_CURRENT_VERSION}`;

    return (
      <div className="space-y-4">
        {/* Centered Header & Short Description (About NASHIRA style) */}
        <div className="pt-2 pb-1 px-3 flex flex-col items-center text-center space-y-3">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
          <div className="space-y-1">
            <h2 className="font-display font-bold text-xl tracking-tight">NawakAi</h2>
            <p
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs sm:text-[13px] leading-relaxed max-w-sm"
            >
              {isEn
                ? 'Personal AI assistant & creative studio crafted for fast, calm, and responsive daily productivity.'
                : 'Asisten AI pribadi dan ruang kreasi untuk percakapan, desain, serta pengembangan aplikasi yang ringan dan responsif.'}
            </p>
          </div>
        </div>

        {/* Compact 3-Row Info Card */}
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[26px] p-1.5 space-y-0.5"
        >
          <div className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3">
            <span
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-[13.5px] font-medium"
            >
              Version
            </span>
            <span className="text-[13.5px] font-mono font-semibold tabular-nums">
              v{APP_CURRENT_VERSION} ({APP_VERSION_CODE})
            </span>
          </div>

          <div className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3">
            <span
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-[13.5px] font-medium"
            >
              Application ID
            </span>
            <span className="text-[13px] font-mono">com.nawakai.fsw</span>
          </div>

          <a
            href="https://github.com/itsmeferry/NawakAi"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (isNativeApp()) {
                e.preventDefault();
                void openExternalUrl('https://github.com/itsmeferry/NawakAi');
              }
            }}
            className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3 nawak-row-interactive touch-manipulation"
          >
            <span
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-[13.5px] font-medium"
            >
              Owner
            </span>
            <span
              style={{ color: 'var(--md-primary)' }}
              className="text-[13.5px] font-semibold inline-flex items-center gap-1.5"
            >
              <span>itsmeferry</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>
        </div>

        {/* App Updates (Update APK) Card */}
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[26px] p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="font-display font-semibold text-[15px]">
                App Updates (Update APK)
              </div>
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-mono tabular-nums"
              >
                {cleanVersionLabel}
              </div>
            </div>
            <span
              style={{
                backgroundColor:
                  hasUpdate || isDownloadingUpdate
                    ? 'var(--md-primary-container)'
                    : 'var(--md-surface-container-high)',
                color:
                  hasUpdate || isDownloadingUpdate
                    ? 'var(--md-on-primary-container)'
                    : 'var(--md-success)',
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              {isCheckingUpdate ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>{isEn ? 'Checking...' : 'Memeriksa...'}</span>
                </>
              ) : isDownloadingUpdate && otaProgress ? (
                <>
                  <Download className="w-3 h-3 animate-bounce" />
                  <span>{otaProgress.progress}%</span>
                </>
              ) : hasUpdate ? (
                <>
                  <Download className="w-3 h-3" />
                  <span>{isEn ? 'Update Available' : 'Update Tersedia'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Up to Date</span>
                </>
              )}
            </span>
          </div>

          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="text-xs flex items-center justify-between gap-2"
          >
            <span>Last checked</span>
            <span className="font-mono tabular-nums">{lastCheckedDisplay}</span>
          </div>

          {isDownloadingUpdate && otaProgress && (
            <div className="space-y-1.5">
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-[11px] flex items-center justify-between gap-2"
              >
                <span className="truncate">
                  {otaProgress.message ||
                    (isEn ? 'Downloading APK update...' : 'Mengunduh update APK...')}
                </span>
                <span className="font-mono tabular-nums shrink-0">{otaProgress.progress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/20 overflow-hidden">
                <div
                  style={{
                    width: `${Math.max(4, otaProgress.progress)}%`,
                    backgroundColor: 'var(--md-primary)',
                  }}
                  className="h-full rounded-full transition-all duration-200"
                />
              </div>
            </div>
          )}

          {/* Compact Checklist Box: Apa yang Baru */}
          <div
            style={{ backgroundColor: 'var(--md-surface-container)' }}
            className="rounded-2xl p-3.5 space-y-2"
          >
            <div className="text-xs font-semibold">
              {isEn ? `What's New (${whatsNewVersion})` : `Apa yang Baru (${whatsNewVersion})`}
            </div>
            <ul className="space-y-1.5">
              {releaseNotesBullets.map((item) => (
                <li
                  key={item}
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-[12px] leading-snug flex items-start gap-2"
                >
                  <Check
                    style={{ color: 'var(--md-primary)' }}
                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Single Full-Width Primary Pill Button */}
          {hasUpdate && updateInfo ? (
            isNativeApp() ? (
              <button
                type="button"
                disabled={isDownloadingUpdate}
                onClick={() => void installAppUpdate()}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="w-full min-h-[46px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity duration-150 active:opacity-80 disabled:opacity-60"
              >
                <Download className={`w-4 h-4 ${isDownloadingUpdate ? 'animate-bounce' : ''}`} />
                <span>
                  {isDownloadingUpdate
                    ? `${otaProgress?.progress ?? 0}%`
                    : isEn
                      ? 'Download & Install'
                      : 'Unduh & Pasang'}
                </span>
              </button>
            ) : (
              <a
                href={updateInfo.apkDownloadUrl || updateInfo.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="w-full min-h-[46px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity duration-150 active:opacity-80"
              >
                <Download className="w-4 h-4" />
                <span>{isEn ? 'Download & Install' : 'Unduh & Pasang'}</span>
              </a>
            )
          ) : (
            <button
              type="button"
              onClick={handleCheckUpdates}
              disabled={isCheckingUpdate}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="w-full min-h-[46px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity duration-150 active:opacity-80 hover:opacity-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
              <span>
                {isCheckingUpdate
                  ? isEn
                    ? 'Checking for Updates...'
                    : 'Memeriksa Update...'
                  : isEn
                    ? 'Check for Updates'
                    : 'Periksa Update Sekarang'}
              </span>
            </button>
          )}
        </div>

        <PWAInstallButton variant="card" />
      </div>
    );
  };

  const themeModeDisplayLabel =
    onboarding.themeMode === 'system'
      ? isEn
        ? 'System'
        : 'Sistem'
      : onboarding.themeMode === 'light'
        ? isEn
          ? 'Light'
          : 'Terang'
        : isEn
          ? 'Dark'
          : 'Gelap';

  const renderDetailContent = () => {
    if (activeSection === 'personalization') {
      return (
        <div className="space-y-4">
          {/* Card 1: Tampilan & Material You */}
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
                  {isEn ? 'Appearance & Material You' : 'Tampilan & Material You'}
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
                  { id: 'system', label: isEn ? 'System' : 'Sistem' },
                  { id: 'light', label: isEn ? 'Light' : 'Terang' },
                  { id: 'dark', label: isEn ? 'Dark' : 'Gelap' },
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
                    {isEn ? 'Material You Dynamic Color' : 'Warna Dinamis Material You'}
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
                ariaLabel="Aktifkan Warna Dinamis Material You"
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
            <div className="pt-2 space-y-2.5">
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
                  className="text-[11px] font-semibold shrink-0"
                >
                  {MASCOT_PALETTE_OPTIONS.find((p) => p.id === (settings.mascotPalette ?? 'auto'))?.label ?? 'Otomatis Sistem'}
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
                        flashInlineStatus(`Palet Maskot: ${preset.label}`);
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
                      backgroundColor: `color-mix(in srgb, ${activeTokens.surfaceContainerHigh} 84%, ${activeTokens.primaryContainer})`,
                      color: activeTokens.onSurface,
                    }}
                    className="px-3.5 py-2 rounded-[22px] text-xs font-medium"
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
            <div className="flex items-center justify-between gap-3 pt-1">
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
            <div className="flex items-center justify-between gap-3 pt-1">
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
            <div className="flex items-center justify-between gap-3 pt-1">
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
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <Keyboard style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-sm font-medium">
                    {isEn ? 'Enter Key Sends Message' : 'Kirim Pesan dengan Tombol Enter'}
                  </div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {isEn
                      ? 'Desktop: Enter sends (Shift+Enter for new line). Mobile touch keyboards always insert a new line.'
                      : 'Desktop: tekan Enter untuk kirim (Shift+Enter baris baru). Di HP/layar sentuh, Enter selalu membuat baris baru.'}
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
                  {isEn ? `App Icon (${APP_ICON_STYLES.length} Styles)` : `Ikon Aplikasi (${APP_ICON_STYLES.length} Gaya)`}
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
                      flashInlineStatus(`Ikon aplikasi diubah ke ${iconOpt.name}.`);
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
                flashInlineStatus(`${copy.smartLanguageTitle} diaktifkan.`);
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
                        flashInlineStatus(`Bahasa diubah ke ${lang.name}.`);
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
        <div className="space-y-4">
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[24px] p-5 sm:p-6 space-y-5"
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
                  ? 'Configure voice persona, voice preset, activation mode, speed, and audio devices.'
                  : 'Atur gaya bicara, karakter suara, aktivasi suara, kecepatan, serta perangkat audio NawakVoice.'}
              </p>
            </div>
            <VoiceSettingsContent />
          </section>

          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[26px] p-1.5 space-y-0.5 isolate"
          >
            <div className="px-3.5 py-3 rounded-2xl flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium">
                  {isEn ? 'Bluetooth Auto-Route (SCO / BLE)' : 'Auto-Route Headset Bluetooth (SCO / BLE)'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Automatically routes audio to connected Bluetooth headsets.'
                    : 'Otomatis alihkan audio ke headset Bluetooth saat tersambung.'}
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

            <div className="px-3.5 py-3 rounded-2xl flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-medium">
                  {isEn
                    ? 'Assistant Audio Focus'
                    : 'Fokus Audio Asisten (MODE_IN_COMMUNICATION)'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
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
          </section>
        </div>
      );
    }

    if (activeSection === 'notifications') {
      const handleToggleNotif = (key: 'notificationsEnabled' | 'taskAlertsEnabled' | 'autoCheckUpdates' | 'voiceScheduleRemindersEnabled', currentVal: boolean) => {
        const nextVal = !currentVal;
        updateSettings({ [key]: nextVal });
        if (
          key === 'notificationsEnabled' &&
          nextVal &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'default'
        ) {
          void Notification.requestPermission();
        }
        setNotifConfirmSheet(true);
      };

      const systemNotifRows = [
        {
          id: 'push',
          label: isEn ? 'Device Push Notifications' : 'Push Notification HP',
          icon: <Smartphone className="w-4 h-4" />,
          checked: settings.notificationsEnabled,
          onToggle: () => handleToggleNotif('notificationsEnabled', settings.notificationsEnabled),
        },
        {
          id: 'tasks',
          label: isEn ? 'Task & Agent Status' : 'Status Tugas & Agen',
          icon: <Sparkles className="w-4 h-4" />,
          checked: settings.taskAlertsEnabled,
          onToggle: () => handleToggleNotif('taskAlertsEnabled', settings.taskAlertsEnabled),
        },
        {
          id: 'ota',
          label: isEn ? 'Automatic APK Updates' : 'Pembaruan APK Otomatis',
          icon: <Download className="w-4 h-4" />,
          checked: settings.autoCheckUpdates,
          onToggle: () => handleToggleNotif('autoCheckUpdates', settings.autoCheckUpdates),
        },
        {
          id: 'voice_schedule',
          label: isEn ? 'NawakVoice & Schedule Reminders' : 'Pengingat NawakVoice & Jadwal',
          icon: <Mic className="w-4 h-4" />,
          checked: settings.voiceScheduleRemindersEnabled !== false,
          onToggle: () =>
            handleToggleNotif(
              'voiceScheduleRemindersEnabled',
              settings.voiceScheduleRemindersEnabled !== false
            ),
        },
      ];

      return (
        <div className="space-y-5">
          {/* Card 1: Notifikasi Sistem HP */}
          <div className="space-y-2">
            <h2
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-1.5 text-xs font-semibold"
            >
              {isEn ? 'System Notifications' : 'Notifikasi Sistem HP'}
            </h2>
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                color: 'var(--md-on-surface)',
              }}
              className="rounded-[26px] p-1.5 space-y-0.5 isolate"
            >
              {systemNotifRows.map((row) => (
                <div
                  key={row.id}
                  className="px-3.5 py-3 rounded-2xl flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      style={{
                        backgroundColor: 'var(--md-surface-container-high)',
                        color: 'var(--md-primary)',
                      }}
                      className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                    >
                      {row.icon}
                    </span>
                    <span className="text-[14.5px] font-medium truncate">{row.label}</span>
                  </div>
                  <M3Switch
                    checked={row.checked}
                    onChange={row.onToggle}
                    ariaLabel={row.label}
                    reducedMotion={reducedMotion}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Pengaturan Lainnya */}
          <div className="space-y-2">
            <h2
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-1.5 text-xs font-semibold"
            >
              {isEn ? 'Other Settings' : 'Pengaturan Lainnya'}
            </h2>
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                color: 'var(--md-on-surface)',
              }}
              className="rounded-[26px] p-1.5 space-y-0.5 isolate"
            >
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setPriorityInfoModal(true);
                }}
                className="w-full px-3.5 py-3 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    style={{
                      backgroundColor: 'var(--md-surface-container-high)',
                      color: 'var(--md-primary)',
                    }}
                    className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                  >
                    <ListFilter className="w-4 h-4" />
                  </span>
                  <span className="text-[14.5px] font-medium truncate">
                    {isEn ? 'Priority Categories' : 'Kategori Prioritas'}
                  </span>
                </div>
                <ChevronRight
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="w-4 h-4 shrink-0"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  navigate('history');
                }}
                className="w-full px-3.5 py-3 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    style={{
                      backgroundColor: 'var(--md-surface-container-high)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                  >
                    <History className="w-4 h-4" />
                  </span>
                  <span className="text-[14.5px] font-medium truncate">
                    {isEn ? 'Local Activity History' : 'Riwayat Aktivitas Lokal'}
                  </span>
                </div>
                <ChevronRight
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="w-4 h-4 shrink-0"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setConfirmClearModal(true);
                }}
                style={{ color: 'var(--md-error)' }}
                className="w-full px-3.5 py-3 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    style={{
                      backgroundColor: 'var(--md-error-container)',
                      color: 'var(--md-error)',
                    }}
                    className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </span>
                  <span className="text-[14.5px] font-medium truncate">
                    {isEn ? 'Clear Local Cache' : 'Bersihkan Cache Lokal'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-80" />
              </button>
            </div>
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
            className="w-full px-3 py-2.5 -mx-3 rounded-2xl flex items-center justify-between gap-3 text-left group nawak-row-interactive"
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
            className="w-full px-3 py-2.5 -mx-3 rounded-2xl flex items-center justify-between gap-3 text-left group nawak-row-interactive"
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

          <div className="pt-1 flex items-center justify-between gap-3">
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

          <div className="flex items-center justify-between gap-4 pt-1">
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

          <div className="pt-1 flex items-center justify-between gap-3">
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

          <div className="pt-1 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Database style={{ color: 'var(--md-primary)' }} className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold">
                    {isEn ? 'Personal memory (opt-in)' : 'Memori pribadi (opt-in)'}
                  </div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {isEn
                      ? 'NawakAi remembers personal context across sessions only if you turn this on. It is off by default and unused while disabled.'
                      : 'NawakAi mengingat konteks pribadi antar sesi hanya bila Anda mengaktifkannya. Nonaktif secara bawaan dan tidak dipakai saat mati.'}
                  </div>
                </div>
              </div>
              <M3Switch
                checked={memoryEnabled}
                onChange={() => void handleToggleMemory()}
                ariaLabel={isEn ? 'Personal memory (opt-in)' : 'Memori pribadi (opt-in)'}
                reducedMotion={reducedMotion}
                disabled={!memoryEligible || memoryLoading || memoryBusy}
              />
            </div>

            {!memoryEligible ? (
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                {isEn
                  ? 'Sign in with an account to enable personal memory.'
                  : 'Masuk dengan akun untuk mengaktifkan memori pribadi.'}
              </p>
            ) : memoryLoading ? (
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                {isEn ? 'Loading memory status...' : 'Memuat status memori...'}
              </p>
            ) : memoryStatus ? (
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                {memoryStatus.storage === 'supabase'
                  ? isEn
                    ? 'Storage: saved persistently on the server.'
                    : 'Penyimpanan: tersimpan persisten di server.'
                  : isEn
                    ? 'Storage: temporary server mode (not persistent yet, migration not run).'
                    : 'Penyimpanan: mode sementara server (belum persisten, migrasi belum dijalankan).'}
              </p>
            ) : null}

            {memoryError && (
              <p role="alert" style={{ color: 'var(--md-error)' }} className="text-xs font-medium">
                {memoryError}
              </p>
            )}

            {memoryEligible && memoryEnabled && memoryStatus && (
              <div className="space-y-2">
                {memoryStatus.items.length === 0 ? (
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                    {isEn ? 'No saved memories yet.' : 'Belum ada memori tersimpan.'}
                  </p>
                ) : (
                  <>
                    <ul className="space-y-2">
                      {memoryStatus.items.map((item) => (
                        <li
                          key={item.id}
                          style={{ backgroundColor: 'var(--md-surface-container)' }}
                          className="px-3 py-2.5 rounded-2xl flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs leading-relaxed break-words">{item.content}</div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11px] mt-1"
                            >
                              {item.category}
                              {item.createdAt ? ` · ${item.createdAt.slice(0, 10)}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={
                              isEn
                                ? `Delete memory: ${item.content}`
                                : `Hapus memori: ${item.content}`
                            }
                            disabled={memoryBusy || memoryDeletingId === item.id}
                            onClick={() => void handleDeleteMemory(item.id)}
                            style={{ color: 'var(--md-error)' }}
                            className="min-h-[32px] min-w-[32px] rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      disabled={memoryBusy || Boolean(memoryDeletingId)}
                      onClick={() => void handleClearMemories()}
                      style={{
                        backgroundColor: 'var(--md-error-container)',
                        color: 'var(--md-on-error-container)',
                      }}
                      className="min-h-[38px] px-4 rounded-full text-xs font-semibold m3-transition m3-pressable hover:opacity-90 disabled:opacity-40"
                    >
                      {memoryClearArmed
                        ? isEn
                          ? 'Tap again to delete all memories'
                          : 'Ketuk lagi untuk menghapus semua memori'
                        : isEn
                          ? 'Delete all memories'
                          : 'Hapus semua memori'}
                    </button>
                  </>
                )}
              </div>
            )}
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
          title: isEn ? 'Smart Auto' : 'Routing Otomatis',
          desc: isEn
            ? 'Automatically picks the best speed or depth for each request.'
            : 'Otomatis menyesuaikan kecepatan & kedalaman sesuai jenis tugas.',
        },
        {
          id: 'fast',
          title: isEn ? 'Fast & Light' : 'Cepat & Hemat',
          desc: isEn
            ? 'Prioritizes instant replies for daily chat and quick summaries.'
            : 'Prioritas respons cepat untuk obrolan harian dan ringkasan ringan.',
        },
        {
          id: 'quality',
          title: isEn ? 'Quality First' : 'Prioritas Kualitas',
          desc: isEn
            ? 'Uses deeper reasoning and structured multi-step drafting.'
            : 'Mengutamakan kedalaman analisis serta draf kode yang lebih detail.',
        },
      ];

      const handleRunConnectionTest = async () => {
        if (isTestingOmni) return;
        void triggerHapticLight(reducedMotion);
        setIsTestingOmni(true);
        try {
          const res = await testOmniRouteConnection(getDefaultOmniRouteBaseUrl(), '');
          setOmniTestResult(res);
          flashInlineStatus(res.message);
        } finally {
          setIsTestingOmni(false);
        }
      };

      const categoryLabel = (cat: string) => {
        switch (cat) {
          case 'omniroute':
            return 'routing';
          case 'files':
            return 'berkas';
          case 'voice':
            return 'suara';
          case 'system':
            return 'sistem';
          default:
            return cat;
        }
      };

      const formatActionName = (name: string) =>
        name
          .replace(/omniroute/gi, 'smart')
          .replace(/_?a2a/gi, '_stream')
          .replace(/_/g, ' ');

      return (
        <div className="space-y-4">
          {/* Card 1: Smart Routing & Workflow Configuration */}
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
                <Sparkles style={{ color: 'var(--md-primary)' }} className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display font-semibold text-sm sm:text-base truncate">
                    Smart Routing &amp; Workflow
                  </h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {isEn
                      ? 'Automatic AI workflow routing with seamless online and local backup.'
                      : 'Pengaturan jalur AI otomatis dengan cadangan lokal yang selalu siap.'}
                  </p>
                </div>
              </div>
              <M3Switch
                checked={settings.omniRouteEnabled}
                onChange={() =>
                  updateSettings({ omniRouteEnabled: !settings.omniRouteEnabled })
                }
                ariaLabel={isEn ? 'Enable Smart Routing' : 'Aktifkan Smart Routing'}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Routing Strategy Selector */}
            <div className="pt-1 space-y-2.5">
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
            <div className="flex items-center justify-between gap-4 pt-1">
              <div>
                <div className="text-sm font-semibold">
                  {isEn ? 'Show AI Path Info' : 'Tampilkan Info Jalur AI'}
                </div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  {isEn
                    ? 'Displays active workflow label and response mode on AI replies.'
                    : 'Menampilkan label workflow dan mode respons ringkas di balasan AI.'}
                </div>
              </div>
              <M3Switch
                checked={settings.showRouteInfo}
                onChange={() => updateSettings({ showRouteInfo: !settings.showRouteInfo })}
                ariaLabel="Tampilkan Info Jalur AI"
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Connection Test Button + Live Status Badge */}
            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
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
                            ? 'Backup Ready'
                            : 'Cadangan Aktif'
                          : isEn
                            ? 'Local Mode'
                            : 'Mode Lokal'}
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
                      ? 'Check server reachability and backup readiness.'
                      : 'Uji kesiapan koneksi layanan AI dan jalur cadangan otomatis.'}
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
                <Sparkles style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />
                <div>
                  <h2 className="font-display font-semibold text-sm sm:text-base">
                    Status Layanan &amp; Sinkronisasi
                  </h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                    Sinkronisasi pintar berjalan otomatis di latar belakang
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void refreshOmniRouteBackgroundSync('workmanager');
                  flashInlineStatus('Sinkronisasi latar belakang selesai diperbarui.');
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
                { label: 'Alat Aksi', val: String(omniRouteState.mcpToolsCount) },
                { label: 'Palet Tema', val: `${omniRouteState.paletteCount} Resmi` },
                { label: 'Mode Cerdas', val: 'Otomatis' },
                {
                  label: 'Warna Aksen',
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
                  Katalog {mcpTools.length} Alat Aksi NawakAi
                </h3>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Tersedia untuk asisten NawakAi dan integrasi perangkat Android 17.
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
                      <span className="text-xs font-semibold capitalize truncate">
                        {formatActionName(tool.name)}
                      </span>
                      <span
                        style={{
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                        }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase shrink-0"
                      >
                        {categoryLabel(tool.category)}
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
                    aria-label={`Uji ${formatActionName(tool.name)}`}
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

    return (
      <div className="space-y-4">
        {/* Clean About NASHIRA Style: Intro + 3-Row Info + App Updates */}
        {renderVersionUpdaterCard()}

        {/* Clean FEEDBACK Menu (Report a bug & Send feedback rows) */}
        <div className="space-y-2 pt-1">
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="px-1.5 text-xs font-semibold"
          >
            {copy.feedbackSectionTitle}
          </div>
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-[26px] p-1.5 space-y-0.5 isolate"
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
              className="w-full min-h-[58px] px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 nawak-row-interactive touch-manipulation"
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
              className="w-full min-h-[58px] px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 nawak-row-interactive touch-manipulation"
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
              className="w-full min-h-[58px] px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 nawak-row-interactive touch-manipulation"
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

  const categoryValueMap: Partial<Record<SettingsSection, string>> = {
    personalization: themeModeDisplayLabel,
    language: onboarding.language === 'auto' ? resolvedLanguageOption.badge : selectedLanguageOption.badge,
    notifications: settings.notificationsEnabled ? copy.activeLabel : copy.inactiveLabel,
    voice: `${settings.speechRate.toFixed(1)}x`,
    connected: settings.omniRouteEnabled ? (isEn ? 'Auto' : 'Otomatis') : (isEn ? 'Local' : 'Lokal'),
    about: `v${APP_CURRENT_VERSION.replace(/-beta$/i, '')}`,
  };

  const sectionGroups: { title: string; ids: SettingsSection[] }[] = [
    {
      title: isEn ? 'General' : 'Umum',
      ids: ['personalization', 'language', 'notifications'],
    },
    {
      title: isEn ? 'Voice & Assistant' : 'Suara & Asisten',
      ids: ['voice', 'connected'],
    },
    {
      title: isEn ? 'Security & Privacy' : 'Keamanan & Privasi',
      ids: ['privacy', 'data'],
    },
    {
      title: isEn ? 'About' : 'Tentang',
      ids: ['about'],
    },
  ];

  const activeCategoryMeta = categories.find((c) => c.id === activeSection) ?? categories[0];

  const SETTINGS_SEARCH_INDEX = useMemo<
    {
      id: string;
      section: SettingsSection;
      titleId: string;
      titleEn: string;
      subtitleId: string;
      subtitleEn: string;
      keywords: string[];
      icon: React.ReactNode;
      onOpen?: () => void;
    }[]
  >(
    () => [
      {
        id: 'sub-mascot-palette',
        section: 'personalization',
        titleId: 'Palet Maskot',
        titleEn: 'Mascot Palette',
        subtitleId: 'Personalisasi · Samudra, Sakura, Zamrud, Amber, Plasma',
        subtitleEn: 'Personalization · Ocean, Sakura, Emerald, Amber, Plasma',
        keywords: ['palet', 'maskot', 'mascot', 'palette', 'warna maskot', 'samudra', 'sakura', 'emerald', 'plasma'],
        icon: <Sparkles className="w-4 h-4" />,
      },
      {
        id: 'sub-theme-mode',
        section: 'personalization',
        titleId: 'Mode Tampilan (Terang, Gelap, Sistem)',
        titleEn: 'Appearance Mode (Light, Dark, System)',
        subtitleId: 'Personalisasi · Tema layar & mode malam',
        subtitleEn: 'Personalization · Screen theme & dark mode',
        keywords: ['tema', 'theme', 'dark', 'light', 'gelap', 'terang', 'sistem', 'system', 'tampilan'],
        icon: <SunMoon className="w-4 h-4" />,
      },
      {
        id: 'sub-material-you',
        section: 'personalization',
        titleId: 'Warna Material You & Seed Dinamis',
        titleEn: 'Material You Colors & Dynamic Seed',
        subtitleId: 'Personalisasi · Ekstraksi wallpaper Android 17',
        subtitleEn: 'Personalization · Android 17 dynamic color seeds',
        keywords: ['material you', 'warna', 'color', 'seed', 'hex', 'wallpaper', 'dinamis', 'dynamic'],
        icon: <Pipette className="w-4 h-4" />,
      },
      {
        id: 'sub-surface-style',
        section: 'personalization',
        titleId: 'Gaya Permukaan (Tonal / Glass)',
        titleEn: 'Surface Style (Tonal / Glass)',
        subtitleId: 'Personalisasi · Kedalaman kartu & efek kaca',
        subtitleEn: 'Personalization · Card depth & glass effect',
        keywords: ['permukaan', 'surface', 'glass', 'tonal', 'kaca', 'kartu', 'card'],
        icon: <Layers className="w-4 h-4" />,
      },
      {
        id: 'sub-app-icon',
        section: 'personalization',
        titleId: 'Gaya Ikon Aplikasi (34 Desain)',
        titleEn: 'App Icon Style (34 Designs)',
        subtitleId: 'Personalisasi · Ikon Khas, Langit, Batu, Senja & Elegan',
        subtitleEn: 'Personalization · Signature, Sky, Slate, Twilight & Elan',
        keywords: ['ikon', 'icon', 'logo', 'app icon', '34', 'langit', 'senja', 'elegan'],
        icon: <Palette className="w-4 h-4" />,
      },
      {
        id: 'sub-reduced-motion',
        section: 'personalization',
        titleId: 'Kurangi Gerakan (Reduced Motion)',
        titleEn: 'Reduced Motion',
        subtitleId: 'Personalisasi · Animasi transisi ringkas',
        subtitleEn: 'Personalization · Minimal transition animations',
        keywords: ['animasi', 'gerakan', 'motion', 'reduced motion', 'transisi'],
        icon: <RefreshCw className="w-4 h-4" />,
      },
      {
        id: 'sub-haptics',
        section: 'personalization',
        titleId: 'Umpan Balik Haptik (Getaran)',
        titleEn: 'Haptic Feedback',
        subtitleId: 'Personalisasi · Getaran halus saat mengetuk kontrol',
        subtitleEn: 'Personalization · Tactile feedback on touch',
        keywords: ['haptik', 'haptic', 'getar', 'getaran', 'vibrate', 'sentuh'],
        icon: <Smartphone className="w-4 h-4" />,
      },
      {
        id: 'sub-smart-language',
        section: 'language',
        titleId: 'Bahasa Pintar & Terjemahan (10 Bahasa)',
        titleEn: 'Smart Language & Locale (10 Languages)',
        subtitleId: 'Bahasa · Indonesia, English, Jawa, Melayu, Jepang, Korea',
        subtitleEn: 'Language · Auto detection & regional languages',
        keywords: ['bahasa', 'language', 'indonesia', 'english', 'melayu', 'jawa', 'jepang', 'korea', 'mandarin', 'arab', 'spanyol', 'auto'],
        icon: <Globe className="w-4 h-4" />,
      },
      {
        id: 'sub-voice-persona',
        section: 'voice',
        titleId: 'Persona NawakVoice (Santai, Fokus, Malam)',
        titleEn: 'NawakVoice Persona (Santai, Fokus, Malam)',
        subtitleId: 'NawakVoice · Gaya bicara & kepribadian asisten',
        subtitleEn: 'NawakVoice · Voice speaking style & tone',
        keywords: ['persona', 'gaya bicara', 'santai', 'fokus', 'malam', 'nawakvoice', 'suara'],
        icon: <Mic className="w-4 h-4" />,
      },
      {
        id: 'sub-voice-preset',
        section: 'voice',
        titleId: 'Karakter Suara (Nadia, Arga, Sena)',
        titleEn: 'Voice Character (Nadia, Arga, Sena)',
        subtitleId: 'NawakVoice · Pilihan timbre suara AI',
        subtitleEn: 'NawakVoice · AI voice timbre preset',
        keywords: ['karakter', 'nadia', 'arga', 'sena', 'preset', 'suara', 'voice'],
        icon: <Mic className="w-4 h-4" />,
      },
      {
        id: 'sub-voice-activation',
        section: 'voice',
        titleId: 'Mode Aktivasi Suara & Kecepatan Bicara',
        titleEn: 'Voice Activation Mode & Speech Rate',
        subtitleId: 'NawakVoice · Auto-listen, push-to-talk & 0.8x–1.4x',
        subtitleEn: 'NawakVoice · Hands-free listen & 0.8x–1.4x speed',
        keywords: ['aktivasi', 'kecepatan', 'speed', 'speech rate', 'hands-free', 'voice', 'bicara'],
        icon: <Mic className="w-4 h-4" />,
      },
      {
        id: 'sub-voice-calibration',
        section: 'voice',
        titleId: 'Kalibrasi Mikrofon & Perangkat Audio',
        titleEn: 'Microphone Calibration & Audio Devices',
        subtitleId: 'NawakVoice · Uji sensitivitas mic & output audio',
        subtitleEn: 'NawakVoice · Test mic level & audio output device',
        keywords: ['kalibrasi', 'mikrofon', 'mic', 'calibration', 'perangkat audio', 'speaker'],
        icon: <Mic className="w-4 h-4" />,
      },
      {
        id: 'sub-bluetooth-route',
        section: 'voice',
        titleId: 'Auto-Route Headset Bluetooth (SCO / BLE)',
        titleEn: 'Bluetooth Auto-Route (SCO / BLE)',
        subtitleId: 'NawakVoice · Alihkan audio ke headset nirkabel',
        subtitleEn: 'NawakVoice · Route audio to connected Bluetooth headset',
        keywords: ['bluetooth', 'headset', 'tws', 'earphone', 'sco', 'ble', 'route'],
        icon: <Mic className="w-4 h-4" />,
      },
      {
        id: 'sub-audio-focus',
        section: 'voice',
        titleId: 'Fokus Audio Asisten & Buka di Mode Suara',
        titleEn: 'Assistant Audio Focus & Open in Voice Mode',
        subtitleId: 'NawakVoice · MODE_IN_COMMUNICATION & startup suara',
        subtitleEn: 'NawakVoice · Communication audio routing & voice launch',
        keywords: ['fokus audio', 'audio focus', 'communication', 'mode suara', 'startup'],
        icon: <Mic className="w-4 h-4" />,
      },
      {
        id: 'sub-push-notif',
        section: 'notifications',
        titleId: 'Push Notification HP',
        titleEn: 'Mobile Push Notifications',
        subtitleId: 'Notifikasi · Peringatan real-time di bilah status',
        subtitleEn: 'Notifications · Real-time alerts on status bar',
        keywords: ['push', 'notifikasi', 'notification', 'alert', 'pemberitahuan'],
        icon: <Bell className="w-4 h-4" />,
      },
      {
        id: 'sub-task-notif',
        section: 'notifications',
        titleId: 'Status Tugas & Agen & Notifikasi Email/SMS',
        titleEn: 'Tasks & Agents Status & Email/SMS Alerts',
        subtitleId: 'Notifikasi · Progres Nawak Clone & ringkasan laporan',
        subtitleEn: 'Notifications · Nawak Clone alerts & digest updates',
        keywords: ['tugas', 'agen', 'task', 'agent', 'clone', 'email', 'sms', 'newsletter'],
        icon: <BellRing className="w-4 h-4" />,
      },
      {
        id: 'sub-ota-auto-update',
        section: 'notifications',
        titleId: 'Pembaruan APK Otomatis (GitHub OTA)',
        titleEn: 'Automatic APK Updates (GitHub OTA)',
        subtitleId: 'Notifikasi · Unduh & pasang APK terbaru di latar belakang',
        subtitleEn: 'Notifications · Silent background APK download & install',
        keywords: ['ota', 'apk', 'update', 'pembaruan', 'otomatis', 'github', 'install'],
        icon: <Download className="w-4 h-4" />,
      },
      {
        id: 'sub-omniroute',
        section: 'connected',
        titleId: 'Smart Routing OmniRoute & MCP Tools',
        titleEn: 'OmniRoute Smart Routing & MCP Tools',
        subtitleId: 'Layanan Terhubung · Proxy BFF, strategi combo & diagnostik',
        subtitleEn: 'Connected Services · BFF proxy, routing strategy & tools',
        keywords: ['omniroute', 'mcp', 'routing', 'proxy', 'server', 'endpoint', 'combo', 'fast', 'quality', 'workmanager'],
        icon: <Link2 className="w-4 h-4" />,
      },
      {
        id: 'sub-privacy-offline',
        section: 'privacy',
        titleId: 'Mode Offline & Privasi Penyimpanan Lokal',
        titleEn: 'Offline Mode & Local Storage Privacy',
        subtitleId: 'Privasi & Keamanan · Simpan riwayat di perangkat',
        subtitleEn: 'Privacy & Security · On-device history & offline fallback',
        keywords: ['privasi', 'privacy', 'offline', 'lokal', 'keamanan', 'security', 'riwayat'],
        icon: <Shield className="w-4 h-4" />,
      },
      {
        id: 'sub-permissions',
        section: 'privacy',
        titleId: 'Izin Mikrofon, Kamera & Penyimpanan',
        titleEn: 'Microphone, Camera & Storage Permissions',
        subtitleId: 'Privasi & Keamanan · Kontrol akses perangkat Android',
        subtitleEn: 'Privacy & Security · Device hardware permissions',
        keywords: ['izin', 'permission', 'kamera', 'camera', 'mikrofon', 'penyimpanan', 'storage'],
        icon: <Lock className="w-4 h-4" />,
      },
      {
        id: 'sub-export-data',
        section: 'data',
        titleId: 'Ekspor Data Workspace (JSON)',
        titleEn: 'Export Workspace Data (JSON)',
        subtitleId: 'Data & Kontrol · Cadangkan obrolan & proyek Studio',
        subtitleEn: 'Data & Controls · Back up chats and Studio projects',
        keywords: ['ekspor', 'export', 'json', 'backup', 'cadangan', 'data', 'unduh'],
        icon: <Database className="w-4 h-4" />,
      },
      {
        id: 'sub-replay-onboarding',
        section: 'data',
        titleId: 'Ulangi Pengenalan (Onboarding) & Reset Data',
        titleEn: 'Replay Onboarding & Clear Workspace',
        subtitleId: 'Data & Kontrol · Atur ulang wizard & hapus data lokal',
        subtitleEn: 'Data & Controls · Restart intro wizard or reset local state',
        keywords: ['onboarding', 'ulangi', 'reset', 'hapus', 'clear', 'workspace', 'cache'],
        icon: <RotateCcw className="w-4 h-4" />,
      },
      {
        id: 'sub-account-profile',
        section: 'account',
        titleId: 'Nama Panggilan & Profil Lokal',
        titleEn: 'Nickname & Local Profile',
        subtitleId: 'Akun · Ubah nama panggilan & pintasan profil',
        subtitleEn: 'Account · Edit display nickname & profile settings',
        keywords: ['akun', 'account', 'profil', 'profile', 'nama', 'nickname', 'panggilan'],
        icon: <User className="w-4 h-4" />,
      },
      {
        id: 'sub-about-check-update',
        section: 'about',
        titleId: 'Cek Pembaruan APK & Tentang NawakAi',
        titleEn: 'Check APK Updates & About NawakAi',
        subtitleId: `Tentang · v${APP_CURRENT_VERSION.replace(/-beta$/i, '')} (Build ${APP_VERSION_CODE}) & GitHub Releases`,
        subtitleEn: `About · v${APP_CURRENT_VERSION.replace(/-beta$/i, '')} (Build ${APP_VERSION_CODE}) & GitHub Releases`,
        keywords: ['tentang', 'about', 'versi', 'version', 'build', 'cek pembaruan', 'update', 'github', 'changelog'],
        icon: <HelpCircle className="w-4 h-4" />,
      },
      {
        id: 'sub-report-bug',
        section: 'about',
        titleId: 'Laporkan Bug & Kirim Masukan',
        titleEn: 'Report a Bug & Send Feedback',
        subtitleId: 'Tentang · Catat kendala aplikasi & saran fitur',
        subtitleEn: 'About · Submit bug report or feature feedback',
        keywords: ['bug', 'masukan', 'feedback', 'laporkan', 'report', 'error', 'kendala'],
        icon: <MessageSquarePlus className="w-4 h-4" />,
      },
    ],
    []
  );

  const filteredGranularSettings = useMemo(() => {
    const q = settingsSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return SETTINGS_SEARCH_INDEX.filter((item) => {
      const parentCat = categories.find((c) => c.id === item.section);
      const hay = `${item.titleId} ${item.titleEn} ${item.subtitleId} ${item.subtitleEn} ${
        parentCat?.label ?? ''
      } ${item.keywords.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [SETTINGS_SEARCH_INDEX, categories, settingsSearchQuery]);

  return (
    <div
      style={{ backgroundColor: 'var(--md-background)' }}
      className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col"
    >
      {/* Unified Floating Transparent Frosted Header + Top Gradient Fade */}
      <header
        style={{
          paddingTop:
            'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
        }}
        className="nawak-header-scrim pointer-events-none absolute inset-x-0 top-0 z-40 px-4 sm:px-6 pb-6"
      >
        <div className="w-full max-w-6xl mx-auto grid grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              if (mobileDetailOpen) {
                setMobileDetailOpen(false);
              } else if (settingsSearchMode) {
                setSettingsSearchMode(false);
                setSettingsSearchQuery('');
              } else {
                goBack();
              }
            }}
            aria-label={isEn ? 'Back' : 'Kembali'}
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
            }}
            className="pointer-events-auto w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.2)',
            }}
            className="pointer-events-auto justify-self-center h-9 px-4 rounded-full inline-flex items-center justify-center min-w-0 max-w-full"
          >
            <h1 className="font-display font-semibold text-[15px] tracking-tight text-center truncate whitespace-nowrap">
              <span className="md:hidden">
                {mobileDetailOpen ? activeCategoryMeta.label : copy.settingsTitle}
              </span>
              <span className="hidden md:inline">{copy.settingsTitle}</span>
            </h1>
          </div>

          <div className="w-10 h-10 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <div
        ref={settingsScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz pb-safe"
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+62px)] pb-10">
          {inlineStatus && (
            <div
              role="status"
              style={{
                backgroundColor: '#1e1f20',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="mb-4 px-3.5 py-2 rounded-2xl border text-xs font-medium inline-flex items-center gap-2"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{inlineStatus}</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Category List + Static In-Flow Search Bar */}
        <div
          className={`${mobileDetailOpen ? 'hidden md:block' : 'block'} md:col-span-5 space-y-5`}
        >
          {settingsSearchMode && settingsSearchQuery.trim() ? (
            filteredGranularSettings.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center gap-3">
                <span
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    color: 'var(--md-on-surface-variant)',
                  }}
                  className="w-12 h-12 rounded-2xl inline-flex items-center justify-center"
                >
                  <Search className="w-5 h-5" />
                </span>
                <p
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-sm font-medium"
                >
                  {isEn ? 'No matching settings' : 'Tidak ada pengaturan yang cocok'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="px-1.5 text-xs font-semibold"
                >
                  {isEn ? 'Matching settings' : 'Pengaturan yang cocok'}
                </div>
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="rounded-[26px] p-1.5 space-y-0.5 isolate"
                >
                  {filteredGranularSettings.map((item) => {
                    const active = activeSection === item.section && mobileDetailOpen;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-selected={active ? 'true' : 'false'}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          handleSelectCategory(item.section);
                          item.onOpen?.();
                        }}
                        style={{
                          color: 'var(--md-on-surface)',
                        }}
                        className="w-full min-h-[60px] px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 nawak-row-interactive nawak-settings-row touch-manipulation"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            style={{
                              backgroundColor: active
                                ? 'var(--md-primary-container)'
                                : 'var(--md-surface-container-high)',
                              color: active
                                ? 'var(--md-on-primary-container)'
                                : 'var(--md-on-surface)',
                            }}
                            className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                          >
                            {item.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[14.5px] font-medium leading-snug truncate">
                              {isEn ? item.titleEn : item.titleId}
                            </div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11.5px] truncate mt-0.5"
                            >
                              {isEn ? item.subtitleEn : item.subtitleId}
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
            )
          ) : (
            sectionGroups.map((group) => (
              <div key={group.title} className="space-y-2">
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="px-1.5 text-xs font-semibold"
                >
                  {group.title}
                </div>
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="rounded-[26px] p-1.5 space-y-0.5 isolate"
                >
                  {group.ids.map((id) => {
                    const cat = categories.find((c) => c.id === id);
                    if (!cat) return null;
                    const active = activeSection === cat.id;
                    const rightVal = categoryValueMap[cat.id];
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
                          color: 'var(--md-on-surface)',
                        }}
                        className="w-full min-h-[60px] px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 nawak-row-interactive nawak-settings-row touch-manipulation"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            style={{
                              backgroundColor: active
                                ? 'var(--md-primary-container)'
                                : 'var(--md-surface-container-high)',
                              color: active
                                ? 'var(--md-on-primary-container)'
                                : 'var(--md-on-surface)',
                            }}
                            className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                          >
                            {cat.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[14.5px] font-medium leading-snug truncate">
                              {cat.label}
                            </div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11.5px] truncate mt-0.5"
                            >
                              {cat.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {rightVal && (
                            <span
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-xs font-medium"
                            >
                              {rightVal}
                            </span>
                          )}
                          <ChevronRight
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="w-4 h-4 shrink-0"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}

          {/* Static In-Flow Settings Search Pill */}
          <div className="pt-1 pb-2">
            {!settingsSearchMode ? (
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setSettingsSearchMode(true);
                }}
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface-variant)',
                }}
                className="w-full min-h-[48px] px-4 rounded-full flex items-center gap-3 text-left shadow-sm m3-transition m3-pressable hover:brightness-95"
              >
                <Search className="w-[18px] h-[18px] shrink-0" />
                <span className="text-[14.5px] font-normal">
                  {isEn ? 'Search settings' : 'Cari pengaturan'}
                </span>
              </button>
            ) : (
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full min-h-[48px] px-1.5 rounded-full flex items-center gap-1.5 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setSettingsSearchMode(false);
                    setSettingsSearchQuery('');
                  }}
                  aria-label={isEn ? 'Close settings search' : 'Tutup pencarian pengaturan'}
                  style={{ color: 'var(--md-on-surface)' }}
                  className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 nawak-row-interactive"
                >
                  <ArrowLeft className="w-[18px] h-[18px]" />
                </button>
                <input
                  ref={settingsSearchInputRef}
                  type="text"
                  inputMode="search"
                  role="searchbox"
                  value={settingsSearchQuery}
                  onChange={(e) => setSettingsSearchQuery(e.target.value)}
                  placeholder={isEn ? 'Search settings' : 'Cari pengaturan'}
                  aria-label={isEn ? 'Search settings' : 'Cari pengaturan'}
                  style={{ color: 'var(--md-on-surface)' }}
                  className="flex-1 min-w-0 bg-transparent text-[14.5px] focus:outline-none placeholder:opacity-60"
                />
                {settingsSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsSearchQuery('');
                      settingsSearchInputRef.current?.focus();
                    }}
                    aria-label={isEn ? 'Clear search' : 'Bersihkan pencarian'}
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 nawak-row-interactive"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className={`${mobileDetailOpen ? 'block' : 'hidden md:block'} md:col-span-7 space-y-3`}>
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
                        clearAllAppData();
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
                    enterKeyHint="enter"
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

            {/* Confirmation Bottom-Sheet: "Pengaturan Diperbarui!" (Reference 3) */}
            {notifConfirmSheet && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                onClick={() => setNotifConfirmSheet(false)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[125] backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { y: 40, opacity: 0.95 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={reducedMotion ? undefined : { y: 36, opacity: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                  }
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    color: 'var(--md-on-surface)',
                    paddingBottom:
                      'calc(1.75rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
                  }}
                  className="relative w-full max-w-md rounded-t-[28px] sm:rounded-[28px] px-6 pt-8 text-center shadow-2xl space-y-4"
                >
                  <button
                    type="button"
                    onClick={() => setNotifConfirmSheet(false)}
                    aria-label={copy.closeLabel}
                    style={{
                      backgroundColor: 'var(--md-surface-container-high)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="absolute right-5 -top-5 sm:top-4 w-10 h-10 rounded-full shadow-md inline-flex items-center justify-center m3-transition m3-pressable"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-primary)',
                    }}
                    className="w-20 h-20 rounded-full mx-auto inline-flex items-center justify-center"
                  >
                    <BellRing className="w-9 h-9" />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-lg">
                      {isEn ? 'Settings Updated!' : 'Pengaturan Diperbarui!'}
                    </h3>
                    <p
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs leading-relaxed max-w-xs mx-auto"
                    >
                      {isEn
                        ? 'Your device notification preferences take effect immediately and can be adjusted anytime.'
                        : 'Perubahan preferensi notifikasi sistem HP langsung diterapkan dan dapat diubah kapan saja.'}
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* Priority Categories Info Sheet */}
            {priorityInfoModal && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                onClick={() => setPriorityInfoModal(false)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[125] backdrop-blur-sm flex items-center justify-center p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: reducedMotion ? 0 : 0.18 }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full max-w-sm rounded-[28px] border p-5 space-y-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-base">
                      {isEn ? 'Priority Categories' : 'Kategori Prioritas'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPriorityInfoModal(false)}
                      style={{ backgroundColor: 'var(--md-surface-container-high)' }}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs leading-relaxed">
                    {isEn
                      ? 'High-priority OS alerts cover Studio build completion, agent approvals, NawakVoice reminders, and verified APK releases.'
                      : 'Notifikasi sistem prioritas mencakup selesainya build NawakStudio, persetujuan agen, pengingat NawakVoice, dan rilis APK terbaru.'}
                  </p>
                </motion.div>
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
    logoutLocalSession,
    activeColorTheme,
    settings,
    updateSettings,
    navigate,
    goBack,
    setSettingsSection,
    setSettingsDetailOpen,
    reducedMotion,
    activeLanguage,
    registerBackInterceptor,
  } = useApp();

  const copy = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';
  const [editingName, setEditingName] = useState(false);
  const [palettePickerOpen, setPalettePickerOpen] = useState(false);
  const [manageProfileOpen, setManageProfileOpen] = useState(false);
  const [editFieldModal, setEditFieldModal] = useState<'name' | 'email' | 'phone' | 'age' | null>(null);
  const [fieldDraft, setFieldDraft] = useState('');
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [addAccountSheetOpen, setAddAccountSheetOpen] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);
  const profileStatusTimerRef = useRef<number | null>(null);
  const flashProfileStatus = useCallback((msg: string) => {
    setProfileStatus(msg);
    if (profileStatusTimerRef.current) window.clearTimeout(profileStatusTimerRef.current);
    profileStatusTimerRef.current = window.setTimeout(() => setProfileStatus(null), 2600);
  }, []);
  useEffect(() => {
    return () => {
      if (profileStatusTimerRef.current) window.clearTimeout(profileStatusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (
      !editFieldModal &&
      !logoutConfirmOpen &&
      !addAccountSheetOpen &&
      !manageProfileOpen &&
      !palettePickerOpen
    ) {
      return;
    }
    return registerBackInterceptor(() => {
      if (addAccountSheetOpen) {
        setAddAccountSheetOpen(false);
        return true;
      }
      if (editFieldModal) {
        setEditFieldModal(null);
        return true;
      }
      if (logoutConfirmOpen) {
        setLogoutConfirmOpen(false);
        return true;
      }
      if (manageProfileOpen) {
        setManageProfileOpen(false);
        return true;
      }
      if (palettePickerOpen) {
        setPalettePickerOpen(false);
        return true;
      }
      return false;
    });
  }, [
    addAccountSheetOpen,
    editFieldModal,
    logoutConfirmOpen,
    manageProfileOpen,
    palettePickerOpen,
    registerBackInterceptor,
  ]);

  const userInitials = useMemo(() => {
    const trimmed = onboarding.nickname.trim();
    if (!trimmed) return 'N';
    const parts = trimmed.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }, [onboarding.nickname]);

  const activeLangOption =
    LANGUAGE_OPTIONS.find((l) => l.code === onboarding.language) ?? LANGUAGE_OPTIONS[0];
  const activeLangLabel =
    onboarding.language === 'auto'
      ? isEn
        ? 'Smart'
        : 'Pintar'
      : activeLangOption.nativeName;
  const activeThemeLabel =
    onboarding.themeMode === 'system'
      ? isEn
        ? 'System'
        : 'Sistem'
      : onboarding.themeMode === 'light'
        ? isEn
          ? 'Light'
          : 'Terang'
        : isEn
          ? 'Dark'
          : 'Gelap';
  const activeMascotLabel =
    MASCOT_PALETTE_OPTIONS.find((p) => p.id === (settings.mascotPalette ?? 'auto'))?.label ??
    'Otomatis Sistem';

  const openSettingsSection = (section: SettingsSection) => {
    void triggerHapticLight(reducedMotion);
    setSettingsSection(section);
    navigate('settings');
    setSettingsDetailOpen(true);
  };

  const openProfileFieldEditor = (field: 'name' | 'email' | 'phone' | 'age') => {
    void triggerHapticLight(reducedMotion);
    if (field === 'name') {
      setFieldDraft(onboarding.nickname);
    } else if (field === 'email') {
      setFieldDraft(settings.profileEmail ?? '');
    } else if (field === 'phone') {
      setFieldDraft(settings.profilePhone ?? '');
    } else {
      setFieldDraft(settings.profileAgeGroup ?? '');
    }
    setEditFieldModal(field);
  };

  const saveProfileField = (overrideVal?: string) => {
    const val = (overrideVal ?? fieldDraft).trim();
    if (editFieldModal === 'name') {
      updateOnboarding({ nickname: val.slice(0, 28) });
      flashProfileStatus(isEn ? 'Display name updated.' : 'Nama tampilan diperbarui.');
    } else if (editFieldModal === 'email') {
      updateSettings({ profileEmail: val });
      flashProfileStatus(isEn ? 'Email updated.' : 'Email diperbarui.');
    } else if (editFieldModal === 'phone') {
      updateSettings({ profilePhone: val });
      flashProfileStatus(isEn ? 'Phone number updated.' : 'Nomor telepon diperbarui.');
    } else if (editFieldModal === 'age') {
      updateSettings({ profileAgeGroup: val });
      flashProfileStatus(isEn ? 'Age group updated.' : 'Usia diperbarui.');
    }
    setEditFieldModal(null);
  };

  if (manageProfileOpen) {
    const ageOptions = isEn
      ? ['Under 18', '18 and over', 'Other']
      : ['Di bawah 18', '18 tahun ke atas', 'Lainnya'];

    return (
      <div
        style={{ backgroundColor: 'var(--md-background)' }}
        className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col"
      >
        {/* Top Header: Floating frosted circular Back button on top left */}
        <header
          style={{
            paddingTop:
              'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
          }}
          className="nawak-header-scrim pointer-events-none absolute inset-x-0 top-0 z-40 px-4 sm:px-6 pb-6"
        >
          <div className="w-full max-w-3xl mx-auto flex items-center justify-start">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setManageProfileOpen(false);
              }}
              aria-label={isEn ? 'Back' : 'Kembali'}
              style={{
                backgroundColor:
                  'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
                color: 'var(--md-on-surface)',
                backdropFilter: 'blur(20px) saturate(155%)',
                WebkitBackdropFilter: 'blur(20px) saturate(155%)',
                boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
              }}
              className="pointer-events-auto w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz pb-safe">
          <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+68px)] pb-24 space-y-6">
            {/* Centered Hero Avatar (80px) + Pencil Edit Badge + Centered Display Name */}
            <div className="flex flex-col items-center text-center gap-3.5 pt-2">
              <div className="relative inline-flex items-center justify-center">
                <div
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="w-20 h-20 rounded-full text-2xl font-bold inline-flex items-center justify-center shadow-sm select-none"
                >
                  {userInitials}
                </div>
                <button
                  type="button"
                  onClick={() => openProfileFieldEditor('name')}
                  aria-label={isEn ? 'Edit display name' : 'Ubah nama tampilan'}
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    color: 'var(--md-on-surface)',
                    borderColor: 'var(--md-background)',
                  }}
                  className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full border-2 inline-flex items-center justify-center shadow-xs transition-opacity duration-150 active:opacity-80 touch-manipulation"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <h1
                style={{ color: 'var(--md-on-surface)' }}
                className="font-display text-xl font-bold tracking-tight max-w-full truncate px-4"
              >
                {onboarding.nickname.trim() || 'Pengguna NawakAi'}
              </h1>
            </div>

            {/* Grouped Account Info Card */}
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                color: 'var(--md-on-surface)',
              }}
              className="rounded-[26px] p-1.5 space-y-0.5 isolate"
            >
              {/* 1. Email */}
              <button
                type="button"
                onClick={() => openProfileFieldEditor('email')}
                className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <CircleUser
                    style={{ color: 'var(--md-on-surface)' }}
                    className="w-5 h-5 shrink-0 opacity-85"
                  />
                  <span className="text-[14.5px] font-medium truncate">Email</span>
                </div>
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs sm:text-[13px] truncate max-w-[52%] text-right"
                >
                  {settings.profileEmail?.trim() || (isEn ? 'Not linked' : 'Belum ditautkan')}
                </span>
              </button>

              {/* 2. Nomor telepon */}
              <button
                type="button"
                onClick={() => openProfileFieldEditor('phone')}
                className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Phone
                    style={{ color: 'var(--md-on-surface)' }}
                    className="w-5 h-5 shrink-0 opacity-85"
                  />
                  <span className="text-[14.5px] font-medium truncate">
                    {isEn ? 'Phone number' : 'Nomor telepon'}
                  </span>
                </div>
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs sm:text-[13px] truncate max-w-[52%] text-right"
                >
                  {settings.profilePhone?.trim() || (isEn ? 'Not set' : 'Belum diatur')}
                </span>
              </button>

              {/* 3. Usia */}
              <button
                type="button"
                onClick={() => openProfileFieldEditor('age')}
                className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <User
                    style={{ color: 'var(--md-on-surface)' }}
                    className="w-5 h-5 shrink-0 opacity-85"
                  />
                  <span className="text-[14.5px] font-medium truncate">
                    {isEn ? 'Age' : 'Usia'}
                  </span>
                </div>
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs sm:text-[13px] truncate max-w-[52%] text-right"
                >
                  {settings.profileAgeGroup?.trim() || (isEn ? 'Not set' : 'Belum diatur')}
                </span>
              </button>

              {/* 4. Langganan */}
              <div className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <SquarePlus
                    style={{ color: 'var(--md-on-surface)' }}
                    className="w-5 h-5 shrink-0 opacity-85"
                  />
                  <span className="text-[14.5px] font-medium truncate">
                    {isEn ? 'Subscription' : 'Langganan'}
                  </span>
                </div>
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs sm:text-[13px] shrink-0"
                >
                  {isEn ? 'Free · Local' : 'Gratis · Lokal'}
                </span>
              </div>

              {/* 5. Tambahkan akun (future Google Sign-In placeholder) */}
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setAddAccountSheetOpen(true);
                }}
                className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Plus
                    style={{ color: 'var(--md-on-surface)' }}
                    className="w-5 h-5 shrink-0 opacity-85"
                  />
                  <span className="text-[14.5px] font-medium truncate">
                    {isEn ? 'Add account' : 'Tambahkan akun'}
                  </span>
                </div>
                <span
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    color: 'var(--md-on-surface-variant)',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="px-2.5 py-0.5 rounded-full border text-[11px] font-medium shrink-0"
                >
                  {isEn ? 'Coming soon' : 'Segera hadir'}
                </span>
              </button>
              {profileStatus && (
                <div
                  role="status"
                  style={{
                    backgroundColor: '#1e1f20',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="mx-3.5 mb-2.5 px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{profileStatus}</span>
                </div>
              )}
            </div>

            {/* Logout Pill Button Card */}
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
              }}
              className="rounded-[24px] overflow-hidden isolate"
            >
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setLogoutConfirmOpen(true);
                }}
                style={{ color: 'var(--md-error)' }}
                className="w-full min-h-[56px] px-4 py-3 flex items-center gap-3.5 text-left first:rounded-t-[24px] last:rounded-b-[24px] nawak-row-interactive transition-colors duration-150 active:opacity-80 touch-manipulation"
              >
                <LogOut className="w-5 h-5 shrink-0" />
                <span className="text-[14.5px] font-medium">
                  {isEn ? 'Log out' : 'Keluar'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Field Editor Modal (Name / Email / Phone / Age) */}
        {editFieldModal &&
          createPortal(
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) setEditFieldModal(null);
              }}
              style={{ backgroundColor: 'var(--md-scrim)' }}
              className="fixed inset-0 z-50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            >
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] border shadow-2xl p-5 pb-[calc(max(env(safe-area-inset-bottom,0px),var(--native-nav-bottom,0px))+1.25rem)] space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold">
                    {editFieldModal === 'name'
                      ? isEn
                        ? 'Edit Display Name'
                        : 'Ubah Nama Tampilan'
                      : editFieldModal === 'email'
                        ? isEn
                          ? 'Edit Email'
                          : 'Ubah Email'
                        : editFieldModal === 'phone'
                          ? isEn
                            ? 'Edit Phone Number'
                            : 'Ubah Nomor Telepon'
                          : isEn
                            ? 'Select Age'
                            : 'Pilih Usia'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditFieldModal(null)}
                    aria-label={copy.closeLabel}
                    className="w-8 h-8 rounded-full nawak-row-interactive inline-flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {editFieldModal === 'age' ? (
                  <div className="space-y-2">
                    {ageOptions.map((opt) => {
                      const active = (settings.profileAgeGroup ?? '') === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => saveProfileField(opt)}
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--md-primary-container)',
                                  color: 'var(--md-on-primary-container)',
                                  borderColor: 'var(--md-primary)',
                                }
                              : {
                                  backgroundColor: 'var(--md-surface-container)',
                                  color: 'var(--md-on-surface)',
                                  borderColor: 'var(--md-outline-variant)',
                                }
                          }
                          className="w-full min-h-[48px] px-4 rounded-2xl border text-sm font-medium flex items-center justify-between text-left transition-colors duration-150 active:opacity-80"
                        >
                          <span>{opt}</span>
                          {active && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveProfileField();
                    }}
                    className="space-y-3"
                  >
                    <input
                      type={
                        editFieldModal === 'email'
                          ? 'email'
                          : editFieldModal === 'phone'
                            ? 'tel'
                            : 'text'
                      }
                      autoFocus
                      value={fieldDraft}
                      onChange={(e) => setFieldDraft(e.target.value)}
                      placeholder={
                        editFieldModal === 'name'
                          ? isEn
                            ? 'Enter display name...'
                            : 'Masukkan nama tampilan...'
                          : editFieldModal === 'email'
                            ? 'nama@email.com'
                            : '+62 812...'
                      }
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="w-full min-h-[46px] px-3.5 rounded-2xl border text-sm focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditFieldModal(null)}
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="min-h-[40px] px-4 rounded-full text-xs font-semibold nawak-row-interactive"
                      >
                        {isEn ? 'Cancel' : 'Batal'}
                      </button>
                      <button
                        type="submit"
                        style={{
                          backgroundColor: 'var(--md-primary)',
                          color: 'var(--md-on-primary)',
                        }}
                        className="min-h-[40px] px-5 rounded-full text-xs font-semibold"
                      >
                        {copy.saveLabel}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>,
            document.body
          )}

        {/* Logout Confirmation Dialog */}
        {logoutConfirmOpen &&
          createPortal(
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) setLogoutConfirmOpen(false);
              }}
              style={{ backgroundColor: 'var(--md-scrim)' }}
              className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full max-w-sm rounded-[28px] border shadow-2xl p-5 space-y-4"
              >
                <div className="space-y-1.5">
                  <h2 className="font-display text-base font-bold">
                    {isEn ? 'Log out of local session?' : 'Keluar dari sesi lokal?'}
                  </h2>
                  <p
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs leading-relaxed"
                  >
                    {isEn
                      ? 'Your chats, Studio projects, and saved library remain safely stored on this device.'
                      : 'Obrolan, proyek Studio, dan pustaka Anda tetap aman tersimpan di perangkat ini.'}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setLogoutConfirmOpen(false)}
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="min-h-[40px] px-4 rounded-full text-xs font-semibold nawak-row-interactive"
                  >
                    {isEn ? 'Cancel' : 'Batal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoutConfirmOpen(false);
                      setManageProfileOpen(false);
                      logoutLocalSession();
                    }}
                    style={{
                      backgroundColor: 'var(--md-error)',
                      color: 'var(--md-on-error)',
                    }}
                    className="min-h-[40px] px-5 rounded-full text-xs font-semibold"
                  >
                    {isEn ? 'Log out' : 'Keluar'}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

        {addAccountSheetOpen &&
          createPortal(
            <div
              onClick={() => setAddAccountSheetOpen(false)}
              className="fixed inset-0 z-[1000] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  backgroundColor: '#1e1f20',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] border p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h2 className="font-display font-bold text-base">
                      {isEn ? 'Google Sign-In' : 'Tambahkan Akun Google'}
                    </h2>
                    <p
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs font-medium"
                    >
                      {isEn ? 'Status: Coming soon' : 'Status: Segera hadir'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddAccountSheetOpen(false)}
                    aria-label={isEn ? 'Close' : 'Tutup'}
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div
                  style={{
                    backgroundColor: '#000000',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="rounded-2xl border p-3.5 space-y-2 text-xs leading-relaxed"
                >
                  <p>
                    {isEn
                      ? 'Multi-account sync with Google Sign-In is currently in preparation and is not yet enabled in this beta release.'
                      : 'Sinkronisasi multi-akun dengan Login Google sedang disiapkan dan belum diaktifkan pada rilis beta ini.'}
                  </p>
                  <p style={{ color: 'var(--md-on-surface-variant)' }}>
                    {isEn
                      ? 'For now, all conversations, Studio projects, preferences, and your saved library remain stored locally and privately on this device.'
                      : 'Saat ini seluruh obrolan, proyek Studio, pengaturan, dan pustaka tetap tersimpan aman secara lokal di perangkat Anda.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setAddAccountSheetOpen(false)}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="w-full min-h-[44px] rounded-full text-sm font-semibold"
                >
                  {isEn ? 'Got it' : 'Mengerti'}
                </button>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  return (
    <div
      style={{ backgroundColor: 'var(--md-background)' }}
      className="relative flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col"
    >
      {/* Unified Floating Transparent Frosted Header + Top Gradient Fade */}
      <header
        style={{
          paddingTop:
            'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
        }}
        className="nawak-header-scrim pointer-events-none absolute inset-x-0 top-0 z-40 px-4 sm:px-6 pb-6"
      >
        <div className="w-full max-w-3xl mx-auto grid grid-cols-[40px_1fr_40px] items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              goBack();
            }}
            aria-label={isEn ? 'Back' : 'Kembali'}
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
            }}
            className="pointer-events-auto w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.2)',
            }}
            className="pointer-events-auto justify-self-center h-9 px-3.5 rounded-full inline-flex items-center justify-center min-w-0 max-w-full"
          >
            <h1 className="font-display font-semibold text-[15px] tracking-tight text-center truncate">
              {copy.profileLabel}
            </h1>
          </div>

          <div className="w-10 h-10 shrink-0" aria-hidden="true" />
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz pb-safe">
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+62px)] pb-24 space-y-5">
          {profileStatus && (
            <div
              role="status"
              style={{
                backgroundColor: '#1e1f20',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="px-3.5 py-2 rounded-2xl border text-xs font-medium inline-flex items-center gap-2"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{profileStatus}</span>
            </div>
          )}

      {/* Hero Card (56px avatar left, nickname + NawakAi · theme right) */}
      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          color: 'var(--md-on-surface)',
        }}
        className="p-4 sm:p-5 rounded-[24px] space-y-3.5"
      >
        <div className="flex items-center justify-between gap-3.5 min-w-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="w-14 h-14 rounded-full text-lg font-bold inline-flex items-center justify-center shrink-0 shadow-xs"
            >
              {userInitials}
            </div>
            <div className="min-w-0">
              <div className="font-display text-base sm:text-lg font-bold truncate">
                {onboarding.nickname || 'Pengguna Lokal'}
              </div>
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs mt-0.5 truncate"
              >
                NawakAi · {activeColorTheme.name}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setEditingName((v) => !v);
            }}
            aria-label={isEn ? 'Edit display name' : 'Ubah nama tampilan'}
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              color: 'var(--md-on-surface-variant)',
            }}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>

        {editingName && (
          <div className="pt-1 flex items-center gap-2">
            <input
              type="text"
              autoFocus
              value={onboarding.nickname}
              onChange={(e) => updateOnboarding({ nickname: e.target.value.slice(0, 28) })}
              placeholder={isEn ? 'Enter display name...' : 'Masukkan nama panggilan...'}
              style={{
                backgroundColor: 'var(--md-surface-container)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="flex-1 min-h-[42px] px-3.5 rounded-2xl border text-sm focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setEditingName(false);
                flashProfileStatus(isEn ? 'Profile updated.' : 'Profil diperbarui.');
              }}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[42px] px-4 rounded-2xl text-xs font-semibold shrink-0"
            >
              {copy.saveLabel}
            </button>
          </div>
        )}
      </div>

      {/* Section 1: Akun */}
      <div className="space-y-2">
        <div
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="px-1.5 text-xs font-semibold"
        >
          {isEn ? 'Account' : 'Akun'}
        </div>
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[26px] p-1.5 space-y-0.5 isolate"
        >
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setManageProfileOpen(true);
            }}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <User className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">
                {isEn ? 'Manage Profile & Name' : 'Kelola Profil & Nama'}
              </span>
            </div>
            <ChevronRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>

          <button
            type="button"
            onClick={() => openSettingsSection('privacy')}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <Lock className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">
                {isEn ? 'Security & Session' : 'Keamanan & Sesi'}
              </span>
            </div>
            <ChevronRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>

          <button
            type="button"
            onClick={() => openSettingsSection('notifications')}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <Bell className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">
                {copy.settingsNotifications}
              </span>
            </div>
            <ChevronRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>

          <button
            type="button"
            onClick={() => openSettingsSection('language')}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <Globe className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">
                {isEn ? 'Language' : 'Bahasa'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-medium"
              >
                {activeLangLabel}
              </span>
              <ChevronRight
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="w-4 h-4 shrink-0"
              />
            </div>
          </button>
        </div>
      </div>

      {/* Section 2: Preferensi */}
      <div className="space-y-2">
        <div
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="px-1.5 text-xs font-semibold"
        >
          {isEn ? 'Preferences' : 'Preferensi'}
        </div>
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[26px] p-1.5 space-y-0.5 isolate"
        >
          <button
            type="button"
            onClick={() => openSettingsSection('personalization')}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <SunMoon className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">
                {isEn ? 'Theme & Appearance' : 'Tema & Tampilan'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-medium"
              >
                {activeThemeLabel}
              </span>
              <ChevronRight
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="w-4 h-4 shrink-0"
              />
            </div>
          </button>

          <div>
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setPalettePickerOpen((v) => !v);
              }}
              className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                >
                  <Palette className="w-4 h-4" />
                </span>
                <span className="text-[14.5px] font-medium truncate">
                  {isEn ? 'Mascot Palette' : 'Palet Maskot'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs font-medium"
                >
                  {activeMascotLabel}
                </span>
                <ChevronRight
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className={`w-4 h-4 shrink-0 m3-transition ${palettePickerOpen ? 'rotate-90' : ''}`}
                />
              </div>
            </button>

            {palettePickerOpen && (
              <div className="px-4 pb-4 pt-1 grid grid-cols-3 sm:grid-cols-6 gap-2">
                {MASCOT_PALETTE_OPTIONS.map((preset) => {
                  const selected = (settings.mascotPalette ?? 'auto') === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        updateSettings({ mascotPalette: preset.id });
                        flashProfileStatus(`Palet Maskot: ${preset.label}`);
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
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              replayOnboarding();
            }}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">
                {isEn ? 'Replay Onboarding' : 'Ulangi Pengenalan (Onboarding)'}
              </span>
            </div>
            <ChevronRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>
        </div>
      </div>

      {/* Section 3: Dukungan */}
      <div className="space-y-2">
        <div
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="px-1.5 text-xs font-semibold"
        >
          {isEn ? 'Support' : 'Dukungan'}
        </div>
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[26px] p-1.5 space-y-0.5 isolate"
        >
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              navigate('settings');
            }}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <Settings className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">
                {isEn ? 'All Settings' : 'Semua Pengaturan'}
              </span>
            </div>
            <ChevronRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>

          <button
            type="button"
            onClick={() => openSettingsSection('about')}
            className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive touch-manipulation"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              >
                <HelpCircle className="w-4 h-4" />
              </span>
              <span className="text-[14.5px] font-medium truncate">{copy.navAbout}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-mono"
              >
                v{APP_CURRENT_VERSION.replace(/-beta$/i, '')}
              </span>
              <ChevronRight
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="w-4 h-4 shrink-0"
              />
            </div>
          </button>
        </div>
      </div>
        </div>
      </div>
    </div>
  );
};

export const AboutHelpView: React.FC = () => {
  const { onboarding, settings, submitFeedback, submitBugReport, replayOnboarding, activeLanguage } = useApp();
  const [feedbackText, setFeedbackText] = useState('');
  const [mode, setMode] = useState<'feedback' | 'bug'>('feedback');
  const copy = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="pt-2 pb-1 px-3 flex flex-col items-center text-center space-y-3">
        <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight">NawakAi</h1>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm max-w-md leading-relaxed">
            {isEn
              ? 'Personal AI assistant & creative studio crafted for fast, calm, and responsive daily productivity.'
              : 'Asisten AI pribadi dan ruang kreasi untuk percakapan, desain, serta pengembangan aplikasi yang ringan dan responsif.'}
          </p>
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          color: 'var(--md-on-surface)',
        }}
        className="rounded-[26px] p-1.5 space-y-0.5"
      >
        <div className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3">
          <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-[13.5px] font-medium">
            Version
          </span>
          <span className="text-[13.5px] font-mono font-semibold tabular-nums">
            v{APP_CURRENT_VERSION} ({APP_VERSION_CODE})
          </span>
        </div>
        <div className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3">
          <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-[13.5px] font-medium">
            Application ID
          </span>
          <span className="text-[13px] font-mono">com.nawakai.fsw</span>
        </div>
        <a
          href="https://github.com/itsmeferry/NawakAi"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (isNativeApp()) {
              e.preventDefault();
              void openExternalUrl('https://github.com/itsmeferry/NawakAi');
            }
          }}
          className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3 nawak-row-interactive touch-manipulation"
        >
          <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-[13.5px] font-medium">
            Owner
          </span>
          <span
            style={{ color: 'var(--md-primary)' }}
            className="text-[13.5px] font-semibold inline-flex items-center gap-1.5"
          >
            <span>itsmeferry</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        </a>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={replayOnboarding}
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
          }}
          className="min-h-[42px] px-5 rounded-full text-xs font-semibold nawak-row-interactive m3-transition m3-pressable"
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
          enterKeyHint="enter"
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
