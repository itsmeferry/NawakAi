import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cpu,
  FolderGit2,
  Mic,
  Radio,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { NawakVoiceOrb } from '../components/NawakVoiceOrb';
import { AGENT_PERSONAS } from '../lib/nawakStrings';
import { CORE_13_PALETTES, M3_EXPRESSIVE_SPRING, getPaletteToken } from '../theme/nawakPalettes';
import {
  AgentPersonaId,
  LanguageCode,
  NawakLauncherPalette,
  NawakThemeMode,
} from '../types/nawak';

interface OnboardingScreenProps {
  nickname: string;
  onChangeNickname: (val: string) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  themeMode: NawakThemeMode;
  onChangeThemeMode: (mode: NawakThemeMode) => void;
  palette: NawakLauncherPalette;
  onChangePalette: (pal: NawakLauncherPalette) => void;
  agentPersona: AgentPersonaId;
  onChangeAgentPersona: (persona: AgentPersonaId) => void;
  onGoogleConnect: () => void;
  onFinish: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  nickname,
  onChangeNickname,
  language,
  onChangeLanguage,
  themeMode,
  onChangeThemeMode,
  palette,
  onChangePalette,
  agentPersona,
  onChangeAgentPersona,
  onGoogleConnect,
  onFinish,
}) => {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const prefersReduced = useReducedMotion();
  const activeToken = getPaletteToken(palette);

  const stepLabels = [
    '1.1 · Welcome',
    '1.2 · NawakStudio & Agen',
    '1.3 · NawakLive & Konteks',
    '1.4 · Personalisasi Awal',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Onboarding NawakAi"
      className="nawak-a17-aura fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[var(--nawak-bg)] px-5 py-5 text-[var(--nawak-text)]"
    >
      {/* Top Pill Header (1.X + Lewati) */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 pt-1">
        <span className="inline-flex min-h-[34px] items-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-xs font-semibold text-[var(--nawak-text)]">
          {stepLabels[step]}
        </span>
        <button
          type="button"
          onClick={onFinish}
          className="inline-flex min-h-[34px] items-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-xs font-semibold text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
        >
          Lewati
        </button>
      </div>

      {/* Main Step Content */}
      <div className="mx-auto my-auto flex w-full max-w-md flex-col py-4">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="ob-1"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
              transition={M3_EXPRESSIVE_SPRING}
              className="flex flex-col items-center text-center space-y-5"
            >
              <div className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-2 text-xs font-medium text-[var(--nawak-text)] shadow-xs">
                &ldquo;Halo! Aku Nawak, teman mikirmu yang santai tapi sat-set!&rdquo;
              </div>

              <div className="flex h-36 w-36 items-center justify-center rounded-[32px] bg-white shadow-xl ring-1 ring-black/5">
                <NawakMascotAvatar size={104} palette={palette} expression="hopeful" />
              </div>

              <span className="inline-flex items-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-1 text-[11px] font-bold tracking-wider text-[var(--nawak-text-muted)]">
                PERSONAL AI COMPANION
              </span>

              <div className="space-y-2">
                <h1
                  className="text-4xl font-extrabold tracking-tight"
                  style={{ color: activeToken.accent }}
                >
                  NawakAi
                </h1>
                <p className="text-base font-bold text-[var(--nawak-text)]">
                  Satu Nawak, Sejuta Akal.
                </p>
                <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                  Ringkas di genggaman, bertenaga di balik layar.
                </p>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="ob-2"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
              transition={M3_EXPRESSIVE_SPRING}
              className="space-y-4"
            >
              {/* Card 1: 3 Agen Paralel */}
              <div className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--nawak-text)]">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    NawakStudio · 3 Agen Paralel
                  </span>
                  <span className="text-[11px] text-[var(--nawak-text-muted)]">Real-Time SSE</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { title: 'Planner', sub: 'Susun Peta', color: 'var(--nawak-primary)' },
                    { title: 'Researcher', sub: 'Cari Fakta', color: 'var(--nawak-secondary)' },
                    { title: 'Executor', sub: 'Eksekusi', color: 'var(--nawak-tertiary)' },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-3 text-center"
                    >
                      <div className="text-xs font-bold" style={{ color: item.color }}>
                        {item.title}
                      </div>
                      <div className="mt-1 text-[10.5px] text-[var(--nawak-text-muted)]">
                        {item.sub}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 2: Agent Persona via Expression Mascot */}
              <div className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--nawak-text)]">
                    Pilih Model Agen via Ekspresi Maskot
                  </span>
                  <span className="font-semibold text-[var(--nawak-primary)]">Interaktif</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {AGENT_PERSONAS.map((agent) => {
                    const selected = agentPersona === agent.id;
                    return (
                      <button
                        key={agent.id}
                        type="button"
                        onClick={() => onChangeAgentPersona(agent.id)}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition cursor-pointer ${
                          selected
                            ? 'border-[var(--nawak-primary)] bg-[var(--nawak-surface)] shadow-sm'
                            : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)]/70 hover:bg-[var(--nawak-surface)]'
                        }`}
                      >
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
                          <NawakMascotAvatar
                            size={34}
                            palette={palette}
                            expression={agent.expression}
                          />
                        </div>
                        <div className="text-[11px] font-bold text-[var(--nawak-text)]">
                          {agent.shortLabel}
                        </div>
                        <div className="text-[10px] text-[var(--nawak-text-muted)]">{agent.mood}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-1 text-center space-y-1.5">
                <h2 className="text-lg font-bold text-[var(--nawak-text)]">
                  Obrolan Cerdas &amp; Eksekusi Paralel
                </h2>
                <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                  Ganti karakter agen AI cukup dengan memilih Expression Mascot—dari santai hingga 3 agen paralel.
                </p>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="ob-3"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
              transition={M3_EXPRESSIVE_SPRING}
              className="space-y-4"
            >
              {/* Voice Orb Card */}
              <div className="flex items-center gap-4 rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#090912]">
                  <NawakVoiceOrb
                    size={58}
                    amplitude={0.28}
                    mode="idle"
                    orbTheme="auto"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--nawak-text)]">
                    <Mic className="h-4 w-4 text-[var(--nawak-primary)]" />
                    <span>NawakLive Voice Orb</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                    Mode suara hands-free dengan transkrip real-time &amp; respons natural.
                  </p>
                </div>
              </div>

              {/* Android 17 Capabilities 2x2 Grid */}
              <div className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-3">
                <div className="text-xs font-bold text-[var(--nawak-text)]">
                  Workspace, Skills &amp; Android 17
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      icon: FolderGit2,
                      title: 'Workspace Proyek',
                      sub: 'Simpan dokumen & memori',
                      color: 'var(--nawak-primary)',
                    },
                    {
                      icon: Wand2,
                      title: 'Custom Skills',
                      sub: 'Atur keahlian AI modular',
                      color: 'var(--nawak-tertiary)',
                    },
                    {
                      icon: Radio,
                      title: 'Live Updates',
                      sub: 'Progres agen di notifikasi',
                      color: '#34D399',
                    },
                    {
                      icon: Cpu,
                      title: 'Handoff & Bubbles',
                      sub: 'Lanjut mulus ke PC/Tablet',
                      color: 'var(--nawak-secondary)',
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-3"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: item.color }}>
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{item.title}</span>
                        </div>
                        <div className="mt-1 text-[10.5px] text-[var(--nawak-text-muted)]">
                          {item.sub}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-1 text-center space-y-1.5">
                <h2 className="text-lg font-bold text-[var(--nawak-text)]">
                  Paham Konteks &amp; Adaptif
                </h2>
                <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                  Terintegrasi penuh dengan fitur Android 17 Material 3 Expressive lintas perangkat.
                </p>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="ob-4"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
              transition={M3_EXPRESSIVE_SPRING}
              className="space-y-3.5"
            >
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[var(--nawak-text)]">
                  Siapkan Gaya Nawakmu
                </h2>
                <p className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
                  Palet otomatis menyesuaikan Icon Launcher.
                </p>
              </div>

              {/* Nickname */}
              <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3.5 space-y-2">
                <label
                  htmlFor="ob-nickname"
                  className="block text-xs font-semibold text-[var(--nawak-text)]"
                >
                  Panggilanmu
                </label>
                <input
                  id="ob-nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => onChangeNickname(e.target.value)}
                  placeholder="Nama panggilanmu..."
                  className="min-h-[40px] w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 text-sm font-medium text-[var(--nawak-text)] focus:border-[var(--nawak-primary)] focus:outline-none"
                />
              </div>

              {/* Mode Tampilan */}
              <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3.5 space-y-2">
                <div className="text-xs font-semibold text-[var(--nawak-text)]">Mode Tampilan</div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'system', label: 'Sistem' },
                    { id: 'light', label: 'Terang' },
                    { id: 'dark', label: 'Gelap' },
                  ] as const).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeThemeMode(m.id)}
                      className={`min-h-[38px] rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                        themeMode === m.id
                          ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                          : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text-muted)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 13 Palet Launcher */}
              <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--nawak-text)]">
                    Palet Launcher (13 Tema)
                  </span>
                  <span className="font-semibold text-[var(--nawak-primary)]">
                    {activeToken.numberLabel} {activeToken.fullName}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {CORE_13_PALETTES.map((p) => {
                    const selected = palette === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onChangePalette(p.id)}
                        title={`${p.numberLabel} ${p.fullName}`}
                        aria-label={`${p.numberLabel} ${p.fullName}`}
                        className={`relative flex aspect-square items-center justify-center rounded-2xl border-2 transition cursor-pointer ${
                          selected
                            ? 'scale-105 border-white shadow-md ring-2 ring-[var(--nawak-primary)]'
                            : 'border-[var(--nawak-border)]/70 opacity-85 hover:opacity-100'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${p.accent} 0%, ${p.secondaryAccent} 100%)`,
                        }}
                      >
                        {selected && <Check className="h-4 w-4 text-white drop-shadow" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bahasa Utama */}
              <div className="rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3.5 space-y-2">
                <div className="text-xs font-semibold text-[var(--nawak-text)]">Bahasa Utama</div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'id', label: 'ID · Indo' },
                    { id: 'en', label: 'EN · English' },
                    { id: 'jv', label: 'JV · Jawa' },
                  ] as const).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onChangeLanguage(l.id)}
                      className={`min-h-[38px] rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                        language === l.id
                          ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                          : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text-muted)]'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls + Step Dots */}
      <div className="mx-auto w-full max-w-md space-y-3 pb-2">
        {step > 0 && (
          <div className="flex items-center justify-center gap-1.5">
            {[0, 1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={`h-1.5 rounded-full transition-all ${
                  dot === step
                    ? 'w-5 bg-[var(--nawak-primary)]'
                    : 'w-1.5 bg-[var(--nawak-border)]'
                }`}
              />
            ))}
          </div>
        )}

        {step === 0 ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[var(--nawak-orb-1)] via-[var(--nawak-orb-2)] to-[var(--nawak-orb-3)] px-5 text-sm font-bold text-white shadow-lg transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Mulai Kenalan</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onGoogleConnect();
                setStep(3);
              }}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-5 text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-high)] cursor-pointer"
            >
              <span className="font-extrabold">G</span>
              <span>Masuk dengan Google</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStep((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2 | 3) : 0))}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-5 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (step < 3) setStep((s) => (s + 1) as 0 | 1 | 2 | 3);
                else onFinish();
              }}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[var(--nawak-orb-1)] via-[var(--nawak-orb-2)] to-[var(--nawak-orb-3)] px-5 text-sm font-bold text-white shadow-lg transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
            >
              <span>{step === 3 ? 'Selesai & Lanjut (Home Hub)' : 'Lanjut'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
