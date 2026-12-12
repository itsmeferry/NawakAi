import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  AudioLines,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Code2,
  Compass,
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
  Share2,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SAMPLE_ATTACHMENTS } from '../data/demoData';
import { routeIntent } from '../services/intentRouter';
import { getAdaptiveZigZagRecommendations } from '../services/recommendationEngine';
import { useApp } from '../state/AppContext';
import type { AttachmentItem, ComposerToolMode } from '../types/nawakai';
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

const TOOL_MODE_META: Record<
  ComposerToolMode,
  { label: string; subtitle: string; icon: React.ReactNode }
> = {
  image: {
    label: 'Buat gambar',
    subtitle: 'Visualisasikan dan edit',
    icon: <ImageIcon className="w-[18px] h-[18px]" />,
  },
  canvas: {
    label: 'Canvas',
    subtitle: 'Buat kode, tulis, atau buka NawakStudio',
    icon: <Layers className="w-[18px] h-[18px]" />,
  },
  research: {
    label: 'Deep Research',
    subtitle: 'Dapatkan laporan mendetail',
    icon: <Compass className="w-[18px] h-[18px]" />,
  },
  learning: {
    label: 'Pembelajaran terpandu',
    subtitle: 'Dapatkan bantuan langkah demi langkah',
    icon: <BookOpen className="w-[18px] h-[18px]" />,
  },
};

