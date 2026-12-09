import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  AudioWaveform,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Paperclip,
  Plus,
  RefreshCw,
  Share2,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  NawakCodeBlock,
  NawakExpressiveTopBar,
  NawakRichMarkdown,
} from '../components/NawakChrome';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { AGENT_PERSONAS, CHAT_FLOW_STARTERS } from '../lib/nawakStrings';
import {
  AgentPersonaId,
  ConversationItem,
  FlowGenerateKind,
  LanguageCode,
  NawakCoreMode,
  NawakExpression,
  NawakLauncherPalette,
  WorkspaceProjectItem,
} from '../types/nawak';

interface ChatScreenProps {
  nickname: string;
  language?: LanguageCode;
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
  onSend: (overridePrompt?: string, flowKind?: FlowGenerateKind) => void;
  onRegenerate?: (prevUserPrompt: string) => void;
  onStopStreaming: () => void;
  onNewChat: () => void;
  onSwitchCoreMode: (mode: NawakCoreMode) => void;
  onOpenDrawer: () => void;
  onOpenProfile: () => void;
  onOpenLive: () => void;
  onCopy: (text: string) => void;
  onSpeakText: (text: string) => void;
  onFeedback: (messageId: string, fb: 'helpful' | 'needs_work') => void;
  onHandoffShare: () => void;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
}

