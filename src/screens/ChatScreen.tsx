import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  AudioWaveform,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Menu,
  MessageCircle,
  Paperclip,
  Plus,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  X,
} from 'lucide-react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { AGENT_PERSONAS, CHAT_FLOW_STARTERS, CORE_MODE_OPTIONS } from '../lib/nawakStrings';
import {
  AgentPersonaId,
  ConversationItem,
  FlowGenerateKind,
  NawakCoreMode,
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
  draft: string;
  onDraftChange: (v: string) => void;
  activeAttachment: string | null;
  onClearAttachment: () => void;
  onOpenAttachmentPicker: () => void;
  isStreaming: boolean;
  onSend: (override?: string, flowKind?: FlowGenerateKind) => void;
  onStopStreaming: () => void;
  onNewChat: () => void;
  onSwitchCoreMode: (mode: NawakCoreMode) => void;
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

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'PDF';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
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
  draft,
  onDraftChange,
  activeAttachment,
  onClearAttachment,
  onOpenAttachmentPicker,
  isStreaming,
  onSend,
  onStopStreaming,
  onNewChat,
  onSwitchCoreMode,
  onOpenDrawer,
  onOpenProfile,
  onOpenLive,
  onCopy,
  onSpeakText,
  onFeedback,
  onHandoffShare,
  chatEndRef,
}) => {
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [flowMode, setFlowMode] = useState<FlowGenerateKind | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeAgent = AGENT_PERSONAS.find((a) => a.id === agentPersona) ?? AGENT_PERSONAS[0];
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isStreaming) return;
    const chosenFlow = flowMode ?? undefined;
    setFlowMode(null);
    onSend(undefined, chosenFlow);
  };

  const flowBadgeLabel =
    flowMode === 'image'
      ? 'Google Flow · Gambar'
      : flowMode === 'video'
        ? 'Google Flow · Video'
        : flowMode === 'pdf'
          ? 'Buat Dokumen PDF'
          : null;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Clean ChatGPT-style Top Bar: Menu | Compact Mode Dropdown | New (+) | Profile */}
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
            onClick={() => setModeMenuOpen((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] pl-1.5 pr-3.5 text-xs font-bold text-[var(--nawak-text)] shadow-xs hover:border-[var(--nawak-primary)] cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
              <NawakMascotAvatar size={22} palette={palette} expression={activeAgent.expression} />
            </span>
            <span>NawakNgobrol</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--nawak-text-muted)]" />
          </button>

          {modeMenuOpen && (
            <div className="absolute left-1/2 top-12 z-30 w-72 -translate-x-1/2 space-y-2 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2.5 shadow-2xl">
              <div className="space-y-1">
                {CORE_MODE_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setModeMenuOpen(false);
                      onSwitchCoreMode(m.id);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left transition cursor-pointer ${
                      m.id === 'ngobrol'
                        ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                        : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--nawak-surface)]/80">
                      {m.id === 'ngobrol' ? (
                        <MessageCircle className="h-4 w-4 text-[var(--nawak-primary)]" />
                      ) : m.id === 'studio' ? (
                        <Sparkles className="h-4 w-4 text-[var(--nawak-primary)]" />
                      ) : (
                        <AudioWaveform className="h-4 w-4 text-[var(--nawak-primary)]" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold">{m.label}</div>
                      <div className="truncate text-[10.5px] opacity-75">{m.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="border-t border-[var(--nawak-border)]/70 pt-2">
                <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--nawak-text-muted)]">
                  Gaya Nawak
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {AGENT_PERSONAS.map((ag) => (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => {
                        onChangeAgentPersona(ag.id);
                        setModeMenuOpen(false);
                      }}
                      className={`flex items-center gap-2 rounded-xl p-1.5 text-left text-[11px] font-semibold transition cursor-pointer ${
                        ag.id === agentPersona
                          ? 'bg-[var(--nawak-surface-container)] text-[var(--nawak-primary)]'
                          : 'text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)]'
                      }`}
                    >
                      <NawakMascotAvatar size={18} palette={palette} expression={ag.expression} />
                      <span className="truncate">{ag.shortLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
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
            <div className="flex min-h-[calc(100dvh-250px)] flex-col items-center justify-center space-y-5 py-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-white shadow-lg ring-1 ring-black/5">
                <NawakMascotAvatar size={60} palette={palette} expression={activeAgent.expression} />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-3xl font-extrabold tracking-tight text-[var(--nawak-primary)]">
                  Hai, {nickname}
                </h1>
                <p className="text-sm text-[var(--nawak-text-muted)]">
                  Ngobrol santai, buat gambar, video Google Flow, atau dokumen PDF.
                </p>
              </div>

              <div className="grid w-full max-w-lg grid-cols-1 gap-2.5 pt-1 text-left sm:grid-cols-2">
                {CHAT_FLOW_STARTERS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      onSend(st.prompt, st.kind === 'chat' ? undefined : st.kind)
                    }
                    className="flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-2.5 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--nawak-text)]">
                        {st.kind === 'image' ? (
                          <ImageIcon className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                        ) : st.kind === 'video' ? (
                          <Film className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                        ) : st.kind === 'pdf' ? (
                          <FileText className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                        ) : (
                          <MessageCircle className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                        )}
                        <span>{st.label}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[var(--nawak-text-muted)]">
                        {st.prompt}
                      </div>
                    </div>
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
                        {msg.isStreaming ? (
                          <Loader2 className="h-3 w-3 animate-spin text-[var(--nawak-primary)]" />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        )}
                        <span>
                          {msg.agentLabel ?? 'NawakNgobrol'} ·{' '}
                          {msg.liveStatus ?? (msg.isStreaming ? 'Menyusun...' : 'Siap membantu')}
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

                    {/* Google Flow Image Preview Card */}
                    {msg.media?.kind === 'image' && (
                      <div className="overflow-hidden rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]">
                        <img
                          src={msg.media.url}
                          alt={msg.media.filename}
                          className="max-h-[400px] w-full object-cover"
                        />
                        <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                          <span className="truncate font-medium text-[var(--nawak-text-muted)]">
                            {msg.media.filename}
                          </span>
                          <a
                            href={msg.media.url.startsWith('/api/') ? `${msg.media.url}?download=1` : msg.media.url}
                            download={msg.media.filename}
                            target={msg.media.url.startsWith('http') ? '_blank' : undefined}
                            rel={msg.media.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-3.5 py-1.5 text-[11px] font-bold text-[var(--nawak-on-primary)]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Unduh Gambar</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Google Flow Video Preview Card */}
                    {msg.media?.kind === 'video' && (
                      <div className="overflow-hidden rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]">
                        <video
                          src={msg.media.url}
                          controls
                          playsInline
                          className="max-h-[380px] w-full bg-black"
                        />
                        <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--nawak-text)]">
                            <Film className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                            <span>Google Flow Video</span>
                          </span>
                          <a
                            href={msg.media.url.startsWith('/api/') ? `${msg.media.url}?download=1` : msg.media.url}
                            download={msg.media.filename}
                            target={msg.media.url.startsWith('http') ? '_blank' : undefined}
                            rel={msg.media.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-3.5 py-1.5 text-[11px] font-bold text-[var(--nawak-on-primary)]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Unduh MP4</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {/* PDF Document Download Card */}
                    {msg.media?.kind === 'pdf' && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]">
                            <FileText className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-[var(--nawak-text)]">
                              {msg.media.title ?? msg.media.filename}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--nawak-text-muted)] tabular-nums">
                              {msg.media.pageCount ? `${msg.media.pageCount} halaman · ` : ''}
                              {formatFileSize(msg.media.sizeBytes)} · {msg.media.filename}
                            </div>
                          </div>
                        </div>
                        <a
                          href={msg.media.url}
                          download={msg.media.filename}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Unduh PDF</span>
                        </a>
                      </div>
                    )}

                    {/* Code Card */}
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

                    {msg.groundingSources && msg.groundingSources.length > 0 && (
                      <div className="flex flex-wrap gap-2.5 text-xs">
                        {msg.groundingSources.map((src) => {
                          const isFlowLink = src.uri.includes('flow.google.com');
                          return (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={
                                isFlowLink
                                  ? 'inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 py-2 text-xs font-bold text-[var(--nawak-on-primary)] shadow-sm transition hover:opacity-95'
                                  : 'inline-flex items-center gap-1 text-[var(--nawak-tertiary)] underline-offset-2 hover:underline'
                              }
                            >
                              <span>{src.title}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          );
                        })}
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

      {/* Single Clean Bottom Input Bar (ChatGPT Style) */}
      <div className="shrink-0 bg-gradient-to-t from-[var(--nawak-bg)] via-[var(--nawak-bg)]/95 to-transparent px-4 pt-1.5 pb-4">
        <div className="relative mx-auto w-full max-w-[740px]">
          {plusMenuOpen && (
            <div className="absolute bottom-28 left-0 z-30 w-60 space-y-1 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setPlusMenuOpen(false);
                  onOpenAttachmentPicker();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <Paperclip className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Lampirkan File / Konteks</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFlowMode('image');
                  setPlusMenuOpen(false);
                  inputRef.current?.focus();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <ImageIcon className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Buat Gambar (Flow)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFlowMode('video');
                  setPlusMenuOpen(false);
                  inputRef.current?.focus();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <Film className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Buat Video (Google Flow)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFlowMode('pdf');
                  setPlusMenuOpen(false);
                  inputRef.current?.focus();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <FileText className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Buat Dokumen PDF</span>
              </button>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="w-full rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3 shadow-sm space-y-2"
          >
            {(flowBadgeLabel || activeAttachment) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {flowBadgeLabel && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-3 py-1 text-[11px] font-bold text-[var(--nawak-on-primary)]">
                    <span>{flowBadgeLabel}</span>
                    <button
                      type="button"
                      onClick={() => setFlowMode(null)}
                      aria-label="Reset ke obrolan biasa"
                      className="cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {activeAttachment && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-xs font-semibold text-[var(--nawak-on-primary-container)]">
                    <span>{activeAttachment}</span>
                    <button
                      type="button"
                      onClick={onClearAttachment}
                      aria-label="Hapus lampiran"
                      className="cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
              </div>
            )}

            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              placeholder={
                flowMode === 'image'
                  ? 'Deskripsikan gambar yang ingin dibuat...'
                  : flowMode === 'video'
                    ? 'Deskripsikan klip video Google Flow...'
                    : flowMode === 'pdf'
                      ? 'Topik dokumen PDF yang ingin disusun...'
                      : 'Tanya Nawak apa saja...'
              }
              className="min-h-[36px] w-full bg-transparent px-1 text-[15px] text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:outline-none"
            />

            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlusMenuOpen((v) => !v)}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                    plusMenuOpen
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-high)]'
                  }`}
                  aria-label="Menu lampiran & Google Flow"
                >
                  <Plus className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setWsMenuOpen((v) => !v)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span className="max-w-[130px] truncate">{activeWs?.name ?? 'Workspace'}</span>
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
