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
  Send,
  Sparkles,
  Sun,
} from 'lucide-react';
import { routeIntent } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import type { RoutingResult } from '../types/nawakai';
import { MascotAvatar } from './MascotAvatar';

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

  return (
    <div className="relative min-h-full overflow-hidden">
      {/* Subtle Topographic Wave Lines Backdrop inspired by Reference 6 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 w-[340px] sm:w-[480px] h-[280px] opacity-25 dark:opacity-20"
      >
        <svg viewBox="0 0 400 260" fill="none" className="w-full h-full">
          <path
            d="M40 -10 C 120 80, 230 40, 390 150"
            stroke="currentColor"
            strokeWidth="1"
            className="text-lime-600 dark:text-lime-400"
          />
          <path
            d="M80 -20 C 150 90, 260 60, 410 175"
            stroke="currentColor"
            strokeWidth="1"
            className="text-lime-600 dark:text-lime-400"
          />
          <path
            d="M120 -20 C 185 100, 290 80, 420 200"
            stroke="currentColor"
            strokeWidth="1"
            className="text-lime-600 dark:text-lime-400"
          />
          <path
            d="M165 -20 C 225 110, 320 100, 420 225"
            stroke="currentColor"
            strokeWidth="1"
            className="text-lime-600 dark:text-lime-400"
          />
        </svg>
      </div>

      {/* Subtle ambient glow matching Gambar 6 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-25 dark:opacity-20 bg-lime-300 dark:bg-lime-500/40"
      />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-8 space-y-7">
        {/* Custom Clean Header inspired by Gambar 6 */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden min-h-[44px] min-w-[44px] rounded-full bg-white/80 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 inline-flex items-center justify-center hover:scale-105 transition-transform"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('profile')}
            className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Hi, {greetingName}
            </span>
            <MascotAvatar themeId={onboarding.mascotThemeId} size={24} />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setThemeMode(activeThemeResolved === 'dark' ? 'light' : 'dark')}
              aria-label="Ubah tema terang atau gelap"
              className="min-h-[42px] min-w-[42px] rounded-full bg-white/80 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 inline-flex items-center justify-center hover:scale-105 transition-transform"
            >
              {activeThemeResolved === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('profile')}
              aria-label="Buka profil"
              className="w-10 h-10 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold inline-flex items-center justify-center shadow-sm"
            >
              {greetingName[0].toUpperCase()}
            </button>
          </div>
        </header>

        {/* Hero Headline */}
        <section className="space-y-1.5 pt-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight whitespace-pre-line leading-[1.15] text-slate-900 dark:text-white">
            {headlineText}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Satu asisten terpadu untuk NawakLive, NawakNgobrol, dan NawakStudio · Preview lokal
          </p>
        </section>

        {/* Asymmetric Bento Grid of Core NawakAi Features (Gambar 6 Layout) */}
        <section aria-label="Fitur utama NawakAi" className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Left Tall Card: NawakLive / Voice */}
          <button
            type="button"
            onClick={() => navigate('voice')}
            className="group row-span-2 text-left rounded-[28px] p-4 sm:p-6 bg-[#D9FA4D] hover:bg-[#d0f538] text-slate-950 flex flex-col justify-between min-h-[228px] sm:min-h-[268px] transition-all duration-200 active:scale-[0.98] shadow-sm"
          >
            <div className="flex items-start justify-between w-full">
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/10 flex items-center justify-center">
                <AudioLines className="w-5 h-5 text-slate-950" />
              </span>
              <ArrowUpRight className="w-5 h-5 text-slate-900/80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>

            <div className="space-y-1 pt-6">
              <div className="text-xs font-medium text-slate-900/70">NawakLive</div>
              <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight">
                Bicara dengan Nawak
              </h2>
              <p className="text-xs text-slate-900/75 hidden sm:block">
                Orb suara interaktif yang merespons suara Anda.
              </p>
            </div>
          </button>

          {/* Right Top Card: NawakNgobrol */}
          <button
            type="button"
            onClick={() => createNewChat()}
            className="group text-left rounded-[26px] p-4 sm:p-5 bg-[#CBB9FF] hover:bg-[#bfa9ff] text-slate-950 flex flex-col justify-between min-h-[108px] sm:min-h-[126px] transition-all duration-200 active:scale-[0.98] shadow-sm"
          >
            <div className="flex items-start justify-between w-full">
              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/10 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
              </span>
              <ArrowUpRight className="w-5 h-5 text-slate-900/80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>

            <div className="pt-3">
              <div className="font-display text-sm sm:text-base font-bold leading-snug">
                Ngobrol dengan Nawak
              </div>
              <div className="text-[11px] sm:text-xs text-slate-900/75">
                Tulis, ringkas & tanya jawab
              </div>
            </div>
          </button>

          {/* Right Bottom Card: NawakStudio */}
          <button
            type="button"
            onClick={() => navigate('studio')}
            className="group text-left rounded-[26px] p-4 sm:p-5 bg-[#FFD0DC] hover:bg-[#ffc0d0] text-slate-950 flex flex-col justify-between min-h-[108px] sm:min-h-[126px] transition-all duration-200 active:scale-[0.98] shadow-sm"
          >
            <div className="flex items-start justify-between w-full">
              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/10 flex items-center justify-center">
                <Layers className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
              </span>
              <ArrowUpRight className="w-5 h-5 text-slate-900/80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>

            <div className="pt-3">
              <div className="font-display text-sm sm:text-base font-bold leading-snug">
                Bangun di Studio
              </div>
              <div className="text-[11px] sm:text-xs text-slate-900/75">
                Android, web & project kode
              </div>
            </div>
          </button>
        </section>

        {/* Secondary Feature Strip (Skills & Tasks) */}
        <section className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate('skills')}
            className="min-h-[48px] px-4 py-3 rounded-2xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 flex items-center justify-between text-left transition-colors"
          >
            <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Skills Catalog</span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate('tasks')}
            className="min-h-[48px] px-4 py-3 rounded-2xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 flex items-center justify-between text-left transition-colors"
          >
            <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Tasks & Agents</span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </section>

        {/* Quick Intent Router Bar */}
        <section className="space-y-3">
          <div className="rounded-full bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 p-1.5 pl-4 flex items-center gap-2 shadow-sm">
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
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleAnalyzeRoute()}
              disabled={!prompt.trim()}
              aria-label="Analisis tujuan"
              className="min-h-[40px] px-4 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-40 text-xs font-medium inline-flex items-center gap-1.5 transition-opacity shrink-0"
            >
              <span>Rute</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

          {routingPreview && (
            <div className="rounded-2xl bg-white dark:bg-[#141822] border border-blue-200 dark:border-blue-500/30 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {routingPreview.destination === 'NEEDS_CLARIFICATION'
                    ? 'Butuh klarifikasi singkat'
                    : `Disarankan: ${
                        routingPreview.destination === 'STUDIO' ? 'NawakStudio' : 'NawakNgobrol'
                      }`}
                </span>
                <span className="font-mono text-slate-400">PREVIEW_ONLY</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {routingPreview.clarificationPrompt || routingPreview.reason}
              </p>
              {routingPreview.requiresApproval && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{routingPreview.approvalReason}</span>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {routingPreview.destination !== 'NEEDS_CLARIFICATION' && (
                  <button
                    type="button"
                    onClick={() => handleExecuteRouted()}
                    className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    Lanjutkan
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExecuteRouted('NGOBROL')}
                  className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium"
                >
                  Ke Ngobrol
                </button>
                <button
                  type="button"
                  onClick={() => handleExecuteRouted('STUDIO')}
                  className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium"
                >
                  Ke Studio
                </button>
              </div>
            </div>
          )}
        </section>

        {/* History List inspired by Gambar 6 */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base sm:text-lg">History</h2>
            <button
              type="button"
              onClick={() => navigate('history')}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white min-h-[36px] px-2"
            >
              See all
            </button>
          </div>

          <div className="space-y-2.5">
            {conversations.slice(0, 2).map((conv) => {
              const isVoice = conv.originSurface === 'Voice';
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setActiveConversationId(conv.id);
                    navigate('ngobrol');
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-slate-950 ${
                        isVoice ? 'bg-[#D9FA4D]' : 'bg-[#CBB9FF]'
                      }`}
                    >
                      {isVoice ? (
                        <AudioLines className="w-4 h-4" />
                      ) : (
                        <MessageSquare className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{conv.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {conv.previewText}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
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
                className="w-full text-left p-3.5 rounded-2xl bg-white dark:bg-[#141822] border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#FFD0DC] text-slate-950 flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{proj.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {proj.status} · {proj.type.toUpperCase()}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
