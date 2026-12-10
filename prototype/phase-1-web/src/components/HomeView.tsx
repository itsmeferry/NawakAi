import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  CheckCircle2,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Send,
  Sparkles,
  Sun,
} from 'lucide-react';
import { routeIntent } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import type { RoutingResult } from '../types/nawakai';
import { NawakAppIcon } from './MascotAvatar';

export const HomeView: React.FC = () => {
  const {
    onboarding,
    activeLanguage,
    activeThemeResolved,
    setThemeMode,
    setDrawerOpen,
    conversations,
    projects,
    navigate,
    createNewChat,
    setActiveConversationId,
    setActiveProjectId,
    createRoutedTask,
    showToast,
  } = useApp();

  const [prompt, setPrompt] = useState('');
  const [routingPreview, setRoutingPreview] = useState<RoutingResult | null>(null);

  const greetingName = onboarding.nickname || 'Nawak';

  const headlineText = useMemo(() => {
    return activeLanguage === 'en'
      ? 'How may I help\nyou today?'
      : 'Bagaimana Nawak bisa\nmembantu hari ini?';
  }, [activeLanguage]);

  const handleAnalyzeRoute = (customText?: string) => {
    const targetText = (customText ?? prompt).trim();
    if (!targetText) return;
    if (customText !== undefined) setPrompt(customText);
    setRoutingPreview(
      routeIntent({
        text: targetText,
        originSurface: 'Home',
      })
    );
  };

  const handleExecuteRouted = (forcedDest?: 'NGOBROL' | 'STUDIO') => {
    if (!prompt.trim()) return;
    const finalRouting: RoutingResult = forcedDest
      ? routeIntent({
          text: prompt,
          originSurface: 'Home',
          forcedMode: forcedDest,
        })
      : routingPreview!;

    if (finalRouting.destination === 'NEEDS_CLARIFICATION') {
      return;
    }

    const res = createRoutedTask({
      prompt,
      originSurface: 'Ngobrol',
      routing: finalRouting,
    });
    setPrompt('');
    setRoutingPreview(null);

    if (res.projectId) {
      navigate('studio');
      showToast('Tugas diarahkan ke NawakStudio (Preview lokal).');
    } else {
      navigate('ngobrol');
      showToast('Tugas dimulai di NawakNgobrol (Preview lokal).');
    }
  };

  const hasHistory = conversations.length > 0 || projects.length > 0;

  return (
    <div className="relative min-h-full overflow-hidden">
      {/* Topographic Wave Lines Backdrop consuming semantic primary token */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 w-[340px] sm:w-[480px] h-[280px] opacity-25 dark:opacity-20"
        style={{ color: 'var(--md-primary)' }}
      >
        <svg viewBox="0 0 400 260" fill="none" className="w-full h-full">
          <path d="M40 -10 C 120 80, 230 40, 390 150" stroke="currentColor" strokeWidth="1" />
          <path d="M80 -20 C 150 90, 260 60, 410 175" stroke="currentColor" strokeWidth="1" />
          <path d="M120 -20 C 185 100, 290 80, 420 200" stroke="currentColor" strokeWidth="1" />
          <path d="M165 -20 C 225 110, 320 100, 420 225" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>

      {/* Subtle ambient glow harmonized with active theme orb glow */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: 'var(--md-voice-orb-glow)' }}
        className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-35"
      />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-safe pt-2.5 pb-5 space-y-4">
        {/* Clean Header (No bottom navbar) */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="lg:hidden min-h-[42px] min-w-[42px] rounded-full border inline-flex items-center justify-center m3-transition m3-pressable hover:scale-105 nawak-card-surface"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('profile')}
            style={{ color: 'var(--md-on-surface)' }}
            className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-full m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            <span className="text-sm font-medium">Hi, {greetingName}</span>
            <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={24} />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setThemeMode(activeThemeResolved === 'dark' ? 'light' : 'dark')}
              aria-label="Ubah tema terang atau gelap"
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="min-h-[40px] min-w-[40px] rounded-full border inline-flex items-center justify-center m3-transition m3-pressable hover:scale-105 nawak-card-surface"
            >
              {activeThemeResolved === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('profile')}
              aria-label="Buka profil"
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="w-10 h-10 rounded-full text-xs font-bold inline-flex items-center justify-center shadow-sm m3-transition m3-pressable"
            >
              {greetingName[0].toUpperCase()}
            </button>
          </div>
        </header>

        {/* Hero Headline */}
        <section className="space-y-1">
          <h1
            style={{ color: 'var(--md-on-background)' }}
            className="font-display text-2xl sm:text-[32px] font-bold tracking-tight whitespace-pre-line leading-[1.14]"
          >
            {headlineText}
          </h1>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs sm:text-sm">
            Satu asisten terpadu untuk NawakVoice, NawakNgobrol, dan NawakStudio · Preview lokal
          </p>
        </section>

        {/* Asymmetric Bento Grid consuming active palette's harmonized Bento tokens */}
        <section aria-label="Fitur utama NawakAi" className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
          {/* Left Tall Card: NawakVoice */}
          <button
            type="button"
            onClick={() => navigate('voice')}
            style={{
              backgroundColor: 'var(--md-bento-voice-bg)',
              color: 'var(--md-bento-voice-fg)',
            }}
            className="group row-span-2 text-left rounded-[24px] p-3.5 sm:p-5 flex flex-col justify-between min-h-[174px] sm:min-h-[208px] m3-transition m3-pressable hover:brightness-[0.97] shadow-sm"
          >
            <div className="flex items-start justify-between w-full">
              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
                <AudioLines className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 m3-transition" />
            </div>

            <div className="space-y-0.5 pt-4">
              <div className="text-xs font-medium opacity-75">NawakVoice</div>
              <h2 className="font-display text-lg sm:text-2xl font-bold leading-tight">
                Bicara dengan Nawak
              </h2>
              <p className="text-xs opacity-80 hidden sm:block">
                Orb suara interaktif yang merespons audio mikrofon secara real-time.
              </p>
            </div>
          </button>

          {/* Right Top Card: NawakNgobrol */}
          <button
            type="button"
            onClick={() => createNewChat()}
            style={{
              backgroundColor: 'var(--md-bento-ngobrol-bg)',
              color: 'var(--md-bento-ngobrol-fg)',
            }}
            className="group text-left rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between min-h-[82px] sm:min-h-[96px] m3-transition m3-pressable hover:brightness-[0.97] shadow-sm"
          >
            <div className="flex items-start justify-between w-full">
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 m3-transition" />
            </div>

            <div className="pt-2">
              <div className="font-display text-sm sm:text-base font-bold leading-snug">
                Ngobrol dengan Nawak
              </div>
              <div className="text-[11px] sm:text-xs opacity-80">Tulis, ringkas & tanya jawab</div>
            </div>
          </button>

          {/* Right Bottom Card: NawakStudio */}
          <button
            type="button"
            onClick={() => navigate('studio')}
            style={{
              backgroundColor: 'var(--md-bento-studio-bg)',
              color: 'var(--md-bento-studio-fg)',
            }}
            className="group text-left rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between min-h-[82px] sm:min-h-[96px] m3-transition m3-pressable hover:brightness-[0.97] shadow-sm"
          >
            <div className="flex items-start justify-between w-full">
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 m3-transition" />
            </div>

            <div className="pt-2">
              <div className="font-display text-sm sm:text-base font-bold leading-snug">
                Bangun di Studio
              </div>
              <div className="text-[11px] sm:text-xs opacity-80">Android, web & project kode</div>
            </div>
          </button>
        </section>

        {/* Secondary Feature Strip (Skills & Tasks) */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('skills')}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[44px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between text-left m3-transition m3-pressable hover:bg-[var(--md-selected)] nawak-card-surface"
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-medium min-w-0">
              <Sparkles style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
              <span className="truncate">Skills Catalog</span>
            </span>
            <ArrowUpRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>

          <button
            type="button"
            onClick={() => navigate('tasks')}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[44px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between text-left m3-transition m3-pressable hover:bg-[var(--md-selected)] nawak-card-surface"
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-medium min-w-0">
              <CheckCircle2 style={{ color: 'var(--md-success)' }} className="w-4 h-4 shrink-0" />
              <span className="truncate">Tasks & Agents</span>
            </span>
            <ArrowUpRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>
        </section>

        {/* Quick Intent Router Bar */}
        <section className="space-y-3">
          <div
            style={{
              backgroundColor: 'var(--md-composer-surface)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="rounded-full border p-1.5 pl-4 flex items-center gap-2 shadow-sm nawak-card-surface"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (routingPreview) setRoutingPreview(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAnalyzeRoute();
                }
              }}
              placeholder="Coba ketik tujuan Anda (router otomatis)..."
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm focus:outline-none placeholder:opacity-60"
            />
            <button
              type="button"
              onClick={() => handleAnalyzeRoute()}
              disabled={!prompt.trim()}
              aria-label="Analisis tujuan"
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[40px] px-4 rounded-full disabled:opacity-40 text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable shrink-0"
            >
              <span>Rute</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

          {routingPreview && (
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-primary)',
                color: 'var(--md-on-surface)',
              }}
              className="rounded-2xl border p-4 space-y-3 nawak-card-surface"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {routingPreview.destination === 'NEEDS_CLARIFICATION'
                    ? 'Butuh klarifikasi singkat'
                    : `Disarankan: ${
                        routingPreview.destination === 'STUDIO' ? 'NawakStudio' : 'NawakNgobrol'
                      }`}
                </span>
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="font-mono text-[11px]"
                >
                  PREVIEW_ONLY
                </span>
              </div>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                {routingPreview.clarificationPrompt || routingPreview.reason}
              </p>
              {routingPreview.requiresApproval && (
                <div
                  style={{
                    backgroundColor: 'var(--md-warning-container)',
                    color: 'var(--md-on-warning-container)',
                  }}
                  className="p-2.5 rounded-xl text-xs flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{routingPreview.approvalReason}</span>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {routingPreview.destination !== 'NEEDS_CLARIFICATION' && (
                  <button
                    type="button"
                    onClick={() => handleExecuteRouted()}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[38px] px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
                  >
                    Lanjutkan
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExecuteRouted('NGOBROL')}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[38px] px-3 rounded-xl border text-xs font-medium m3-transition m3-pressable hover:bg-[var(--md-selected)]"
                >
                  Ke Ngobrol
                </button>
                <button
                  type="button"
                  onClick={() => handleExecuteRouted('STUDIO')}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[38px] px-3 rounded-xl border text-xs font-medium m3-transition m3-pressable hover:bg-[var(--md-selected)]"
                >
                  Ke Studio
                </button>
              </div>
            </div>
          )}
        </section>

        {/* History List (Compact 2-item preview for comfortable canvas proportions) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">History</h2>
            <button
              type="button"
              onClick={() => navigate('history')}
              style={{ color: 'var(--md-primary)' }}
              className="text-xs font-medium min-h-[34px] px-2 rounded-lg m3-transition hover:bg-[var(--md-selected)]"
            >
              See all
            </button>
          </div>

          {!hasHistory ? (
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="rounded-2xl border p-4 text-center space-y-2"
            >
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                Belum ada riwayat percakapan atau project lokal.
              </p>
              <button
                type="button"
                onClick={() => createNewChat()}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[40px] px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
              >
                <Plus className="w-3.5 h-3.5" />
                Mulai obrolan baru
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.slice(0, projects.length > 0 ? 1 : 2).map((conv) => {
                const isVoice = conv.originSurface === 'Voice';
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActiveConversationId(conv.id);
                      navigate('ngobrol');
                    }}
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-full text-left p-3 rounded-2xl border m3-transition m3-pressable hover:bg-[var(--md-selected)] flex items-center justify-between gap-3 nawak-card-surface"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        style={{
                          backgroundColor: isVoice
                            ? 'var(--md-bento-voice-bg)'
                            : 'var(--md-bento-ngobrol-bg)',
                          color: isVoice
                            ? 'var(--md-bento-voice-fg)'
                            : 'var(--md-bento-ngobrol-fg)',
                        }}
                        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                      >
                        {isVoice ? (
                          <AudioLines className="w-4 h-4" />
                        ) : (
                          <MessageSquare className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{conv.title}</div>
                        <div
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-xs truncate"
                        >
                          {conv.previewText}
                        </div>
                      </div>
                    </div>
                    <ArrowUpRight
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-4 h-4 shrink-0"
                    />
                  </button>
                );
              })}

              {projects.slice(0, 1).map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    setActiveProjectId(proj.id);
                    navigate('studio');
                  }}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full text-left p-3 rounded-2xl border m3-transition m3-pressable hover:bg-[var(--md-selected)] flex items-center justify-between gap-3 nawak-card-surface"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      style={{
                        backgroundColor: 'var(--md-bento-studio-bg)',
                        color: 'var(--md-bento-studio-fg)',
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                    >
                      <Layers className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{proj.name}</div>
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-xs truncate"
                      >
                        {proj.status} · {proj.type.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="w-4 h-4 shrink-0"
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
