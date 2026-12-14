import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FolderOpen,
  Layers,
  MessageSquare,
  Mic,
  Monitor,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { APP_COLOR_THEMES } from '../data/demoData';
import { LANGUAGE_OPTIONS } from '../utils/i18n';
import { useApp } from '../state/AppContext';
import { MATERIAL_YOU_WALLPAPER_SEEDS } from '../theme/tokens';
import type { FocusArea, ThemeMode } from '../types/nawakai';
import { NawakAppIcon } from './MascotAvatar';

export const OnboardingFlow: React.FC = () => {
  const {
    onboarding,
    settings,
    updateSettings,
    updateOnboarding,
    setAppColorTheme,
    toggleFocusArea,
    completeOnboarding,
    activeColorTheme,
    reducedMotion,
  } = useApp();

  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [nicknameError, setNicknameError] = useState('');

  useEffect(() => {
    if (!showHowItWorks) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHowItWorks(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHowItWorks]);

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

  const smartOpt = LANGUAGE_OPTIONS.find((opt) => opt.code === 'auto')!;
  const otherLangOptions = LANGUAGE_OPTIONS.filter((opt) => opt.code !== 'auto');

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
    chipBg: string;
    chipFg: string;
  }[] = [
    {
      id: 'ngobrol',
      title: 'Asisten Harian (NawakNgobrol)',
      desc: 'Tanya jawab cepat, menulis caption, meringkas PDF, dan menyusun dokumen.',
      icon: <MessageSquare className="w-5 h-5" />,
      chipBg: 'var(--md-primary-container)',
      chipFg: 'var(--md-on-primary-container)',
    },
    {
      id: 'studio',
      title: 'Bangun Aplikasi & Web (NawakStudio)',
      desc: 'Workspace project multi-file untuk Android, website, game, dan debugging.',
      icon: <Layers className="w-5 h-5" />,
      chipBg: 'var(--md-secondary-container)',
      chipFg: 'var(--md-on-secondary-container)',
    },
    {
      id: 'voice',
      title: 'Produktivitas Suara (NawakVoice)',
      desc: 'Mulai tugas lewat suara lalu lanjutkan konteksnya di Ngobrol atau Studio.',
      icon: <Mic className="w-5 h-5" />,
      chipBg: 'var(--md-tertiary-container)',
      chipFg: 'var(--md-on-tertiary-container)',
    },
  ];

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="min-h-[100dvh] flex flex-col pt-safe pb-safe"
    >
      {/* Top Progress Bar */}
      <header className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={goBack}
              aria-label="Kembali"
              className="min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-11 h-11 flex items-center justify-center">
              <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={36} />
            </div>
          )}
          <span
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="text-xs font-medium tabular-nums"
          >
            Langkah {step + 1} dari {totalSteps}
          </span>
        </div>

        <div
          style={{ backgroundColor: 'var(--md-surface-container-highest)' }}
          className="flex-1 max-w-[180px] h-1.5 rounded-full overflow-hidden"
        >
          <div
            className="h-full rounded-full m3-transition"
            style={{
              width: `${((step + 1) / totalSteps) * 100}%`,
              backgroundColor: 'var(--md-primary)',
            }}
          />
        </div>

        {step > 0 && step < totalSteps - 1 ? (
          <button
            type="button"
            onClick={skipStep}
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="min-h-[44px] px-3 text-sm font-medium whitespace-nowrap rounded-xl m3-transition hover:bg-[var(--md-selected)]"
          >
            Lewati
          </button>
        ) : (
          <div className="w-[56px]" />
        )}
      </header>

      {/* Step Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-4 flex flex-col justify-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
        {step === 0 && (
          <section className="space-y-7 py-4">
            <div className="flex items-center gap-4">
              <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={68} />
              <div>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
                  NawakAi · Workspace AI Terpadu
                </p>
                <p style={{ color: 'var(--md-primary)' }} className="text-sm font-semibold">
                  Personal AI Work Operating System
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance leading-[1.15]">
                Satu AI. Banyak hal bisa selesai.
              </h1>
              <p
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-base leading-relaxed max-w-xl"
              >
                Gabungkan obrolan harian di <strong>NawakNgobrol</strong>, pembangunan aplikasi di{' '}
                <strong>NawakStudio</strong>, dan kendali suara terpadu lewat{' '}
                <strong>NawakVoice</strong> dalam satu konteks tugas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-4 rounded-2xl border nawak-card-surface"
              >
                <MessageSquare style={{ color: 'var(--md-primary)' }} className="w-5 h-5 mb-2" />
                <h2 className="font-display font-semibold text-sm">NawakNgobrol</h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
                  Menulis, meringkas file, dan riset ringan.
                </p>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-4 rounded-2xl border nawak-card-surface"
              >
                <Layers style={{ color: 'var(--md-secondary)' }} className="w-5 h-5 mb-2" />
                <h2 className="font-display font-semibold text-sm">NawakStudio</h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
                  Workspace project Android, web, dan kode.
                </p>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-4 rounded-2xl border nawak-card-surface"
              >
                <Mic style={{ color: 'var(--md-tertiary)' }} className="w-5 h-5 mb-2" />
                <h2 className="font-display font-semibold text-sm">NawakVoice</h2>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
                  Orb suara interaktif yang meneruskan konteks tugas.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={goNext}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[48px] px-6 rounded-2xl font-medium text-sm inline-flex items-center justify-center gap-2 m3-transition m3-pressable hover:opacity-95 shadow-sm"
              >
                Mulai
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowHowItWorks(true)}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[48px] px-5 rounded-2xl border text-sm font-medium inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
              >
                Lihat cara kerja
              </button>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="space-y-5 py-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Pilih bahasa utama
              </h1>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-2 text-sm">
                Pilih Bahasa Pintar untuk deteksi otomatis atau salah satu dari 9 bahasa tersedia.
              </p>
            </div>

            <button
              type="button"
              onClick={() => updateOnboarding({ language: 'auto' })}
              style={{
                backgroundColor:
                  onboarding.language === 'auto'
                    ? 'var(--md-primary-container)'
                    : 'var(--md-surface-container-low)',
                borderColor:
                  onboarding.language === 'auto'
                    ? 'var(--md-primary)'
                    : 'var(--md-outline-variant)',
                color:
                  onboarding.language === 'auto'
                    ? 'var(--md-on-primary-container)'
                    : 'var(--md-on-surface)',
              }}
              className="w-full text-left p-4 rounded-2xl border-2 m3-transition m3-pressable flex items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm">{smartOpt.name}</span>
                  <span
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider"
                  >
                    SMART
                  </span>
                </div>
                <div className="text-xs opacity-80 mt-0.5">{smartOpt.regionHint}</div>
              </div>
              <div
                style={{
                  backgroundColor:
                    onboarding.language === 'auto' ? 'var(--md-primary)' : 'transparent',
                  borderColor:
                    onboarding.language === 'auto' ? 'var(--md-primary)' : 'var(--md-outline)',
                  color: 'var(--md-on-primary)',
                }}
                className="w-5 h-5 rounded-full flex items-center justify-center border shrink-0"
              >
                {onboarding.language === 'auto' && <Check className="w-3.5 h-3.5" />}
              </div>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {otherLangOptions.map((opt) => {
                const selected = onboarding.language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => updateOnboarding({ language: opt.code })}
                    style={{
                      backgroundColor: selected
                        ? 'var(--md-primary-container)'
                        : 'var(--md-surface-container-low)',
                      borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                      color: selected ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                    }}
                    className="w-full text-left p-3.5 rounded-2xl border m3-transition m3-pressable flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{opt.name}</div>
                      <div className="text-[11px] opacity-80 truncate">{opt.nativeName}</div>
                    </div>
                    <div
                      style={{
                        backgroundColor: selected ? 'var(--md-primary)' : 'transparent',
                        borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="w-5 h-5 rounded-full flex items-center justify-center border shrink-0"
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
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-2 text-sm">
                Tambahkan nama panggilan opsional dan pilih salah satu dari 13 palet warna NawakAi
                termasuk Material You dinamis.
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
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full min-h-[48px] px-4 rounded-2xl border text-sm focus:outline-none"
              />
              {nicknameError && (
                <p style={{ color: 'var(--md-error)' }} className="text-xs">
                  {nicknameError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium">Mode tampilan</span>
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl border"
              >
                {themeOptions.map((t) => {
                  const active = onboarding.themeMode === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => updateOnboarding({ themeMode: t.value })}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--md-surface-container-lowest)',
                              color: 'var(--md-on-surface)',
                            }
                          : { color: 'var(--md-on-surface-variant)' }
                      }
                      className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 m3-transition m3-pressable ${
                        active ? 'shadow-sm' : ''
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
                <span className="text-sm font-medium">Palet warna aplikasi</span>
                <span style={{ color: 'var(--md-primary)' }} className="text-xs font-semibold">
                  {activeColorTheme.name}
                </span>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="grid grid-cols-3 sm:grid-cols-5 gap-2 p-3 rounded-2xl border"
              >
                {APP_COLOR_THEMES.map((ct) => {
                  const selected = activeColorTheme.id === ct.id;
                  return (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setAppColorTheme(ct.id)}
                      className="flex flex-col items-center gap-1.5 py-1 m3-pressable"
                    >
                      <span
                        className={`w-11 h-11 rounded-full m3-transition ${
                          selected ? 'scale-105' : 'hover:scale-105 opacity-85'
                        }`}
                        style={{
                          background: ct.swatchGradient,
                          boxShadow: selected
                            ? `0 0 0 2px var(--md-background), 0 0 0 4px var(--md-primary)`
                            : 'inset 0 0 0 1px rgba(0,0,0,0.08)',
                        }}
                      />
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

              {activeColorTheme.id === 'material_you' && (
                <div className="pt-1.5 space-y-1.5">
                  <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs block">
                    Seed Wallpaper Material You
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {MATERIAL_YOU_WALLPAPER_SEEDS.map((seed) => {
                      const active =
                        settings.dynamicSeedHex.toUpperCase() === seed.hex.toUpperCase();
                      return (
                        <button
                          key={seed.hex}
                          type="button"
                          onClick={() =>
                            updateSettings({ dynamicSeedHex: seed.hex, dynamicColorPreview: true })
                          }
                          aria-label={seed.label}
                          title={`${seed.label} (${seed.hex})`}
                          style={{
                            backgroundColor: seed.hex,
                            boxShadow: active
                              ? '0 0 0 2px var(--md-background), 0 0 0 4px var(--md-primary)'
                              : 'inset 0 0 0 1px rgba(0,0,0,0.12)',
                          }}
                          className="w-8 h-8 rounded-full inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-6 py-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Pilih fokus pekerjaan Anda
              </h1>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-2 text-sm">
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
                    style={{
                      backgroundColor: selected
                        ? 'var(--md-primary-container)'
                        : 'var(--md-surface-container-low)',
                      borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                      color: selected ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                    }}
                    className="w-full text-left p-4 rounded-2xl border m3-transition m3-pressable flex items-start gap-3.5"
                  >
                    <div
                      style={{ backgroundColor: opt.chipBg, color: opt.chipFg }}
                      className="p-2.5 rounded-xl shrink-0"
                    >
                      {opt.icon}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">{opt.title}</div>
                      <div className="text-xs opacity-80 mt-1">{opt.desc}</div>
                    </div>
                    <div
                      style={{
                        backgroundColor: selected ? 'var(--md-primary)' : 'transparent',
                        borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="w-5 h-5 mt-1 rounded-md flex items-center justify-center border shrink-0"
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
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-2 text-sm">
                NawakAi tidak menyalakan mikrofon di latar belakang dan tidak memaksa akses file saat onboarding.
              </p>
            </div>

            <div className="space-y-3">
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-4 rounded-2xl border flex items-start gap-3.5"
              >
                <div
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="p-2.5 rounded-xl shrink-0"
                >
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-medium text-sm">Mikrofon hanya untuk NawakVoice</h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
                    Izin mikrofon baru dijelaskan dan diminta ketika Anda menekan tombol mikrofon di layar NawakVoice.
                  </p>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-4 rounded-2xl border flex items-start gap-3.5"
              >
                <div
                  style={{
                    backgroundColor: 'var(--md-success-container)',
                    color: 'var(--md-on-success-container)',
                  }}
                  className="p-2.5 rounded-xl shrink-0"
                >
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-medium text-sm">Pemilih file saat Anda melampirkan berkas</h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
                    Akses file hanya dipanggil saat Anda menekan tombol lampirkan (+) pada composer atau mengimpor project di Studio.
                  </p>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="p-4 rounded-2xl border flex items-start gap-3.5"
              >
                <div
                  style={{
                    backgroundColor: 'var(--md-secondary-container)',
                    color: 'var(--md-on-secondary-container)',
                  }}
                  className="p-2.5 rounded-xl shrink-0"
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-medium text-sm">Persetujuan sebelum aksi berdampak tinggi</h2>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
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
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl border flex items-center justify-between text-sm m3-transition m3-pressable"
            >
              <span>Saya memahami dan menyetujui cara izin digunakan</span>
              <div
                style={{
                  backgroundColor: onboarding.permissionExplainerAck
                    ? 'var(--md-primary)'
                    : 'transparent',
                  borderColor: onboarding.permissionExplainerAck
                    ? 'var(--md-primary)'
                    : 'var(--md-outline)',
                  color: 'var(--md-on-primary)',
                }}
                className="w-5 h-5 rounded-md flex items-center justify-center border shrink-0"
              >
                {onboarding.permissionExplainerAck && <Check className="w-3.5 h-3.5" />}
              </div>
            </button>
          </section>
        )}

        {step === 5 && (
          <section className="space-y-6 py-4">
            <div className="flex items-center gap-4">
              <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={64} />
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Siap digunakan{onboarding.nickname ? `, ${onboarding.nickname}` : ''}
                </h1>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-sm mt-1">
                  Ringkasan preferensi personalisasi Anda di NawakAi.
                </p>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="rounded-2xl border divide-y divide-[var(--md-divider)]"
            >
              <div className="p-4 flex items-center justify-between text-sm">
                <span style={{ color: 'var(--md-on-surface-variant)' }}>Bahasa</span>
                <span className="font-medium">
                  {LANGUAGE_OPTIONS.find((opt) => opt.code === onboarding.language)?.name ||
                    'Bahasa Pintar'}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between text-sm">
                <span style={{ color: 'var(--md-on-surface-variant)' }}>Tema & Palet</span>
                <span className="font-medium capitalize">
                  {onboarding.themeMode} · {activeColorTheme.name}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between text-sm">
                <span style={{ color: 'var(--md-on-surface-variant)' }}>Fokus utama</span>
                <span className="font-medium capitalize">
                  {onboarding.focusAreas.length > 0 ? onboarding.focusAreas.join(', ') : 'Semua ruang kerja'}
                </span>
              </div>
              <div className="p-4 flex items-center justify-between text-sm">
                <span style={{ color: 'var(--md-on-surface-variant)' }}>Status aplikasi</span>
                <span style={{ color: 'var(--md-primary)' }} className="font-medium">
                  Siap digunakan
                </span>
              </div>
            </div>
          </section>
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Action Bar */}
      {step > 0 && (
        <footer className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-8 pt-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[48px] px-5 rounded-2xl border text-sm font-medium m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={goNext}
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="min-h-[48px] flex-1 sm:flex-initial sm:min-w-[200px] px-6 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 m3-transition m3-pressable hover:opacity-95 shadow-sm"
          >
            {step === totalSteps - 1 ? 'Masuk ke NawakAi' : 'Lanjut'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </footer>
      )}

      {/* How it works sheet */}
      <AnimatePresence>
        {showHowItWorks && (
          <motion.div
            key="how-it-works-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowHowItWorks(false);
            }}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />
                  <h2 className="font-display font-bold text-lg">Cara kerja NawakAi</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHowItWorks(false)}
                  aria-label="Tutup"
                  className="min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center m3-transition hover:bg-[var(--md-selected)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="space-y-3 text-sm leading-relaxed"
              >
                <li>
                  <strong style={{ color: 'var(--md-on-surface)' }}>
                    1. Sampaikan tujuan lewat teks atau suara:
                  </strong>{' '}
                  Sistem menganalisis intent dan menjelaskan ruang kerja yang cocok sebelum dijalankan.
                </li>
                <li>
                  <strong style={{ color: 'var(--md-on-surface)' }}>
                    2. Konteks tugas tetap terhubung:
                  </strong>{' '}
                  Pekerjaan yang dimulai di NawakVoice dapat langsung dilanjutkan di Ngobrol atau Studio.
                </li>
                <li>
                  <strong style={{ color: 'var(--md-on-surface)' }}>
                    3. Kontrol penuh di tangan Anda:
                  </strong>{' '}
                  Anda bisa mengubah tujuan workspace secara manual, dan aksi berisiko tinggi selalu meminta konfirmasi.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="w-full min-h-[48px] rounded-2xl text-sm font-medium m3-transition m3-pressable hover:opacity-95"
              >
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
