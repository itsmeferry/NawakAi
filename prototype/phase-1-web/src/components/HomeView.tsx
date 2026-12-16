import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  AudioLines,
  CheckCircle2,
  Layers,
  Menu,
  MessageSquare,
  Plus,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import type { StudioProjectStatus } from '../types/nawakai';
import { COPY } from '../utils/i18n';

export const HomeView: React.FC = () => {
  const {
    onboarding,
    activeLanguage,
    reducedMotion,
    setDrawerOpen,
    conversations,
    projects,
    navigate,
    createNewChat,
    setActiveConversationId,
    setActiveProjectId,
    setStudioViewMode,
  } = useApp();

  const t = COPY[activeLanguage];
  const greetingName = onboarding.nickname || 'Nawak';
  const timeGreeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 11) return t.greetingMorning;
    if (h < 18) return t.greetingAfternoon;
    return t.greetingEvening;
  }, [t.greetingAfternoon, t.greetingEvening, t.greetingMorning]);

  const headlineText = useMemo(
    () => `${timeGreeting}, ${greetingName}.\n${t.greetingAsk}`,
    [greetingName, t.greetingAsk, timeGreeting]
  );

  const projectStatusLabel = useMemo<Record<StudioProjectStatus, string>>(
    () => ({
      Draft: t.studioStatusDraft,
      'In progress': t.studioStatusInProgress,
      'Needs review': t.studioStatusNeedsReview,
      'Build ready': t.studioStatusBuildReady,
    }),
    [
      t.studioStatusBuildReady,
      t.studioStatusDraft,
      t.studioStatusInProgress,
      t.studioStatusNeedsReview,
    ]
  );

  const historyItems = useMemo(() => {
    type HistoryEntry = {
      kind: 'conv' | 'proj';
      id: string;
      title: string;
      subtitle: string;
      isVoice: boolean;
    };
    const convEntries: HistoryEntry[] = conversations
      .filter((conv) => !conv.archived)
      .map((conv) => ({
        kind: 'conv',
        id: conv.id,
        title: conv.title,
        subtitle: conv.previewText,
        isVoice: conv.originSurface === 'Voice',
      }));
    const projEntries: HistoryEntry[] = projects.map((proj) => ({
      kind: 'proj',
      id: proj.id,
      title: proj.name,
      subtitle: `${projectStatusLabel[proj.status] ?? proj.status} · ${proj.type.toUpperCase()}`,
      isVoice: false,
    }));

    const picked: HistoryEntry[] = [];
    const maxConv = Math.min(convEntries.length, projEntries.length > 0 ? 3 : 5);
    picked.push(...convEntries.slice(0, maxConv));
    const maxProj = Math.min(projEntries.length, 5 - picked.length);
    picked.push(...projEntries.slice(0, maxProj));
    if (picked.length < 5 && convEntries.length > maxConv) {
      picked.push(...convEntries.slice(maxConv, 5 - picked.length + maxConv));
    }
    return picked.slice(0, 5);
  }, [conversations, projectStatusLabel, projects]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const [headerVisible, setHeaderVisible] = useState(true);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const current = e.currentTarget.scrollTop;
    const delta = current - lastScrollTopRef.current;
    if (current <= 24) {
      setHeaderVisible(true);
    } else if (current > 28 && delta > 6) {
      setHeaderVisible(false);
    } else if (delta < -6) {
      setHeaderVisible(true);
    }
    lastScrollTopRef.current = current;
  };

  const hasHistory = historyItems.length > 0;

  return (
    <div
      style={{ backgroundColor: 'var(--md-background)' }}
      className="relative flex-1 min-h-0 h-full overflow-hidden"
    >
      {/* Floating Transparent Header with Frosted Glass Pills + Auto-Hide on Scroll */}
      <header
        style={{
          background:
            'linear-gradient(to bottom, var(--md-background) 38%, color-mix(in srgb, var(--md-background) 72%, transparent) 72%, transparent 100%)',
          paddingTop:
            'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
        }}
        className={`pointer-events-none absolute inset-x-0 top-0 z-40 px-4 sm:px-6 pb-4 transition-[transform,opacity] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          headerVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
        }`}
      >
        <div className="w-full max-w-4xl mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex items-center gap-2 justify-self-start">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setDrawerOpen(true);
              }}
              aria-label={t.openNavMenu}
              style={{
                backgroundColor:
                  'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
                color: 'var(--md-on-surface)',
                backdropFilter: 'blur(20px) saturate(155%)',
                WebkitBackdropFilter: 'blur(20px) saturate(155%)',
                boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
              }}
              className={`lg:hidden w-10 h-10 rounded-full inline-flex items-center justify-center m3-pressable touch-manipulation ${
                headerVisible ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              navigate('profile');
            }}
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.24)',
            }}
            className={`justify-self-center inline-flex items-center justify-center h-9 px-3.5 rounded-full m3-pressable min-w-0 max-w-full ${
              headerVisible ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <span className="text-sm font-semibold tracking-tight truncate">
              Hai, {greetingName}
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0 justify-self-end">
            <button
              type="button"
              onClick={() => navigate('profile')}
              aria-label={t.openProfile}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
                boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
              }}
              className={`w-10 h-10 rounded-full text-xs font-bold inline-flex items-center justify-center m3-pressable ${
                headerVisible ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              {greetingName[0].toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto overflow-x-clip nawak-scroll-160hz pb-safe"
      >
        <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+62px)] pb-7 space-y-5">
        {/* Hero Headline */}
        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-1.5"
        >
          <h1
            style={{ color: 'var(--md-on-background)' }}
            className="font-display text-[clamp(1.425rem,5vw,2.05rem)] font-bold tracking-tight whitespace-pre-line leading-[1.18]"
          >
            {headlineText}
          </h1>
          <p
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="text-xs sm:text-sm leading-relaxed nawak-hide-in-pip"
          >
            {t.homeSubtitle}
          </p>
        </motion.section>

        {/* Asymmetric Bento Grid consuming active palette's harmonized Bento tokens */}
        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.24, delay: 0.04, ease: [0.16, 1, 0.3, 1] }
          }
          aria-label="Fitur utama NawakAi"
          className="grid grid-cols-2 gap-2.5 sm:gap-3.5"
        >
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
                {t.homeVoiceTitle}
              </h2>
              <p className="text-xs opacity-80 hidden sm:block">
                {t.homeVoiceDesc}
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
                {t.homeNgobrolTitle}
              </div>
              <div className="text-[11px] sm:text-xs opacity-80">
                {t.homeNgobrolDesc}
              </div>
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
                {t.homeStudioTitle}
              </div>
              <div className="text-[11px] sm:text-xs opacity-80">
                {t.homeStudioDesc}
              </div>
            </div>
          </button>
        </motion.section>

        {/* Secondary Feature Strip (Skills & Tasks) */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              navigate('skills');
            }}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[44px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between text-left m3-transition m3-pressable nawak-row-interactive nawak-card-surface"
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-medium min-w-0">
              <Sparkles style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.navSkills}</span>
            </span>
            <ArrowUpRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              navigate('tasks');
            }}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[44px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between text-left m3-transition m3-pressable nawak-row-interactive nawak-card-surface"
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-medium min-w-0">
              <CheckCircle2 style={{ color: 'var(--md-success)' }} className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.navTasks}</span>
            </span>
            <ArrowUpRight
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="w-4 h-4 shrink-0"
            />
          </button>
        </section>

        {/* History List (Displays up to 5 latest items from conversations & projects) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">
              {t.recentActivity}
            </h2>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                navigate('history');
              }}
              style={{ color: 'var(--md-primary)' }}
              className="text-xs font-medium min-h-[34px] px-2 rounded-lg m3-transition nawak-row-interactive"
            >
              {t.seeAll}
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
                {t.noHistoryEmpty}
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
                {t.newChat}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {historyItems.map((item) => {
                const bg =
                  item.kind === 'proj'
                    ? 'var(--md-bento-studio-bg)'
                    : item.isVoice
                      ? 'var(--md-bento-voice-bg)'
                      : 'var(--md-bento-ngobrol-bg)';
                const fg =
                  item.kind === 'proj'
                    ? 'var(--md-bento-studio-fg)'
                    : item.isVoice
                      ? 'var(--md-bento-voice-fg)'
                      : 'var(--md-bento-ngobrol-fg)';
                return (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (item.kind === 'conv') {
                        setActiveConversationId(item.id);
                        navigate('ngobrol');
                      } else {
                        navigate('studio');
                        setActiveProjectId(item.id);
                        setStudioViewMode('workspace');
                      }
                    }}
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-full text-left p-3 rounded-2xl border m3-transition m3-pressable nawak-row-interactive flex items-center justify-between gap-3 nawak-card-surface nawak-activity-item"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        style={{ backgroundColor: bg, color: fg }}
                        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                      >
                        {item.kind === 'proj' ? (
                          <Layers className="w-4 h-4" />
                        ) : item.isVoice ? (
                          <AudioLines className="w-4 h-4" />
                        ) : (
                          <MessageSquare className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{item.title}</div>
                        <div
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-xs truncate"
                        >
                          {item.subtitle}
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
            </div>
          )}
        </section>
        </div>
      </div>
    </div>
  );
};
