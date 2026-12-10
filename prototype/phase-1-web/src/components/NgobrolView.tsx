import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  AudioLines,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  FolderSearch,
  Image as ImageIcon,
  Layers,
  Mic,
  MicOff,
  MoreHorizontal,
  Paperclip,
  PenLine,
  Plus,
  RefreshCw,
  Shuffle,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SAMPLE_ATTACHMENTS } from '../data/demoData';
import { routeIntent } from '../services/intentRouter';
import { getAdaptiveZigZagRecommendations } from '../services/recommendationEngine';
import { useApp } from '../state/AppContext';
import type { AttachmentItem } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { NawakAppIcon } from './MascotAvatar';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResultItem {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultItem>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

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
    cancelReplyGeneration,
    setPreviewArtifact,
    createRoutedTask,
    library,
    projects,
    habitVersion,
    bumpHabitSignal,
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
  const [isComposerExpanded, setIsComposerExpanded] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(() => Math.floor(Date.now() / 60000) % 97);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLSpanElement | null>(null);
  const compactWidthRef = useRef<number>(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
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

  // Dynamic Gemini-style composer expansion + auto-grow without unmounting textarea
  useLayoutEffect(() => {
    const el = textareaRef.current;
    const mirror = mirrorRef.current;
    if (!el) return;

    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 156)}px`;

    const hasNewline = inputText.includes('\n');
    if (!isComposerExpanded) {
      if (el.clientWidth > 0) {
        compactWidthRef.current = el.clientWidth;
      }
      const lineOverflow = el.scrollHeight > 40;
      const mirrorOverflow =
        Boolean(mirror) &&
        compactWidthRef.current > 0 &&
        mirror!.offsetWidth > compactWidthRef.current - 6;
      if (hasNewline || lineOverflow || mirrorOverflow) {
        setIsComposerExpanded(true);
      }
    } else if (!hasNewline) {
      if (
        inputText.length === 0 ||
        (mirror &&
          compactWidthRef.current > 0 &&
          mirror.offsetWidth < compactWidthRef.current - 18)
      ) {
        setIsComposerExpanded(false);
      }
    }
  }, [inputText, isComposerExpanded]);

  // Keep compactWidthRef accurate on viewport resizes when compact
  useEffect(() => {
    const onResize = () => {
      if (!isComposerExpanded && textareaRef.current && textareaRef.current.clientWidth > 0) {
        compactWidthRef.current = textareaRef.current.clientWidth;
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isComposerExpanded]);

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

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if ((!text && attachments.length === 0) || isGeneratingReply) return;
    const finalPrompt =
      text || `Lampiran dikirim: ${attachments.map((a) => a.name).join(', ')}`;
    let targetConvId = activeConv?.id;
    if (!targetConvId) {
      targetConvId = createNewChat();
    }
    sendMessageToConversation(targetConvId, finalPrompt, attachments, simulateNextError);
    setInputText('');
    setIsComposerExpanded(false);
    setAttachments([]);
    setAttachMenuOpen(false);
    setAttachSubPanel('none');
    setSimulateNextError(false);
  };

  const handleMicToggle = () => {
    if (isDictating) {
      recognitionRef.current?.stop();
      setIsDictating(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Dikte browser tidak tersedia; gunakan NawakVoice untuk mode suara penuh.');
      navigate('voice');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = activeLanguage === 'en' ? 'en-US' : 'id-ID';
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event) => {
        const spoken = Array.from(event.results)
          .map((r) => r[0]?.transcript || '')
          .join(' ')
          .trim();
        if (spoken) {
          setInputText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
        }
      };
      rec.onerror = () => {
        setIsDictating(false);
      };
      rec.onend = () => {
        setIsDictating(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsDictating(true);
    } catch {
      setIsDictating(false);
      navigate('voice');
    }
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

  // Dynamic habit- & cache-adaptive zig-zag shortcut recommendations
  const adaptiveSuggestions = useMemo(() => {
    const convSnippets = conversations.slice(0, 6).map((c) => `${c.title} ${c.previewText}`);
    const projectNames = projects.slice(0, 4).map((p) => `${p.name} ${p.goal}`);
    return getAdaptiveZigZagRecommendations({
      focusAreas: onboarding.focusAreas,
      conversationSnippets: convSnippets,
      projectNames,
      shuffleSeed,
      language: activeLanguage,
    });
  }, [conversations, projects, onboarding.focusAreas, shuffleSeed, activeLanguage, habitVersion]);

  const staggerClasses: Record<'left' | 'right' | 'center-offset', string> = {
    left: 'pl-0.5 pr-6 sm:pl-3 sm:pr-14 justify-between',
    right: 'pl-6 pr-0.5 sm:pl-14 sm:pr-3 justify-between',
    'center-offset': 'pl-3 pr-4 sm:pl-8 sm:pr-10 justify-center gap-3',
  };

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

  const hasDraftInput = Boolean(inputText.trim() || attachments.length > 0);

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="relative flex-1 min-h-0 flex flex-col h-full w-full overflow-hidden"
    >
      {/* Subtle ambient gradient tint derived cleanly from semantic tokens */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 80% 45% at 50% 0%, var(--md-primary-container) 0%, transparent 72%)',
        }}
        className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-40"
      />

      {/* Clean In-Chat Top Header */}
      <header className="relative z-30 shrink-0 px-4 sm:px-6 pt-safe pt-2.5 pb-1.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('home')}
          aria-label="Kembali ke Beranda"
          style={{
            backgroundColor: 'var(--md-surface-container-low)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="w-10 h-10 rounded-full border inline-flex items-center justify-center shadow-xs m3-transition m3-pressable hover:scale-105 nawak-card-surface"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Center session title pill once conversation has messages */}
        {hasMessages ? (
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-primary)',
            }}
            className="min-h-[36px] px-4 rounded-full border text-xs font-semibold shadow-xs inline-flex items-center gap-1.5 truncate max-w-[55%] nawak-card-surface m3-transition"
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
            className="w-10 h-10 rounded-full border inline-flex items-center justify-center shadow-xs m3-transition m3-pressable hover:scale-105 nawak-card-surface"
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

      {/* Main Scrollable Message Viewport (Scrollbar hidden via global CSS) */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pb-4">
        {!hasMessages ? (
          /* Clean Empty In-Chat Welcome with Scrambled Suggestion Cards */
          <div className="max-w-xl mx-auto pt-2 sm:pt-7 space-y-5">
            <div className="text-center space-y-2">
              <div className="flex justify-center pb-0.5">
                <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={44} />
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

            {/* Adaptive Zig-Zag Scrambled Recommendation Cards (driven by local habit cache) */}
            <div className="space-y-2.5 py-0.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-[11px] font-medium truncate"
                >
                  {adaptiveSuggestions.habitSummary}
                </span>
                <button
                  type="button"
                  onClick={() => setShuffleSeed((s) => s + 1)}
                  aria-label="Acak rekomendasi"
                  style={{ color: 'var(--md-primary)' }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full hover:bg-[var(--md-selected)] m3-transition m3-pressable shrink-0"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Acak</span>
                </button>
              </div>

              {adaptiveSuggestions.rows.map((row) => (
                <div
                  key={`${row.rowIndex}-${row.stagger}`}
                  className={`flex flex-wrap items-center gap-2 ${staggerClasses[row.stagger]}`}
                >
                  {row.items.map((item, idx) => {
                    const zigzagShift =
                      row.rowIndex % 2 === 0
                        ? idx === 0
                          ? '-translate-y-0.5'
                          : 'translate-y-0.5'
                        : idx === 0
                          ? 'translate-y-0.5'
                          : '-translate-y-0.5';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          bumpHabitSignal(item.prompt, item.id);
                          handleSend(item.prompt);
                        }}
                        style={{
                          backgroundColor: 'var(--md-surface-container-low)',
                          borderColor: 'var(--md-outline-variant)',
                          color: 'var(--md-on-surface)',
                        }}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-2xl border text-xs sm:text-[13px] font-medium shadow-xs m3-transition m3-pressable hover:bg-[var(--md-selected)] hover:border-[var(--md-primary)] nawak-card-surface whitespace-nowrap ${zigzagShift}`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Popular Topics Section */}
            <div className="space-y-2.5 pt-0.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display font-semibold text-sm sm:text-base">Topik populer</h2>
                <button
                  type="button"
                  onClick={() => navigate('skills')}
                  style={{ color: 'var(--md-primary)' }}
                  className="text-xs font-medium hover:underline min-h-[34px] px-2"
                >
                  Lihat semua
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                    className="text-left p-3.5 rounded-2xl border shadow-xs m3-transition m3-pressable hover:bg-[var(--md-selected)] space-y-2 nawak-card-surface"
                  >
                    <span
                      style={{ backgroundColor: topic.iconBg, color: topic.iconFg }}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center"
                    >
                      {topic.icon}
                    </span>
                    <div className="space-y-0.5">
                      <div className="font-display font-semibold text-sm">{topic.title}</div>
                      <p
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-xs leading-relaxed line-clamp-2"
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
          /* Gemini-Style Active Chat Stream: User uses bubble; Bot renders clean unboxed directly on canvas */
          <div className="max-w-2xl mx-auto pt-3 space-y-6">
            {activeConv!.messages.map((msg, msgIdx) =>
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
                            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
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

                  {/* User Bubble */}
                  <div
                    style={{
                      backgroundColor: 'var(--md-chat-user-bubble)',
                      color: 'var(--md-on-chat-user-bubble)',
                    }}
                    className="max-w-[84%] sm:max-w-[74%] px-4 py-2.5 rounded-[22px] rounded-br-[6px] text-sm sm:text-[15px] leading-relaxed shadow-xs whitespace-pre-wrap"
                  >
                    {msg.content}
                  </div>
                </div>
              ) : (
                /* Assistant Message: Unboxed / No Bubble directly on canvas (matching Gemini reference) */
                <div key={msg.id} className="space-y-2.5 px-0.5">
                  {msg.isError ? (
                    <div className="space-y-2.5 py-1">
                      <div
                        style={{ color: 'var(--md-error)' }}
                        className="flex items-center gap-2 text-sm font-semibold"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Gagal memuat balasan preview</span>
                      </div>
                      <p
                        style={{ color: 'var(--md-on-surface)' }}
                        className="text-sm sm:text-[15px] leading-relaxed"
                      >
                        {msg.content}
                      </p>
                      <button
                        type="button"
                        onClick={() => retryLastMessage(activeConv!.id)}
                        style={{
                          backgroundColor: 'var(--md-error)',
                          color: 'var(--md-on-error)',
                        }}
                        className="min-h-[38px] px-4 rounded-full text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Coba lagi
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Subtle Top-Left Assistant Mark (no box/card border) */}
                      <div className="flex items-center gap-2">
                        <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={20} />
                        <span
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-xs font-medium"
                        >
                          NawakAi · {msg.createdAt}
                        </span>
                      </div>

                      {/* Clean Unboxed Prose Directly on Canvas */}
                      <div
                        style={{ color: 'var(--md-on-background)' }}
                        className="text-sm sm:text-[15px] leading-7 whitespace-pre-line"
                      >
                        {msg.content}
                      </div>

                      {msg.imagePreviewLabel && (
                        <div
                          style={{
                            backgroundColor: 'var(--md-surface-container-low)',
                            borderColor: 'var(--md-outline-variant)',
                          }}
                          className="rounded-2xl border p-3.5 flex items-center gap-3"
                        >
                          <div
                            style={{
                              backgroundColor: 'var(--md-primary-container)',
                              color: 'var(--md-on-primary-container)',
                            }}
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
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

                      {/* Gemini-style Clean Unboxed Ghost Icon Action Row */}
                      <div className="relative pt-0.5 flex items-center gap-1">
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
                            color:
                              msg.feedback === 'like'
                                ? 'var(--md-primary)'
                                : 'var(--md-on-surface-variant)',
                          }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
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
                            color:
                              msg.feedback === 'dislike'
                                ? 'var(--md-error)'
                                : 'var(--md-on-surface-variant)',
                          }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <ThumbsDown className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          aria-label="Salin balasan"
                          style={{
                            color:
                              copiedId === msg.id
                                ? 'var(--md-success)'
                                : 'var(--md-on-surface-variant)',
                          }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleReadAloud(msg.id)}
                          aria-label="Bacakan balasan"
                          style={{
                            color:
                              speakingMsgId === msg.id
                                ? 'var(--md-success)'
                                : 'var(--md-on-surface-variant)',
                          }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => regenerateAssistantMessage(activeConv!.id, msg.id)}
                          aria-label="Buat ulang respons"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenMoreMsgId(openMoreMsgId === msg.id ? null : msg.id)
                          }
                          aria-label="Opsi lanjutan balasan"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {openMoreMsgId === msg.id && (
                          <div
                            style={{
                              backgroundColor: 'var(--md-surface-container-low)',
                              borderColor: 'var(--md-outline-variant)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="absolute left-0 bottom-10 z-20 w-56 rounded-2xl border shadow-xl p-1.5"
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

                      {msgIdx === activeConv!.messages.length - 1 && !isGeneratingReply && (
                        <p
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-[11px] opacity-75 pt-0.5"
                        >
                          NawakAi (Preview lokal) · Harap tinjau kembali hasilnya.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )
            )}

            {/* Gemini-Style Unboxed Generating / Thinking Indicator */}
            {isGeneratingReply && (
              <div className="flex items-center gap-2.5 px-0.5 py-2">
                <span className={reducedMotion ? '' : 'animate-pulse'}>
                  <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={22} />
                </span>
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs sm:text-sm font-medium"
                >
                  Menyusun jawaban...
                </span>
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

      {/* Bottom Sticky Gemini-Style Dynamic Chatbox (Detached '+' Circle Preserved, NO Bottom Navbar) */}
      <div
        style={{
          paddingBottom:
            keyboardInset > 0
              ? `${keyboardInset + 10}px`
              : 'max(0.85rem, env(safe-area-inset-bottom))',
        }}
        className="relative z-40 shrink-0 px-4 sm:px-6 pt-1.5"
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

          {/* Off-screen single-line text width mirror for flicker-free Gemini expand/collapse */}
          <span
            ref={mirrorRef}
            aria-hidden="true"
            className="invisible fixed -z-10 whitespace-pre pointer-events-none text-sm sm:text-[15px] font-sans"
          >
            {inputText}
          </span>

          {/* Detached '+' / '×' Circle + Gemini Dynamic Auto-Expanding Composer */}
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
              className={`flex-1 min-w-0 border shadow-sm nawak-card-surface m3-transition ${
                isComposerExpanded
                  ? 'rounded-[26px] px-4 pt-2.5 pb-2 grid grid-cols-1 gap-1.5'
                  : 'min-h-[48px] rounded-[28px] pl-4 pr-1.5 py-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5'
              }`}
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
                placeholder="Tanya Nawak..."
                className={`w-full min-w-0 bg-transparent text-sm sm:text-[15px] leading-6 resize-none max-h-[156px] overflow-y-auto focus:outline-none placeholder:opacity-60 ${
                  isComposerExpanded ? 'py-1' : 'py-1.5'
                }`}
              />

              <div
                className={`flex items-center gap-1 shrink-0 ${
                  isComposerExpanded ? 'justify-self-end' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={handleMicToggle}
                  aria-label={isDictating ? 'Hentikan dikte suara' : 'Dikte suara'}
                  style={
                    isDictating
                      ? {
                          backgroundColor: 'var(--md-error-container)',
                          color: 'var(--md-on-error-container)',
                        }
                      : { color: 'var(--md-on-surface-variant)' }
                  }
                  className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center shrink-0 m3-transition m3-pressable"
                >
                  {isDictating ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                {isGeneratingReply ? (
                  <button
                    type="button"
                    onClick={cancelReplyGeneration}
                    aria-label="Hentikan respons"
                    style={{
                      backgroundColor: 'var(--md-surface-container-highest)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable hover:opacity-90"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : hasDraftInput ? (
                  <button
                    type="button"
                    onClick={() => handleSend()}
                    aria-label="Kirim pesan"
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable hover:opacity-95"
                  >
                    <ArrowUp className="w-4 h-4 stroke-[2.4]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('voice')}
                    aria-label="Buka NawakVoice"
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center shrink-0 m3-transition m3-pressable"
                  >
                    <AudioLines className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
