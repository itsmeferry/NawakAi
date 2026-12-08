import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  AudioWaveform,
  ChevronDown,
  Copy,
  ExternalLink,
  FolderOpen,
  Menu,
  Plus,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  X,
} from 'lucide-react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { AGENT_PERSONAS, CHAT_STARTER_SUGGESTIONS } from '../lib/nawakStrings';
import {
  AgentPersonaId,
  BottomSwitchMode,
  ConversationItem,
  NawakExpression,
  NawakLauncherPalette,
  PreviewMessage,
  WorkspaceProjectItem,
} from '../types/nawak';

interface ChatScreenProps {
  nickname: string;
  palette: NawakLauncherPalette;
  expression: NawakExpression;
  agentPersona: AgentPersonaId;
  onChangeAgentPersona: (id: AgentPersonaId) => void;
  conversation: ConversationItem | null;
  workspaces: WorkspaceProjectItem[];
  activeWorkspaceId: string;
  onSelectWorkspaceId: (id: string) => void;
  bottomMode: BottomSwitchMode;
  onChangeBottomMode: (mode: BottomSwitchMode) => void;
  draft: string;
  onDraftChange: (v: string) => void;
  activeAttachment: string | null;
  onClearAttachment: () => void;
  onOpenAttachmentPicker: () => void;
  isStreaming: boolean;
  onSend: (override?: string) => void;
  onStopStreaming: () => void;
  onNewChat: () => void;
  onOpenDrawer: () => void;
  onOpenProfile: () => void;
  onOpenLive: () => void;
  onCopy: (text: string) => void;
  onSpeakText: (text: string) => void;
  onFeedback: (msgId: string, fb: 'helpful' | 'needs_work') => void;
  onHandoffShare: () => void;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
}

