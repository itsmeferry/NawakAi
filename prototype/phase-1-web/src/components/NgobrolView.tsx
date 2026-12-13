import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  AudioLines,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Columns2,
  Compass,
  Copy,
  FileText,
  FolderSearch,
  Home,
  Image as ImageIcon,
  Layers,
  Menu,
  MessageCircle,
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
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SAMPLE_ATTACHMENTS } from '../data/demoData';
import { routeIntent } from '../services/intentRouter';
import { getAdaptiveZigZagRecommendations } from '../services/recommendationEngine';
import { useApp } from '../state/AppContext';
import type { AttachmentItem, ComposerToolMode } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import {
  copyTextSafely,
  handoffSessionToDevice,
  openQuickChatBubble,
  triggerHapticLight,
} from '../utils/nativeBridge';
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
            <strong key={i} className="font-semibold [overflow-wrap:anywhere]">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              style={{
                color: 'var(--md-primary)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="px-1.5 py-0.5 rounded-md border font-mono text-[0.88em] bg-transparent break-words [overflow-wrap:anywhere]"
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

interface UserMessageBubbleProps {
  content: string;
  reducedMotion: boolean;
}

const UserMessageBubble: React.FC<UserMessageBubbleProps> = ({ content, reducedMotion }) => {
  const textRef = useRef<HTMLDivElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isCollapsible, setIsCollapsible] = useState(
    () => content.length > 170 || content.split('\n').length > 4
  );
  const [isMultiLine, setIsMultiLine] = useState(
    () => content.includes('\n') || content.length > 42
  );
  const [collapsedMaxPx, setCollapsedMaxPx] = useState(96);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;

    const measure = () => {
      const style = window.getComputedStyle(el);
      const lineHeight = parseFloat(style.lineHeight) || 23;
      const limit = Math.ceil(lineHeight * 4 + 4);
      setCollapsedMaxPx(limit);
      setIsMultiLine(content.includes('\n') || el.scrollHeight > Math.ceil(lineHeight * 1.45));
      setIsCollapsible(el.scrollHeight > limit + 4);
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [content]);

  return (
    <div
      style={{
        backgroundColor: 'var(--md-chat-user-bubble)',
        color: 'var(--md-on-chat-user-bubble)',
      }}
      className={`w-fit max-w-[86%] sm:max-w-[78%] min-w-0 shadow-xs transition-[border-radius] duration-200 ${
        isMultiLine || isCollapsible
          ? 'rounded-[28px] px-5 pt-3.5 pb-3'
          : 'rounded-full px-5 py-2.5'
      }`}
    >
      <div
        ref={textRef}
        style={
          isCollapsible && !expanded
            ? {
                maxHeight: `${collapsedMaxPx}px`,
                WebkitMaskImage: 'linear-gradient(to bottom, #000 72%, transparent 100%)',
                maskImage: 'linear-gradient(to bottom, #000 72%, transparent 100%)',
              }
            : undefined
        }
        className={`text-sm sm:text-[15px] leading-[1.55] whitespace-pre-wrap break-words [overflow-wrap:anywhere] min-w-0 ${
          isCollapsible && !expanded ? 'overflow-hidden' : ''
        }`}
      >
        {content}
      </div>

      {isCollapsible && (
        <div className="flex justify-end pt-1.5 -mr-1 -mb-0.5">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setExpanded((prev) => !prev);
            }}
            aria-expanded={expanded}
            aria-label={expanded ? 'Ciutkan teks pesan' : 'Lihat seluruh isi pesan'}
            style={{
              backgroundColor: 'color-mix(in srgb, var(--md-on-chat-user-bubble) 18%, transparent)',
              color: 'var(--md-on-chat-user-bubble)',
            }}
            className="w-8 h-7 rounded-full inline-flex items-center justify-center hover:brightness-110 m3-transition m3-pressable touch-manipulation"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                expanded ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      )}
    </div>
  );
};