const FormattedInlineText: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={i} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              style={{
                backgroundColor: 'var(--md-surface-container)',
                color: 'var(--md-primary)',
              }}
              className="px-1.5 py-0.5 rounded-md font-mono text-[0.9em]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
};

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
    activeToolMode,
    setActiveToolMode,
    isGeneratingReply,
    liveThinkingSteps,
    activeThinkingStepIndex,
    cancelReplyGeneration,
    setPreviewArtifact,
    createRoutedTask,
    library,
    projects,
    settings,
    updateSettings,
    habitVersion,
    bumpHabitSignal,
    navigate,
    showToast,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [attachSubPanel, setAttachSubPanel] = useState<'none' | 'library'>('none');
  const [expandedThinkingMap, setExpandedThinkingMap] = useState<Record<string, boolean>>({});
  const [previewImageModal, setPreviewImageModal] = useState<{
    name: string;
    url: string;
  } | null>(null);
  const [simulateNextError, setSimulateNextError] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [openHeaderMenu, setOpenHeaderMenu] = useState(false);
  const [openMoreMsgId, setOpenMoreMsgId] = useState<string | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [isComposerFocused, setIsComposerFocused] = useState(false);
  const [isComposerExpanded, setIsComposerExpanded] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [shuffleSeed] = useState<number>(() => Math.floor(Math.random() * 100000));

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLSpanElement | null>(null);
  const compactWidthRef = useRef<number>(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const t = COPY[activeLanguage];

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0] ?? null;

  const hasMessages = Boolean(activeConv && activeConv.messages.length > 0);
  const greetingName = onboarding.nickname || 'Nawak';

  useEffect(() => {
    if (draftComposerText) {
      setInputText(draftComposerText);
      setDraftComposerText('');
      window.setTimeout(() => textareaRef.current?.focus(), 60);
    }
  }, [draftComposerText, setDraftComposerText]);

  // Dynamic Gemini-style composer expansion + auto-grow without unmounting textarea
  useLayoutEffect(() => {
    const el = textareaRef.current;
    const mirror = mirrorRef.current;
    if (!el) return;

    if (!isComposerExpanded && el.clientWidth > 0) {
      compactWidthRef.current = el.clientWidth;
    }

    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 34), 180);
    el.style.height = `${nextHeight}px`;

    const hasMediaOrTool = attachments.length > 0 || activeToolMode !== null;
    if (inputText.length === 0) {
      if (hasMediaOrTool) {
        if (!isComposerExpanded) setIsComposerExpanded(true);
      } else if (isComposerExpanded) {
        setIsComposerExpanded(false);
      }
      return;
    }

    const hasNewline = inputText.includes('\n');
    const effectiveCompactWidth = compactWidthRef.current || el.clientWidth;
    const lineOverflow = el.scrollHeight > 40;
    const mirrorOverflow =
      Boolean(mirror) &&
      effectiveCompactWidth > 0 &&
      mirror!.offsetWidth > effectiveCompactWidth - 10;

    if (!isComposerExpanded && (hasNewline || lineOverflow || mirrorOverflow || hasMediaOrTool)) {
      setIsComposerExpanded(true);
    } else if (
      isComposerExpanded &&
      !hasNewline &&
      !hasMediaOrTool &&
      mirror &&
      compactWidthRef.current > 0 &&
      mirror.offsetWidth < compactWidthRef.current - 20
    ) {
      setIsComposerExpanded(false);
    }
  }, [inputText, attachments.length, activeToolMode, isComposerExpanded]);

  useEffect(() => {
    const onResize = () => {
      if (!isComposerExpanded && textareaRef.current && textareaRef.current.clientWidth > 0) {
        compactWidthRef.current = textareaRef.current.clientWidth;
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isComposerExpanded]);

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
  }, [
    activeConv?.messages.length,
    isGeneratingReply,
    activeThinkingStepIndex,
    reducedMotion,
  ]);

  useEffect(() => {
    if (!attachSheetOpen && !openHeaderMenu && !openMoreMsgId && !previewImageModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAttachSheetOpen(false);
        setAttachSubPanel('none');
        setOpenHeaderMenu(false);
        setOpenMoreMsgId(null);
        setPreviewImageModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attachSheetOpen, openHeaderMenu, openMoreMsgId, previewImageModal]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if ((!text && attachments.length === 0) || isGeneratingReply) return;
    const finalPrompt =
      text || `Periksa ${attachments.map((a) => a.name).join(', ')}`;
    let targetConvId = activeConv?.id;
    if (!targetConvId) {
      targetConvId = createNewChat();
    }
    sendMessageToConversation(
      targetConvId,
      finalPrompt,
      attachments,
      simulateNextError,
      activeToolMode
    );
    setInputText('');
    setIsComposerExpanded(false);
    setAttachments([]);
    setAttachSheetOpen(false);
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
          textareaRef.current?.focus();
        }
      };
      rec.onerror = () => setIsDictating(false);
      rec.onend = () => setIsDictating(false);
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
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    files.forEach((file, idx) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const isImage =
        forcedType === 'image' ||
        file.type.startsWith('image/') ||
        ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic'].includes(ext);
      const type: AttachmentItem['type'] =
        forcedType ??
        (isImage
          ? 'image'
          : ext === 'pdf'
            ? 'pdf'
            : ['kt', 'ts', 'tsx', 'js', 'jsx', 'json', 'py', 'html', 'css'].includes(ext)
              ? 'code'
              : 'doc');

      const baseItem: AttachmentItem = {
        id: `local-${Date.now()}-${idx}`,
        name: file.name || `Lampiran-${idx + 1}`,
        type,
        mimeType: file.type || undefined,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        previewSummary: `Berkas lokal (${file.type || ext || 'dokumen'}).`,
      };

      if (isImage) {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          setAttachments((prev) => [...prev, { ...baseItem, previewDataUrl: dataUrl }]);
        };
        reader.readAsDataURL(file);
      } else {
        setAttachments((prev) => [...prev, baseItem]);
      }
    });

    setAttachSheetOpen(false);
    setAttachSubPanel('none');
    e.target.value = '';
    window.setTimeout(() => textareaRef.current?.focus(), 80);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    showToast('Teks disalin ke clipboard.');
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleShare = async (text: string) => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title: 'NawakAi', text });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    navigator.clipboard?.writeText(text);
    showToast('Respons disalin untuk dibagikan.');
  };

  const handleReadAloud = (msgId: string, text: string) => {
    if (speakingMsgId === msgId) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msgId);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text.replace(/\*\*/g, ''));
        utter.lang = activeLanguage === 'en' ? 'en-US' : 'id-ID';
        utter.rate = settings.speechRate;
        utter.onend = () => setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
        utter.onerror = () => setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fallback timeout below
      }
    }
    showToast('Simulasi baca suara (Phase 1 preview).');
    window.setTimeout(() => {
      setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
    }, 2800);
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
  const composerActive =
    isComposerFocused || isComposerExpanded || hasDraftInput || activeToolMode !== null;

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

      {/* Clean Borderless Gemini-Style Top Header */}
      <header className="relative z-30 shrink-0 px-3 sm:px-5 pt-safe pt-2.5 pb-1.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('home')}
          aria-label="Kembali ke Beranda"
          style={{ color: 'var(--md-on-surface)' }}
          className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {hasMessages ? (
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            style={{ color: 'var(--md-on-surface)' }}
            className="min-h-[36px] px-3 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 truncate max-w-[60%] hover:bg-[var(--md-selected)] m3-transition"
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
            style={{ color: 'var(--md-on-surface)' }}
            className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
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
                <span>Uji Error &amp; Retry</span>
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
      <div
        className={`relative z-10 flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 ${
          composerActive ? 'pb-40 sm:pb-44' : 'pb-28 sm:pb-32'
        }`}
      >
        {!hasMessages ? (
          /* Clean Empty In-Chat Welcome with Auto-Scrambled Suggestion Cards */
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

            {/* Adaptive Zig-Zag Auto-Scrambled Recommendation Cards */}
            <div className="space-y-2.5 py-0.5">
              <div className="px-1">
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-[11px] font-medium block truncate"
                >
                  {adaptiveSuggestions.habitSummary}
                </span>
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
          /* Gemini-Style Active Chat Stream: User bubble + Live/Collapsible Thinking + Clean Cardless Bot Prose */
          <div className="max-w-2xl mx-auto pt-3 space-y-6">
            {activeConv!.messages.map((msg, msgIdx) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex flex-col items-end gap-2">
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-2 max-w-[85%]">
                      {msg.attachments.map((att) =>
                        att.type === 'image' && att.previewDataUrl ? (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() =>
                              setPreviewImageModal({ name: att.name, url: att.previewDataUrl! })
                            }
                            style={{ borderColor: 'var(--md-outline-variant)' }}
                            className="w-24 h-24 rounded-2xl overflow-hidden border shadow-xs m3-pressable"
                          >
                            <img
                              src={att.previewDataUrl}
                              alt={att.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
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
                              ) : att.type === 'code' ? (
                                <Code2 className="w-4 h-4" />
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
                        )
                      )}
                    </div>
                  )}

                  {msg.toolMode && (
                    <span
                      style={{
                        backgroundColor: 'var(--md-secondary-container)',
                        color: 'var(--md-on-secondary-container)',
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                    >
                      {TOOL_MODE_META[msg.toolMode].label}
                    </span>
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
                /* Assistant Message: Gemini Collapsible Thinking Disclosure + Unboxed Clean Prose + Gemini Action Row */
                <div key={msg.id} className="space-y-3 px-0.5">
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
                      {/* Collapsible Gemini Thinking Process Row */}
                      {msg.thinkingSteps && msg.thinkingSteps.length > 0 && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedThinkingMap((prev) => ({
                                ...prev,
                                [msg.id]: !prev[msg.id],
                              }))
                            }
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="inline-flex items-center gap-2 py-1 text-xs font-medium hover:text-[var(--md-on-surface)] m3-transition"
                          >
                            <span
                              style={{ color: 'var(--md-primary)' }}
                              className="inline-flex items-center justify-center"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </span>
                            <span>
                              {msg.thinkingSummary ||
                                `Menampilkan proses berpikir · ${msg.thinkingSteps.length} langkah`}
                            </span>
                            <ChevronRight
                              className={`w-3.5 h-3.5 m3-transition ${
                                expandedThinkingMap[msg.id] ? 'rotate-90' : ''
                              }`}
                            />
                          </button>

                          {expandedThinkingMap[msg.id] && (
                            <div
                              style={{
                                borderColor: 'var(--md-outline-variant)',
                                backgroundColor: 'var(--md-surface-container-low)',
                              }}
                              className="rounded-2xl border px-3.5 py-3 space-y-2.5"
                            >
                              {msg.thinkingSteps.map((step, sIdx) => (
                                <div key={step.id} className="flex gap-2.5">
                                  <div className="flex flex-col items-center pt-1">
                                    <span
                                      style={{ backgroundColor: 'var(--md-primary)' }}
                                      className="w-2 h-2 rounded-full shrink-0"
                                    />
                                    {sIdx < msg.thinkingSteps!.length - 1 && (
                                      <span
                                        style={{ backgroundColor: 'var(--md-outline-variant)' }}
                                        className="w-px flex-1 mt-1"
                                      />
                                    )}
                                  </div>
                                  <div className="min-w-0 pb-0.5">
                                    <div
                                      style={{ color: 'var(--md-on-surface)' }}
                                      className="text-xs font-semibold"
                                    >
                                      {step.title}
                                    </div>
                                    <div
                                      style={{ color: 'var(--md-on-surface-variant)' }}
                                      className="text-[11px] leading-relaxed mt-0.5"
                                    >
                                      {step.detail}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Clean Unboxed Prose Directly on Canvas */}
                      <div
                        style={{ color: 'var(--md-on-background)' }}
                        className="text-sm sm:text-[15px] leading-7 whitespace-pre-line"
                      >
                        <FormattedInlineText text={msg.content} />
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

                      {/* Exact Gemini Action Row (👍 👎 Share Copy ⋯ on left + 🔊 TTS on right) */}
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
                          onClick={() => void handleShare(msg.content)}
                          aria-label="Bagikan balasan"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <Share2 className="w-4 h-4" />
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
                          onClick={() =>
                            setOpenMoreMsgId(openMoreMsgId === msg.id ? null : msg.id)
                          }
                          aria-label="Opsi lanjutan balasan"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleReadAloud(msg.id, msg.content)}
                          aria-label="Bacakan balasan"
                          style={{
                            color:
                              speakingMsgId === msg.id
                                ? 'var(--md-primary)'
                                : 'var(--md-on-surface-variant)',
                          }}
                          className="ml-auto w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>

                        {openMoreMsgId === msg.id && (
                          <div
                            style={{
                              backgroundColor: 'var(--md-surface-container-low)',
                              borderColor: 'var(--md-outline-variant)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="absolute left-0 bottom-10 z-20 w-56 rounded-2xl border shadow-xl p-1.5 space-y-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                regenerateAssistantMessage(activeConv!.id, msg.id);
                                setOpenMoreMsgId(null);
                              }}
                              className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] flex items-center gap-2 m3-transition"
                            >
                              <RefreshCw
                                style={{ color: 'var(--md-primary)' }}
                                className="w-4 h-4"
                              />
                              Buat ulang respons
                            </button>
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
                          NawakAi adalah simulasi AI lokal dan dapat melakukan kesalahan.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )
            )}

            {/* Gemini Live Thinking Process Timeline */}
            {isGeneratingReply && (
              <div
                style={{
                  background:
                    'linear-gradient(180deg, var(--md-primary-container) 0%, transparent 100%)',
                }}
                className="relative rounded-2xl p-3.5 space-y-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    style={{ color: 'var(--md-primary)' }}
                    className={`inline-flex items-center gap-1 ${
                      reducedMotion ? '' : 'animate-pulse'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <span
                    style={{ color: 'var(--md-on-surface)' }}
                    className="text-xs sm:text-sm font-semibold"
                  >
                    Sedang berpikir
                  </span>
                </div>

                {liveThinkingSteps.length > 0 && (
                  <div className="space-y-2.5 pl-1">
                    {liveThinkingSteps.map((step, sIdx) => {
                      const isDone = sIdx < activeThinkingStepIndex;
                      const isCurrent = sIdx === activeThinkingStepIndex;
                      if (sIdx > activeThinkingStepIndex) return null;
                      return (
                        <div key={step.id} className="flex gap-2.5">
                          <div className="flex flex-col items-center pt-1">
                            <span
                              style={{
                                backgroundColor: isCurrent
                                  ? 'var(--md-primary)'
                                  : 'var(--md-outline)',
                              }}
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isCurrent && !reducedMotion ? 'animate-ping' : ''
                              }`}
                            />
                            {sIdx < activeThinkingStepIndex && (
                              <span
                                style={{ backgroundColor: 'var(--md-outline-variant)' }}
                                className="w-px flex-1 mt-1"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div
                              style={{
                                color: isCurrent
                                  ? 'var(--md-on-surface)'
                                  : 'var(--md-on-surface-variant)',
                              }}
                              className={`text-xs ${isCurrent ? 'font-semibold' : 'font-medium opacity-75'}`}
                            >
                              {step.title}
                            </div>
                            {isCurrent && (
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-[11px] leading-relaxed mt-0.5"
                              >
                                {step.detail}
                              </div>
                            )}
                            {isDone && (
                              <span className="sr-only">Selesai</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Gemini Fullscreen Image Thumbnail Lightbox */}
      {previewImageModal && (
        <div
          onClick={() => setPreviewImageModal(null)}
          style={{ backgroundColor: 'var(--md-scrim)' }}
          className="fixed inset-0 z-50 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3"
        >
          <div className="max-w-lg w-full flex items-center justify-between text-white">
            <span className="text-sm font-medium truncate">{previewImageModal.name}</span>
            <button
              type="button"
              onClick={() => setPreviewImageModal(null)}
              className="w-9 h-9 rounded-full bg-white/15 inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <img
            src={previewImageModal.url}
            alt={previewImageModal.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* Gemini '+' Modal Bottom Sheet Overlay */}
      <AnimatePresence>
        {attachSheetOpen && (
          <>
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              onClick={() => {
                setAttachSheetOpen(false);
                setAttachSubPanel('none');
              }}
              style={{ backgroundColor: 'var(--md-scrim)' }}
              className="fixed inset-0 z-40 backdrop-blur-[2px]"
            />
            <motion.div
              initial={reducedMotion ? false : { y: '100%' }}
              animate={{ y: 0 }}
              exit={reducedMotion ? undefined : { y: '100%' }}
              transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] border-t shadow-2xl max-w-2xl mx-auto px-4 pt-2.5 pb-safe pb-5 space-y-4"
            >
              {/* Centered Drag Handle */}
              <div className="flex justify-center">
                <div
                  style={{ backgroundColor: 'var(--md-outline)' }}
                  className="w-9 h-1 rounded-full opacity-45"
                />
              </div>

              {attachSubPanel === 'library' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAttachSubPanel('none')}
                        className="w-8 h-8 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <span className="font-display font-semibold text-sm">
                        Pilih dari Library &amp; Sampel
                      </span>
                    </div>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-1.5">
                    {library.map((lib) => (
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
                          setAttachSheetOpen(false);
                          setAttachSubPanel('none');
                        }}
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          color: 'var(--md-on-surface)',
                        }}
                        className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left hover:bg-[var(--md-selected)] m3-transition"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{lib.title}</div>
                          <div
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="text-[11px] truncate"
                          >
                            {lib.kind} · {lib.sizeLabel}
                          </div>
                        </div>
                        <Plus style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                      </button>
                    ))}
                    {SAMPLE_ATTACHMENTS.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => {
                          if (!attachments.some((a) => a.id === att.id)) {
                            setAttachments((prev) => [...prev, att]);
                          }
                          setAttachSheetOpen(false);
                          setAttachSubPanel('none');
                        }}
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          color: 'var(--md-on-surface)',
                        }}
                        className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left hover:bg-[var(--md-selected)] m3-transition"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{att.name}</div>
                          <div
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="text-[11px] truncate"
                          >
                            Sampel · {att.sizeLabel}
                          </div>
                        </div>
                        <Plus style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Top 4 Media Cards (Foto, Kamera, File, Library) */}
                  <div className="grid grid-cols-4 gap-2.5">
                    {[
                      {
                        label: 'Foto',
                        icon: <ImageIcon className="w-5 h-5" />,
                        onClick: () => photoInputRef.current?.click(),
                      },
                      {
                        label: 'Kamera',
                        icon: <Camera className="w-5 h-5" />,
                        onClick: () => cameraInputRef.current?.click(),
                      },
                      {
                        label: 'File',
                        icon: <Paperclip className="w-5 h-5" />,
                        onClick: () => fileInputRef.current?.click(),
                      },
                      {
                        label: 'Library',
                        icon: <FolderSearch className="w-5 h-5" />,
                        onClick: () => setAttachSubPanel('library'),
                      },
                    ].map((tile) => (
                      <button
                        key={tile.label}
                        type="button"
                        onClick={tile.onClick}
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          color: 'var(--md-on-surface)',
                        }}
                        className="rounded-[20px] py-3.5 px-2 flex flex-col items-center justify-center gap-1.5 hover:bg-[var(--md-selected)] m3-transition m3-pressable"
                      >
                        <span style={{ color: 'var(--md-on-surface)' }}>{tile.icon}</span>
                        <span className="text-xs font-medium">{tile.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Bottom 5 Tool Rows */}
                  <div className="space-y-1">
                    {(['image', 'canvas', 'research', 'learning'] as ComposerToolMode[]).map(
                      (mode) => {
                        const meta = TOOL_MODE_META[mode];
                        const isSelected = activeToolMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              setActiveToolMode(isSelected ? null : mode);
                              setAttachSheetOpen(false);
                              window.setTimeout(() => textareaRef.current?.focus(), 60);
                            }}
                            style={
                              isSelected
                                ? {
                                    backgroundColor: 'var(--md-primary-container)',
                                    color: 'var(--md-on-primary-container)',
                                  }
                                : { color: 'var(--md-on-surface)' }
                            }
                            className="w-full px-3 py-2.5 rounded-2xl flex items-center gap-3.5 text-left hover:bg-[var(--md-selected)] m3-transition"
                          >
                            <span
                              style={{
                                color: isSelected
                                  ? 'var(--md-primary)'
                                  : 'var(--md-on-surface-variant)',
                              }}
                              className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                            >
                              {meta.icon}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium leading-tight">{meta.label}</div>
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-xs truncate mt-0.5"
                              >
                                {meta.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      }
                    )}

                    {/* Kecerdasan Personal + Labs Badge + Switch */}
                    <div
                      style={{ borderColor: 'var(--md-divider)' }}
                      className="pt-2 mt-1 border-t px-3 py-2 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          style={{ color: 'var(--md-primary)' }}
                          className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                        >
                          <Sparkles className="w-[18px] h-[18px]" />
                        </span>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-medium truncate">
                            Kecerdasan Personal
                          </span>
                          <span
                            style={{
                              backgroundColor: 'var(--md-secondary-container)',
                              color: 'var(--md-on-secondary-container)',
                            }}
                            className="px-2 py-0.5 rounded-md text-[10px] font-semibold shrink-0"
                          >
                            Labs
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settings.personalIntelligence}
                        onClick={() =>
                          updateSettings({
                            personalIntelligence: !settings.personalIntelligence,
                          })
                        }
                        style={{
                          backgroundColor: settings.personalIntelligence
                            ? 'var(--md-primary)'
                            : 'var(--md-surface-container-highest)',
                        }}
                        className="w-11 h-6 rounded-full p-0.5 m3-transition shrink-0"
                      >
                        <div
                          style={{
                            backgroundColor: settings.personalIntelligence
                              ? 'var(--md-on-primary)'
                              : 'var(--md-on-surface-variant)',
                          }}
                          className={`w-5 h-5 rounded-full m3-transition ${
                            settings.personalIntelligence ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom Transparent Floating Gemini-Exact Dynamic Chatbox (Detached '+' Circle Preserved) */}
      <div
        style={{
          paddingBottom:
            keyboardInset > 0
              ? `${keyboardInset + 10}px`
              : 'calc(env(safe-area-inset-bottom, 0px) + 0.85rem)',
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4 sm:px-6 pt-2 bg-transparent"
      >
        <div className="max-w-2xl mx-auto relative pointer-events-auto">
          {/* Hidden File / Gallery / Camera Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleLocalFilePick(e)}
          />
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleLocalFilePick(e, 'image')}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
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

          {/* Detached '+' Circle + Gemini Morphing Chatbox */}
          <div className="flex items-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setAttachSheetOpen((o) => !o);
                setAttachSubPanel('none');
              }}
              aria-label={attachSheetOpen ? 'Tutup menu lampiran' : 'Buka menu lampiran'}
              style={
                attachSheetOpen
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
              className={`w-[52px] h-[52px] rounded-full border inline-flex items-center justify-center shrink-0 shadow-sm m3-transition m3-pressable ${
                attachSheetOpen ? 'rotate-45' : ''
              }`}
            >
              <Plus className="w-5 h-5" />
            </button>

            <div
              onFocus={() => setIsComposerFocused(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setIsComposerFocused(false);
                }
              }}
              style={{
                backgroundColor: composerActive
                  ? 'var(--md-surface-container-high)'
                  : 'var(--md-composer-surface)',
                borderColor: composerActive
                  ? 'var(--md-primary)'
                  : 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
                boxShadow: composerActive
                  ? '0 4px 16px -2px var(--md-selected)'
                  : '0 1px 3px rgba(0,0,0,0.06)',
              }}
              className={`flex-1 min-w-0 border nawak-card-surface transition-all duration-200 ease-out ${
                composerActive
                  ? 'rounded-[22px] px-3.5 pt-2.5 pb-2 flex flex-col gap-2'
                  : 'min-h-[52px] rounded-[28px] pl-4 pr-1.5 py-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5'
              }`}
            >
              {/* Inline Attachment Thumbnail Strip Inside Composer */}
              {attachments.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {attachments.map((att) =>
                    att.type === 'image' && att.previewDataUrl ? (
                      <div key={att.id} className="relative shrink-0 group">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImageModal({
                              name: att.name,
                              url: att.previewDataUrl!,
                            })
                          }
                          style={{ borderColor: 'var(--md-outline-variant)' }}
                          className="w-[58px] h-[58px] rounded-[14px] overflow-hidden border block"
                        >
                          <img
                            src={att.previewDataUrl}
                            alt={att.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                          }
                          aria-label={`Hapus ${att.name}`}
                          style={{
                            backgroundColor: 'var(--md-inverse-surface)',
                            color: 'var(--md-inverse-on-surface)',
                          }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full inline-flex items-center justify-center shadow"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div
                        key={att.id}
                        style={{
                          backgroundColor: 'var(--md-surface-container)',
                          borderColor: 'var(--md-outline-variant)',
                        }}
                        className="relative shrink-0 h-[58px] min-w-[138px] max-w-[185px] rounded-[14px] border px-2.5 flex items-center gap-2"
                      >
                        <div
                          style={{
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }}
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 text-[10px] font-bold uppercase"
                        >
                          {att.type === 'pdf'
                            ? 'PDF'
                            : att.type === 'code'
                              ? 'CODE'
                              : att.type === 'image'
                                ? 'IMG'
                                : 'DOC'}
                        </div>
                        <div className="min-w-0 pr-3">
                          <div className="text-xs font-medium truncate">{att.name}</div>
                          <div
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="text-[10px]"
                          >
                            {att.sizeLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                          }
                          aria-label={`Hapus ${att.name}`}
                          style={{
                            backgroundColor: 'var(--md-inverse-surface)',
                            color: 'var(--md-inverse-on-surface)',
                          }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full inline-flex items-center justify-center shadow"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Active Textarea */}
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
                className={`w-full min-w-0 bg-transparent text-sm sm:text-[15px] leading-6 resize-none max-h-[180px] overflow-y-auto focus:outline-none placeholder:opacity-65 ${
                  composerActive ? 'py-0.5' : 'py-1.5'
                }`}
              />

              {/* Action Strip (Inline when Idle, Bottom Row with Active Tool Chip when Focused/Expanded) */}
              <div
                className={`flex items-center justify-between gap-2 shrink-0 ${
                  composerActive ? 'w-full pt-0.5' : ''
                }`}
              >
                {composerActive && activeToolMode ? (
                  <span
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium max-w-[60%]"
                  >
                    <span className="shrink-0">{TOOL_MODE_META[activeToolMode].icon}</span>
                    <span className="truncate">{TOOL_MODE_META[activeToolMode].label}</span>
                    <button
                      type="button"
                      onClick={() => setActiveToolMode(null)}
                      aria-label="Hapus mode alat"
                      className="ml-0.5 rounded-full hover:bg-black/10 p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ) : composerActive ? (
                  <span
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-[11px] opacity-75 truncate pl-0.5"
                  >
                    {settings.personalIntelligence ? 'Kecerdasan Personal aktif' : 'Mode lokal'}
                  </span>
                ) : null}

                <div className="flex items-center gap-1 shrink-0 ml-auto">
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
    </div>
  );
};