function parseCodeBlock(msg: PreviewMessage): {
  body: string;
  codeLang?: string;
  codeTitle?: string;
  codeText?: string;
} {
  if (msg.codeSnippet) {
    return {
      body: msg.text,
      codeLang: msg.codeSnippet.lang,
      codeTitle: msg.codeSnippet.filename,
      codeText: msg.codeSnippet.code,
    };
  }
  const match = msg.text.match(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/);
  if (!match) return { body: msg.text };
  const before = msg.text.slice(0, match.index).trim();
  const after = msg.text.slice((match.index ?? 0) + match[0].length).trim();
  return {
    body: [before, after].filter(Boolean).join('\n\n'),
    codeLang: match[1] || 'code',
    codeTitle: 'Snippet',
    codeText: match[2].trim(),
  };
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  nickname,
  palette,
  expression,
  agentPersona,
  onChangeAgentPersona,
  conversation,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspaceId,
  bottomMode,
  onChangeBottomMode,
  draft,
  onDraftChange,
  activeAttachment,
  onClearAttachment,
  onOpenAttachmentPicker,
  isStreaming,
  onSend,
  onStopStreaming,
  onNewChat,
  onOpenDrawer,
  onOpenProfile,
  onOpenLive,
  onCopy,
  onSpeakText,
  onFeedback,
  onHandoffShare,
  chatEndRef,
}) => {
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeAgent = AGENT_PERSONAS.find((a) => a.id === agentPersona) ?? AGENT_PERSONAS[3];
  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  const messages = conversation?.messages ?? [];
  const isEmpty = messages.length === 0;
  const initials =
    nickname
      .trim()
      .split(/\s+/)
      .map((s) => s[0]?.toUpperCase())
      .filter(Boolean)
      .slice(0, 2)
      .join('') || 'FS';

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Mockup 03 Top Bar: Menu | Agent Mascot Pill | New (+) | Profile */}
      <header className="relative z-20 mx-auto flex w-full max-w-[760px] shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2">
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] md:hidden cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative mx-auto flex items-center">
          <button
            type="button"
            onClick={() => setAgentMenuOpen((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] pl-1.5 pr-3.5 text-xs font-bold text-[var(--nawak-text)] shadow-xs hover:border-[var(--nawak-primary)] cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
              <NawakMascotAvatar size={22} palette={palette} expression={activeAgent.expression} />
            </span>
            <span>{activeAgent.name}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--nawak-text-muted)]" />
          </button>

          {agentMenuOpen && (
            <div className="absolute left-1/2 top-12 z-30 w-64 -translate-x-1/2 space-y-1 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-2xl">
              {AGENT_PERSONAS.map((ag) => (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => {
                    onChangeAgentPersona(ag.id);
                    setAgentMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-2xl p-2 text-left transition cursor-pointer ${
                    ag.id === agentPersona
                      ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'hover:bg-[var(--nawak-surface-container)]'
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white">
                    <NawakMascotAvatar size={24} palette={palette} expression={ag.expression} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold">{ag.name}</div>
                    <div className="truncate text-[10.5px] opacity-75">{ag.role}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
            aria-label="Obrolan baru"
            title="Obrolan baru"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--nawak-primary)] bg-[var(--nawak-surface-container)] text-xs font-bold text-[var(--nawak-text)] cursor-pointer"
            aria-label="Profil"
          >
            {initials}
          </button>
        </div>
      </header>

      {/* Scrollable Chat Canvas */}
      <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-[740px]">
          {isEmpty ? (
            <div className="flex min-h-[calc(100dvh-290px)] flex-col items-center justify-center space-y-5 py-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-white shadow-lg ring-1 ring-black/5">
                <NawakMascotAvatar size={60} palette={palette} expression={activeAgent.expression} />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-3xl font-extrabold tracking-tight text-[var(--nawak-primary)]">
                  Hai, {nickname}
                </h1>
                <p className="text-sm text-[var(--nawak-text-muted)]">
                  Ada ide atau kode yang mau kita kerjakan?
                </p>
              </div>

              <div className="w-full max-w-md space-y-2.5 pt-1 text-left">
                {CHAT_STARTER_SUGGESTIONS.map((sg) => (
                  <button
                    key={sg}
                    type="button"
                    onClick={() => onSend(sg)}
                    className="flex min-h-[50px] w-full items-center justify-between gap-3 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-2.5 text-left text-xs font-medium text-[var(--nawak-text)] transition hover:border-[var(--nawak-primary)] cursor-pointer"
                  >
                    <span className="leading-snug">{sg}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--nawak-primary)]" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex flex-col items-end">
                      {msg.attachmentLabel && (
                        <span className="mb-1 pr-2 text-[11px] font-medium text-[var(--nawak-text-muted)]">
                          {msg.attachmentLabel}
                        </span>
                      )}
                      <div className="max-w-[85%] rounded-[24px] rounded-br-md border border-[var(--nawak-border)]/70 bg-[var(--nawak-surface-container)] px-4 py-3 text-sm leading-relaxed text-[var(--nawak-text)] sm:max-w-[75%]">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                const parsed = parseCodeBlock(msg);
                return (
                  <article key={msg.id} className="space-y-3">
                    {/* Assistant Mascot + OmniRoute Live Status Pill */}
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs">
                        <NawakMascotAvatar
                          size={24}
                          palette={palette}
                          expression={
                            msg.isStreaming
                              ? 'curious'
                              : msg.hasError
                                ? 'frustrated'
                                : msg.feedback === 'helpful'
                                  ? 'proud'
                                  : msg.feedback === 'needs_work'
                                    ? 'unsettled'
                                    : expression
                          }
                        />
                      </div>
                      <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3 py-1 text-[11px] font-semibold text-[var(--nawak-text)]">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            msg.isStreaming ? 'animate-pulse bg-[var(--nawak-primary)]' : 'bg-emerald-400'
                          }`}
                        />
                        <span>
                          {msg.agentLabel ?? activeAgent.name} ·{' '}
                          {msg.liveStatus ?? 'Auto-Combo OmniRoute'}
                        </span>
                      </span>
                    </div>

                    <div
                      className={`whitespace-pre-wrap text-[14.5px] leading-relaxed ${
                        msg.hasError ? 'text-red-500 dark:text-red-400' : 'text-[var(--nawak-text)]'
                      }`}
                    >
                      {parsed.body || (msg.isStreaming ? 'Menyusun jawaban...' : '')}
                    </div>

                    {/* Styled Code Card with Salin Button (Mockup 03.1) */}
                    {parsed.codeText && (
                      <div className="overflow-hidden rounded-[20px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-low)]">
                        <div className="flex items-center justify-between border-b border-[var(--nawak-border)]/80 px-4 py-2 text-xs">
                          <span className="font-mono text-[var(--nawak-text-muted)]">
                            {parsed.codeLang} · {parsed.codeTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCopy(parsed.codeText!)}
                            className="font-semibold text-[var(--nawak-primary)] hover:underline cursor-pointer"
                          >
                            Salin
                          </button>
                        </div>
                        <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--nawak-text)]">
                          <code>{parsed.codeText}</code>
                        </pre>
                      </div>
                    )}

                    {msg.noteText && (
                      <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                        {msg.noteText}
                      </p>
                    )}

                    {msg.steps && msg.steps.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {msg.steps.map((step) => (
                          <div
                            key={step.number}
                            className="rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-3"
                          >
                            <div className="text-sm font-bold text-[var(--nawak-primary)]">
                              {step.number} {step.title}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
                              {step.subtitle}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.groundingSources && msg.groundingSources.length > 0 && (
                      <div className="flex flex-wrap gap-3 text-xs">
                        {msg.groundingSources.map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--nawak-tertiary)] underline-offset-2 hover:underline"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    )}

                    {!msg.isStreaming && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onFeedback(msg.id, 'helpful')}
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--nawak-surface-container)] cursor-pointer ${
                              msg.feedback === 'helpful'
                                ? 'text-[var(--nawak-primary)]'
                                : 'text-[var(--nawak-text-muted)]'
                            }`}
                            aria-label="Membantu"
                          >
                            <ThumbsUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onFeedback(msg.id, 'needs_work')}
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--nawak-surface-container)] cursor-pointer ${
                              msg.feedback === 'needs_work'
                                ? 'text-[var(--nawak-primary)]'
                                : 'text-[var(--nawak-text-muted)]'
                            }`}
                            aria-label="Perlu perbaikan"
                          >
                            <ThumbsDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onCopy(msg.text)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                            aria-label="Salin pesan"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSpeakText(msg.text)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                            aria-label="Bacakan respons"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={onHandoffShare}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-[11px] font-semibold text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
                        >
                          <span>Handoff PC</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Mockup 03 Bottom Dual-Mode Switcher & Rounded Composer */}
      <div className="shrink-0 bg-gradient-to-t from-[var(--nawak-bg)] via-[var(--nawak-bg)]/95 to-transparent px-4 pt-1.5 pb-4">
        <div className="mx-auto flex w-full max-w-[740px] flex-col items-center gap-2.5">
          {/* Dual-Mode Switcher Pill: Obrolan | Studio (3 Agen) */}
          <div
            role="tablist"
            aria-label="Mode Obrolan"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={bottomMode === 'obrolan'}
              onClick={() => onChangeBottomMode('obrolan')}
              className={`min-h-[30px] rounded-full px-4 text-xs font-bold transition cursor-pointer ${
                bottomMode === 'obrolan'
                  ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                  : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
              }`}
            >
              Obrolan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bottomMode === 'studio'}
              onClick={() => onChangeBottomMode('studio')}
              className={`min-h-[30px] rounded-full px-4 text-xs font-bold transition cursor-pointer ${
                bottomMode === 'studio'
                  ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                  : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
              }`}
            >
              Studio (3 Agen)
            </button>
          </div>

          {/* Rounded Multi-Row Gemini Composer Card */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSend();
            }}
            className="w-full rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3 shadow-sm space-y-2.5"
          >
            {activeAttachment && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-xs font-semibold text-[var(--nawak-on-primary-container)]">
                <span>{activeAttachment}</span>
                <button
                  type="button"
                  onClick={onClearAttachment}
                  aria-label="Hapus lampiran"
                  className="cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              placeholder={
                bottomMode === 'studio'
                  ? 'Jalankan prompt 3 agen NawakStudio...'
                  : 'Tanya Nawak apa saja...'
              }
              className="min-h-[36px] w-full bg-transparent px-1 text-[15px] text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:outline-none"
            />

            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenAttachmentPicker}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-high)] cursor-pointer"
                  aria-label="Lampirkan file atau konteks"
                >
                  <Plus className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setWsMenuOpen((v) => !v)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span className="max-w-[120px] truncate">{activeWs?.name ?? 'Workspace'}</span>
                </button>

                {wsMenuOpen && (
                  <div className="absolute bottom-11 left-0 z-30 w-60 space-y-1 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-xl">
                    {workspaces.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          onSelectWorkspaceId(ws.id);
                          setWsMenuOpen(false);
                        }}
                        className={`w-full rounded-xl px-3 py-2 text-left text-xs font-semibold cursor-pointer ${
                          ws.id === activeWorkspaceId
                            ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                            : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                        }`}
                      >
                        {ws.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--nawak-surface-high)] px-4 text-xs font-bold text-[var(--nawak-text)] cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : draft.trim() ? (
                <button
                  type="submit"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)] cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>Kirim</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLive}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)] shadow-sm transition hover:brightness-105 cursor-pointer"
                >
                  <AudioWaveform className="h-3.5 w-3.5" />
                  <span>NawakLive</span>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