function getDynamicGreeting(language: LanguageCode, nickname: string): string {
  const hour = new Date().getHours();
  if (language === 'en') {
    const sal =
      hour < 11 ? 'Good morning' : hour < 15 ? 'Good afternoon' : hour < 19 ? 'Good evening' : 'Good night';
    return `${sal}, ${nickname}`;
  }
  if (language === 'jv') {
    const sal =
      hour < 11 ? 'Sugeng enjang' : hour < 15 ? 'Sugeng siang' : hour < 19 ? 'Sugeng sonten' : 'Sugeng dalu';
    return `${sal}, ${nickname}`;
  }
  const sal =
    hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  return `${sal}, ${nickname}`;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Siap unduh';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  nickname,
  language = 'id',
  palette,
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
  onRegenerate,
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
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [flowMode, setFlowMode] = useState<FlowGenerateKind | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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

  // Auto-expand composer textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 152)}px`;
  }, [draft]);

  const submitForm = () => {
    if (!draft.trim() || isStreaming) return;
    const chosenFlow = flowMode ?? undefined;
    setFlowMode(null);
    onSend(undefined, chosenFlow);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitForm();
  };

  const flowBadgeLabel =
    flowMode === 'image'
      ? 'Google Flow · Gambar'
      : flowMode === 'video'
        ? 'Google Flow · Video'
        : flowMode === 'pdf'
          ? 'Buat Dokumen PDF'
          : null;

  const greetingTitle = getDynamicGreeting(language, nickname);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Unified LastChat-style Expressive Top Bar */}
      <NawakExpressiveTopBar
        activeMode="ngobrol"
        palette={palette}
        expression={activeAgent.expression}
        agentPersona={agentPersona}
        onChangeAgentPersona={onChangeAgentPersona}
        onOpenDrawer={onOpenDrawer}
        onSwitchCoreMode={onSwitchCoreMode}
        onNewAction={onNewChat}
        newActionLabel="Obrolan baru"
        trailingExtra={
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/90 text-xs font-bold text-[var(--nawak-text)] shadow-xs transition hover:border-[var(--nawak-primary)] cursor-pointer"
            aria-label="Profil NawakAi"
            title="Profil"
          >
            {initials}
          </button>
        }
      />

      {/* Scrollable Chat Viewport */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        <div
          className="mx-auto flex min-h-full w-full max-w-[740px] flex-col"
          style={{ paddingTop: '0.75rem', paddingBottom: '1.5rem' }}
        >
          {isEmpty ? (
            /* Empty State: Dynamic Time Greeting + Mascot + 4 M3 Expressive Starter Cards */
            <div className="my-auto flex flex-col items-center py-6 text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-[30px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] shadow-sm">
                <NawakMascotAvatar size={72} palette={palette} expression={activeAgent.expression} />
              </div>

              <h1 className="mt-5 text-2xl font-bold tracking-tight text-[var(--nawak-text)] sm:text-3xl">
                {greetingTitle}
              </h1>
              <p className="mt-1.5 max-w-md text-sm text-[var(--nawak-text-muted)]">
                Ada yang bisa Nawak bantu hari ini? Mulai obrolan, buat gambar/PDF, atau buka NawakStudio.
              </p>

              <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                {CHAT_FLOW_STARTERS.map((starter) => {
                  const Icon =
                    starter.kind === 'image'
                      ? ImageIcon
                      : starter.kind === 'video'
                        ? Video
                        : starter.kind === 'pdf'
                          ? FileText
                          : Sparkles;
                  return (
                    <button
                      key={starter.id}
                      type="button"
                      onClick={() =>
                        onSend(
                          starter.prompt,
                          starter.kind === 'chat' ? undefined : starter.kind
                        )
                      }
                      className="flex items-start gap-3 rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/90 text-left transition hover:border-[var(--nawak-primary)]/60 hover:bg-[var(--nawak-surface-high)]/60 cursor-pointer"
                      style={{ padding: 'var(--nawak-card-pad)' }}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]">
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[var(--nawak-text)]">
                          {starter.label}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-[var(--nawak-text-muted)]">
                          {starter.prompt}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col" style={{ gap: 'var(--nawak-msg-gap)' }}>
              {messages.map((msg, idx) => {
                if (msg.role === 'user') {
                  /* User Message: Right-aligned soft accent rounded pill bubble */
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div
                        className="max-w-[84%] rounded-[24px] rounded-br-lg border border-[var(--nawak-primary)]/20 bg-[var(--nawak-primary-container)]/85 px-4 py-2.5 text-[15px] leading-relaxed text-[var(--nawak-on-primary-container)] shadow-2xs"
                        style={{
                          borderRadius: 'var(--nawak-bubble-radius)',
                          borderBottomRightRadius: '8px',
                        }}
                      >
                        {msg.attachmentLabel && (
                          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-surface)]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--nawak-primary)]">
                            <Paperclip className="h-3 w-3" />
                            <span>{msg.attachmentLabel}</span>
                          </div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    </div>
                  );
                }

                /* AI Message: Full-width borderless layout with mini header + rich markdown + minimalist action bar */
                const prevUserPrompt =
                  messages
                    .slice(0, idx)
                    .reverse()
                    .find((m) => m.role === 'user')?.text ?? '';

                return (
                  <article key={msg.id} className="w-full space-y-2.5">
                    {/* Mini Header: Mascot Icon + Mode Label + Timestamp */}
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-2xs border border-[var(--nawak-border)]/50">
                        <NawakMascotAvatar
                          size={18}
                          palette={palette}
                          expression={msg.isStreaming ? 'curious' : activeAgent.expression}
                        />
                      </span>
                      <span className="text-xs font-bold text-[var(--nawak-text)]">
                        {msg.agentLabel ?? 'NawakNgobrol'}
                      </span>
                      <span className="text-[11px] text-[var(--nawak-text-muted)]">
                        · {msg.isStreaming ? msg.liveStatus || 'Menyusun...' : msg.timestamp}
                      </span>
                    </div>

                    {/* Body Content */}
                    <div className="pl-1 space-y-3">
                      {msg.text ? (
                        <NawakRichMarkdown content={msg.text} onCopy={onCopy} />
                      ) : msg.isStreaming ? (
                        <div className="flex items-center gap-2 py-1 text-sm text-[var(--nawak-text-muted)]">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--nawak-primary)]" />
                          <span>{msg.liveStatus || 'Sedang menyusun jawaban...'}</span>
                        </div>
                      ) : null}

                      {/* Media Output: Pollinations / Flow Image */}
                      {msg.media?.kind === 'image' && (
                        <div className="overflow-hidden rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-low)]">
                          <img
                            src={msg.media.url}
                            alt={msg.media.title ?? 'Hasil gambar NawakAi'}
                            className="max-h-[400px] w-full object-contain bg-black/15"
                          />
                          <div className="flex items-center justify-between gap-2 border-t border-[var(--nawak-border)]/70 px-4 py-2.5">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[var(--nawak-text)]">
                                {msg.media.title ?? 'Gambar NawakAi'}
                              </div>
                              <div className="truncate text-[11px] text-[var(--nawak-text-muted)]">
                                {msg.media.filename}
                              </div>
                            </div>
                            <a
                              href={msg.media.url}
                              download={msg.media.filename}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-3.5 text-xs font-bold text-[var(--nawak-on-primary)]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Unduh</span>
                            </a>
                          </div>
                        </div>
                      )}

                      {/* Media Output: Video */}
                      {msg.media?.kind === 'video' && (
                        <div className="overflow-hidden rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-low)]">
                          <video
                            src={msg.media.url}
                            controls
                            playsInline
                            className="max-h-[380px] w-full bg-black"
                          />
                          <div className="flex items-center justify-between gap-2 border-t border-[var(--nawak-border)]/70 px-4 py-2.5">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[var(--nawak-text)]">
                                {msg.media.title ?? 'Video Google Flow'}
                              </div>
                              <div className="truncate text-[11px] text-[var(--nawak-text-muted)]">
                                {msg.media.filename}
                              </div>
                            </div>
                            <a
                              href={msg.media.url}
                              download={msg.media.filename}
                              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-3.5 text-xs font-bold text-[var(--nawak-on-primary)]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Unduh</span>
                            </a>
                          </div>
                        </div>
                      )}

                      {/* Media Output: PDF */}
                      {msg.media?.kind === 'pdf' && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/80 p-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]">
                              <FileText className="h-5 w-5" />
                            </div>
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
                            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 text-xs font-bold text-[var(--nawak-on-primary)]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Unduh PDF</span>
                          </a>
                        </div>
                      )}

                      {/* Optional attached codeSnippet */}
                      {msg.codeSnippet && (
                        <NawakCodeBlock
                          lang={msg.codeSnippet.lang}
                          title={msg.codeSnippet.filename}
                          code={msg.codeSnippet.code}
                          onCopy={onCopy}
                        />
                      )}

                      {msg.noteText && (
                        <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                          {msg.noteText}
                        </p>
                      )}

                      {msg.groundingSources && msg.groundingSources.length > 0 && (
                        <div className="flex flex-wrap gap-2 text-xs">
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
                                    ? 'inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary)] px-4 py-2 text-xs font-bold text-[var(--nawak-on-primary)] shadow-xs transition hover:opacity-95'
                                    : 'inline-flex items-center gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3 py-1 text-[var(--nawak-primary)] hover:brightness-95'
                                }
                              >
                                <span>{src.title}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            );
                          })}
                        </div>
                      )}

                      {/* Minimalist LastChat Action Bar */}
                      {!msg.isStreaming && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onCopy(msg.text)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] transition hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)] cursor-pointer"
                              aria-label="Salin pesan"
                              title="Salin"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            {onRegenerate && prevUserPrompt && (
                              <button
                                type="button"
                                onClick={() => onRegenerate(prevUserPrompt)}
                                disabled={isStreaming}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] transition hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)] disabled:opacity-40 cursor-pointer"
                                aria-label="Buat ulang jawaban"
                                title="Buat Ulang"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onSpeakText(msg.text)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] transition hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)] cursor-pointer"
                              aria-label="Baca suara"
                              title="Baca Suara"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={onHandoffShare}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] transition hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)] cursor-pointer"
                              aria-label="Handoff sesi"
                              title="Handoff"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onFeedback(msg.id, 'helpful')}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-[var(--nawak-surface-container)] cursor-pointer ${
                                msg.feedback === 'helpful'
                                  ? 'text-[var(--nawak-primary)]'
                                  : 'text-[var(--nawak-text-muted)]'
                              }`}
                              aria-label="Membantu"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onFeedback(msg.id, 'needs_work')}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-[var(--nawak-surface-container)] cursor-pointer ${
                                msg.feedback === 'needs_work'
                                  ? 'text-[var(--nawak-primary)]'
                                  : 'text-[var(--nawak-text-muted)]'
                              }`}
                              aria-label="Perlu perbaikan"
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Floating Rounded Capsule Composer (LastChat Style) */}
      <div className="shrink-0 px-4 pb-3 pt-1">
        <div className="relative mx-auto w-full max-w-[740px]">
          {/* Attachment & Flow Menu Popover */}
          {plusMenuOpen && (
            <div className="absolute bottom-24 left-0 z-30 w-72 space-y-1.5 rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2.5 shadow-2xl">
              <div className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-text-muted)]">
                Lampirkan &amp; Media Cepat
              </div>
              {[
                {
                  label: 'Foto, File & PDF',
                  icon: Paperclip,
                  onClick: () => {
                    setPlusMenuOpen(false);
                    onOpenAttachmentPicker();
                  },
                },
                {
                  label: 'Buat Gambar (Flow / Pollinations)',
                  icon: ImageIcon,
                  onClick: () => {
                    setFlowMode('image');
                    setPlusMenuOpen(false);
                    textareaRef.current?.focus();
                  },
                },
                {
                  label: 'Video Google Flow',
                  icon: Video,
                  onClick: () => {
                    setFlowMode('video');
                    setPlusMenuOpen(false);
                    textareaRef.current?.focus();
                  },
                },
                {
                  label: 'Buat Dokumen PDF',
                  icon: FileText,
                  onClick: () => {
                    setFlowMode('pdf');
                    setPlusMenuOpen(false);
                    textareaRef.current?.focus();
                  },
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-[var(--nawak-text)] transition hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  >
                    <Icon className="h-4 w-4 text-[var(--nawak-primary)]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/95 shadow-lg backdrop-blur-md transition focus-within:border-[var(--nawak-primary)]/70"
            style={{ padding: 'var(--nawak-composer-pad)' }}
          >
            {/* Context / Attachment Chips Bar ABOVE Input */}
            {(activeAttachment || flowBadgeLabel) && (
              <div className="mb-2 flex flex-wrap items-center gap-1.5 px-1">
                {activeAttachment && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-[11px] font-bold text-[var(--nawak-on-primary-container)]">
                    <Paperclip className="h-3 w-3" />
                    <span>{activeAttachment}</span>
                    <button
                      type="button"
                      onClick={onClearAttachment}
                      className="cursor-pointer"
                      aria-label="Hapus lampiran"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {flowBadgeLabel && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-secondary-container)] px-3 py-1 text-[11px] font-bold text-[var(--nawak-on-secondary-container)]">
                    <Sparkles className="h-3 w-3" />
                    <span>{flowBadgeLabel}</span>
                    <button
                      type="button"
                      onClick={() => setFlowMode(null)}
                      className="cursor-pointer"
                      aria-label="Batal mode Flow"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Auto-expanding Textarea */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitForm();
                }
              }}
              placeholder={
                flowMode === 'image'
                  ? 'Deskripsikan gambar yang ingin dibuat...'
                  : flowMode === 'video'
                    ? 'Deskripsikan video Google Flow...'
                    : flowMode === 'pdf'
                      ? 'Judul atau isi dokumen PDF...'
                      : 'Tanya Nawak apa saja...'
              }
              className="w-full resize-none bg-transparent px-2 py-1 text-sm text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:outline-none"
            />

            {/* Bottom Controls Row: + Attach | Workspace | Live & Circular Send/Stop */}
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="relative flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlusMenuOpen((v) => !v)}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                    plusMenuOpen
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:border-[var(--nawak-primary)]'
                  }`}
                  aria-label="Lampirkan foto, file, atau media"
                >
                  <Plus className="h-4.5 w-4.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setWsMenuOpen((v) => !v)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 text-xs font-semibold text-[var(--nawak-text-muted)] transition hover:border-[var(--nawak-primary)] hover:text-[var(--nawak-text)] cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                  <span className="max-w-[130px] truncate">{activeWs?.name ?? 'Workspace'}</span>
                </button>

                {wsMenuOpen && (
                  <div className="absolute bottom-11 left-0 z-30 w-60 space-y-1 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-2xl">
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

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenLive}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 text-xs font-bold text-[var(--nawak-text)] transition hover:border-[var(--nawak-primary)] hover:text-[var(--nawak-primary)] cursor-pointer"
                  aria-label="NawakLive"
                >
                  <AudioWaveform className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                  <span className="hidden sm:inline">Live</span>
                </button>

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={onStopStreaming}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nawak-surface-high)] text-[var(--nawak-text)] shadow-sm transition hover:brightness-95 cursor-pointer"
                    aria-label="Hentikan jawaban"
                    title="Stop"
                  >
                    <Square className="h-4 w-4 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-sm transition hover:brightness-105 disabled:opacity-40 cursor-pointer"
                    aria-label="Kirim pesan"
                    title="Kirim"
                  >
                    <ArrowUp className="h-4.5 w-4.5" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
