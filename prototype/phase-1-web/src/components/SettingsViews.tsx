import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Database,
  Globe,
  Info,
  Link2,
  Mic,
  Palette,
  RotateCcw,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { MASCOT_THEMES } from '../data/demoData';
import { useApp } from '../state/AppContext';
import type { LanguageCode, ThemeMode } from '../types/nawakai';
import { MascotAvatar } from './MascotAvatar';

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
    setMascotThemeId,
    activeMascotTheme,
    settings,
    updateSettings,
    exportDemoData,
    clearAllDemoData,
    replayOnboarding,
    showToast,
  } = useApp();

  const [activeSection, setActiveSection] = useState<SettingsSection>('personalization');
  const [confirmClearModal, setConfirmClearModal] = useState(false);

  const categories: { id: SettingsSection; label: string; subtitle: string; icon: React.ReactNode }[] = [
    {
      id: 'account',
      label: 'Account & Profile',
      subtitle: onboarding.nickname || 'Pengguna Lokal',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'personalization',
      label: 'Personalization',
      subtitle: `${onboarding.themeMode} · ${activeMascotTheme.name}`,
      icon: <Palette className="w-4 h-4" />,
    },
    {
      id: 'language',
      label: 'App Language',
      subtitle: onboarding.language.toUpperCase(),
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'voice',
      label: 'Voice Preferences',
      subtitle: `${settings.preferredVoice} (${settings.speechRate}x)`,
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
      subtitle: 'Kontrol mikrofon & file',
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

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Material 3 Expressive Settings · Preferensi Lokal Phase 1
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Settings</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Category List */}
        <div className="md:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-2 space-y-1 self-start">
          {categories.map((cat) => {
            const active = activeSection === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveSection(cat.id)}
                className={`w-full min-h-[52px] px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                    : 'hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    {cat.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{cat.label}</div>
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

        {/* Detail Pane */}
        <div className="md:col-span-8 space-y-4">
          {activeSection === 'account' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-5">
              <h2 className="font-display font-bold text-lg">Account & Profile</h2>
              <div className="flex items-center gap-4">
                <MascotAvatar themeId={onboarding.mascotThemeId} size={56} />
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
          )}

          {activeSection === 'personalization' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-6">
              <h2 className="font-display font-bold text-lg">Personalization</h2>

              <div className="space-y-2">
                <span className="text-sm font-medium block">Tema Aplikasi</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setThemeMode(mode)}
                      className={`min-h-[44px] rounded-2xl border text-sm font-medium capitalize ${
                        onboarding.themeMode === mode
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 py-2 border-y border-slate-100 dark:border-white/5">
                <div>
                  <div className="text-sm font-medium">Dynamic Color Preview</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Selaraskan aksen dengan palet maskot NawakAi v4 pilihan Anda.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.dynamicColorPreview}
                  onClick={() =>
                    updateSettings({ dynamicColorPreview: !settings.dynamicColorPreview })
                  }
                  className={`w-12 h-7 rounded-full transition-colors p-1 ${
                    settings.dynamicColorPreview ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      settings.dynamicColorPreview ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Tema Maskot Dinamis (15 Palet Resmi)</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {activeMascotTheme.name}
                  </span>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                  {MASCOT_THEMES.map((mt) => (
                    <button
                      key={mt.id}
                      type="button"
                      onClick={() => setMascotThemeId(mt.id)}
                      title={mt.name}
                      aria-label={`Pilih ${mt.name}`}
                      className={`p-1.5 rounded-2xl border flex items-center justify-center min-h-[48px] ${
                        onboarding.mascotThemeId === mt.id
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <img
                        src={mt.imagePath}
                        alt={mt.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'language' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-4">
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
          )}

          {activeSection === 'voice' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-5">
              <div>
                <h2 className="font-display font-bold text-lg">Voice Preferences</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Pengaturan ini hanya untuk simulasi demo Phase 1. Always-on listening dinonaktifkan secara default demi privasi.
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
          )}

          {activeSection === 'notifications' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-4">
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
          )}

          {activeSection === 'data' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-5">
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
          )}

          {activeSection === 'privacy' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg">Privacy & Permissions</h2>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-white/5">
                <div>
                  <div className="text-sm font-medium">Izin Mikrofon Simulasi (Voice)</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Mengizinkan alur skrip demo saat menekan tombol mikrofon di NawakVoice.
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
          )}

          {activeSection === 'connected' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-4">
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
          )}

          {activeSection === 'about' && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 space-y-3">
              <h2 className="font-display font-bold text-lg">About NawakAi vNext</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Phase 1 Foundation Prototype — menampilkan arsitektur NawakNgobrol, NawakStudio, dan NawakVoice dengan data demo lokal tanpa klaim koneksi model atau build APK sungguhan.
              </p>
              <div className="text-xs text-slate-400 font-mono">
                Version: Phase 1 UI/UX Reference · Storage: Local Browser Only
              </div>
            </div>
          )}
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
  const { onboarding, activeMascotTheme, conversations, projects, tasks, navigate } = useApp();

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <MascotAvatar themeId={onboarding.mascotThemeId} size={68} />
          <div>
            <h1 className="font-display text-2xl font-bold">
              {onboarding.nickname || 'Pengguna Lokal'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Maskot aktif: {activeMascotTheme.name} · Profil Demo Lokal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('settings')}
          className="min-h-[44px] px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium self-start sm:self-center"
        >
          Kelola di Settings
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
          <div className="text-xs text-slate-500 dark:text-slate-400">Percakapan</div>
          <div className="font-display text-2xl font-bold tabular-nums mt-1">
            {conversations.length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
          <div className="text-xs text-slate-500 dark:text-slate-400">Project Studio</div>
          <div className="font-display text-2xl font-bold tabular-nums mt-1">
            {projects.length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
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

      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-4">
        <h2 className="font-display font-bold text-base">Apa yang bisa diuji di Phase 1?</h2>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
          <li>Alur Onboarding 6 langkah beserta pilihan tema terang/gelap dan 15 maskot resmi.</li>
          <li>Router deterministik di Beranda & Voice untuk memetakan tugas ke Ngobrol atau Studio.</li>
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
        className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-4"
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
