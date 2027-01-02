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
  SquarePlus,
  SunMoon,
  Trash2,
  User,
  X,
  Languages,
  ListChecks,
  Route,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PersonalizationView } from './theme/PersonalizationView';
import { APP_CURRENT_VERSION } from '../services/intentRouter';
import {
  bffClient,
  hasBffAuthSession,
  type MemoryStatus,
} from '../services/bffClient';
import { useApp } from '../state/AppContext';
import { permissionStateLabel, type PermissionUiState } from '../services/profileSettingsHonesty';
import { maskEmail, parseAgeGroupOption } from '../services/userProfile';
import { MAX_SAVED_ACCOUNTS } from '../services/multiAccount';
import type {
  RoutingStrategy,
  SettingsSection,
  ThemeMode,
} from '../types/nawakai';
import { COPY, LANGUAGE_OPTIONS } from '../utils/i18n';
import { isNativeApp, openExternalUrl, triggerHapticLight } from '../utils/nativeBridge';
import { NawakAppIcon } from './MascotAvatar';
import { VoiceSettingsContent } from './VoiceSettingsSheet';
import { ConnectedAppsPanel } from './ConnectedAppsPanel';
import { parseWhatsNewBullet, parseWhatsNewNotes } from '../services/whatsNew';

interface CircularWaveDownloadBadgeProps {
  progress: number;
  label?: string;
}

