import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FolderOpen,
  Layers,
  MessageSquare,
  Mic,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Monitor,
  X,
} from 'lucide-react';
import { MASCOT_THEMES } from '../data/demoData';
import { useApp } from '../state/AppContext';
import type { FocusArea, LanguageCode, ThemeMode } from '../types/nawakai';
import { MascotAvatar } from './MascotAvatar';

export const OnboardingFlow: React.FC = () => {
  const {
    onboarding,
    updateOnboarding,
    toggleFocusArea,
    completeOnboarding,
    activeMascotTheme,
  } = useApp();

  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [nicknameError, setNicknameError] = useState('');

  const step = onboarding.currentStep;
  const totalSteps = 6;

  const goNext = () => {
    if (step === 2 && onboarding.nickname.trim().length > 28) {
      setNicknameError('Nama panggilan maksimal 28 karakter.');
      return;
    }
    setNicknameError('');
    if (step < totalSteps - 1) {
      updateOnboarding({ currentStep: step + 1 });
    } else {
      completeOnboarding();
    }
  };

  const goBack = () => {
    setNicknameError('');
    if (step > 0) {
      updateOnboarding({ currentStep: step - 1 });
    }
  };

  const skipStep = () => {
    setNicknameError('');
    if (step < totalSteps - 1) {
      updateOnboarding({ currentStep: step + 1 });
    } else {
      completeOnboarding();
    }
  };

  const languageOptions: { value: LanguageCode; title: string; subtitle: string }[] = [
    {
      value: 'auto',
      title: 'Otomatis (Ikuti Perangkat)',
      subtitle: 'Menyesuaikan bahasa sistem perangkat atau browser Anda.',
    },
    {
      value: 'id',
      title: 'Bahasa Indonesia',
      subtitle: 'Antarmuka utama dan contoh prompt dalam Bahasa Indonesia.',
    },
    {
      value: 'en',
      title: 'English',
      subtitle: 'Primary navigation labels and preview prompts in English.',
    },
  ];

  const themeOptions: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'system', label: 'System', icon: <Monitor className="w-4 h-4" /> },
    { value: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
    { value: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
  ];

  const focusOptions: {
    id: FocusArea;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'ngobrol',
      title: 'Asisten Harian (NawakNgobrol)',
      desc: 'Tanya jawab cepat, menulis caption, meringkas PDF, dan menyusun dokumen.',
      icon: <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
    },
    {
      id: 'studio',
      title: 'Bangun Aplikasi & Web (NawakStudio)',
      desc: 'Workspace project multi-file untuk Android, website, game, dan debugging.',
      icon: <Layers className="w-5 h-5 text-violet-600 dark:text-violet-400" />,
    },
    {
      id: 'voice',
      title: 'Produktivitas Suara (NawakVoice)',
      desc: 'Mulai tugas lewat suara lalu lanjutkan konteksnya di Ngobrol atau Studio.',
      icon: <Mic className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Progress Bar */}
      <header className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={goBack}
              aria-label="Kembali"
              className="min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-11 h-11 flex items-center justify-center">
              <MascotAvatar themeId={onboarding.mascotThemeId} size={36} />
            </div>
          )}
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            Langkah {step + 1} dari {totalSteps}
          </span>
        </div>

        <div className="flex-1 max-w-[180px] h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-200"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>

        {step > 0 && step < totalSteps - 1 ? (
          <button
            type="button"
            onClick={skipStep}
            className="min-h-[44px] px-3 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap"
          >
            Lewati
          </button>
        ) : (
          <div className="w-[56px]" />
        )}
      </header>

      {/* Step Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-4 flex flex-col justify-center">
        {step === 0 && (
          <section className="space-y-7 py-4">
            <div className="flex items-center gap-4">
              <MascotAvatar themeId={onboarding.mascotThemeId} size={76} />
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  NawakAi vNext · Phase 1 Prototype
                </p>
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                  Personal AI Work Operating System
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance leading-[1.15]">
                Satu AI. Banyak hal bisa selesai.
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Gabungkan obrolan harian di <strong>NawakNgobrol</strong>, pembangunan aplikasi di{' '}
                <strong>NawakStudio</strong>, dan kendali suara terpadu lewat{' '}
                <strong>NawakVoice</strong> dalam satu konteks tugas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-2" />
                <h2 className="font-display font-semibold text-sm">NawakNgobrol</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Menulis, meringkas file, dan riset ringan.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                <Layers className="w-5 h-5 text-violet-600 dark:text-violet-400 mb-2" />
                <h2 className="font-display font-semibold text-sm">NawakStudio</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Workspace project Android, web, dan kode.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                <Mic className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-2" />
                <h2 className="font-display font-semibold text-sm">NawakVoice</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Pintu masuk suara yang meneruskan konteks tugas.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={goNext}
                className="min-h-[48px] px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                Mulai
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowHowItWorks(true)}
                className="min-h-[48px] px-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center justify-center transition-colors"
              >
                Lihat cara kerja
              </button>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="space-y-6 py-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Pilih bahasa utama
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Pengaturan ini disimpan secara lokal dan dapat diubah kapan saja di Settings.
              </p>
            </div>

            <div className="space-y-3">
              {languageOptions.map((opt) => {
                const selected = onboarding.language === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateOnboarding({ language: opt.value })}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-center justify-between gap-4 min-h-[64px] ${
                      selected
                        ? 'bg-blue-50/70 dark:bg-blue-500/10 border-blue-600 dark:border-blue-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-sm">{opt.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {opt.subtitle}
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                        selected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-6 py-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Personalisasi ruang kerja
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Tambahkan nama panggilan opsional dan pilih tampilan yang paling nyaman. Tidak perlu data sensitif.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="onboarding-nickname" className="block text-sm font-medium">
                Nama panggilan (opsional)
              </label>
              <input
                id="onboarding-nickname"
                type="text"
                value={onboarding.nickname}
                onChange={(e) => {
                  setNicknameError('');
                  updateOnboarding({ nickname: e.target.value });
                }}
                placeholder="Misalnya: Ferry, Nawak, atau Raka"
                className="w-full min-h-[48px] px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {nicknameError && <p className="text-xs text-rose-600 dark:text-rose-400">{nicknameError}</p>}
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium">Tema tampilan</span>
              <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                {themeOptions.map((t) => {
                  const active = onboarding.themeMode === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => updateOnboarding({ themeMode: t.value })}
                      className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                        active
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {t.icon}
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Warna maskot dinamis</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {activeMascotTheme.name}
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                {MASCOT_THEMES.map((mt) => {
                  const selected = onboarding.mascotThemeId === mt.id;
                  return (
                    <button
                      key={mt.id}
                      type="button"
                      onClick={() => updateOnboarding({ mascotThemeId: mt.id })}
                      title={mt.name}
                      aria-label={`Pilih tema maskot ${mt.name}`}
                      className={`p-1.5 rounded-2xl border flex items-center justify-center transition-transform min-h-[48px] ${
                        selected
                          ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-500/15 scale-105'
                          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 hover:scale-105'
                      }`}
                    >
                      <img
                        src={mt.imagePath}
                        alt={mt.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-6 py-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Pilih fokus pekerjaan Anda
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Bisa pilih lebih dari satu atau lewati. Semua ruang kerja tetap bisa diakses kapan saja.
              </p>
            </div>

            <div className="space-y-3">
              {focusOptions.map((opt) => {
                const selected = onboarding.focusAreas.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleFocusArea(opt.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-start gap-3.5 ${
                      selected
                        ? 'bg-blue-50/70 dark:bg-blue-500/10 border-blue-600 dark:border-blue-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                      {opt.icon}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">{opt.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {opt.desc}
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 mt-1 rounded-md flex items-center justify-center border shrink-0 ${
                        selected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="space-y-6 py-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Izin hanya saat dibutuhkan
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                NawakAi tidak menyalakan mikrofon di latar belakang dan tidak memaksa akses file saat onboarding.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-medium text-sm">Mikrofon hanya untuk NawakVoice</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Izin mikrofon baru dijelaskan dan diminta ketika Anda menekan tombol mikrofon di layar Voice. Di Phase 1 ini, suara berjalan dalam mode demo terskrip lokal.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-medium text-sm">Pemilih file saat Anda melampirkan berkas</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Akses file hanya dipanggil saat Anda menekan tombol lampirkan (+) pada composer atau mengimpor project di Studio.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-medium text-sm">Persetujuan sebelum aksi berdampak tinggi</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Aksi seperti publikasi, penghapusan, atau pengiriman eksternal selalu meminta konfirmasi Anda terlebih dahulu.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                updateOnboarding({ permissionExplainerAck: !onboarding.permissionExplainerAck })
              }
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-between text-sm"
            >
              <span>Saya memahami cara izin digunakan (Simulasi Phase 1)</span>
              <div
                className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                  onboarding.permissionExplainerAck
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {onboarding.permissionExplainerAck && <Check className="w-3.5 h-3.5" />}
              </div>
            </button>
          </section>
        )}

        {step === 5 && (
          <section className="space-y-6 py-4">
            <div className="flex items-center gap-4">
              <MascotAvatar themeId={onboarding.mascotThemeId} size={64} />
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Siap digunakan{onboarding.nickname ? `, ${onboarding.nickname}` : ''}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Ringkasan preferensi lokal Anda untuk preview Phase 1.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
              <div className="p-4 flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Bahasa</span>
                <span className="font-medium">
                  {onboarding.language === 'auto'
                    ? 'Otomatis'
                    : onboarding.language === 'id'
                      ? 'Bahasa Indonesia'
                      : 'English'}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Tema & Maskot</span>
                <span className="font-medium">
                  {onboarding.themeMode} · {activeMascotTheme.name}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Fokus utama</span>
                <span className="font-medium capitalize">
                  {onboarding.focusAreas.length > 0 ? onboarding.focusAreas.join(', ') : 'Semua ruang kerja'}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Mode runtime</span>
                <span className="font-medium text-blue-600 dark:text-blue-400">
                  Preview Lokal (Demo UI/UX)
                </span>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Bottom Action Bar */}
      {step > 0 && (
        <footer className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-8 pt-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[48px] px-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={goNext}
            className="min-h-[48px] flex-1 sm:flex-initial sm:min-w-[200px] px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            {step === totalSteps - 1 ? 'Masuk ke NawakAi' : 'Lanjut'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </footer>
      )}

      {/* How it works sheet */}
      {showHowItWorks && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h2 className="font-display font-bold text-lg">Cara kerja NawakAi</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                aria-label="Tutup"
                className="min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <li>
                <strong>1. Sampaikan tujuan lewat teks atau suara:</strong> Sistem menganalisis intent dan menjelaskan ruang kerja yang cocok sebelum dijalankan.
              </li>
              <li>
                <strong>2. Konteks tugas tetap terhubung:</strong> Pekerjaan yang dimulai di Voice dapat langsung dilanjutkan di Ngobrol atau Studio.
              </li>
              <li>
                <strong>3. Kontrol penuh di tangan Anda:</strong> Anda bisa mengubah tujuan workspace secara manual, dan aksi berisiko tinggi selalu meminta konfirmasi.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowHowItWorks(false)}
              className="w-full min-h-[48px] rounded-2xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
