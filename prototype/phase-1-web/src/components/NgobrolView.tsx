import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  FolderSearch,
  Image as ImageIcon,
  Layers,
  MoreHorizontal,
  Paperclip,
  PenLine,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SAMPLE_ATTACHMENTS } from '../data/demoData';
import { routeIntent } from '../services/intentRouter';
import { useApp } from '../state/AppContext';
import type { AttachmentItem } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { NawakAppIcon } from './MascotAvatar';

export const NgobrolView: React.FC = () => {
  const {
    onboarding,
    activeLanguage,
    reducedMotion,
    conversations,
    activeConversationId,
    setActiveConversationId,
    createNewChat,
    sendMessageToConversation,
    retryLastMessage,
    regenerateAssistantMessage,
    setMessageFeedback,
    draftComposerText,
    setDraftComposerText,
    isGeneratingReply,
    setPreviewArtifact,
    createRoutedTask,
    library,
    navigate,
    showToast,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachSubPanel, setAttachSubPanel] = useState<'none' | 'samples' | 'library'>('none');
  const [simulateNextError, setSimulateNextError] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [openHeaderMenu, setOpenHeaderMenu] = useState(false);
  const [openMoreMsgId, setOpenMoreMsgId] = useState<string | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const t = COPY[activeLanguage];

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0] ?? null;

  const hasMessages = Boolean(activeConv && activeConv.messages.length > 0);
  const greetingName = onboarding.nickname || 'Nawak';

  useEffect(() => {
    if (draftComposerText) {
      setInputText(draftComposerText);
      setDraftComposerText('');
    }
  }, [draftComposerText, setDraftComposerText]);

  // Auto-grow composer textarea up to 132px without layout thrashing
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [inputText]);

  // Track visualViewport for soft-keyboard safe inset on mobile browsers/WebViews
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const updateInset = () => {
      const diff = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardInset(diff > 40 ? diff : 0);
    };
    vv.addEventListener('resize', updateInset);
    vv.addEventListener('scroll', updateInset);
    return () => {
      vv.removeEventListener('resize', updateInset);
      vv.removeEventListener('scroll', updateInset);
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [activeConv?.messages.length, isGeneratingReply, reducedMotion]);

  useEffect(() => {
    if (!attachMenuOpen && !openHeaderMenu && !openMoreMsgId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAttachMenuOpen(false);
        setAttachSubPanel('none');
        setOpenHeaderMenu(false);
        setOpenMoreMsgId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attachMenuOpen, openHeaderMenu, openMoreMsgId]);

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text || isGeneratingReply) return;
    let targetConvId = activeConv?.id;
    if (!targetConvId) {
      targetConvId = createNewChat();
    }
    sendMessageToConversation(targetConvId, text, attachments, simulateNextError);
    setInputText('');
    setAttachments([]);
    setAttachMenuOpen(false);
    setAttachSubPanel('none');
    setSimulateNextError(false);
  };

  const handleLocalFilePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    forcedType?: AttachmentItem['type']
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const type: AttachmentItem['type'] =
      forcedType ??
      (ext === 'pdf'
        ? 'pdf'
        : ['png', 'jpg', 'jpeg', 'webp'].includes(ext)
          ? 'image'
          : ['kt', 'ts', 'tsx', 'js', 'json'].includes(ext)
            ? 'code'
            : 'doc');

    const item: AttachmentItem = {
      id: `local-${Date.now()}`,
      name: file.name,
      type,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      previewSummary: `File lokal dipilih di perangkat (${file.type || 'dokumen'}).`,
    };
    setAttachments((prev) => [...prev, item]);
    setAttachMenuOpen(false);
    setAttachSubPanel('none');
    e.target.value = '';
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    showToast('Teks disalin ke clipboard.');
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleReadAloud = (msgId: string) => {
    if (speakingMsgId === msgId) {
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msgId);
    showToast('Simulasi baca suara (Phase 1 preview).');
    window.setTimeout(() => {
      setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
    }, 3000);
  };

  const handleEscalateToStudio = (promptText: string) => {
    const routing = routeIntent({
      text: promptText,
      originSurface: 'Ngobrol',
      forcedMode: 'STUDIO',
    });
    createRoutedTask({
      prompt: promptText,
      originSurface: 'Ngobrol',
      routing,
    });
    setOpenMoreMsgId(null);
    navigate('studio');
    showToast('Konteks percakapan diteruskan ke NawakStudio.');
  };

  const starterChips = [
    'Buat cerita pengantar tidur',
    'Ringkasan pekerjaan bulan ini',
    'Rencana bisnis kopi lokal',
    'Caption Instagram peluncuran',
    'Tips produktivitas harian',
  ];

  const popularTopics = [
    {
      title: 'Penulisan & Ide',
      description: 'Susun caption, artikel singkat, dan variasi gaya bahasa.',
      prompt: 'Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi lokal.',
      iconBg: 'var(--md-primary)',
      iconFg: 'var(--md-on-primary)',
      icon: <PenLine className="w-4 h-4" />,
    },
    {
      title: 'Dokumen & Kreativitas',
      description: 'Ringkas PDF panjang atau rancang konsep visual poster.',
      prompt: 'Ringkas dokumen brief Q4 menjadi 4 poin keputusan utama.',
      iconBg: 'var(--md-secondary-container)',
      iconFg: 'var(--md-on-secondary-container)',
      icon: <Sparkles className="w-4 h-4" />,
    },
  ];

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="relative flex-1 flex flex-col h-[100dvh] w-full overflow-hidden"
    >
      {/* Subtle ambient gradient tint derived cleanly from semantic tokens */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 80% 45% at 50% 0%, var(--md-primary-container) 0%, transparent 72%)',
        }}
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-45"
      />

      {/* Clean In-Chat Top Header */}
      <header className="relative z-30 shrink-0 px-4 sm:px-6 pt-safe pt-3 pb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('home')}
          aria-label="Kembali ke Beranda"
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="w-11 h-11 rounded-full border inline-flex items-center justify-center shadow-sm m3-transition m3-pressable hover:scale-105 nawak-card-surface"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Center session pill shown once conversation has messages */}
        {hasMessages ? (
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-primary)',
            }}
            className="min-h-[38px] px-4 rounded-full border text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 truncate max-w-[55%] nawak-card-surface m3-transition"
          >
            <span className="truncate">{activeConv?.title || 'NawakNgobrol'}</span>
          </button>
        ) : (
          <div />
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            aria-label="Opsi percakapan"
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="w-11 h-11 rounded-full border inline-flex items-center justify-center shadow-sm m3-transition m3-pressable hover:scale-105 nawak-card-surface"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {openHeaderMenu && (
            <div
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="absolute right-0 mt-2 w-64 rounded-2xl border shadow-xl p-2 space-y-1 z-40"
            >
              <button
                type="button"
                onClick={() => {
                  createNewChat();
                  setOpenHeaderMenu(false);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] flex items-center gap-2 m3-transition"
              >
                <Plus style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                Obrolan baru
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimulateNextError((v) => !v);
                  setOpenHeaderMenu(false);
                  showToast(
                    !simulateNextError
                      ? 'Simulasi error diaktifkan untuk pesan berikutnya.'
                      : 'Simulasi error dimatikan.'
                  );
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] flex items-center justify-between m3-transition"
              >
                <span>Uji Error & Retry</span>
                <span
                  style={{ color: 'var(--md-primary)' }}
                  className="text-[11px] font-mono font-semibold"
                >
                  {simulateNextError ? 'ON' : 'OFF'}
                </span>
              </button>
              <div
                style={{ borderColor: 'var(--md-outline-variant)' }}
                className="pt-1 border-t"
              >
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="px-3 py-1 text-[11px]"
                >
                  Pindah percakapan
                </div>
                <div className="max-h-40 overflow-y-auto space-y-0.5">
                  {conversations.map((c) => {
                    const isActive = activeConv?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setActiveConversationId(c.id);
                          setOpenHeaderMenu(false);
                        }}
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--md-primary-container)',
                                color: 'var(--md-on-primary-container)',
                              }
                            : undefined
                        }
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs truncate m3-transition ${
                          isActive ? 'font-semibold' : 'hover:bg-[var(--md-selected)]'
                        }`}
                      >
                        {c.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Scrollable Message Viewport */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 pb-6">
        {!hasMessages ? (
          /* Clean Empty In-Chat Welcome */
          <div className="max-w-xl mx-auto pt-4 sm:pt-10 space-y-7">
            <div className="text-center space-y-2.5">
              <div className="flex justify-center pb-1">
                <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={48} />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
                Halo, {greetingName}
                <br />
                Ada yang bisa dibantu?
              </h1>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                NawakNgobrol · {t.previewTag}
              </p>
            </div>

            {/* Rounded Prompt Suggestion Chips */}
            <div className="flex flex-wrap justify-center gap-2">
              {starterChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSend(chip)}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-full border text-xs sm:text-sm font-medium shadow-xs m3-transition m3-pressable hover:bg-[var(--md-selected)] nawak-card-surface"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Popular Topics Section */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display font-semibold text-base">Topik populer</h2>
                <button
                  type="button"
                  onClick={() => navigate('skills')}
                  style={{ color: 'var(--md-primary)' }}
                  className="text-xs font-medium hover:underline min-h-[36px] px-2"
                >
                  Lihat semua
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {popularTopics.map((topic) => (
                  <button
                    key={topic.title}
                    type="button"
                    onClick={() => handleSend(topic.prompt)}
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="text-left p-4 rounded-3xl border shadow-xs m3-transition m3-pressable hover:bg-[var(--md-selected)] space-y-3 nawak-card-surface"
                  >
                    <span
                      style={{ backgroundColor: topic.iconBg, color: topic.iconFg }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center"
                    >
                      {topic.icon}
                    </span>
                    <div className="space-y-1">
                      <div className="font-display font-semibold text-sm">{topic.title}</div>
                      <p
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-xs leading-relaxed line-clamp-3"
                      >
                        {topic.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active Chat Stream */
          <div className="max-w-2xl mx-auto pt-3 space-y-5">
            {activeConv!.messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex flex-col items-end gap-2">
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-2">
                      {msg.attachments.map((att) => (
                        <div
                          key={att.id}
                          style={{
                            backgroundColor: 'var(--md-surface-container-low)',
                            borderColor: 'var(--md-outline-variant)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="p-2.5 rounded-2xl border shadow-xs flex items-center gap-2.5 max-w-[230px]"
                        >
                          <div
                            style={{
                              backgroundColor: 'var(--md-primary-container)',
                              color: 'var(--md-on-primary-container)',
                            }}
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          >
                            {att.type === 'image' ? (
                              <ImageIcon className="w-4 h-4" />
                            ) : (
                              <Paperclip className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="text-xs font-medium truncate">{att.name}</div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11px]"
                            >
                              {att.sizeLabel}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    style={{
                      backgroundColor: 'var(--md-chat-user-bubble)',
                      color: 'var(--md-on-chat-user-bubble)',
                    }}
                    className="max-w-[84%] sm:max-w-[75%] px-4 py-3 rounded-3xl rounded-br-md text-sm sm:text-[15px] leading-relaxed shadow-sm whitespace-pre-wrap"
                  >
                    {msg.content}
                  </div>
                </div>
              ) : (
                /* Assistant Message Card */
                <div key={msg.id} className="space-y-3">
                  {msg.isError ? (
                    <div
                      style={{
                        backgroundColor: 'var(--md-error-container)',
                        borderColor: 'var(--md-error)',
                        color: 'var(--md-on-error-container)',
                      }}
                      className="p-4 rounded-3xl border space-y-3"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Gagal memuat balasan preview</span>
                      </div>
                      <p className="text-sm opacity-90">{msg.content}</p>
                      <button
                        type="button"
                        onClick={() => retryLastMessage(activeConv!.id)}
                        style={{
                          backgroundColor: 'var(--md-error)',
                          color: 'var(--md-on-error)',
                        }}
                        className="min-h-[40px] px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Coba lagi
                      </button>
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: 'var(--md-chat-assistant-surface)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="rounded-3xl border p-4 sm:p-5 space-y-3.5 shadow-xs nawak-card-surface"
                    >
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="flex items-center gap-2 text-xs"
                      >
                        <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={22} />
                        <span
                          style={{ color: 'var(--md-on-surface)' }}
                          className="font-semibold"
                        >
                          NawakAi
                        </span>
                        <span>· Preview lokal · {msg.createdAt}</span>
                      </div>

                      <div className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                        {msg.content}
                      </div>

                      {msg.imagePreviewLabel && (
                        <div
                          style={{
                            backgroundColor: 'var(--md-surface-container)',
                            borderColor: 'var(--md-outline-variant)',
                          }}
                          className="rounded-2xl border p-4 flex items-center gap-3.5"
                        >
                          <div
                            style={{
                              backgroundColor: 'var(--md-primary-container)',
                              color: 'var(--md-on-primary-container)',
                            }}
                            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                          >
                            <ImageIcon className="w-5 h-5" />
                          </div>
                          <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                            {msg.imagePreviewLabel}
                          </div>
                        </div>
                      )}

                      {msg.codeBlock && (
                        <div
                          style={{
                            borderColor: 'var(--md-outline-variant)',
                            backgroundColor: 'var(--md-surface-container-lowest)',
                          }}
                          className="rounded-2xl overflow-hidden border"
                        >
                          <div
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              borderColor: 'var(--md-outline-variant)',
                              color: 'var(--md-on-surface-variant)',
                            }}
                            className="px-3.5 py-2 border-b flex items-center justify-between text-xs"
                          >
                            <span className="font-mono">{msg.codeBlock.language}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(`${msg.id}-code`, msg.codeBlock!.code)}
                              style={{ color: 'var(--md-primary)' }}
                              className="inline-flex items-center gap-1 font-medium hover:underline"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Salin kode
                            </button>
                          </div>
                          <pre
                            style={{ color: 'var(--md-on-surface)' }}
                            className="p-3.5 text-xs font-mono overflow-x-auto leading-relaxed"
                          >
                            <code>{msg.codeBlock.code}</code>
                          </pre>
                        </div>
                      )}

                      {msg.artifact && (
                        <button
                          type="button"
                          onClick={() => setPreviewArtifact(msg.artifact!)}
                          style={{
                            backgroundColor: 'var(--md-surface-container-low)',
                            borderColor: 'var(--md-outline-variant)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="w-full text-left p-3.5 rounded-2xl border hover:border-[var(--md-primary)] m3-transition m3-pressable flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText
                              style={{ color: 'var(--md-primary)' }}
                              className="w-5 h-5 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold truncate">
                                {msg.artifact.title}
                              </div>
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-xs truncate"
                              >
                                {msg.artifact.summary}
                              </div>
                            </div>
                          </div>
                          <ArrowRight
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="w-4 h-4 shrink-0"
                          />
                        </button>
                      )}

                      {/* Action Row */}
                      <div
                        style={{ borderColor: 'var(--md-divider)' }}
                        className="relative pt-2.5 border-t flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            aria-label="Salin balasan"
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color:
                                copiedId === msg.id
                                  ? 'var(--md-success)'
                                  : 'var(--md-on-surface-variant)',
                            }}
                            className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setMessageFeedback(
                                activeConv!.id,
                                msg.id,
                                msg.feedback === 'like' ? null : 'like'
                              )
                            }
                            aria-label="Suka balasan ini"
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color:
                                msg.feedback === 'like'
                                  ? 'var(--md-primary)'
                                  : 'var(--md-on-surface-variant)',
                            }}
                            className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setMessageFeedback(
                                activeConv!.id,
                                msg.id,
                                msg.feedback === 'dislike' ? null : 'dislike'
                              )
                            }
                            aria-label="Kurang sesuai"
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color:
                                msg.feedback === 'dislike'
                                  ? 'var(--md-error)'
                                  : 'var(--md-on-surface-variant)',
                            }}
                            className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                          >
                            <ThumbsDown className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReadAloud(msg.id)}
                            aria-label="Bacakan balasan"
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color:
                                speakingMsgId === msg.id
                                  ? 'var(--md-success)'
                                  : 'var(--md-on-surface-variant)',
                            }}
                            className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMoreMsgId(openMoreMsgId === msg.id ? null : msg.id)
                            }
                            aria-label="Opsi lanjutan balasan"
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface-variant)',
                            }}
                            className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => regenerateAssistantMessage(activeConv!.id, msg.id)}
                            aria-label="Buat ulang respons"
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface-variant)',
                            }}
                            className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        </div>

                        {openMoreMsgId === msg.id && (
                          <div
                            style={{
                              backgroundColor: 'var(--md-surface-container-low)',
                              borderColor: 'var(--md-outline-variant)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="absolute right-0 bottom-11 z-20 w-56 rounded-2xl border shadow-xl p-1.5"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleEscalateToStudio(
                                  activeConv!.messages.find((m) => m.role === 'user')?.content ||
                                    activeConv!.title
                                )
                              }
                              className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] flex items-center gap-2 m3-transition"
                            >
                              <Layers style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                              Lanjutkan di NawakStudio
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            )}

            {isGeneratingReply && (
              <div
                style={{
                  backgroundColor: 'var(--md-chat-assistant-surface)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="rounded-3xl border p-5 space-y-2.5 animate-pulse"
              >
                <div
                  style={{ backgroundColor: 'var(--md-surface-container-high)' }}
                  className="h-3 w-28 rounded"
                />
                <div
                  style={{ backgroundColor: 'var(--md-surface-container-high)' }}
                  className="h-3.5 w-5/6 rounded"
                />
                <div
                  style={{ backgroundColor: 'var(--md-surface-container-high)' }}
                  className="h-3.5 w-2/3 rounded"
                />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Material 3 Expressive Floating Attachment Menu Backdrop */}
      <AnimatePresence>
        {attachMenuOpen && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            onClick={() => {
              setAttachMenuOpen(false);
              setAttachSubPanel('none');
            }}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-30 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      {/* Bottom Sticky Chatbox (Detached '+' Circle + Auto-growing Composer, NO Bottom Navbar) */}
      <div
        style={{
          paddingBottom:
            keyboardInset > 0
              ? `${keyboardInset + 12}px`
              : 'max(1rem, env(safe-area-inset-bottom))',
        }}
        className="relative z-40 shrink-0 px-4 sm:px-6 pt-2"
      >
        <div className="max-w-2xl mx-auto relative">
          {/* Sub-panel for Sample Files or Saved Library */}
          <AnimatePresence>
            {attachMenuOpen && attachSubPanel !== 'none' && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: reducedMotion ? 0 : 0.18 }}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="absolute left-0 right-0 bottom-full mb-3 p-4 rounded-3xl border shadow-xl space-y-2.5 z-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    {attachSubPanel === 'samples'
                      ? 'Pilih file sampel demo'
                      : 'Pilih dari Library lokal'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachSubPanel('none')}
                    style={{ color: 'var(--md-primary)' }}
                    className="text-xs font-medium hover:underline"
                  >
                    Kembali
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {attachSubPanel === 'samples'
                    ? SAMPLE_ATTACHMENTS.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => {
                            if (!attachments.some((a) => a.id === att.id)) {
                              setAttachments((prev) => [...prev, att]);
                            }
                            setAttachMenuOpen(false);
                            setAttachSubPanel('none');
                          }}
                          style={{
                            backgroundColor: 'var(--md-surface-container)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="min-h-[38px] px-3.5 rounded-full hover:bg-[var(--md-primary-container)] text-xs font-medium m3-transition m3-pressable"
                        >
                          {att.name} · {att.sizeLabel}
                        </button>
                      ))
                    : library.map((lib) => (
                        <button
                          key={lib.id}
                          type="button"
                          onClick={() => {
                            const item: AttachmentItem = {
                              id: `lib-att-${lib.id}`,
                              name: lib.title,
                              type:
                                lib.kind === 'image'
                                  ? 'image'
                                  : lib.kind === 'code'
                                    ? 'code'
                                    : 'doc',
                              sizeLabel: lib.sizeLabel,
                              previewSummary: lib.content.slice(0, 80),
                            };
                            if (!attachments.some((a) => a.id === item.id)) {
                              setAttachments((prev) => [...prev, item]);
                            }
                            setAttachMenuOpen(false);
                            setAttachSubPanel('none');
                          }}
                          style={{
                            backgroundColor: 'var(--md-surface-container)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="min-h-[38px] px-3.5 rounded-full hover:bg-[var(--md-primary-container)] text-xs font-medium m3-transition m3-pressable"
                        >
                          {lib.title}
                        </button>
                      ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Dynamic Stacked Pill Menu Rising Above '+' */}
          <AnimatePresence>
            {attachMenuOpen && attachSubPanel === 'none' && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-0 bottom-full mb-3 flex flex-col items-start gap-2.5 z-50"
              >
                {[
                  {
                    label: 'Pilih Sampel',
                    icon: <CheckCircle2 className="w-4 h-4" />,
                    onClick: () => setAttachSubPanel('samples'),
                  },
                  {
                    label: 'Tambah Foto',
                    icon: <Camera className="w-4 h-4" />,
                    onClick: () => photoInputRef.current?.click(),
                  },
                  {
                    label: 'Unggah Berkas',
                    icon: <Upload className="w-4 h-4" />,
                    onClick: () => fileInputRef.current?.click(),
                  },
                  {
                    label: 'Cari di Library',
                    icon: <FolderSearch className="w-4 h-4" />,
                    onClick: () => setAttachSubPanel('library'),
                  },
                ].map((action, idx) => (
                  <motion.button
                    key={action.label}
                    type="button"
                    initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      delay: reducedMotion ? 0 : (3 - idx) * 0.03,
                      duration: reducedMotion ? 0 : 0.15,
                    }}
                    onClick={action.onClick}
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="min-h-[46px] px-5 rounded-full font-medium text-sm inline-flex items-center gap-2.5 shadow-lg m3-transition m3-pressable hover:brightness-95"
                  >
                    {action.icon}
                    <span className="whitespace-nowrap">{action.label}</span>
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Attached Files Preview Chips */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-2">
              {attachments.map((att) => (
                <span
                  key={att.id}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium shadow-xs"
                >
                  <Paperclip style={{ color: 'var(--md-primary)' }} className="w-3.5 h-3.5" />
                  <span>{att.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                    aria-label={`Hapus ${att.name}`}
                    style={{ color: 'var(--md-on-surface-variant)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Hidden File Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => handleLocalFilePick(e)}
          />
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleLocalFilePick(e, 'image')}
          />

          {/* Detached '+' / '×' Circle + Auto-growing Pill Input Composer */}
          <div className="flex items-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setAttachMenuOpen((o) => !o);
                setAttachSubPanel('none');
              }}
              aria-label={attachMenuOpen ? 'Tutup menu lampiran' : 'Buka menu lampiran'}
              style={
                attachMenuOpen
                  ? {
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                      borderColor: 'var(--md-primary)',
                    }
                  : {
                      backgroundColor: 'var(--md-composer-surface)',
                      color: 'var(--md-on-surface)',
                      borderColor: 'var(--md-outline-variant)',
                    }
              }
              className={`w-12 h-12 rounded-full border inline-flex items-center justify-center shrink-0 shadow-sm m3-transition m3-pressable ${
                attachMenuOpen ? 'rotate-90' : ''
              }`}
            >
              {attachMenuOpen ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </button>

            <div
              style={{
                backgroundColor: 'var(--md-composer-surface)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="flex-1 min-w-0 min-h-[48px] rounded-[26px] border shadow-sm pl-4 pr-1.5 py-1.5 flex items-end gap-2 nawak-card-surface"
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Tulis pesan..."
                className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] leading-6 py-1.5 resize-none max-h-[132px] overflow-y-auto focus:outline-none placeholder:opacity-60"
              />

              {inputText.trim() ? (
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={isGeneratingReply}
                  aria-label="Kirim pesan"
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="w-9 h-9 mb-0.5 rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable hover:opacity-95 disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('voice')}
                  aria-label="Buka NawakVoice"
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="w-9 h-9 mb-0.5 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center shrink-0 m3-transition m3-pressable"
                >
                  <AudioLines className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