export const NgobrolView: React.FC = () => {
  const {
    onboarding,
    activeLanguage,
    reducedMotion,
    setDrawerOpen,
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
  const [isMultiline, setIsMultiline] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [composerOverlayHeight, setComposerOverlayHeight] = useState(112);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [pillMode, setPillMode] = useState<'ngobrol' | 'studio'>('ngobrol');
  const studioNavTimerRef = useRef<number | null>(null);
  const [shuffleSeed] = useState<number>(() => Math.floor(Math.random() * 100000));

  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerOverlayRef = useRef<HTMLDivElement | null>(null);
  const composerBoxRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLSpanElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const t = COPY[activeLanguage];

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0] ?? null;

  const messageCount = activeConv?.messages.length ?? 0;
  const messageVirtualizer = useVirtualizer({
    count: messageCount,
    getScrollElement: () => scrollViewportRef.current,
    estimateSize: () => 136,
    overscan: 6,
  });

  const hasMessages = Boolean(activeConv && activeConv.messages.length > 0);
  const greetingName = onboarding.nickname || 'Nawak';
  const hasDraftInput = Boolean(inputText.trim() || attachments.length > 0);
  const isComposerExpanded = isMultiline || attachments.length > 0 || activeToolMode !== null;
  const showModePill = !hasMessages && inputText.length === 0 && attachments.length === 0 && activeToolMode === null;

  useEffect(() => {
    return () => {
      if (studioNavTimerRef.current !== null) {
        window.clearTimeout(studioNavTimerRef.current);
      }
    };
  }, []);

  const handleSelectPillMode = (mode: 'ngobrol' | 'studio') => {
    if (mode === 'ngobrol') {
      setPillMode('ngobrol');
      return;
    }
    if (pillMode === 'studio') return;
    void triggerHapticLight(reducedMotion);
    setPillMode('studio');
    if (studioNavTimerRef.current !== null) {
      window.clearTimeout(studioNavTimerRef.current);
    }
    studioNavTimerRef.current = window.setTimeout(
      () => {
        navigate('studio');
      },
      reducedMotion ? 0 : 180
    );
  };

  const handlePillPanEnd = (_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.x > 22 || info.velocity.x > 200) {
      handleSelectPillMode('studio');
    } else if (info.offset.x < -22 || info.velocity.x < -200) {
      handleSelectPillMode('ngobrol');
    }
  };

  useEffect(() => {
    if (draftComposerText) {
      setInputText(draftComposerText);
      setDraftComposerText('');
      window.setTimeout(() => textareaRef.current?.focus(), 60);
    }
  }, [draftComposerText, setDraftComposerText]);

  // Flicker-free Gemini auto-grow & single-line <-> multi-line morphing
  useLayoutEffect(() => {
    const el = textareaRef.current;
    const box = composerBoxRef.current;
    const mirror = mirrorRef.current;
    if (!el) return;

    const maxViewportBox =
      typeof window !== 'undefined'
        ? Math.min(176, Math.max(96, Math.floor((window.visualViewport?.height ?? window.innerHeight) * 0.28)))
        : 168;

    el.style.height = '0px';
    const measuredScroll = el.scrollHeight;
    const nextHeight = Math.min(Math.max(measuredScroll, 26), maxViewportBox);
    el.style.height = `${nextHeight}px`;

    if (inputText.length === 0) {
      if (isMultiline) setIsMultiline(false);
      return;
    }

    const hasNewline = inputText.includes('\n');
    const boxWidth = box?.clientWidth ?? el.clientWidth;
    // Available text width inside single-row pill: capsule width minus left padding (16) and right controls (~106)
    const compactAvailableWidth = Math.max(110, boxWidth - 134);
    const mirrorWidth = mirror?.offsetWidth ?? 0;

    if (!isMultiline) {
      if (hasNewline || measuredScroll > 36 || (mirrorWidth > 0 && mirrorWidth > compactAvailableWidth - 8)) {
        setIsMultiline(true);
      }
    } else if (!hasNewline && mirrorWidth > 0 && mirrorWidth < compactAvailableWidth - 28) {
      setIsMultiline(false);
    }
  }, [inputText, isMultiline, isComposerExpanded, attachments.length, activeToolMode]);

  useEffect(() => {
    const el = composerOverlayRef.current;
    if (!el) return;
    const measure = () => {
      const next = Math.ceil(el.getBoundingClientRect().height);
      if (next > 0) setComposerOverlayHeight(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isComposerExpanded, attachments.length, activeToolMode, keyboardInset]);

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
    if (messageCount > 0) {
      messageVirtualizer.scrollToIndex(messageCount - 1, { align: 'end' });
    }
    messagesEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
    setShowScrollToBottom(false);
  }, [
    messageCount,
    isGeneratingReply,
    activeThinkingStepIndex,
    reducedMotion,
    messageVirtualizer,
  ]);

  const handleScrollViewport = () => {
    const el = scrollViewportRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollToBottom(distanceFromBottom > 140);
  };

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
    void triggerHapticLight(reducedMotion);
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
    setIsMultiline(false);
    setAttachments([]);
    setAttachSheetOpen(false);
    setAttachSubPanel('none');
    setSimulateNextError(false);
  };

  const handleMicToggle = () => {
    void triggerHapticLight(reducedMotion);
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

  const handleCopy = async (id: string, text: string) => {
    const copied = await copyTextSafely(text);
    if (copied) {
      setCopiedId(id);
      showToast('Teks disalin ke clipboard.');
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } else {
      showToast('Tidak dapat menyalin otomatis di browser ini.');
    }
  };

  const handleShare = async (text: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'NawakAi', text });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    const copied = await copyTextSafely(text);
    showToast(
      copied
        ? 'Respons disalin untuk dibagikan.'
        : 'Berbagi tidak tersedia; silakan salin teks secara manual.'
    );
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

  const handleToggleAttachSheet = () => {
    void triggerHapticLight(reducedMotion);
    setAttachSheetOpen((prev) => {
      const next = !prev;
      if (!next) setAttachSubPanel('none');
      return next;
    });
  };

  const handleSheetDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 80 || info.velocity.y > 420) {
      setAttachSheetOpen(false);
      setAttachSubPanel('none');
    }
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

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="relative flex-1 min-h-0 flex flex-col h-full w-full overflow-hidden"
    >
      {/* Subtle top ambient tint */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 80% 45% at 50% 0%, var(--md-primary-container) 0%, transparent 72%)',
        }}
        className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-35"
      />

      {/* Clean Borderless Gemini-Style Top Header */}
      <header className="relative z-30 shrink-0 px-3 sm:px-5 pt-safe pt-2.5 pb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setDrawerOpen(true);
            }}
            aria-label="Buka menu navigasi"
            style={{ color: 'var(--md-on-surface)' }}
            className="lg:hidden w-11 h-11 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)] touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label="Kembali ke Beranda"
            style={{ color: 'var(--md-on-surface)' }}
            className="hidden lg:inline-flex w-10 h-10 rounded-full items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpenHeaderMenu((o) => !o)}
          style={{ color: 'var(--md-on-surface)' }}
          className="min-h-[38px] px-3 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 truncate max-w-[58%] hover:bg-[var(--md-selected)] m3-transition"
        >
          <span className="truncate">
            {hasMessages ? activeConv?.title || 'NawakNgobrol' : 'NawakAi'}
          </span>
        </button>

        <div className="relative flex items-center gap-0.5">
          {hasMessages && (
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                createNewChat();
              }}
              aria-label="Obrolan baru"
              style={{ color: 'var(--md-on-surface)' }}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)] touch-manipulation"
            >
              <SquarePen className="w-[18px] h-[18px]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            aria-label="Opsi percakapan"
            style={{ color: 'var(--md-on-surface)' }}
            className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)] touch-manipulation"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          <AnimatePresence>
            {openHeaderMenu && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="absolute right-0 top-11 w-64 rounded-2xl border shadow-xl p-2 space-y-1 z-40 origin-top-right nawak-card-surface"
              >
                <button
                  type="button"
                  onClick={() => {
                    navigate('home');
                    setOpenHeaderMenu(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] flex items-center gap-2 m3-transition"
                >
                  <Home style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                  Kembali ke Beranda
                </button>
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
                  onClick={async () => {
                    const opened = await openQuickChatBubble(
                      activeConv?.title || 'NawakNgobrol',
                      activeConv?.previewText || 'Obrolan cepat mengambang Android 17'
                    );
                    setOpenHeaderMenu(false);
                    showToast(
                      opened
                        ? 'Bubble obrolan cepat dibuka di Android 17.'
                        : 'Mode App Bubble tersedia saat aplikasi dipasang di Android 17.'
                    );
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] flex items-center gap-2 m3-transition"
                >
                  <MessageCircle style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                  Buka Bubble Cepat (Android 17)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await handoffSessionToDevice({
                      surface: 'ngobrol',
                      title: activeConv?.title || 'NawakNgobrol',
                      data: {
                        conversationId: activeConv?.id,
                        messagesCount: activeConv?.messages.length ?? 0,
                      },
                    });
                    setOpenHeaderMenu(false);
                    showToast(
                      res.ok
                        ? 'Sesi obrolan disiapkan untuk Handoff lintas perangkat.'
                        : 'Tautan Handoff disalin ke clipboard.'
                    );
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] flex items-center gap-2 m3-transition"
                >
                  <Share2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                  Lanjutkan di Perangkat Lain
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !settings.companionSplitEnabled;
                    updateSettings({ companionSplitEnabled: next });
                    setOpenHeaderMenu(false);
                    showToast(
                      next
                        ? 'Mode Companion Split diaktifkan (layar lebar).'
                        : 'Mode Companion Split dimatikan.'
                    );
                  }}
                  className="hidden lg:flex w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-[var(--md-selected)] items-center justify-between m3-transition"
                >
                  <span className="inline-flex items-center gap-2">
                    <Columns2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                    Companion Split
                  </span>
                  <span
                    style={{ color: 'var(--md-primary)' }}
                    className="text-[11px] font-mono font-semibold"
                  >
                    {settings.companionSplitEnabled ? 'ON' : 'OFF'}
                  </span>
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Scrollable Message Viewport */}
      <div
        ref={scrollViewportRef}
        onScroll={handleScrollViewport}
        onClick={() => {
          if (openHeaderMenu) setOpenHeaderMenu(false);
          if (openMoreMsgId) setOpenMoreMsgId(null);
        }}
        style={{ paddingBottom: `${Math.max(116, composerOverlayHeight + 16)}px` }}
        className="relative z-10 flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6"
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
          /* Gemini-Style Virtualized Chat Stream: 120fps User bubble + Background-Free Thinking + Unboxed Cardless Bot Prose */
          <div className="w-full max-w-2xl mx-auto pt-3 space-y-6 min-w-0">
            <div
              style={{ height: `${messageVirtualizer.getTotalSize()}px` }}
              className="relative w-full min-w-0"
            >
              {messageVirtualizer.getVirtualItems().map((vItem) => {
                const msg = activeConv!.messages[vItem.index];
                const msgIdx = vItem.index;
                if (!msg) return null;
                return (
                  <div
                    key={msg.id}
                    ref={messageVirtualizer.measureElement}
                    data-index={vItem.index}
                    style={{ transform: `translateY(${vItem.start}px)` }}
                    className="absolute top-0 left-0 w-full min-w-0 pb-6"
                  >
                    {msg.role === 'user' ? (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-end gap-2 w-full min-w-0"
                >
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

                  {/* Android 17 Full-Rounded Gemini User Bubble (Collapsible for Long Prompts) */}
                  <UserMessageBubble content={msg.content} reducedMotion={reducedMotion} />
                </motion.div>
              ) : (
                /* Assistant Message: Pure Background-Free Canvas Prose + Transparent Thinking Disclosure + Gemini Action Row */
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-3 bg-transparent w-full min-w-0"
                >
                  {msg.isError ? (
                    <div className="space-y-2.5 py-1 bg-transparent w-full min-w-0">
                      <div
                        style={{ color: 'var(--md-error)' }}
                        className="flex items-center gap-2 text-sm font-semibold"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Gagal memuat balasan preview</span>
                      </div>
                      <p
                        style={{ color: 'var(--md-on-surface)' }}
                        className="text-sm sm:text-[15px] leading-relaxed break-words [overflow-wrap:anywhere]"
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
                      {/* Collapsible Gemini Thinking Process Row (100% Transparent / No Card Background) */}
                      {msg.thinkingSteps && msg.thinkingSteps.length > 0 && (
                        <div className="space-y-2 bg-transparent">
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

                          <AnimatePresence initial={false}>
                            {expandedThinkingMap[msg.id] && (
                              <motion.div
                                initial={reducedMotion ? false : { opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                                className="pl-1.5 py-1 space-y-2.5 bg-transparent"
                              >
                                {msg.thinkingSteps.map((step, sIdx) => (
                                  <div key={step.id} className="flex gap-2.5">
                                    <div className="flex flex-col items-center pt-1.5">
                                      <span
                                        style={{ backgroundColor: 'var(--md-primary)' }}
                                        className="w-1.5 h-1.5 rounded-full shrink-0"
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
                                        className="text-xs font-semibold break-words [overflow-wrap:anywhere]"
                                      >
                                        {step.title}
                                      </div>
                                      <div
                                        style={{ color: 'var(--md-on-surface-variant)' }}
                                        className="text-[11px] leading-relaxed mt-0.5 break-words [overflow-wrap:anywhere]"
                                      >
                                        {step.detail}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}

                      {/* Pure Background-Free Unboxed Prose Directly on Canvas */}
                      <div
                        style={{ color: 'var(--md-on-background)' }}
                        className="w-full min-w-0 text-[15px] leading-[1.7] whitespace-pre-line break-words [overflow-wrap:anywhere] bg-transparent"
                      >
                        <FormattedInlineText text={msg.content} />
                      </div>

                      {msg.imagePreviewLabel && (
                        <div className="py-1.5 flex items-center gap-2.5 bg-transparent">
                          <ImageIcon
                            style={{ color: 'var(--md-primary)' }}
                            className="w-4 h-4 shrink-0"
                          />
                          <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                            {msg.imagePreviewLabel}
                          </div>
                        </div>
                      )}

                      {msg.codeBlock && (
                        <div
                          data-no-drawer-swipe="true"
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
                            borderColor: 'var(--md-outline-variant)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="w-full text-left px-3.5 py-3 rounded-2xl border hover:border-[var(--md-primary)] m3-transition m3-pressable flex items-center justify-between gap-3 bg-transparent"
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

                      {/* Gemini Action Row (👍 👎 Share Copy ⋯ on left + 🔊 TTS on right) */}
                      <div className="relative pt-0.5 flex items-center gap-0.5">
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
                          onClick={() => void handleShare(msg.content)}
                          aria-label="Bagikan balasan"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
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
                            setOpenMoreMsgId(openMoreMsgId === msg.id ? null : msg.id)
                          }
                          aria-label="Opsi lanjutan balasan"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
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
                          className="ml-auto w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>

                        <AnimatePresence>
                          {openMoreMsgId === msg.id && (
                            <motion.div
                              initial={reducedMotion ? false : { opacity: 0, scale: 0.95, y: 6 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.95, y: 6 }}
                              transition={{ duration: reducedMotion ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
                              style={{
                                backgroundColor: 'var(--md-surface-container-low)',
                                borderColor: 'var(--md-outline-variant)',
                                color: 'var(--md-on-surface)',
                              }}
                              className="absolute left-0 bottom-11 z-20 w-56 rounded-2xl border shadow-xl p-1.5 space-y-0.5 origin-bottom-left nawak-card-surface"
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
                            </motion.div>
                          )}
                        </AnimatePresence>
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
                </motion.div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Gemini Live Thinking Process Timeline (100% Background-Free on Canvas) */}
            {isGeneratingReply && (
              <div className="py-1 space-y-2.5 bg-transparent">
                <div className="flex items-center gap-2">
                  <span
                    style={{ color: 'var(--md-primary)' }}
                    className={`inline-flex items-center ${
                      reducedMotion ? '' : 'animate-pulse'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <span
                    style={{ color: 'var(--md-on-surface)' }}
                    className="text-xs sm:text-sm font-medium"
                  >
                    Sedang berpikir
                  </span>
                </div>

                {liveThinkingSteps.length > 0 && (
                  <div className="space-y-2.5 pl-1.5">
                    {liveThinkingSteps.map((step, sIdx) => {
                      const isDone = sIdx < activeThinkingStepIndex;
                      const isCurrent = sIdx === activeThinkingStepIndex;
                      if (sIdx > activeThinkingStepIndex) return null;
                      return (
                        <div key={step.id} className="flex gap-2.5">
                          <div className="flex flex-col items-center pt-1.5">
                            <span
                              style={{
                                backgroundColor: isCurrent
                                  ? 'var(--md-primary)'
                                  : 'var(--md-outline)',
                              }}
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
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
                              className={`text-xs break-words [overflow-wrap:anywhere] ${
                                isCurrent ? 'font-semibold' : 'font-medium opacity-75'
                              }`}
                            >
                              {step.title}
                            </div>
                            {isCurrent && (
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-[11px] leading-relaxed mt-0.5 break-words [overflow-wrap:anywhere]"
                              >
                                {step.detail}
                              </div>
                            )}
                            {isDone && <span className="sr-only">Selesai</span>}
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
      <AnimatePresence>
        {previewImageModal && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            onClick={() => setPreviewImageModal(null)}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3"
          >
            <div className="max-w-lg w-full flex items-center justify-between text-white">
              <span className="text-sm font-medium truncate">{previewImageModal.name}</span>
              <button
                type="button"
                onClick={() => setPreviewImageModal(null)}
                aria-label="Tutup pratinjau gambar"
                className="w-10 h-10 rounded-full bg-white/15 inline-flex items-center justify-center hover:bg-white/25 m3-transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <motion.img
              initial={reducedMotion ? false : { scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reducedMotion ? undefined : { scale: 0.94, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
              src={previewImageModal.url}
              alt={previewImageModal.name}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smooth, Spring-Driven, Responsive & Draggable Gemini '+' Sheet */}
      <AnimatePresence>
        {attachSheetOpen && (
          <>
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              onClick={() => {
                setAttachSheetOpen(false);
                setAttachSubPanel('none');
              }}
              style={{ backgroundColor: 'var(--md-scrim)' }}
              className="fixed inset-0 z-40 backdrop-blur-[2px]"
            />
            <motion.div
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, y: 48, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reducedMotion
                  ? undefined
                  : { opacity: 0, y: 48, scale: 0.98 }
              }
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 }
              }
              drag={reducedMotion ? false : 'y'}
              dragConstraints={{ top: 0 }}
              dragElastic={{ top: 0, bottom: 0.35 }}
              onDragEnd={handleSheetDragEnd}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="fixed inset-x-0 bottom-0 sm:bottom-5 sm:inset-x-4 z-50 w-full sm:max-w-[460px] mx-auto rounded-t-[28px] sm:rounded-[28px] border-t sm:border shadow-2xl px-4 pt-2.5 pb-safe pb-5 overflow-hidden touch-pan-x"
            >
              {/* Centered Drag Handle */}
              <div className="flex justify-center pb-3 cursor-grab active:cursor-grabbing">
                <div
                  style={{ backgroundColor: 'var(--md-outline)' }}
                  className="w-10 h-1 rounded-full opacity-45"
                />
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {attachSubPanel === 'library' ? (
                  <motion.div
                    key="library-panel"
                    initial={reducedMotion ? false : { opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, x: 20 }}
                    transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAttachSubPanel('none')}
                          className="w-9 h-9 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center m3-pressable"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <span className="font-display font-semibold text-sm">
                          Pilih dari Library &amp; Sampel
                        </span>
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-1.5">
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
                          className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left hover:bg-[var(--md-selected)] m3-transition m3-pressable"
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
                          className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left hover:bg-[var(--md-selected)] m3-transition m3-pressable"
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
                  </motion.div>
                ) : (
                  <motion.div
                    key="main-panel"
                    initial={reducedMotion ? false : { opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, x: -16 }}
                    transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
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
                        <motion.button
                          key={tile.label}
                          type="button"
                          whileTap={reducedMotion ? undefined : { scale: 0.93 }}
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            tile.onClick();
                          }}
                          style={{
                            backgroundColor: 'var(--md-surface-container)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="rounded-[20px] min-h-[72px] py-3 px-2 flex flex-col items-center justify-center gap-1.5 hover:bg-[var(--md-selected)] m3-transition touch-manipulation"
                        >
                          <span style={{ color: 'var(--md-on-surface)' }}>{tile.icon}</span>
                          <span className="text-xs font-medium">{tile.label}</span>
                        </motion.button>
                      ))}
                    </div>

                    {/* Tool Mode Rows */}
                    <div className="space-y-1">
                      {(['image', 'canvas', 'research', 'learning'] as ComposerToolMode[]).map(
                        (mode) => {
                          const meta = TOOL_MODE_META[mode];
                          const isSelected = activeToolMode === mode;
                          return (
                            <motion.button
                              key={mode}
                              type="button"
                              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                              onClick={() => {
                                void triggerHapticLight(reducedMotion);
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
                              className="w-full px-3 py-2.5 rounded-2xl flex items-center gap-3.5 text-left hover:bg-[var(--md-selected)] m3-transition touch-manipulation"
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
                              {isSelected && (
                                <Check style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                              )}
                            </motion.button>
                          );
                        }
                      )}

                      {/* Kecerdasan Personal + Labs Switch */}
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
                              style={{ color: 'var(--md-primary)' }}
                              className="text-[11px] font-semibold shrink-0"
                            >
                              · Labs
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
                          className="w-11 h-6 rounded-full p-0.5 m3-transition shrink-0 touch-manipulation"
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
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating Scroll-to-Bottom Button (Gemini Style) */}
      <AnimatePresence>
        {hasMessages && showScrollToBottom && !attachSheetOpen && (
          <motion.button
            key="scroll-to-bottom-btn"
            type="button"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.85, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, scale: 0.85, y: 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            whileTap={reducedMotion ? undefined : { scale: 0.9 }}
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              messagesEndRef.current?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
              });
            }}
            aria-label="Gulir ke pesan terbaru"
            style={{
              bottom: `${Math.max(96, composerOverlayHeight + 10)}px`,
              backgroundColor: 'var(--md-surface-container-high)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="absolute left-1/2 -translate-x-1/2 z-30 w-10 h-10 rounded-full border shadow-md inline-flex items-center justify-center nawak-card-surface touch-manipulation"
          >
            <ArrowDown className="w-[18px] h-[18px]" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Bottom Floating Gemini-Exact Dynamic Chatbox (Detached '+' Circle Preserved) */}
      <div
        ref={composerOverlayRef}
        style={{
          paddingBottom:
            keyboardInset > 0
              ? `${keyboardInset + 10}px`
              : 'calc(env(safe-area-inset-bottom, 0px) + var(--native-ime-bottom, 0px) + 0.85rem)',
          background:
            'linear-gradient(to top, color-mix(in srgb, var(--md-background) 32%, transparent) 0%, transparent 100%)',
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3.5 sm:px-6 pt-3"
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

          {/* Off-screen single-line width mirror matching textarea typography */}
          <span
            ref={mirrorRef}
            aria-hidden="true"
            className="invisible fixed -z-10 whitespace-pre pointer-events-none text-[15.5px] font-sans"
          >
            {inputText}
          </span>

          {/* Floating Gemini-Style Mode Switcher Pill: Ngobrol | Studio (Auto-hide saat mengetik / masuk chat) */}
          <AnimatePresence initial={false}>
            {showModePill && (
              <motion.div
                key="ngobrol-studio-mode-pill"
                initial={reducedMotion ? false : { opacity: 0, y: 6, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 12 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 6, height: 0, marginBottom: 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                }
                className="flex justify-center overflow-hidden"
              >
            <motion.div
              role="tablist"
              aria-label="Pilih mode Ngobrol atau Studio"
              data-no-drawer-swipe="true"
              onPanEnd={handlePillPanEnd}
              className="nawak-gemini-pill-track inline-flex items-center p-1 rounded-full border border-transparent select-none touch-pan-y cursor-grab active:cursor-grabbing"
            >
              {(
                [
                  { id: 'ngobrol', label: 'Ngobrol' },
                  { id: 'studio', label: 'Studio' },
                ] as const
              ).map((tab) => {
                const isActive = pillMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectPillMode(tab.id)}
                    style={{
                      color: 'var(--md-on-surface)',
                    }}
                    className={`relative px-4 py-1.5 rounded-full text-[13.5px] font-medium tracking-[0.01em] transition-opacity duration-150 touch-manipulation ${
                      isActive ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="gemini-mode-pill-indicator"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 480, damping: 34 }
                        }
                        className="nawak-gemini-pill-active absolute inset-0 rounded-full border"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Detached '+' Circle + Unified Gemini Composer Capsule */}
          <div className="flex items-end gap-2.5">
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.88 }}
              onClick={handleToggleAttachSheet}
              aria-label={attachSheetOpen ? 'Tutup menu lampiran' : 'Buka menu lampiran'}
              aria-expanded={attachSheetOpen}
              style={
                attachSheetOpen
                  ? {
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                      borderColor: 'var(--md-primary)',
                    }
                  : {
                      color: 'var(--md-on-surface)',
                    }
              }
              className={`w-[56px] h-[56px] rounded-full border inline-flex items-center justify-center shrink-0 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.2)] transition-colors duration-200 touch-manipulation ${
                attachSheetOpen ? '' : 'nawak-gemini-glass'
              }`}
            >
              <motion.span
                animate={{ rotate: attachSheetOpen ? 45 : 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 25 }
                }
                className="inline-flex items-center justify-center"
              >
                <Plus className="w-[22px] h-[22px] stroke-[1.9]" />
              </motion.span>
            </motion.button>

            <motion.div
              ref={composerBoxRef}
              layout={reducedMotion ? false : 'size'}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 34 }
              }
              onFocus={() => setIsComposerFocused(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setIsComposerFocused(false);
                }
              }}
              style={{
                color: 'var(--md-on-surface)',
                boxShadow: isComposerFocused
                  ? '0 8px 28px -6px rgba(0, 0, 0, 0.28)'
                  : '0 4px 20px -4px rgba(0, 0, 0, 0.18)',
              }}
              className={`flex-1 min-w-0 border nawak-gemini-glass transition-[border-radius,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.2,0,0,1)] ${
                isComposerExpanded
                  ? 'rounded-[28px] pt-3.5 pb-2.5 px-4 flex flex-col gap-2.5'
                  : 'rounded-[30px] min-h-[56px] pl-5 pr-2 py-1.5 flex flex-col justify-center'
              }`}
            >
              {/* Inline Attachment Thumbnail Strip Inside Composer */}
              <AnimatePresence initial={false}>
                {attachments.length > 0 && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: 6 }}
                    transition={{ duration: reducedMotion ? 0 : 0.16 }}
                    data-no-drawer-swipe="true"
                    className="flex items-center gap-2 overflow-x-auto pb-0.5 pt-0.5"
                  >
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
                            className="w-[56px] h-[56px] rounded-[14px] overflow-hidden border block"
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
                          className="relative shrink-0 h-[56px] min-w-[136px] max-w-[185px] rounded-[14px] border px-2.5 flex items-center gap-2"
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
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Unified Single-Row <-> Two-Row Textarea & Actions (Zero Unmount / Zero Focus Jump) */}
              <div
                className={
                  isComposerExpanded
                    ? 'flex flex-col gap-2.5 w-full min-w-0'
                    : 'flex items-center gap-1.5 w-full min-w-0'
                }
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  enterKeyHint={settings.enterToSend ? 'send' : 'enter'}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (settings.enterToSend && e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Tanya Nawak..."
                  style={{ minHeight: '26px' }}
                  className={`w-full bg-transparent text-[15.5px] leading-[24px] resize-none max-h-[176px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none placeholder:opacity-65 py-0.5 ${
                    isComposerExpanded ? 'flex-none block' : 'flex-1 min-w-0'
                  }`}
                />

                {/* Bottom / Trailing Actions */}
                <div
                  className={`flex items-center gap-1.5 shrink-0 ${
                    isComposerExpanded ? 'w-full justify-between' : ''
                  }`}
                >
                  {isComposerExpanded && activeToolMode ? (
                    <span
                      style={{
                        backgroundColor: 'var(--md-primary-container)',
                        color: 'var(--md-on-primary-container)',
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium max-w-[65%]"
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
                  ) : isComposerExpanded ? (
                    <span />
                  ) : null}

                  <div className="flex items-center gap-1.5 shrink-0">
                    <motion.button
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                      onClick={handleMicToggle}
                      aria-label={isDictating ? 'Hentikan dikte suara' : 'Dikte suara'}
                      style={
                        isDictating
                          ? {
                              backgroundColor: 'var(--md-error-container)',
                              color: 'var(--md-on-error-container)',
                            }
                          : { color: 'var(--md-on-surface)' }
                      }
                      className={`w-10 h-10 rounded-full hover:bg-[var(--md-selected)] inline-flex items-center justify-center shrink-0 transition-all touch-manipulation ${
                        isDictating ? '' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      {isDictating ? (
                        <MicOff className="w-[20px] h-[20px]" />
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-[21px] h-[21px]"
                          aria-hidden="true"
                        >
                          <rect x="9" y="3" width="6" height="10" rx="3" />
                          <path d="M5 10a7 7 0 0 0 14 0" />
                          <line x1="12" y1="17" x2="12" y2="21" />
                        </svg>
                      )}
                    </motion.button>

                    <AnimatePresence mode="popLayout" initial={false}>
                      {isGeneratingReply ? (
                        <motion.button
                          key="stop-btn"
                          type="button"
                          initial={reducedMotion ? false : { scale: 0.78, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={reducedMotion ? undefined : { scale: 0.78, opacity: 0 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 500, damping: 30 }
                          }
                          onClick={cancelReplyGeneration}
                          aria-label="Hentikan respons"
                          style={{
                            backgroundColor: 'var(--md-surface-container-highest)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 transition-opacity hover:opacity-90 touch-manipulation"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                        </motion.button>
                      ) : hasDraftInput ? (
                        <motion.button
                          key="send-btn"
                          type="button"
                          initial={reducedMotion ? false : { scale: 0.78, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={reducedMotion ? undefined : { scale: 0.78, opacity: 0 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 500, damping: 30 }
                          }
                          onClick={() => handleSend()}
                          aria-label="Kirim pesan"
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 shadow-sm hover:opacity-95 touch-manipulation"
                        >
                          <ArrowUp className="w-[20px] h-[20px] stroke-[2.4]" />
                        </motion.button>
                      ) : (
                        <motion.button
                          key="voice-btn"
                          type="button"
                          initial={reducedMotion ? false : { scale: 0.78, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={reducedMotion ? undefined : { scale: 0.78, opacity: 0 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 500, damping: 30 }
                          }
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            navigate('voice');
                          }}
                          aria-label="Buka NawakVoice"
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 shadow-sm hover:opacity-95 touch-manipulation"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="w-[21px] h-[21px]"
                            aria-hidden="true"
                          >
                            <rect x="4.5" y="9" width="2.2" height="6" rx="1.1" />
                            <rect x="9.1" y="4.5" width="2.2" height="15" rx="1.1" />
                            <rect x="13.7" y="7.5" width="2.2" height="9" rx="1.1" />
                            <rect x="18.3" y="10.5" width="2.2" height="3" rx="1.1" />
                          </svg>
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};
