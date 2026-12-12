import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Database,
  Download,
  ExternalLink,
  Globe,
  Info,
  Link2,
  MessageSquare,
  Mic,
  Palette,
  RefreshCw,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { APP_COLOR_THEMES, APP_ICON_STYLES } from '../data/demoData';
import { APP_CURRENT_VERSION, APP_VERSION_CODE } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import { MATERIAL_YOU_WALLPAPER_SEEDS, buildMaterialYouTheme } from '../theme/tokens';
import type { LanguageCode, SettingsSection, ThemeMode } from '../types/nawakai';
import { isNativeApp, openExternalUrl, triggerHapticLight } from '../utils/nativeBridge';
import { NawakAppIcon } from './MascotAvatar';
import { PWAInstallButton } from './PWAInstallBanner';

export const SettingsView: React.FC = () => {
  const {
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
    updateStatusLabel,
    checkForAppUpdates,
  } = useApp();

  const [confirmClearModal, setConfirmClearModal] = useState(false);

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
      id: 'personalization',
      label: 'Personalization',
      subtitle: `${onboarding.themeMode} · ${activeColorTheme.name} · ${activeIconStyle.name}`,
      icon: <Palette className="w-4 h-4" />,
    },
    {
      id: 'account',
      label: 'Account & Profile',
      subtitle: onboarding.nickname || 'Pengguna Lokal',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'language',
      label: 'App Language',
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
      label: 'Voice Preferences',
      subtitle: `${settings.preferredVoice} (${settings.speechRate.toFixed(1)}x)`,
      icon: <Mic className="w-4 h-4" />,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      subtitle: settings.notificationsEnabled ? 'Aktif (Simulasi)' : 'Nonaktif',
      icon: <Bell className="w-4 h-4" />,
    },
    {
      id: 'data',
      label: 'Data Controls',
      subtitle: 'Ekspor & hapus data demo lokal',
      icon: <Database className="w-4 h-4" />,
    },
    {
      id: 'privacy',
      label: 'Privacy & Permissions',
      subtitle: 'Kontrol mikrofon & akses berkas',
      icon: <Shield className="w-4 h-4" />,
    },
    {
      id: 'connected',
      label: 'Connected Services',
      subtitle: 'Semua layanan belum terhubung',
      icon: <Link2 className="w-4 h-4" />,
    },
    {
      id: 'about',
      label: 'About NawakAi',
      subtitle: `v${APP_CURRENT_VERSION} · Android 17 (SDK 37)`,
      icon: <Info className="w-4 h-4" />,
    },
  ];

  const handleSelectCategory = (id: SettingsSection) => {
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
    showToast('Data demo lokal berhasil diekspor.');
  };

  const renderVersionUpdaterCard = () => (
    <div
      style={{
        backgroundColor: 'var(--md-surface-container-low)',
        borderColor: 'var(--md-outline-variant)',
        color: 'var(--md-on-surface)',
      }}
      className="rounded-3xl border p-4 space-y-3 nawak-card-surface"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={46} />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm sm:text-base truncate">
              NawakAi vNext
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
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">
              Pembaruan v{updateInfo.latestVersion} tersedia
            </div>
            <div className="text-[11px] opacity-80 truncate">
              {updateInfo.apkSizeBytes > 0
                ? `APK (${Math.max(1, Math.round(updateInfo.apkSizeBytes / 1048576))} MB) · GitHub Releases`
                : 'GitHub Releases APK'}
            </div>
          </div>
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

  const renderDetailContent = () => {
    if (activeSection === 'personalization') {
      return (
        <div className="space-y-6">
          {/* 1. Pemilihan Gelap / Terang / Sistem */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-3xl border p-5 sm:p-6 space-y-4 nawak-card-surface"
          >
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg">Appearance</h2>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                Pilih tampilan terang, gelap, atau ikuti tema sistem perangkat.
              </p>
            </div>

            <div
              style={{ backgroundColor: 'var(--md-surface-container)' }}
              className="p-3 rounded-2xl grid grid-cols-3 gap-3"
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
                    className="flex flex-col items-center gap-2 focus:outline-none group m3-pressable"
                  >
                    <div
                      style={
                        selected
                          ? { borderColor: 'var(--md-primary)' }
                          : { borderColor: 'transparent' }
                      }
                      className={`relative w-full aspect-[1/1.05] rounded-2xl overflow-hidden border-2 m3-transition ${
                        selected ? 'shadow-md scale-[1.02]' : 'hover:opacity-90'
                      }`}
                    >
                      {item.id === 'system' && (
                        <div className="w-full h-full flex">
                          <div
                            style={{ backgroundColor: activeColorTheme.light.background }}
                            className="w-1/2 h-full p-2 flex flex-col justify-between"
                          >
                            <div
                              style={{ backgroundColor: activeColorTheme.light.surfaceContainerHigh }}
                              className="w-full h-2.5 rounded-full"
                            />
                            <div className="space-y-1.5">
                              <div
                                style={{ backgroundColor: activeColorTheme.light.primary }}
                                className="w-full h-3 rounded opacity-80"
                              />
                              <div
                                style={{ backgroundColor: activeColorTheme.light.surfaceContainerHigh }}
                                className="w-3/4 h-2 rounded"
                              />
                            </div>
                          </div>
                          <div
                            style={{ backgroundColor: activeColorTheme.dark.background }}
                            className="w-1/2 h-full p-2 flex flex-col justify-between"
                          >
                            <div
                              style={{ backgroundColor: activeColorTheme.dark.surfaceContainerHigh }}
                              className="w-full h-2.5 rounded-full"
                            />
                            <div className="space-y-1.5">
                              <div
                                style={{ backgroundColor: activeColorTheme.dark.primary }}
                                className="w-full h-3 rounded opacity-85"
                              />
                              <div
                                style={{ backgroundColor: activeColorTheme.dark.surfaceContainerHigh }}
                                className="w-3/4 h-2 rounded"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {item.id === 'light' && (
                        <div
                          style={{
                            backgroundColor: activeColorTheme.light.background,
                            borderColor: activeColorTheme.light.outlineVariant,
                          }}
                          className="w-full h-full p-2.5 flex flex-col justify-between border rounded-xl"
                        >
                          <div
                            style={{ backgroundColor: activeColorTheme.light.primary }}
                            className="mx-auto w-8 h-1.5 rounded-full opacity-80"
                          />
                          <div className="space-y-1.5">
                            <div
                              style={{ backgroundColor: activeColorTheme.light.surfaceContainerHigh }}
                              className="w-3/4 h-2.5 rounded"
                            />
                            <div
                              style={{ backgroundColor: activeColorTheme.light.primaryContainer }}
                              className="w-full h-6 rounded-lg"
                            />
                          </div>
                        </div>
                      )}

                      {item.id === 'dark' && (
                        <div
                          style={{ backgroundColor: activeColorTheme.dark.background }}
                          className="w-full h-full p-2.5 flex flex-col justify-between"
                        >
                          <div
                            style={{ backgroundColor: activeColorTheme.dark.primary }}
                            className="mx-auto w-8 h-1.5 rounded-full opacity-80"
                          />
                          <div className="space-y-1.5">
                            <div
                              style={{ backgroundColor: activeColorTheme.dark.surfaceContainerHigh }}
                              className="w-3/4 h-2.5 rounded"
                            />
                            <div
                              style={{ backgroundColor: activeColorTheme.dark.primaryContainer }}
                              className="w-full h-6 rounded-lg"
                            />
                          </div>
                        </div>
                      )}

                      {selected && (
                        <span
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="absolute bottom-2 left-2 w-5 h-5 rounded-full inline-flex items-center justify-center shadow"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span
                      style={{
                        color: selected ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                      }}
                      className={`text-xs sm:text-sm ${selected ? 'font-semibold' : ''}`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Pemilihan Palet Tema Drive + Live Real-Component Preview + Surface/Motion/Dynamic Color */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-3xl border p-5 sm:p-6 space-y-5 nawak-card-surface"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg">
                  Tema & Palet Aplikasi
                </h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Setiap palet mengadaptasi background, permukaan, tombol, chat, Studio, dan Voice
                  dalam mode Light & Dark.
                </p>
              </div>
              <span
                style={{ color: 'var(--md-primary)' }}
                className="text-xs font-semibold shrink-0"
              >
                {activeColorTheme.name}
              </span>
            </div>

            {/* 6 Official Palettes incl. Material You */}
            <div
              style={{ backgroundColor: 'var(--md-surface-container)' }}
              className="p-3.5 rounded-2xl grid grid-cols-3 sm:grid-cols-6 gap-2.5"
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
                    className="flex flex-col items-center gap-2 focus:outline-none m3-pressable"
                  >
                    <span
                      className={`p-1 rounded-2xl m3-transition ${
                        selected ? 'scale-105' : 'hover:scale-105 opacity-85'
                      }`}
                      style={
                        selected
                          ? {
                              boxShadow: `0 0 0 2px var(--md-primary)`,
                              backgroundColor: 'var(--md-surface-container-lowest)',
                            }
                          : undefined
                      }
                    >
                      <span
                        className="block w-10 h-10 sm:w-11 sm:h-11 rounded-full shadow-inner"
                        style={{ background: resolvedOption.swatchGradient }}
                      />
                    </span>
                    <span
                      style={{
                        color: selected ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                      }}
                      className={`text-[11px] sm:text-xs text-center truncate w-full ${
                        selected ? 'font-semibold' : ''
                      }`}
                    >
                      {resolvedOption.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Android 17 Material You Seed Color Swatches (shown when Material You / Dynamic Color is active) */}
            {(settings.dynamicColorPreview || activeColorTheme.id === 'material_you') && (
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-3.5 rounded-2xl border space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    Warna Wallpaper Seed (Material You · Android 17)
                  </span>
                  <span
                    style={{ color: 'var(--md-primary)' }}
                    className="text-[11px] font-mono"
                  >
                    {settings.dynamicSeedHex}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {MATERIAL_YOU_WALLPAPER_SEEDS.map((seed) => {
                    const activeSeed =
                      settings.dynamicSeedHex.toUpperCase() === seed.hex.toUpperCase();
                    return (
                      <button
                        key={seed.hex}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            dynamicColorPreview: true,
                            dynamicSeedHex: seed.hex,
                          })
                        }
                        title={seed.label}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs border m3-transition m3-pressable"
                        style={{
                          backgroundColor: activeSeed
                            ? 'var(--md-primary-container)'
                            : 'var(--md-surface-container-low)',
                          borderColor: activeSeed
                            ? 'var(--md-primary)'
                            : 'var(--md-outline-variant)',
                          color: activeSeed
                            ? 'var(--md-on-primary-container)'
                            : 'var(--md-on-surface)',
                        }}
                      >
                        <span
                          style={{ backgroundColor: seed.hex }}
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                        />
                        <span>{seed.label}</span>
                      </button>
                    );
                  })}
                  <label
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border cursor-pointer"
                  >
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
                      className="w-5 h-5 rounded-full border-0 bg-transparent cursor-pointer p-0"
                    />
                    <span>Kustom</span>
                  </label>
                </div>
              </div>
            )}

            {/* Swatch Bar of Current Palette */}
            <div className="flex items-center justify-between gap-3">
              <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs truncate">
                {activeColorTheme.subtitle}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {activeColorTheme.swatchHexes.map((hex) => (
                  <span
                    key={hex}
                    title={hex}
                    style={{ backgroundColor: hex, borderColor: 'var(--md-outline-variant)' }}
                    className="w-4 h-4 rounded-full border"
                  />
                ))}
              </div>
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
                  Pratinjau Komponen Aktif
                </span>
                <span
                  style={{ color: activeTokens.onSurfaceVariant }}
                  className="text-[11px] font-mono"
                >
                  {activeColorTheme.name}
                </span>
              </div>

              {/* Preview Chat Bubbles */}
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

              {/* Preview Composer */}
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
              <span className="text-xs sm:text-sm font-medium">Gaya permukaan kartu</span>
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
                      onClick={() => setSurfaceStyle(styleVal)}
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

            {/* Android 12+ Dynamic Color Precedence Toggle */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="flex items-center justify-between gap-3 pt-3 border-t"
            >
              <div>
                <div className="text-sm font-medium">Android 17 Dynamic Color (Material You)</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Menyesuaikan seluruh tema secara dinamis dari warna seed wallpaper (Android 17
                  API 37 Material 3 Expressive). Nonaktifkan untuk kembali ke palet tetap.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.dynamicColorPreview}
                onClick={() => {
                  void triggerHapticLight(settings.reducedMotionOverride);
                  updateSettings({ dynamicColorPreview: !settings.dynamicColorPreview });
                }}
                style={{
                  backgroundColor: settings.dynamicColorPreview
                    ? 'var(--md-primary)'
                    : 'var(--md-surface-container-highest)',
                }}
                className="w-12 h-7 rounded-full p-1 m3-transition shrink-0"
              >
                <div
                  style={{
                    backgroundColor: settings.dynamicColorPreview
                      ? 'var(--md-on-primary)'
                      : 'var(--md-on-surface-variant)',
                  }}
                  className={`w-5 h-5 rounded-full m3-transition ${
                    settings.dynamicColorPreview ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Reduced Motion Accessibility Toggle */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="flex items-center justify-between gap-3 pt-3 border-t"
            >
              <div>
                <div className="text-sm font-medium">Kurangi Gerakan (Reduced Motion)</div>
                <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Menonaktifkan animasi transisi berulang dan detak orb.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.reducedMotionOverride}
                onClick={() =>
                  updateSettings({ reducedMotionOverride: !settings.reducedMotionOverride })
                }
                style={{
                  backgroundColor: settings.reducedMotionOverride
                    ? 'var(--md-primary)'
                    : 'var(--md-surface-container-highest)',
                }}
                className="w-12 h-7 rounded-full p-1 m3-transition shrink-0"
              >
                <div
                  style={{
                    backgroundColor: settings.reducedMotionOverride
                      ? 'var(--md-on-primary)'
                      : 'var(--md-on-surface-variant)',
                  }}
                  className={`w-5 h-5 rounded-full m3-transition ${
                    settings.reducedMotionOverride ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* 3. Pemilihan Warna App Icon (34 Drive Icons grouped cleanly) */}
          <section
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-3xl border p-5 sm:p-6 space-y-5 nawak-card-surface"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg">
                  App Icon ({APP_ICON_STYLES.length} Gaya)
                </h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
                  Pilih ikon peluncur resmi NawakAi (600DPI Drive Collection).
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
                            setAppIconStyle(iconOpt.id);
                            showToast(`App icon diubah ke ${iconOpt.name}.`);
                          }}
                          className="flex flex-col items-center gap-1.5 group focus:outline-none m3-pressable"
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
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-3xl border p-6 space-y-5 nawak-card-surface"
        >
          <h2 className="font-display font-bold text-lg">Account & Profile</h2>
          <div className="flex items-center gap-4">
            <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={56} />
            <div>
              <div className="font-semibold text-base">
                {onboarding.nickname || 'Pengguna Lokal'}
              </div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Mode Demo Lokal · Tidak ada akun cloud tersambung di Phase 1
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
            onClick={replayOnboarding}
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[44px] px-4 rounded-2xl border text-sm font-medium inline-flex items-center gap-2 hover:bg-[var(--md-selected)] m3-transition m3-pressable"
          >
            <RotateCcw className="w-4 h-4" />
            Ulangi Onboarding
          </button>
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
          className="rounded-3xl border p-6 space-y-4 nawak-card-surface"
        >
          <h2 className="font-display font-bold text-lg">App Language</h2>
          {(['auto', 'id', 'en'] as LanguageCode[]).map((code) => {
            const active = onboarding.language === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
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
          className="rounded-3xl border p-6 space-y-5 nawak-card-surface"
        >
          <div>
            <h2 className="font-display font-bold text-lg">Voice Preferences</h2>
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
                    onClick={() => updateSettings({ preferredVoice: v })}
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
            style={{
              backgroundColor: 'var(--md-surface-container)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="p-4 rounded-2xl border flex items-center justify-between gap-4 opacity-80"
          >
            <div>
              <div className="text-sm font-medium">Always-on Wake Word</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Dinonaktifkan permanen di Phase 1 untuk privasi & efisiensi baterai.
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
          className="rounded-3xl border p-6 space-y-4 nawak-card-surface"
        >
          <h2 className="font-display font-bold text-lg">Notifications &amp; App Updates</h2>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium">Notifikasi pembaruan &amp; tugas</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Menampilkan banner &amp; notifikasi sistem saat versi APK baru tersedia.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.notificationsEnabled}
              onClick={() => {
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
              style={{
                backgroundColor: settings.notificationsEnabled
                  ? 'var(--md-primary)'
                  : 'var(--md-surface-container-highest)',
              }}
              className="w-12 h-7 rounded-full p-1 m3-transition shrink-0"
            >
              <div
                style={{
                  backgroundColor: settings.notificationsEnabled
                    ? 'var(--md-on-primary)'
                    : 'var(--md-on-surface-variant)',
                }}
                className={`w-5 h-5 rounded-full m3-transition ${
                  settings.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between pt-3 border-t"
          >
            <div>
              <div className="text-sm font-medium">Periksa update otomatis</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Cek GitHub Releases secara otomatis saat membuka aplikasi.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoCheckUpdates}
              onClick={() => updateSettings({ autoCheckUpdates: !settings.autoCheckUpdates })}
              style={{
                backgroundColor: settings.autoCheckUpdates
                  ? 'var(--md-primary)'
                  : 'var(--md-surface-container-highest)',
              }}
              className="w-12 h-7 rounded-full p-1 m3-transition shrink-0"
            >
              <div
                style={{
                  backgroundColor: settings.autoCheckUpdates
                    ? 'var(--md-on-primary)'
                    : 'var(--md-on-surface-variant)',
                }}
                className={`w-5 h-5 rounded-full m3-transition ${
                  settings.autoCheckUpdates ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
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
          className="rounded-3xl border p-6 space-y-5 nawak-card-surface"
        >
          <h2 className="font-display font-bold text-lg">Data Controls</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
            Semua percakapan, project, dan preferensi hanya disimpan di localStorage browser Anda.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadExport}
              style={{
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[44px] px-4 rounded-2xl border text-sm font-medium hover:bg-[var(--md-selected)] m3-transition m3-pressable"
            >
              Ekspor Data Demo (JSON)
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearModal(true)}
              style={{
                backgroundColor: 'var(--md-error)',
                color: 'var(--md-on-error)',
              }}
              className="min-h-[44px] px-4 rounded-2xl text-sm font-medium inline-flex items-center gap-2 m3-transition m3-pressable hover:opacity-95"
            >
              <Trash2 className="w-4 h-4" />
              Hapus Semua Data Demo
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
          className="rounded-3xl border p-6 space-y-4 nawak-card-surface"
        >
          <h2 className="font-display font-bold text-lg">Privacy & Permissions</h2>
          <div
            style={{ borderColor: 'var(--md-divider)' }}
            className="flex items-center justify-between py-2 border-b"
          >
            <div>
              <div className="text-sm font-medium">Izin Mikrofon NawakVoice</div>
              <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Mengizinkan NawakVoice meminta akses mikrofon untuk visualisasi orb interaktif.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.micPermissionSimulated}
              onClick={() =>
                updateSettings({ micPermissionSimulated: !settings.micPermissionSimulated })
              }
              style={{
                backgroundColor: settings.micPermissionSimulated
                  ? 'var(--md-primary)'
                  : 'var(--md-surface-container-highest)',
              }}
              className="w-12 h-7 rounded-full p-1 m3-transition shrink-0"
            >
              <div
                style={{
                  backgroundColor: settings.micPermissionSimulated
                    ? 'var(--md-on-primary)'
                    : 'var(--md-on-surface-variant)',
                }}
                className={`w-5 h-5 rounded-full m3-transition ${
                  settings.micPermissionSimulated ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      );
    }

    if (activeSection === 'connected') {
      return (
        <div
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="rounded-3xl border p-6 space-y-4 nawak-card-surface"
        >
          <h2 className="font-display font-bold text-lg">Connected Services</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
            Integrasi eksternal belum diaktifkan pada Phase 1 (UI/UX Foundation).
          </p>
          {['GitHub Repository Sync', 'Google Drive Workspace', 'Android Device Bridge'].map(
            (svc) => (
              <div
                key={svc}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-4 rounded-2xl border flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium">{svc}</div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                    Belum terhubung (Phase 2+)
                  </div>
                </div>
                <button
                  type="button"
                  disabled
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    color: 'var(--md-disabled)',
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium cursor-not-allowed"
                >
                  Disconnected
                </button>
              </div>
            )
          )}
        </div>
      );
    }

    return (
      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="rounded-3xl border p-6 space-y-4 nawak-card-surface"
      >
        <h2 className="font-display font-bold text-lg">About NawakAi vNext</h2>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm leading-relaxed">
          Phase 1 Foundation Prototype — dirancang untuk Android 17 (API 37) dengan Material You &amp;
          Material 3 Expressive serta antarmuka Web Preview responsif &amp; pembaruan APK OTA via
          GitHub Releases.
        </p>
        <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-mono tabular-nums">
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
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-5 space-y-4">
      <div className="hidden lg:block">
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
          Material 3 Expressive · Preferensi Lokal
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div
          className={`${mobileDetailOpen ? 'hidden md:block' : 'block'} md:col-span-5 space-y-3`}
        >
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="rounded-3xl border p-1.5 space-y-0.5 nawak-card-surface"
          >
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
                          backgroundColor: 'var(--md-navigation-selected)',
                          color: 'var(--md-on-primary-container)',
                        }
                      : { color: 'var(--md-on-surface)' }
                  }
                  className={`w-full min-h-[46px] px-3 py-2 rounded-2xl text-left flex items-center justify-between gap-2.5 m3-transition m3-pressable ${
                    active ? 'font-semibold' : 'hover:bg-[var(--md-selected)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      style={{
                        backgroundColor: active
                          ? 'var(--md-primary)'
                          : 'var(--md-surface-container)',
                        color: active ? 'var(--md-on-primary)' : 'var(--md-on-surface-variant)',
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

        <div className={`${mobileDetailOpen ? 'block' : 'hidden md:block'} md:col-span-7`}>
          {renderDetailContent()}
        </div>
      </div>

      {confirmClearModal && (
        <div
          style={{ backgroundColor: 'var(--md-scrim)' }}
          className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-full max-w-sm rounded-3xl border p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display font-bold text-lg">Hapus semua data demo?</h3>
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm">
              Seluruh percakapan baru, project editor lokal, dan riwayat tugas akan direset ke data
              contoh awal.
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
                Ya, Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ProfileView: React.FC = () => {
  const {
    onboarding,
    activeColorTheme,
    activeIconStyle,
    conversations,
    projects,
    tasks,
    navigate,
  } = useApp();

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="p-6 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 nawak-card-surface"
      >
        <div className="flex items-center gap-4">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
          <div>
            <h1 className="font-display text-2xl font-bold">
              {onboarding.nickname || 'Pengguna Lokal'}
            </h1>
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
              Palet {activeColorTheme.name} · App Icon {activeIconStyle.name} · Profil Demo Lokal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('settings')}
          style={{
            backgroundColor: 'var(--md-primary)',
            color: 'var(--md-on-primary)',
          }}
          className="min-h-[44px] px-4 rounded-2xl text-sm font-medium self-start sm:self-center m3-transition m3-pressable hover:opacity-95"
        >
          Kelola di Settings
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Percakapan', value: conversations.length },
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
            className="p-4 rounded-2xl border nawak-card-surface"
          >
            <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
              {stat.label}
            </div>
            <div className="font-display text-2xl font-bold tabular-nums mt-1">{stat.value}</div>
          </div>
        ))}
      </div>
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
          Help & Feedback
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
        className="p-6 rounded-3xl border space-y-4 nawak-card-surface"
      >
        <h2 className="font-display font-bold text-base">Apa yang bisa diuji di Phase 1?</h2>
        <ul
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="space-y-2 text-sm list-disc pl-5"
        >
          <li>Alur Onboarding 6 langkah beserta pilihan 6 palet (termasuk Material You) &amp; 34 ikon peluncur.</li>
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
        className="p-6 rounded-3xl border space-y-4 nawak-card-surface"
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
