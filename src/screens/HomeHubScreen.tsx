import React, { useState } from 'react';
import {
  ArrowUpRight,
  AudioWaveform,
  ChevronRight,
  FolderOpen,
  Menu,
  MessageSquare,
  MoreVertical,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { AGENT_PERSONAS, CHAT_STARTER_SUGGESTIONS } from '../lib/nawakStrings';
import { M3_EXPRESSIVE_SPRING } from '../theme/nawakPalettes';
import {
  AgentPersonaId,
  ConversationItem,
  NawakDestination,
  NawakLauncherPalette,
  SkillModuleItem,
  WorkspaceProjectItem,
} from '../types/nawak';

interface HomeHubScreenProps {
  nickname: string;
  palette: NawakLauncherPalette;
  agentPersona: AgentPersonaId;
  onChangeAgentPersona: (id: AgentPersonaId) => void;
  workspaces: WorkspaceProjectItem[];
  skills: SkillModuleItem[];
  conversations: ConversationItem[];
  crossDeviceHandoff: boolean;
  homeSuggestions: boolean;
  onOpenDrawer: () => void;
  onOpenProfile: () => void;
  onOpenLive: () => void;
  onOpenDestination: (dest: NawakDestination) => void;
  onSelectConversation: (conv: ConversationItem) => void;
  onQuickPrompt: (prompt: string) => void;
}

export const HomeHubScreen: React.FC<HomeHubScreenProps> = ({
  nickname,
  palette,
  agentPersona,
  onChangeAgentPersona,
  workspaces,
  skills,
  conversations,
  crossDeviceHandoff,
  homeSuggestions,
  onOpenDrawer,
  onOpenProfile,
  onOpenLive,
  onOpenDestination,
  onSelectConversation,
  onQuickPrompt,
}) => {
  const prefersReduced = useReducedMotion();
  const [personaPickerOpen, setPersonaPickerOpen] = useState(false);

  const activeAgent = AGENT_PERSONAS.find((a) => a.id === agentPersona) ?? AGENT_PERSONAS[0];
  const activeSkillsCount = skills.filter((s) => s.active).length;

  const initials =
    nickname
      .trim()
      .split(/\s+/)
      .map((s) => s[0]?.toUpperCase())
      .filter(Boolean)
      .slice(0, 2)
      .join('') || 'FS';

  const cycleAgent = () => {
    setPersonaPickerOpen((v) => !v);
  };

  return (
    <div className="mx-auto w-full max-w-[740px] space-y-5 pb-4">
      {/* Mockup 02 Top Bar: Drawer | Centered Hai, <Nickname> Pill | Profile Initials Circle */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] md:hidden cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden md:flex md:w-11" />

        <div className="inline-flex min-h-[38px] items-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-5 text-xs font-semibold text-[var(--nawak-text)] shadow-xs">
          Hai, {nickname}
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[var(--nawak-primary)] bg-[var(--nawak-surface-container)] text-xs font-bold text-[var(--nawak-text)] shadow-xs transition hover:brightness-105 cursor-pointer"
          aria-label="Profil & Akun"
        >
          {initials}
        </button>
      </div>

      {/* Hero Headline */}
      <h1 className="max-w-md text-[28px] font-bold leading-[1.16] tracking-tight text-[var(--nawak-text)] text-balance sm:text-[34px]">
        Ada yang bisa Nawak bantu hari ini?
      </h1>

      {/* Agent Expression Selector Bar (Mockup 02) */}
      <div className="relative">
        <button
          type="button"
          onClick={cycleAgent}
          className="flex min-h-[68px] w-full items-center gap-3.5 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-3 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
          aria-expanded={personaPickerOpen}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-xs">
            <NawakMascotAvatar size={40} palette={palette} expression={activeAgent.expression} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[var(--nawak-text)]">
                {activeAgent.name}
              </span>
              <span className="rounded-full bg-[var(--nawak-primary-container)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--nawak-on-primary-container)]">
                {activeAgent.mood}
              </span>
            </div>
            <div className="mt-0.5 truncate text-xs text-[var(--nawak-text-muted)]">
              {activeAgent.role} · Ketuk ganti model
            </div>
          </div>
          <ChevronRight
            className={`h-4 w-4 shrink-0 text-[var(--nawak-text-muted)] transition-transform ${
              personaPickerOpen ? 'rotate-90' : ''
            }`}
          />
        </button>

        {personaPickerOpen && (
          <div className="mt-2 grid grid-cols-2 gap-2 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2.5 shadow-lg sm:grid-cols-4">
            {AGENT_PERSONAS.map((agent) => {
              const selected = agent.id === agentPersona;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => {
                    onChangeAgentPersona(agent.id);
                    setPersonaPickerOpen(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition cursor-pointer ${
                    selected
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)]/60'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] hover:bg-[var(--nawak-surface-high)]'
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white">
                    <NawakMascotAvatar size={28} palette={palette} expression={agent.expression} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--nawak-text)]">
                      {agent.shortLabel}
                    </div>
                    <div className="text-[10.5px] text-[var(--nawak-text-muted)]">{agent.mood}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Staggered Expressive 1 + 2 Bento Grid (Mockup 02) */}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={M3_EXPRESSIVE_SPRING}
          onClick={onOpenLive}
          className="group flex min-h-[196px] flex-col justify-between rounded-[28px] bg-[var(--nawak-bento-1)] p-4 text-left text-[var(--nawak-bento-1-fg)] shadow-sm transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/15">
              <AudioWaveform className="h-5 w-5" />
            </span>
            <ArrowUpRight className="h-5 w-5 opacity-85 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold opacity-80">NawakLive</div>
            <div className="text-xl font-extrabold leading-tight sm:text-2xl">
              Ngobrol Suara
            </div>
          </div>
        </motion.button>

        <div className="grid grid-rows-2 gap-3">
          <motion.button
            type="button"
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...M3_EXPRESSIVE_SPRING, delay: prefersReduced ? 0 : 0.05 }}
            onClick={() => onOpenDestination('obrolan')}
            className="group flex min-h-[92px] flex-col justify-between rounded-[24px] bg-[var(--nawak-bento-2)] p-4 text-left text-[var(--nawak-bento-2-fg)] shadow-sm transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                <MessageSquare className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-85" />
            </div>
            <div className="text-sm font-extrabold leading-tight sm:text-base">
              Obrolan Cerdas
            </div>
          </motion.button>

          <motion.button
            type="button"
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...M3_EXPRESSIVE_SPRING, delay: prefersReduced ? 0 : 0.1 }}
            onClick={() => onOpenDestination('studio')}
            className="group flex min-h-[92px] flex-col justify-between rounded-[24px] bg-[var(--nawak-bento-3)] p-4 text-left text-[var(--nawak-bento-3-fg)] shadow-sm transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                <Sparkles className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-85" />
            </div>
            <div className="text-sm font-extrabold leading-tight sm:text-base">
              NawakStudio 3x
            </div>
          </motion.button>
        </div>
      </div>

      {/* 3 Compact Status Tiles (Workspace / Skills / Live Handoff) */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onOpenDestination('workspace')}
          className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--nawak-text-muted)]">
            <FolderOpen className="h-3.5 w-3.5 shrink-0" />
            <span>Workspace</span>
          </div>
          <div className="mt-1 text-sm font-bold text-[var(--nawak-text)] tabular-nums">
            {workspaces.length} Proyek
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenDestination('explore_skills')}
          className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--nawak-text-muted)]">
            <Wand2 className="h-3.5 w-3.5 shrink-0" />
            <span>Skills</span>
          </div>
          <div className="mt-1 text-sm font-bold text-[var(--nawak-text)] tabular-nums">
            {activeSkillsCount} Aktif
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenDestination('profile')}
          className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <div className="text-xs font-medium text-[var(--nawak-text-muted)]">Live</div>
          <div className="mt-1 truncate text-sm font-bold text-emerald-500 dark:text-emerald-400">
            {crossDeviceHandoff ? 'Handoff PC' : 'Lokal Saja'}
          </div>
        </button>
      </div>

      {/* Optional Saran Beranda Toggleable Prompt Chip */}
      {homeSuggestions && (
        <button
          type="button"
          onClick={() => onQuickPrompt(CHAT_STARTER_SUGGESTIONS[0])}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 text-left text-xs font-medium text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
        >
          <span className="truncate">
            <strong className="mr-2 text-[var(--nawak-primary)]">Saran:</strong>
            {CHAT_STARTER_SUGGESTIONS[0]}
          </span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--nawak-text-muted)]" />
        </button>
      )}

      {/* Riwayat Section (Mockup 02 Bottom List) */}
      <section className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--nawak-text)]">Riwayat</h2>
          <button
            type="button"
            onClick={() => onOpenDestination('history')}
            className="text-xs font-semibold text-[var(--nawak-text-muted)] hover:text-[var(--nawak-primary)] cursor-pointer"
          >
            Lihat semua
          </button>
        </div>

        <div className="space-y-2">
          {conversations.slice(0, 3).map((conv, idx) => {
            const dotBg =
              idx === 0
                ? 'bg-emerald-400 text-emerald-950'
                : idx === 1
                  ? 'bg-[var(--nawak-bento-2)] text-[var(--nawak-bento-2-fg)]'
                  : 'bg-[var(--nawak-bento-1)] text-[var(--nawak-bento-1-fg)]';
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv)}
                className="flex min-h-[58px] w-full items-center gap-3 rounded-[22px] border border-[var(--nawak-border)]/80 bg-[var(--nawak-surface-container)] px-3.5 py-2.5 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
              >
                <span
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${dotBg}`}
                >
                  {conv.mode === 'studio' ? (
                    <Sparkles className="h-4 w-4" />
                  ) : idx === 2 ? (
                    <AudioWaveform className="h-4 w-4" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-[var(--nawak-text)]">
                    {conv.title}
                  </div>
                  <div className="text-[11px] text-[var(--nawak-text-muted)]">
                    {conv.mode === 'studio' ? 'NawakStudio' : 'Obrolan'} · {conv.bucket}
                  </div>
                </div>
                <MoreVertical className="h-4 w-4 shrink-0 text-[var(--nawak-text-muted)]" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
