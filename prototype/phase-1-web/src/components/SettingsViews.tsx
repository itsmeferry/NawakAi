import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Database,
  Globe,
  Info,
  Link2,
  Mic,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { APP_COLOR_THEMES, APP_ICON_STYLES } from '../data/demoData';
import { useApp } from '../state/AppContext';
import type { LanguageCode, ThemeMode } from '../types/nawakai';
import { NawakAppIcon } from './MascotAvatar';

type SettingsSection =
  | 'account'
  | 'personalization'
  | 'language'
  | 'voice'
  | 'notifications'
  | 'data'
  | 'privacy'
  | 'connected'
  | 'about';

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
    activeIconStyle,
    settings,
    updateSettings,
    exportDemoData,
    clearAllDemoData,
    replayOnboarding,
    showToast,
  } = useApp();

  const [activeSection, setActiveSection] = useState<SettingsSection>('personalization');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [confirmClearModal, setConfirmClearModal] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'checking' | 'up-to-date'>('idle');
  const [lastCheckedLabel, setLastCheckedLabel] = useState('Belum diperiksa sesi ini');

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
      subtitle: 'vNext Phase 1 Prototype',
      icon: <Info className="w-4 h-4" />,
    },
  ];

  const activeCategoryMeta = categories.find((c) => c.id === activeSection) ?? categories[0];

  const handleSelectCategory = (id: SettingsSection) => {
    setActiveSection(id);
    setMobileDetailOpen(true);
  };

  const handleCheckUpdates = () => {
    if (updateStatus === 'checking') return;
    setUpdateStatus('checking');
    window.setTimeout(() => {
      setUpdateStatus('up-to-date');
      setLastCheckedLabel(
        `Terakhir diperiksa ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      );
      showToast('NawakAi sudah menggunakan build preview terbaru.');
    }, 850);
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
    <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={46} />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm sm:text-base truncate">
              NawakAi vNext
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Versi 1.0.0-phase1 · Preview Lokal
            </div>
          </div>
        </div>
        {updateStatus === 'up-to-date' && (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Terbaru
          </span>
        )}
      </div>

      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/5">
        <span className="truncate">{lastCheckedLabel}</span>
        <button
          type="button"
          onClick={handleCheckUpdates}
          disabled={updateStatus === 'checking'}
          style={{ backgroundColor: 'var(--nawak-accent)' }}
          className="min-h-[38px] px-4 rounded-full text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${updateStatus === 'checking' ? 'animate-spin' : ''}`} />
          <span>{updateStatus === 'checking' ? 'Memeriksa...' : 'Periksa update'}</span>
        </button>
      </div>
    </div>
  );

  const renderDetailContent = () => {
    if (activeSection === 'personalization') {
      return (
        <div className="space-y-6">
          {/* 1. Pemilihan Gelap / Terang / Sistem (Visual Phone Cards like Attachment 3) */}
          <section className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg">Appearance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pilih tampilan terang, gelap, atau ikuti tema sistem perangkat.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-100/80 dark:bg-[#1B202C] grid grid-cols-3 gap-3">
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
                    className="flex flex-col items-center gap-2 focus:outline-none group"
                  >
                    <div
                      style={selected ? { borderColor: 'var(--nawak-accent)' } : undefined}
                      className={`relative w-full aspect-[1/1.05] rounded-2xl overflow-hidden border-2 transition-all ${
                        selected
                          ? 'shadow-md scale-[1.02]'
                          : 'border-transparent hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      {item.id === 'system' && (
                        <div className="w-full h-full flex">
                          {/* Half Light */}
                          <div className="w-1/2 h-full bg-[#F8FAFC] p-2 flex flex-col justify-between">
                            <div className="w-full h-2.5 rounded-full bg-slate-200" />
                            <div className="space-y-1.5">
                              <div className="w-full h-3 rounded bg-slate-200" />
                              <div className="w-3/4 h-2 rounded bg-slate-200" />
                            </div>
                          </div>
                          {/* Half Dark */}
                          <div className="w-1/2 h-full bg-[#181B24] p-2 flex flex-col justify-between">
                            <div className="w-full h-2.5 rounded-full bg-white/15" />
                            <div className="space-y-1.5">
                              <div className="w-full h-3 rounded bg-white/15" />
                              <div className="w-3/4 h-2 rounded bg-white/10" />
                            </div>
                          </div>
                        </div>
                      )}

                      {item.id === 'light' && (
                        <div className="w-full h-full bg-[#FFFFFF] p-2.5 flex flex-col justify-between border border-slate-200/70 rounded-xl">
                          <div className="mx-auto w-8 h-1.5 rounded-full bg-slate-800/80" />
                          <div className="space-y-1.5">
                            <div className="w-3/4 h-2.5 rounded bg-slate-200" />
                            <div className="w-full h-6 rounded-lg bg-slate-100" />
                          </div>
                        </div>
                      )}

                      {item.id === 'dark' && (
                        <div className="w-full h-full bg-[#161922] p-2.5 flex flex-col justify-between">
                          <div className="mx-auto w-8 h-1.5 rounded-full bg-white/25" />
                          <div className="space-y-1.5">
                            <div className="w-3/4 h-2.5 rounded bg-white/15" />
                            <div className="w-full h-6 rounded-lg bg-white/10" />
                          </div>
                        </div>
                      )}

                      {selected && (
                        <span
                          style={{ backgroundColor: 'var(--nawak-accent)' }}
                          className="absolute bottom-2 left-2 w-5 h-5 rounded-full text-white inline-flex items-center justify-center shadow"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-xs sm:text-sm ${
                        selected
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Pemilihan Warna / Tema Apps (Attachment 2 Exact 5 Colors + Kaca/Solid Toggle) */}
          <section className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg">Tema & Warna Aplikasi</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pilih aksen warna utama dan gaya permukaan antarmuka.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {activeColorTheme.name}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-[#192238] grid grid-cols-5 gap-2">
              {APP_COLOR_THEMES.map((ct) => {
                const selected = onboarding.appColorTheme === ct.id;
                return (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setAppColorTheme(ct.id)}
                    className="flex flex-col items-center gap-2 focus:outline-none"
                  >
                    <span
                      className={`p-1 rounded-2xl transition-all ${
                        selected ? 'ring-2 bg-white/10 scale-105' : 'hover:scale-105'
                      }`}
                      style={
                        selected
                          ? { boxShadow: `0 0 0 2px ${ct.ringColor}` }
                          : undefined
                      }
                    >
                      <span
                        className="block w-10 h-10 sm:w-12 sm:h-12 rounded-full shadow-inner"
                        style={{ background: ct.swatchGradient }}
                      />
                    </span>
                    <span
                      className={`text-[11px] sm:text-xs ${
                        selected
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {ct.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                Gaya permukaan kartu
              </span>
              <div className="inline-flex p-1 rounded-full bg-slate-100 dark:bg-[#192238] border border-slate-200/70 dark:border-white/10">
                {(['glass', 'solid'] as const).map((styleVal) => {
                  const active = onboarding.surfaceStyle === styleVal;
                  return (
                    <button
                      key={styleVal}
                      type="button"
                      onClick={() => setSurfaceStyle(styleVal)}
                      style={active ? { backgroundColor: 'var(--nawak-accent)' } : undefined}
                      className={`min-h-[34px] px-4 rounded-full text-xs font-medium transition-colors ${
                        active
                          ? 'text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {styleVal === 'glass' ? 'Kaca' : 'Solid'}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Pemilihan Warna App Icon (Attachment 1 4-Column Grid) */}
          <section className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg">App Icon</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pilih gaya ikon NawakAi favorit Anda.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {activeIconStyle.name}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-x-3 gap-y-4 pt-1">
              {APP_ICON_STYLES.map((iconOpt) => {
                const selected = onboarding.appIconStyle === iconOpt.id;
                return (
                  <button
                    key={iconOpt.id}
                    type="button"
                    onClick={() => {
                      setAppIconStyle(iconOpt.id);
                      showToast(`App icon diubah ke ${iconOpt.name}.`);
                    }}
                    className="flex flex-col items-center gap-1.5 group focus:outline-none"
                  >
                    <div
                      className={`transition-transform duration-150 ${
                        selected ? 'scale-105' : 'group-hover:scale-105'
                      }`}
                    >
                      <NawakAppIcon iconStyleId={iconOpt.id} size={58} />
                    </div>
                    <span
                      className={`text-xs truncate max-w-full ${
                        selected
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {iconOpt.name}
                    </span>
                    <div className="h-5 flex items-center justify-center">
                      {selected && (
                        <span
                          style={{ backgroundColor: 'var(--nawak-accent)' }}
                          className="w-4 h-4 rounded-full text-white inline-flex items-center justify-center"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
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
        <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-5">
          <h2 className="font-display font-bold text-lg">Account & Profile</h2>
          <div className="flex items-center gap-4">
            <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={56} />
            <div>
              <div className="font-semibold text-base">
                {onboarding.nickname || 'Pengguna Lokal'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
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
              className="w-full min-h-[44px] px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={replayOnboarding}
            className="min-h-[44px] px-4 rounded-2xl border border-slate-200 dark:border-white/10 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-white/5"
          >
            <RotateCcw className="w-4 h-4" />
            Ulangi Onboarding
          </button>
        </div>
      );
    }

    if (activeSection === 'language') {
      return (
        <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">App Language</h2>
          {(['auto', 'id', 'en'] as LanguageCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLanguage(code)}
              className={`w-full min-h-[52px] px-4 rounded-2xl border text-left flex items-center justify-between text-sm font-medium ${
                onboarding.language === code
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <span>
                {code === 'auto'
                  ? 'Otomatis (Ikuti perangkat)'
                  : code === 'id'
                    ? 'Bahasa Indonesia'
                    : 'English'}
              </span>
              {onboarding.language === code && <span>Aktif</span>}
            </button>
          ))}
        </div>
      );
    }

    if (activeSection === 'voice') {
      return (
        <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-lg">Voice Preferences</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Pengaturan ini untuk NawakLive Phase 1. Always-on listening dinonaktifkan secara default demi privasi.
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium block">Karakter Suara (Demo)</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['Nawak Warm', 'Nawak Clear', 'Nawak Calm'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateSettings({ preferredVoice: v })}
                  className={`min-h-[44px] px-3 rounded-2xl border text-sm font-medium ${
                    settings.preferredVoice === v
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  {v}
                </button>
              ))}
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
              className="w-full accent-blue-600"
            />
          </div>

          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-between gap-4 opacity-75">
            <div>
              <div className="text-sm font-medium">Always-on Wake Word</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Dinonaktifkan permanen di Phase 1 untuk privasi & efisiensi baterai.
              </div>
            </div>
            <span className="text-xs font-medium text-slate-500">Disabled</span>
          </div>
        </div>
      );
    }

    if (activeSection === 'notifications') {
      return (
        <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Notifications</h2>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium">Pemberitahuan dalam aplikasi</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Menampilkan toast status tugas di antarmuka web preview.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.notificationsEnabled}
              onClick={() =>
                updateSettings({ notificationsEnabled: !settings.notificationsEnabled })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors ${
                settings.notificationsEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      );
    }

    if (activeSection === 'data') {
      return (
        <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-5">
          <h2 className="font-display font-bold text-lg">Data Controls</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Semua percakapan, project, dan preferensi hanya disimpan di localStorage browser Anda.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadExport}
              className="min-h-[44px] px-4 rounded-2xl border border-slate-200 dark:border-white/10 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
            >
              Ekspor Data Demo (JSON)
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearModal(true)}
              className="min-h-[44px] px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium inline-flex items-center gap-2"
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
        <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Privacy & Permissions</h2>
          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-white/5">
            <div>
              <div className="text-sm font-medium">Izin Mikrofon NawakLive</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Mengizinkan NawakLive meminta akses mikrofon atau menjalankan demo suara interaktif.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.micPermissionSimulated}
              onClick={() =>
                updateSettings({ micPermissionSimulated: !settings.micPermissionSimulated })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors ${
                settings.micPermissionSimulated
                  ? 'bg-blue-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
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
        <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">Connected Services</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Integrasi eksternal belum diaktifkan pada Phase 1 (UI/UX Foundation).
          </p>
          {['GitHub Repository Sync', 'Google Drive Workspace', 'Android Device Bridge'].map(
            (svc) => (
              <div
                key={svc}
                className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium">{svc}</div>
                  <div className="text-xs text-slate-400">Belum terhubung (Phase 2+)</div>
                </div>
                <button
                  type="button"
                  disabled
                  className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-400 cursor-not-allowed"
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
      <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-6 space-y-3">
        <h2 className="font-display font-bold text-lg">About NawakAi vNext</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Phase 1 Foundation Prototype — menampilkan arsitektur NawakNgobrol, NawakStudio, dan NawakLive dengan data demo lokal tanpa klaim koneksi model atau build APK sungguhan.
        </p>
        <div className="text-xs text-slate-400 font-mono">
          Version: 1.0.0-phase1 · Storage: Local Browser Only
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
      {/* Header: on mobile detail sub-menu, show Back to Settings button cleanly */}
      {mobileDetailOpen ? (
        <div className="md:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileDetailOpen(false)}
            aria-label="Kembali ke daftar Settings"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center hover:bg-slate-200/60 dark:hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Settings</p>
            <h1 className="font-display text-xl font-bold tracking-tight">
              {activeCategoryMeta.label}
            </h1>
          </div>
        </div>
      ) : (
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Material 3 Expressive · Preferensi Lokal
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Settings</h1>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column (Landing List + Version & Updater Card): Hidden on mobile when sub-menu is open */}
        <div className={`${mobileDetailOpen ? 'hidden md:block' : 'block'} md:col-span-5 space-y-4`}>
          <div className="rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-2 space-y-1">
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
                          backgroundColor: 'var(--nawak-accent-soft)',
                          color: 'var(--nawak-accent)',
                        }
                      : undefined
                  }
                  className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                    active ? 'font-semibold' : 'hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800/90 flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200">
                      {cat.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate text-slate-900 dark:text-white">
                        {cat.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {cat.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>

          {/* Card Version NawakAi + Updater directly below Settings list */}
          {renderVersionUpdaterCard()}
        </div>

        {/* Right Detail Pane: Shown on mobile ONLY when a sub-menu is opened; always visible on desktop */}
        <div className={`${mobileDetailOpen ? 'block' : 'hidden md:block'} md:col-span-7`}>
          {renderDetailContent()}
        </div>
      </div>

      {/* Destructive Clear Confirmation Modal */}
      {confirmClearModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Hapus semua data demo?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Seluruh percakapan baru, project editor lokal, dan riwayat tugas akan direset ke data contoh awal.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearModal(false)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllDemoData();
                  setConfirmClearModal(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium"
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
  const { onboarding, activeColorTheme, activeIconStyle, conversations, projects, tasks, navigate } =
    useApp();

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="p-6 rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
          <div>
            <h1 className="font-display text-2xl font-bold">
              {onboarding.nickname || 'Pengguna Lokal'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tema {activeColorTheme.name} · App Icon {activeIconStyle.name} · Profil Demo Lokal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('settings')}
          style={{ backgroundColor: 'var(--nawak-accent)' }}
          className="min-h-[44px] px-4 rounded-2xl text-white text-sm font-medium self-start sm:self-center hover:opacity-90"
        >
          Kelola di Settings
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10">
          <div className="text-xs text-slate-500 dark:text-slate-400">Percakapan</div>
          <div className="font-display text-2xl font-bold tabular-nums mt-1">
            {conversations.length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10">
          <div className="text-xs text-slate-500 dark:text-slate-400">Project Studio</div>
          <div className="font-display text-2xl font-bold tabular-nums mt-1">
            {projects.length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tugas Terpadu</div>
          <div className="font-display text-2xl font-bold tabular-nums mt-1">{tasks.length}</div>
        </div>
      </div>
    </div>
  );
};

export const AboutHelpView: React.FC = () => {
  const { settings, submitFeedback, replayOnboarding } = useApp();
  const [feedbackText, setFeedbackText] = useState('');

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Help & Feedback
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Panduan singkat penggunaan NawakAi vNext Phase 1 Prototype.
        </p>
      </div>

      <div className="p-6 rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 space-y-4">
        <h2 className="font-display font-bold text-base">Apa yang bisa diuji di Phase 1?</h2>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
          <li>Alur Onboarding 6 langkah beserta pilihan tema terang/gelap dan warna aplikasi.</li>
          <li>Router deterministik di Beranda & NawakLive untuk memetakan tugas ke Ngobrol atau Studio.</li>
          <li>Editor file lokal dan simulasi build di NawakStudio (ditandai Demo build).</li>
        </ul>
        <button
          type="button"
          onClick={replayOnboarding}
          className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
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
        className="p-6 rounded-3xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 space-y-4"
      >
        <h2 className="font-display font-bold text-base">Kirim Catatan / Feedback (Lokal)</h2>
        <textarea
          rows={3}
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          placeholder="Tulis catatan review UI/UX untuk milestone Phase 1..."
          className="w-full p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={!feedbackText.trim()}
          className="min-h-[44px] px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium"
        >
          Simpan Feedback Lokal
        </button>

        {settings.feedbackDrafts.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-white/5 space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Catatan tersimpan ({settings.feedbackDrafts.length}):
            </div>
            {settings.feedbackDrafts.map((fb) => (
              <div
                key={fb.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs flex justify-between gap-3"
              >
                <span>{fb.message}</span>
                <span className="text-slate-400 shrink-0">{fb.createdAt}</span>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};