const CircularWaveDownloadBadge: React.FC<CircularWaveDownloadBadgeProps> = ({
  progress,
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const size = 34;
  const strokeWidth = 2.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const waveTranslateY = 34 - (clamped / 100) * 32;
  const clipId = 'nawak-ota-wave-clip';

  return (
    <div
      aria-label={label ?? `${clamped}%`}
      className="inline-flex items-center gap-2 shrink-0"
    >
      <div className="relative w-[34px] h-[34px] shrink-0">
        <svg
          width={size}
          height={size}
          viewBox="0 0 34 34"
          className="block"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <circle cx="17" cy="17" r="13.2" />
            </clipPath>
          </defs>
          <circle
            cx="17"
            cy="17"
            r="13.2"
            fill="rgba(var(--md-primary-rgb), 0.14)"
          />
          <g clipPath={`url(#${clipId})`}>
            <g
              style={{
                transform: `translate3d(0, ${waveTranslateY}px, 0)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <g className="nawak-wave-track-slow" opacity={0.42}>
                <path
                  d="M0 4 Q8.5 0 17 4 T34 4 T51 4 T68 4 V40 H0 Z"
                  fill="var(--md-primary)"
                />
              </g>
              <g className="nawak-wave-track" opacity={0.85}>
                <path
                  d="M0 5 Q8.5 9 17 5 T34 5 T51 5 T68 5 V40 H0 Z"
                  fill="var(--md-primary)"
                />
              </g>
            </g>
          </g>
          <circle
            cx="17"
            cy="17"
            r={radius}
            fill="none"
            stroke="rgba(var(--md-primary-rgb), 0.22)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx="17"
            cy="17"
            r={radius}
            fill="none"
            stroke="var(--md-primary)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transform: 'rotate(-90deg)',
              transformOrigin: '17px 17px',
              transition: 'stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>
        <span
          style={{
            color: clamped >= 58 ? 'var(--md-on-primary)' : 'var(--md-on-surface)',
          }}
          className="absolute inset-0 inline-flex items-center justify-center nk-text-caption font-mono font-semibold tabular-nums leading-none pointer-events-none"
        >
          {clamped}
        </span>
      </div>
      <span
        style={{ color: 'var(--md-primary)' }}
        className="nk-text-caption font-mono font-semibold tabular-nums whitespace-nowrap"
      >
        {clamped}%
      </span>
    </div>
  );
};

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
    activeColorTheme,
    activeTokens,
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
  const [isTestingOmni, setIsTestingOmni] = useState(false);
  const [omniTestResult, setOmniTestResult] = useState<{ status: 'connected' | 'failed'; message: string } | null>(null);
  const [settingsSearchMode, setSettingsSearchMode] = useState(false);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');
  const [memoryEligible, setMemoryEligible] = useState<boolean>(() => hasBffAuthSession());
  const [memoryStatus, setMemoryStatus] = useState<MemoryStatus | null>(null);
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memoryBusy, setMemoryBusy] = useState(false);
  const [memoryDeletingId, setMemoryDeletingId] = useState<string | null>(null);
  const [memoryClearArmed, setMemoryClearArmed] = useState(false);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [micPermState, setMicPermState] = useState<PermissionUiState>('unknown');
  const [cameraPermState, setCameraPermState] = useState<PermissionUiState>('unknown');
  // Status izin nyata dari sistem (Permissions API bila tersedia).
  // Toggle lama hanya simulasi dan tidak mengontrol izin OS, jadi diganti label status.
  useEffect(() => {
    if (activeSection !== 'privacy') return;
    let cancelled = false;
    const query = async (name: string, set: (v: PermissionUiState) => void) => {
      try {
        const status = await navigator.permissions.query({ name: name as PermissionName });
        if (!cancelled) set(status.state as PermissionUiState);
      } catch { if (!cancelled) set('unknown'); }
    };
    void query('microphone', setMicPermState);
    void query('camera', setCameraPermState);
    return () => { cancelled = true; };
  }, [activeSection]);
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
          className="w-6 h-6 rounded-full nk-text-caption font-bold inline-flex items-center justify-center"
        >
          {userInitials}
        </span>
      ),
    },
    {
      id: 'personalization',
      label: copy.settingsPersonalization,
      subtitle: `${onboarding.themeMode === 'system' ? 'Sistem' : onboarding.themeMode === 'light' ? 'Terang' : 'Gelap'} · ${activeColorTheme.name}`,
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
      // Routing selalu otomatis lewat layanan NawakAi; tidak ada toggle
      // label-only yang mengklaim mode cadangan/lokal tanpa efek nyata.
      subtitle: isEn ? 'Smart Routing' : 'Routing Otomatis',
      icon: <Link2 className="w-4 h-4" />,
    },
    {
      id: 'about',
      label: copy.navAbout,
      subtitle: `v${APP_CURRENT_VERSION.replace(/-beta$/i, '')}`,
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

  const cleanVersionLabel = `v${APP_CURRENT_VERSION.replace(/-beta$/i, '')}`;

  const cachedReleaseFallback = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem('nawakai_last_release_cache');
      return raw ? (JSON.parse(raw) as { tagName?: string; notes?: string }) : null;
    } catch {
      return null;
    }
  }, [updateInfo]);

  const releaseNotesBullets = useMemo(() => {
    const rawNotes = updateInfo?.notes?.trim() || cachedReleaseFallback?.notes?.trim() || '';
    if (rawNotes) {
      const parsed = parseWhatsNewNotes(rawNotes);
      if (parsed.length > 0) return parsed;
    }
    const fallback = isEn
      ? [
          'More accurate prompt creation results ready to copy right away.',
          'More consistent voice tone throughout NawakVoice sessions.',
          'Smoother touch controls and cleaner visual appearance.',
        ]
      : [
          'Hasil Buat Prompt lebih rapi dan siap langsung disalin.',
          'Suara NawakVoice lebih konsisten sepanjang percakapan.',
          'Tampilan dan kontrol sentuh terasa lebih halus dan nyaman.',
        ];
    return fallback.map(parseWhatsNewBullet);
  }, [cachedReleaseFallback, isEn, updateInfo]);

  const lastCheckedDisplay = useMemo(() => {
    const match = updateStatusLabel.match(/·\s*(.+)$/);
    if (match?.[1]) return match[1].trim();
    if (isCheckingUpdate) return isEn ? 'Checking...' : 'Memeriksa...';
    return isEn ? 'Not checked yet' : 'Belum diperiksa';
  }, [isCheckingUpdate, isEn, updateStatusLabel]);

  const renderVersionUpdaterCard = () => {
    const hasUpdate = Boolean(updateInfo?.isNewer);
    const whatsNewVersion =
      updateInfo?.tagName ||
      cachedReleaseFallback?.tagName ||
      `v${APP_CURRENT_VERSION}`;

    return (
      <div className="pt-8 sm:pt-10 space-y-4">
        {/* Centered Header & Short Description (About NASHIRA style) */}
        <div className="pt-6 pb-1 px-3 flex flex-col items-center text-center space-y-3">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
          <div className="space-y-1">
            <h2 className="font-display font-bold text-xl tracking-tight">
              Nawak<span style={{ color: 'var(--md-primary)' }}>Ai</span>
            </h2>
            <p
              style={{ color: 'var(--md-primary)' }}
              className="font-display text-xs sm:nk-text-body-sm font-semibold tracking-wide"
            >
              {isEn ? 'One Nawak, Endless Solutions.' : 'Satu Nawak, Sejuta Solusi.'}
            </p>
            <p
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs sm:nk-text-body-sm leading-relaxed max-w-sm"
            >
              {isEn
                ? 'Inspired by the Malang word Nawak (companion), NawakAi is your AI companion that understands your goal — ready to chat, think, create, and build projects to completion in one unified workspace.'
                : 'Terinspirasi dari kata Nawak (kawan), NawakAi adalah kawan AI yang paham maksudmu — siap diajak ngobrol, berpikir, berkarya, hingga membangun proyek sampai tuntas dalam satu ruang.'}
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
              className="nk-text-body-md font-medium"
            >
              Version
            </span>
            <span className="nk-text-body-md font-mono font-semibold tabular-nums">
              v{APP_CURRENT_VERSION}
            </span>
          </div>

          <div className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3">
            <span
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="nk-text-body-md font-medium"
            >
              Application ID
            </span>
            <span className="nk-text-body-sm font-mono">com.nawakai.fsw</span>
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
              className="nk-text-body-md font-medium"
            >
              Owner
            </span>
            <span
              style={{ color: 'var(--md-primary)' }}
              className="nk-text-body-md font-semibold inline-flex items-center gap-1.5"
            >
              <span>itsmeferry</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>
        </div>

        {/* App Updates Card */}
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-[26px] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="font-display font-semibold nk-text-body">
                App Updates
              </div>
              <div
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-mono tabular-nums"
              >
                {cleanVersionLabel}
              </div>
            </div>

            {isCheckingUpdate ? (
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface-variant)',
                }}
                className="px-2.5 py-1 rounded-full nk-text-caption font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>{isEn ? 'Checking...' : 'Memeriksa...'}</span>
              </span>
            ) : isDownloadingUpdate && otaProgress ? (
              <CircularWaveDownloadBadge
                progress={otaProgress.progress}
                label={
                  isEn
                    ? `Downloading ${otaProgress.progress}%`
                    : `Mengunduh ${otaProgress.progress}%`
                }
              />
            ) : hasUpdate &&
              updateInfo &&
              (otaProgress?.status === 'installing' ||
                otaProgress?.status === 'permission_required' ||
                (otaProgress?.progress ?? 0) >= 100) ? (
              isNativeApp() ? (
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    void installAppUpdate();
                  }}
                  aria-label={isEn ? 'Install update' : 'Pasang pembaruan'}
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="w-[34px] h-[34px] rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable touch-manipulation"
                >
                  <Check style={{ color: 'var(--md-success)' }} className="w-4 h-4 stroke-[2.5]" />
                </button>
              ) : (
                <a
                  href={updateInfo.apkDownloadUrl || updateInfo.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={isEn ? 'Install update' : 'Pasang pembaruan'}
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="w-[34px] h-[34px] rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable touch-manipulation"
                >
                  <Check style={{ color: 'var(--md-success)' }} className="w-4 h-4 stroke-[2.5]" />
                </a>
              )
            ) : hasUpdate && updateInfo ? (
              isNativeApp() ? (
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    void installAppUpdate();
                  }}
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="px-3 py-1.5 rounded-full nk-text-caption font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap m3-transition m3-pressable touch-manipulation"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Update' : 'Unduh'}</span>
                </button>
              ) : (
                <a
                  href={updateInfo.apkDownloadUrl || updateInfo.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="px-3 py-1.5 rounded-full nk-text-caption font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap m3-transition m3-pressable touch-manipulation"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Update' : 'Unduh'}</span>
                </a>
              )
            ) : (
              <span
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-success)',
                }}
                className="px-2.5 py-1 rounded-full nk-text-caption font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>Up to Date</span>
              </span>
            )}
          </div>

          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="text-xs flex items-center justify-between gap-2"
          >
            <span>Last checked</span>
            <span className="font-mono tabular-nums">{lastCheckedDisplay}</span>
          </div>

          {/* Apa yang Baru: aksen warna tema aktif, deskripsi persis sama */}
          <div
            style={{ backgroundColor: 'var(--md-surface-container)' }}
            className="relative overflow-hidden rounded-2xl p-3.5 space-y-2.5"
          >
            <span
              aria-hidden="true"
              style={{
                background:
                  'linear-gradient(90deg, var(--md-primary), var(--md-tertiary))',
              }}
              className="absolute inset-x-0 top-0 h-[3px]"
            />
            <div className="flex items-center gap-2">
              <span
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="px-2 py-0.5 rounded-full nk-text-caption font-bold tracking-wide"
              >
                {isEn ? 'NEW' : 'BARU'}
              </span>
              <span className="text-xs font-semibold">
                {isEn ? `What's New (${whatsNewVersion})` : `Apa yang Baru (${whatsNewVersion})`}
              </span>
            </div>
            <ul className="space-y-2">
              {releaseNotesBullets.map((segments, itemIndex) => (
                <li
                  key={segments.map((seg) => seg.text).join('')}
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="nk-text-label leading-snug flex items-start gap-2.5"
                >
                  <span
                    aria-hidden="true"
                    style={{
                      color: 'var(--md-primary)',
                      boxShadow: 'inset 0 0 0 1.5px var(--md-primary)',
                    }}
                    className="w-[18px] h-[18px] rounded-full shrink-0 mt-[1px] inline-flex items-center justify-center nk-text-caption font-bold tabular-nums"
                  >
                    {itemIndex + 1}
                  </span>
                  <span>
                    {segments.map((seg, segIndex) =>
                      seg.highlight ? (
                        <strong
                          key={segIndex}
                          style={{ color: 'var(--md-primary)' }}
                          className="font-semibold"
                        >
                          {seg.text}
                        </strong>
                      ) : (
                        <span key={segIndex}>{seg.text}</span>
                      ),
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Single Full-Width Primary Pill Button (strictly Check for Updates — no % or bar) */}
          <button
            type="button"
            onClick={handleCheckUpdates}
            disabled={isCheckingUpdate || isDownloadingUpdate}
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
        </div>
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
        <PersonalizationView
          hideHeader={true}
          initialThemeId={activeColorTheme.id}
          initialMode={onboarding.themeMode}
          initialSurface={onboarding.surfaceStyle}
          initialSeedHex={settings.dynamicSeedHex}
          haptics={settings.hapticFeedbackEnabled}
          reducedMotion={settings.reducedMotionOverride}
          splitCompanion={settings.companionSplitEnabled}
          sendOnEnter={settings.enterToSend}
          appFontFamily={settings.appFontFamily ?? 'brand'}
          onThemeChange={(id, seedHex) => {
            setAppColorTheme(id as typeof activeColorTheme.id);
            updateSettings({
              dynamicColorPreview: id === 'material_you',
              ...(seedHex ? { dynamicSeedHex: seedHex } : {}),
            });
          }}
          onModeChange={setThemeMode}
          onSurfaceChange={setSurfaceStyle}
          onHapticsChange={(next) => updateSettings({ hapticFeedbackEnabled: next })}
          onReducedMotionChange={(next) => updateSettings({ reducedMotionOverride: next })}
          onSplitCompanionChange={(next) => updateSettings({ companionSplitEnabled: next })}
          onSendOnEnterChange={(next) => updateSettings({ enterToSend: next })}
          onAppFontFamilyChange={(next) => updateSettings({ appFontFamily: next })}
        />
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
                  backgroundColor: 'rgba(var(--md-on-surface-rgb), 0.08)',
                  borderColor: 'rgba(var(--md-on-surface-rgb), 0.14)',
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
                  Palet {activeColorTheme.name} · Profil Lokal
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
                  className="nk-text-caption sm:text-xs truncate"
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
      const regionalLanguages = LANGUAGE_OPTIONS.filter((opt) => opt.code === 'jv');
      const nationalOrder = ['id', 'en', 'ms', 'ja', 'ko', 'zh', 'ar', 'es'];
      const nationalLanguages = nationalOrder
        .map((code) => LANGUAGE_OPTIONS.find((opt) => opt.code === code))
        .filter((opt): opt is (typeof LANGUAGE_OPTIONS)[number] => Boolean(opt));

      const renderGroupedRow = (lang: (typeof LANGUAGE_OPTIONS)[number]) => {
        const active = onboarding.language === lang.code;
        const subtitle = lang.code === 'jv' ? 'Ngoko · Krama · Malangan' : lang.nativeName;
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
              backgroundColor: active ? 'var(--md-primary-container)' : 'transparent',
              color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
            }}
            className="w-full min-h-[60px] px-4 py-3 rounded-[20px] text-left flex items-center justify-between gap-3 m3-transition m3-pressable touch-manipulation"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                style={{
                  backgroundColor: active
                    ? 'var(--md-primary)'
                    : 'var(--md-surface-container-high)',
                  color: active ? 'var(--md-on-primary)' : 'var(--md-on-surface-variant)',
                }}
                className="w-9 h-9 rounded-full nk-text-caption font-bold inline-flex items-center justify-center shrink-0"
              >
                {lang.badge}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{lang.name}</div>
                <div className="text-xs opacity-75 truncate">{subtitle}</div>
              </div>
            </div>
          </button>
        );
      };

      return (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3 px-1">
            <div>
              <h2
                style={{ color: 'var(--md-on-surface)' }}
                className="font-display font-bold text-base sm:text-lg"
              >
                {copy.languageTitle}
              </h2>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                {copy.languageSubtitle}
              </p>
            </div>
            <span
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                color: 'var(--md-on-surface)',
              }}
              className="px-2.5 py-1 rounded-full nk-text-caption font-semibold shrink-0"
            >
              10 Bahasa
            </span>
          </div>

          {/* Kartu Utama: Bahasa Pintar */}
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
                : 'var(--md-surface-container-low)',
              color: smartActive ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
            }}
            className="w-full p-4 rounded-[24px] text-left flex items-center justify-between gap-3 m3-transition m3-pressable touch-manipulation"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                style={{
                  backgroundColor: smartActive
                    ? 'var(--md-primary)'
                    : 'var(--md-surface-container-high)',
                  color: smartActive ? 'var(--md-on-primary)' : 'var(--md-primary)',
                }}
                className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0"
              >
                <Languages className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm truncate">
                    {smartOption.name}
                  </span>
                  <span
                    style={{
                      backgroundColor: smartActive
                        ? 'var(--md-surface-container-lowest)'
                        : 'var(--md-surface-container-high)',
                      color: 'var(--md-primary)',
                    }}
                    className="px-2 py-0.5 rounded-full nk-text-caption font-semibold shrink-0"
                  >
                    {smartOption.nativeName}
                  </span>
                </div>
                <p className="text-xs opacity-80 mt-0.5 line-clamp-2">
                  Otomatis mendeteksi bahasa perangkat dan menyesuaikan.
                </p>
              </div>
            </div>
          </button>

          {/* Section 1: BAHASA DAERAH (1) */}
          <div className="space-y-2">
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-1 nk-text-caption font-semibold uppercase tracking-wider"
            >
              Bahasa Daerah ({regionalLanguages.length})
            </div>
            <div
              style={{ backgroundColor: 'var(--md-surface-container-low)' }}
              className="rounded-[24px] p-1.5 flex flex-col gap-0.5"
            >
              {regionalLanguages.map(renderGroupedRow)}
            </div>
          </div>

          {/* Section 2: BAHASA NEGARA (8) */}
          <div className="space-y-2">
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-1 nk-text-caption font-semibold uppercase tracking-wider"
            >
              Bahasa Negara ({nationalLanguages.length})
            </div>
            <div
              style={{ backgroundColor: 'var(--md-surface-container-low)' }}
              className="rounded-[24px] p-1.5 flex flex-col gap-0.5"
            >
              {nationalLanguages.map(renderGroupedRow)}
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
          label: isEn ? 'NawakAgent Status' : 'Status NawakAgent',
          icon: <ListChecks className="w-4 h-4" />,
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
          sub: isEn ? 'Scheduled tasks run from the Tasks menu' : 'Tugas terjadwal berjalan dari menu Tugas',
          icon: <Mic className="w-4 h-4" />,
          checked: settings.taskAlertsEnabled,
          onToggle: () => handleToggleNotif('taskAlertsEnabled', settings.taskAlertsEnabled),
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
                    <span className="min-w-0">
                      <span className="block nk-text-body font-medium truncate">{row.label}</span>
                      {'sub' in row && row.sub ? (
                        <span style={{ color: 'var(--md-on-surface-variant)' }} className="block text-xs truncate">{row.sub}</span>
                      ) : null}
                    </span>
                  </div>
                  <M3Switch
                    checked={row.checked}
                    onChange={row.onToggle}
                    ariaLabel={row.label}
                    reducedMotion={reducedMotion}
                    disabled={'disabled' in row ? Boolean(row.disabled) : false}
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
                  <span className="nk-text-body font-medium truncate">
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
                  <span className="nk-text-body font-medium truncate">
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
                  <span className="nk-text-body font-medium truncate">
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
            <span style={{ color: 'var(--md-primary)' }} className="text-xs font-semibold shrink-0">
              {permissionStateLabel(micPermState, isEn)}
            </span>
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
            <span style={{ color: 'var(--md-primary)' }} className="text-xs font-semibold shrink-0">
              {permissionStateLabel(cameraPermState, isEn)}
            </span>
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

            {memoryStatus?.semantic && (
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                {memoryStatus.semantic.enabled
                  ? isEn
                    ? `Semantic memory: on (${memoryStatus.semantic.provider}/${memoryStatus.semantic.model}). Uses the server provider embedding quota; sensitive memories are never sent, and failure falls back to plain word search.`
                    : `Memori semantik: aktif (${memoryStatus.semantic.provider}/${memoryStatus.semantic.model}). Memakai kuota embedding penyedia server; memori sensitif tidak pernah dikirim, gagal jatuh ke pencarian kata biasa.`
                  : isEn
                    ? 'Semantic memory: off. Memory search uses plain words with no embedding cost; the server switch MEMORY_EMBEDDING_ENABLED=true turns it on.'
                    : 'Memori semantik: nonaktif. Pencarian memori memakai kata biasa tanpa biaya embedding; saklar server MEMORY_EMBEDDING_ENABLED=true yang mengaktifkannya.'}
              </p>
            )}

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
                              className="nk-text-caption mt-1"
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
          const started = Date.now();
          const health = await bffClient.checkHealth().catch(() => null);
          const res = health?.ok
            ? { status: 'connected' as const, message: `Layanan NawakAi terhubung (${Date.now() - started} ms).` }
            : { status: 'failed' as const, message: 'Layanan NawakAi belum terjangkau. Coba lagi sebentar.' };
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
          .replace(/omniroute/gi, 'smart routing')
          .replace(/\bmcp\b/gi, 'alat aksi')
          .replace(/_?a2a/gi, '')
          .replace(/_/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      return (
        <div className="space-y-4">
          <ConnectedAppsPanel isEn={isEn} />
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
                <Route style={{ color: 'var(--md-primary)' }} className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display font-semibold text-sm sm:text-base truncate">
                    Smart Routing &amp; Workflow
                  </h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                    {isEn
                      ? 'The AI path is chosen automatically for each kind of task.'
                      : 'Jalur AI dipilih otomatis sesuai jenis tugas.'}
                  </p>
                </div>
              </div>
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
                              color: 'var(--md-on-primary-container)',
                            }
                          : {
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface)',
                            }
                      }
                      className="p-3 rounded-2xl border-0 text-left space-y-1 m3-transition m3-pressable touch-manipulation"
                    >
                      <div className="text-xs font-semibold flex items-center justify-between gap-1.5">
                        <span className="truncate">{opt.title}</span>
                      </div>
                      <p className="nk-text-caption opacity-80 leading-snug">{opt.desc}</p>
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
                          : {
                              backgroundColor: 'var(--md-error-container)',
                              color: 'var(--md-on-error-container)',
                            }
                      }
                      className="px-2.5 py-1 rounded-full nk-text-caption font-semibold inline-flex items-center gap-1"
                    >
                      {omniTestResult.status === 'connected'
                        ? isEn
                          ? 'Connected'
                          : 'Terhubung'
                        : isEn
                          ? 'Not Connected'
                          : 'Belum Terhubung'}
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
                      ? 'Check whether the NawakAi service is reachable.'
                      : 'Uji apakah layanan NawakAi bisa dijangkau.'}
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
                <RefreshCw style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />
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
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="nk-text-caption">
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
                        className="px-2 py-0.5 rounded-full nk-text-caption font-medium uppercase shrink-0"
                      >
                        {categoryLabel(tool.category)}
                      </span>
                    </div>
                    <p
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="nk-text-caption mt-0.5 line-clamp-2"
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
                    className="min-h-[34px] px-3 rounded-xl nk-text-caption font-medium inline-flex items-center gap-1 shrink-0 nawak-row-interactive m3-pressable"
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
                    className="nk-text-caption truncate"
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
                    className="nk-text-caption truncate"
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
                    className="nk-text-caption truncate"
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
    connected: isEn ? 'Auto' : 'Otomatis',
    about: `v${APP_CURRENT_VERSION.replace(/-beta$/i, '')}`,
  };

  const sectionGroups: { title: string; ids: SettingsSection[] }[] = [
    {
      title: isEn ? 'Preferences' : 'Preferensi',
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
      title: isEn ? 'Support' : 'Dukungan',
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
        id: 'sub-color-palettes',
        section: 'personalization',
        titleId: 'Palet Warna & Official NawakAi',
        titleEn: 'Colour Palettes & Official NawakAi',
        subtitleId: 'Personalisasi · Burgundy Klasik, Burgundy Emas, Burgundi, 13 palet lain',
        subtitleEn: 'Personalization · Burgundy Klasik, Burgundy Emas, 14 other palettes',
        keywords: ['palet', 'palette', 'warna', 'color', 'burgundy', 'official', 'resmi', 'tema'],
        icon: <Palette className="w-4 h-4" />,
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
        titleId: 'Status NawakAgent & Notifikasi Email/SMS',
        titleEn: 'NawakAgent Status & Email/SMS Alerts',
        subtitleId: 'Notifikasi · Progres Nawak Clone & ringkasan laporan',
        subtitleEn: 'Notifications · Nawak Clone alerts & digest updates',
        keywords: ['nawakagent', 'tugas', 'agen', 'task', 'agent', 'clone', 'email', 'sms', 'newsletter'],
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
        id: 'sub-smart-routing',
        section: 'connected',
        titleId: 'Smart Routing & Alat Aksi',
        titleEn: 'Smart Routing & Action Tools',
        subtitleId: 'Layanan Terhubung · Strategi routing & diagnostik koneksi',
        subtitleEn: 'Connected Services · Routing strategy & connection diagnostics',
        keywords: ['routing', 'jalur ai', 'alat aksi', 'koneksi', 'cepat', 'kualitas'],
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
        subtitleId: `Tentang · v${APP_CURRENT_VERSION.replace(/-beta$/i, '')} & GitHub Releases`,
        subtitleEn: `About · v${APP_CURRENT_VERSION.replace(/-beta$/i, '')} & GitHub Releases`,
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
      {/* Floating transparent header (model Beranda): konten lewat di
          bawahnya sedikit memudar lewat .nawak-header-scrim */}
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
                'rgba(var(--md-surface-container-high-rgb), 0.84)',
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
                'rgba(var(--md-surface-container-high-rgb), 0.84)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.2)',
            }}
            className="pointer-events-auto justify-self-center h-9 px-4 rounded-full inline-flex items-center justify-center min-w-0 max-w-full"
          >
            <h1 className="font-display font-semibold nk-text-body tracking-tight text-center truncate whitespace-nowrap">
              <span className="md:hidden">
                {mobileDetailOpen ? activeCategoryMeta.label : copy.settingsTitle}
              </span>
              <span className="hidden md:inline">{copy.settingsTitle}</span>
            </h1>
          </div>

          <div className="w-10 h-10 shrink-0" aria-hidden="true" />
        </div>
      </header>

      {/* Search pinned transparan di bawah header overlay */}
      <div
        style={{
          top: 'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 62px)',
        }}
        className={`${mobileDetailOpen ? 'hidden md:block' : 'block'} absolute inset-x-0 z-30 px-4 sm:px-6 pb-3 pointer-events-none [&_button]:pointer-events-auto [&_input]:pointer-events-auto`}
      >
        <div className="w-full max-w-6xl mx-auto">
          <div className="md:max-w-[calc(41.666667%-0.625rem)]">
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
                <span className="nk-text-body font-normal">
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
                  className="flex-1 min-w-0 bg-transparent nk-text-body focus:outline-none placeholder:opacity-60"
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
      </div>

      <div
        ref={settingsScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz"
      >
        <div className={`w-full max-w-6xl mx-auto px-4 sm:px-6 nawak-footer-pad ${mobileDetailOpen ? 'pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+80px)] md:pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+126px)]' : 'pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+126px)]'}`}>
          {inlineStatus &&
            typeof document !== 'undefined' &&
            createPortal(
              <div role="status" className="nawak-toast-pill">
                {inlineStatus}
              </div>,
              document.body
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
                            <div className="nk-text-body font-medium leading-snug truncate">
                              {isEn ? item.titleEn : item.titleId}
                            </div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="nk-text-label truncate mt-0.5"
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
                            <div className="nk-text-body font-medium leading-snug truncate">
                              {cat.label}
                            </div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="nk-text-label truncate mt-0.5"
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
                          NawakAi v{APP_CURRENT_VERSION}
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

export const AboutHelpView: React.FC = () => {
  const { onboarding, settings, submitFeedback, submitBugReport, replayOnboarding, activeLanguage } = useApp();
  const [feedbackText, setFeedbackText] = useState('');
  const [mode, setMode] = useState<'feedback' | 'bug'>('feedback');
  const copy = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-12 pb-8 sm:pt-14 space-y-5">
      <div className="pt-4 pb-1 px-3 flex flex-col items-center text-center space-y-3">
        <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Nawak<span style={{ color: 'var(--md-primary)' }}>Ai</span>
          </h1>
          <p
            style={{ color: 'var(--md-primary)' }}
            className="font-display text-xs sm:nk-text-body-sm font-semibold tracking-wide"
          >
            {isEn ? 'One Nawak, Endless Solutions.' : 'Satu Nawak, Sejuta Solusi.'}
          </p>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm max-w-md leading-relaxed">
            {isEn
              ? 'Inspired by the Malang word Nawak (companion), NawakAi is your AI companion that understands your goal — ready to chat, think, create, and build projects to completion in one unified workspace.'
              : 'Terinspirasi dari kata Nawak (kawan), NawakAi adalah kawan AI yang paham maksudmu — siap diajak ngobrol, berpikir, berkarya, hingga membangun proyek sampai tuntas dalam satu ruang.'}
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
          <span style={{ color: 'var(--md-on-surface-variant)' }} className="nk-text-body-md font-medium">
            Version
          </span>
          <span className="nk-text-body-md font-mono font-semibold tabular-nums">
            v{APP_CURRENT_VERSION}
          </span>
        </div>
        <div className="min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3">
          <span style={{ color: 'var(--md-on-surface-variant)' }} className="nk-text-body-md font-medium">
            Application ID
          </span>
          <span className="nk-text-body-sm font-mono">com.nawakai.fsw</span>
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
          <span style={{ color: 'var(--md-on-surface-variant)' }} className="nk-text-body-md font-medium">
            Owner
          </span>
          <span
            style={{ color: 'var(--md-primary)' }}
            className="nk-text-body-md font-semibold inline-flex items-center gap-1.5"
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
