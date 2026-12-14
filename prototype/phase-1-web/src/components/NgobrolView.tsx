import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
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
  Languages,
  Layers,
  Lightbulb,
  ListTodo,
  Menu,
  MessageCircle,
  Mic,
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
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SAMPLE_ATTACHMENTS } from '../data/demoData';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { routeIntent } from '../services/intentRouter';
import { DynamicSuggestionPills } from './DynamicSuggestionPills';
import { useApp } from '../state/AppContext';
import type { AttachmentItem, ComposerToolMode } from '../types/nawakai';
import { COPY, SPEECH_LOCALES } from '../utils/i18n';
import {
  copyTextSafely,
  ensureCameraPermission,
  handoffSessionToDevice,
  isNativeApp,
  openQuickChatBubble,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { AttachmentPill } from './AttachmentPill';
import { CameraCaptureModal } from './CameraCaptureModal';
import { DictationWaveformBar } from './DictationWaveformBar';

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

interface AssistantRichContentProps {
  text: string;
  onToggleChecklist?: (lineIndex: number) => void;
}

function getChecklistStats(text: string): { total: number; done: number } {
  const lines = text.split('\n');
  let total = 0;
  let done = 0;
  for (const line of lines) {
    const match = line.match(/^\s*-\s*\[([ xX])\]\s+(.+)$/);
    if (match) {
      total += 1;
      if (match[1].toLowerCase() === 'x') done += 1;
    }
  }
  return { total, done };
}

const AssistantRichContent: React.FC<AssistantRichContentProps> = ({
  text,
  onToggleChecklist,
}) => {
  const lines = text.split('\n');
  const hasChecklist = lines.some((l) => /^\s*-\s*\[([ xX])\]\s+.+$/.test(l));

  if (!hasChecklist) {
    return (
      <div
        style={{ color: 'var(--md-on-background)' }}
        className="w-full min-w-0 text-[15px] leading-[1.7] whitespace-pre-line break-words [overflow-wrap:anywhere] bg-transparent"
      >
        <FormattedInlineText text={text} />
      </div>
    );
  }

  return (
    <div
      style={{ color: 'var(--md-on-background)' }}
      className="w-full min-w-0 text-[15px] leading-[1.65] space-y-1.5 bg-transparent"
    >
      {lines.map((line, idx) => {
        const match = line.match(/^\s*-\s*\[([ xX])\]\s+(.+)$/);
        if (match) {
          const checked = match[1].toLowerCase() === 'x';
          const labelText = match[2];
          return (
            <button
              key={`chk-${idx}`}
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => onToggleChecklist?.(idx)}
              style={{
                backgroundColor: checked
                  ? 'var(--md-surface-container)'
                  : 'var(--md-surface-container-low)',
                borderColor: checked ? 'var(--md-primary)' : 'var(--md-outline-variant)',
              }}
              className="w-full text-left px-3 py-2.5 rounded-2xl border flex items-start gap-2.5 nawak-row-interactive m3-transition touch-manipulation"
            >
              <span
                style={
                  checked
                    ? {
                        backgroundColor: 'var(--md-primary)',
                        borderColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }
                    : {
                        borderColor: 'var(--md-outline)',
                        backgroundColor: 'transparent',
                      }
                }
                className="mt-0.5 w-[18px] h-[18px] rounded-[6px] border-2 inline-flex items-center justify-center shrink-0 m3-transition"
              >
                {checked && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span
                className={`min-w-0 flex-1 break-words [overflow-wrap:anywhere] ${
                  checked ? 'line-through opacity-60' : ''
                }`}
              >
                <FormattedInlineText text={labelText} />
              </span>
            </button>
          );
        }

        if (!line.trim()) {
          return <div key={`sp-${idx}`} className="h-1.5" />;
        }

        return (
          <div key={`ln-${idx}`} className="break-words [overflow-wrap:anywhere]">
            <FormattedInlineText text={line} />
          </div>
        );
      })}
    </div>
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
    toggleChecklistItemInMessage,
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
    settings,
    updateSettings,
    route,
    navigate,
    showToast,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [attachSubPanel, setAttachSubPanel] = useState<'none' | 'library'>('none');
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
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
  const [composerOverlayHeight, setComposerOverlayHeight] = useState(112);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [pendingMode, setPendingMode] = useState<'ngobrol' | 'studio' | null>(null);
  const pillMode: 'ngobrol' | 'studio' = pendingMode ?? (route === 'studio' ? 'studio' : 'ngobrol');
  const studioNavTimerRef = useRef<number | null>(null);

  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerOverlayRef = useRef<HTMLDivElement | null>(null);
  const composerBoxRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastFocusAtRef = useRef<number>(0);
  const mirrorRef = useRef<HTMLSpanElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const t = COPY[activeLanguage];

  const toolModeMeta = useMemo<
    Record<ComposerToolMode, { label: string; subtitle: string; icon: React.ReactNode }>
  >(
    () => ({
      image: {
        label: t.toolImageLabel,
        subtitle: t.toolImageSub,
        icon: <ImageIcon className="w-[18px] h-[18px]" />,
      },
      canvas: {
        label: t.toolCanvasLabel,
        subtitle: t.toolCanvasSub,
        icon: <Layers className="w-[18px] h-[18px]" />,
      },
      research: {
        label: t.toolResearchLabel,
        subtitle: t.toolResearchSub,
        icon: <Compass className="w-[18px] h-[18px]" />,
      },
      learning: {
        label: t.toolLearningLabel,
        subtitle: t.toolLearningSub,
        icon: <BookOpen className="w-[18px] h-[18px]" />,
      },
    }),
    [t]
  );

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
  const isDocked = isComposerFocused || keyboardInset > 0;
  const isComposerExpanded = isMultiline || attachments.length > 0 || activeToolMode !== null;
  const showModePill = !hasMessages && !isDocked && inputText.length === 0 && attachments.length === 0 && activeToolMode === null;

  useEffect(() => {
    setPendingMode(null);
  }, [route]);

  useEffect(() => {
    return () => {
      if (studioNavTimerRef.current !== null) {
        window.clearTimeout(studioNavTimerRef.current);
      }
    };
  }, []);

  const handleSelectPillMode = (mode: 'ngobrol' | 'studio') => {
    if (mode === 'ngobrol') {
      setPendingMode(null);
      return;
    }
    if (route === 'studio' || pendingMode === 'studio') return;
    void triggerHapticLight(reducedMotion);
    setPendingMode('studio');
    if (studioNavTimerRef.current !== null) {
      window.clearTimeout(studioNavTimerRef.current);
      studioNavTimerRef.current = null;
    }
    navigate('studio');
  };

  const handlePillPanEnd = (_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const absX = Math.abs(info.offset.x);
    const absY = Math.abs(info.offset.y);
    if (absX < 28 || absX < absY) return;
    if (info.offset.x > 28) {
      handleSelectPillMode('studio');
    } else if (info.offset.x < -28) {
      handleSelectPillMode('ngobrol');
    }
  };

  useEffect(() => {
    if (draftComposerText) {
      setInputText(draftComposerText);
      setDraftComposerText('');
      window.setTimeout(() => {
        lastFocusAtRef.current = Date.now();
        textareaRef.current?.focus({ preventScroll: true });
      }, 60);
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
      activeToolMode,
      activeSuggestionId ?? undefined
    );
    setInputText('');
    setActiveSuggestionId(null);
    setIsMultiline(false);
    setAttachments([]);
    setAttachSheetOpen(false);
    setAttachSubPanel('none');
    setSimulateNextError(false);
  };

  const {
    isDictating,
    liveTranscript,
    statusHint: dictationHint,
    barLevels: dictationBars,
    startDictation,
    stopToEdit: stopDictationToEdit,
    stopAndSend: stopDictationAndSend,
    cancelDictation,
  } = useSpeechDictation({
    language: activeLanguage,
    reducedMotion,
    onStopCommit: (spoken) => {
      setInputText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
      window.setTimeout(() => {
        lastFocusAtRef.current = Date.now();
        textareaRef.current?.focus({ preventScroll: true });
      }, 40);
    },
    onSendCommit: (spoken) => {
      const combined = inputText.trim() ? `${inputText.trim()} ${spoken}` : spoken;
      handleSend(combined);
    },
    onInfoToast: showToast,
  });

  const isNgobrolPackageActive =
    isComposerFocused ||
    inputText.length > 0 ||
    attachments.length > 0 ||
    activeToolMode !== null ||
    attachSheetOpen ||
    isDictating;

  const handleMicToggle = () => {
    void triggerHapticLight(reducedMotion);
    if (isDictating) {
      stopDictationToEdit();
      return;
    }
    void startDictation();
  };

  const processPickedFiles = (files: File[], forcedType?: AttachmentItem['type']) => {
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
        previewSummary: `${file.type || ext || 'dokumen'}`,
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
    window.setTimeout(() => {
      lastFocusAtRef.current = Date.now();
      textareaRef.current?.focus({ preventScroll: true });
    }, 80);
  };

  const handleLocalFilePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    forcedType?: AttachmentItem['type']
  ) => {
    const files = Array.from(e.target.files ?? []);
    processPickedFiles(files, forcedType);
    e.target.value = '';
  };

  const handleOpenCamera = async () => {
    setAttachSheetOpen(false);
    setAttachSubPanel('none');
    if (isNativeApp()) {
      const granted = await ensureCameraPermission();
      if (!granted) {
        showToast(t.cameraPermissionDenied);
        return;
      }
    }
    setCameraModalOpen(true);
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
        utter.lang = SPEECH_LOCALES[activeLanguage] || 'id-ID';
        utter.rate = settings.speechRate;
        utter.onend = () => setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
        utter.onerror = () => setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fallback timeout below
      }
    }
    showToast('Pemutar suara browser tidak tersedia pada perangkat ini.');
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

  const recentConversationsForBento = useMemo(() => {
    const activeNonArchived = conversations.filter((c) => !c.archived && c.messages.length > 0);
    const pool =
      activeNonArchived.length > 0
        ? activeNonArchived
        : conversations.filter((c) => !c.archived && c.id !== activeConv?.id);
    return pool.slice(0, 3);
  }, [conversations, activeConv?.id]);

  const bentoChatTones = [
    { bg: 'var(--md-primary-container)', fg: 'var(--md-on-primary-container)' },
    { bg: 'var(--md-secondary-container)', fg: 'var(--md-on-secondary-container)' },
    { bg: 'var(--md-tertiary-container)', fg: 'var(--md-on-tertiary-container)' },
  ];

  const lightTaskChips = useMemo(
    () => [
      {
        id: 'summarize',
        label: t.chipSummarize,
        icon: <FileText className="w-3.5 h-3.5" />,
        starter:
          activeLanguage === 'en'
            ? 'Summarize the following notes into 3 key takeaways:\n'
            : 'Ringkas catatan berikut menjadi 3 poin inti dan tindak lanjut:\n',
      },
      {
        id: 'todo_list',
        label: t.chipTodo,
        icon: <ListTodo className="w-3.5 h-3.5" />,
        starter:
          activeLanguage === 'en'
            ? 'Create a prioritized to-do checklist for: '
            : 'Buatkan daftar to-do prioritas untuk: ',
      },
      {
        id: 'draft_copy',
        label: t.chipDraft,
        icon: <PenLine className="w-3.5 h-3.5" />,
        starter:
          activeLanguage === 'en'
            ? 'Draft a polite, concise message about: '
            : 'Buatkan draf pesan yang sopan dan singkat tentang: ',
      },
      {
        id: 'translate_polish',
        label: t.chipTranslate,
        icon: <Languages className="w-3.5 h-3.5" />,
        starter:
          activeLanguage === 'en'
            ? 'Translate and polish the grammar of this text:\n'
            : 'Terjemahkan dan rapikan tata bahasa teks ini:\n',
      },
      {
        id: 'brainstorm',
        label: t.chipBrainstorm,
        icon: <Lightbulb className="w-3.5 h-3.5" />,
        starter:
          activeLanguage === 'en'
            ? 'Give me 5 practical, quick ideas for: '
            : 'Beri 5 ide cepat dan praktis untuk: ',
      },
    ],
    [t, activeLanguage]
  );

  const showLightTaskChips =
    !hasMessages &&
    !isComposerFocused &&
    inputText.length === 0 &&
    attachments.length === 0 &&
    activeToolMode === null;

  const handleSelectLightTaskChip = (starter: string) => {
    void triggerHapticLight(reducedMotion);
    setInputText(starter);
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      lastFocusAtRef.current = Date.now();
      el.focus({ preventScroll: true });
      const end = starter.length;
      el.setSelectionRange(end, end);
    }, 30);
  };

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

      {/* Clean Borderless Centered Header: ≡ | Ngobrol | ⋯ */}
      <header className="relative z-40 shrink-0 px-3 sm:px-5 pt-safe pt-2.5 pb-1.5 grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setDrawerOpen(true);
            }}
            aria-label={t.openNavMenu}
            style={{ color: 'var(--md-on-surface)' }}
            className="lg:hidden w-11 h-11 rounded-full inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpenHeaderMenu((o) => !o)}
          style={{ color: 'var(--md-on-surface)' }}
          className="justify-self-center min-h-[38px] max-w-full px-3.5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 truncate nawak-row-interactive m3-transition"
        >
          <span className="truncate">{t.navNgobrol}</span>
        </button>

        <div className="relative justify-self-end flex items-center">
          <button
            type="button"
            onClick={() => setOpenHeaderMenu((o) => !o)}
            aria-label={t.moreOptions}
            style={{ color: 'var(--md-on-surface)' }}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive touch-manipulation"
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
                className="absolute right-0 top-12 w-64 rounded-2xl border shadow-xl p-2 space-y-1 z-40 origin-top-right nawak-card-surface"
              >
                <button
                  type="button"
                  onClick={() => {
                    navigate('home');
                    setOpenHeaderMenu(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                >
                  <Home style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.backToHome}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    createNewChat();
                    setOpenHeaderMenu(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                >
                  <Plus style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.newChat}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const opened = await openQuickChatBubble(
                      activeConv?.title || t.navNgobrol,
                      activeConv?.previewText || t.openBubble
                    );
                    setOpenHeaderMenu(false);
                    showToast(
                      opened
                        ? 'Bubble obrolan cepat dibuka di Android 17.'
                        : 'Mode App Bubble tersedia saat aplikasi dipasang di Android 17.'
                    );
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                >
                  <MessageCircle style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.openBubble}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await handoffSessionToDevice({
                      surface: 'ngobrol',
                      title: activeConv?.title || t.navNgobrol,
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
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                >
                  <Share2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.handoffDevice}</span>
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
                  className="hidden lg:flex w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive items-center justify-between m3-transition"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Columns2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.companionSplit}</span>
                  </span>
                  <span
                    style={{ color: 'var(--md-primary)' }}
                    className="text-[11px] font-mono font-semibold shrink-0"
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
                        ? 'Uji coba error diaktifkan untuk pesan berikutnya.'
                        : 'Uji coba error dimatikan.'
                    );
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center justify-between m3-transition"
                >
                  <span className="truncate">{t.testErrorRetry}</span>
                  <span
                    style={{ color: 'var(--md-primary)' }}
                    className="text-[11px] font-mono font-semibold shrink-0"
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
                    {t.switchChat}
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-0.5">
                    {conversations
                      .filter((c) => !c.archived)
                      .map((c) => {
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
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center gap-2 truncate m3-transition ${
                              isActive ? 'font-semibold' : 'nawak-row-interactive'
                            }`}
                          >
                            {c.originSurface === 'Voice' && (
                              <Mic className="w-3.5 h-3.5 shrink-0 opacity-80" />
                            )}
                            <span className="truncate">{c.title}</span>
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
        style={{ paddingBottom: `${Math.max(132, composerOverlayHeight + 18)}px` }}
        className="relative z-10 flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-clip px-4 sm:px-6 nawak-scroll-160hz nawak-scroll-region"
      >
        {!hasMessages ? (
          /* Clean Empty Home: Centered Greeting + 2x2 Bento Grid of Recent Chats + '+ Obrolan Baru' */
          <div className="nawak-chat-column pt-4 sm:pt-8 pb-6 space-y-6">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="text-center space-y-1.5 px-2 select-none"
            >
              <h1 className="font-display text-[clamp(1.5rem,5.4vw,2rem)] font-bold tracking-tight leading-[1.2]">
                {t.greetingMorning}, {greetingName}
              </h1>
              <p
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-sm leading-relaxed nawak-hide-in-pip"
              >
                {t.greetingAsk}
              </p>
            </motion.div>

            {/* 2x2 Bento Grid: Recent Chats + '+ Obrolan Baru' */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 nawak-bento-grid">
              {recentConversationsForBento.map((conv, idx) => {
                const tone = bentoChatTones[idx % bentoChatTones.length];
                return (
                  <motion.button
                    key={conv.id}
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setActiveConversationId(conv.id);
                    }}
                    style={{
                      backgroundColor: tone.bg,
                      color: tone.fg,
                    }}
                    className="text-left p-3.5 sm:p-4 rounded-[26px] min-h-[128px] sm:min-h-[138px] flex flex-col justify-between shadow-sm hover:opacity-95 m3-transition touch-manipulation"
                  >
                    <div
                      style={{
                        backgroundColor: 'rgba(12, 16, 24, 0.86)',
                        color: '#FFFFFF',
                      }}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center shadow-xs"
                    >
                      {conv.originSurface === 'Voice' ? (
                        <Mic className="w-5 h-5" />
                      ) : (
                        <MessageCircle className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex items-end justify-between gap-2 pt-3">
                      <div className="min-w-0">
                        <div className="font-display font-bold text-[clamp(0.95rem,3.6vw,1.0625rem)] leading-tight truncate">
                          {conv.title}
                        </div>
                        <div className="text-[11.5px] opacity-80 mt-0.5 truncate">
                          {conv.messages.length} {t.messageCountUnit} · {conv.updatedAt}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 opacity-70 shrink-0 mb-0.5" />
                    </div>
                  </motion.button>
                );
              })}

              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  createNewChat();
                  window.setTimeout(() => {
                    lastFocusAtRef.current = Date.now();
                    textareaRef.current?.focus({ preventScroll: true });
                  }, 50);
                }}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="p-4 rounded-[26px] min-h-[128px] sm:min-h-[138px] border flex flex-col items-center justify-center gap-2.5 nawak-card-surface hover:border-[var(--md-primary)] m3-transition touch-manipulation"
              >
                <span
                  style={{
                    backgroundColor: 'var(--md-surface-container-highest)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-11 h-11 rounded-full inline-flex items-center justify-center"
                >
                  <Plus className="w-5 h-5" />
                </span>
                <span className="text-xs font-semibold opacity-85 text-center">
                  {t.newChat}
                </span>
              </motion.button>
            </div>

            {/* Compact Quick Light-Task Chips Row (Empty Home Only, Auto-Hides Once Chatting/Typing) */}
            <AnimatePresence initial={false}>
              {showLightTaskChips && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 4 }}
                  transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                  data-no-drawer-swipe="true"
                  className="pt-1 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 no-scrollbar nawak-hide-in-pip"
                >
                  {lightTaskChips.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => handleSelectLightTaskChip(chip.starter)}
                      style={{
                        color: 'var(--md-on-surface)',
                      }}
                      className="min-h-[34px] px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 nawak-quick-chip nawak-row-interactive touch-manipulation"
                    >
                      <span style={{ color: 'var(--md-primary)' }}>{chip.icon}</span>
                      <span>{chip.label}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          /* Gemini-Style Virtualized Chat Stream: 120fps User bubble + Background-Free Thinking + Unboxed Cardless Bot Prose */
          <div className="nawak-chat-column pt-3 space-y-6 min-w-0">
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
                      {toolModeMeta[msg.toolMode].label}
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
                        <span>Gagal memuat balasan</span>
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

                      {/* Pure Background-Free Unboxed Prose + Interactive Checklists Directly on Canvas */}
                      {settings.showRouteInfo && msg.routeLabel && (
                        <div
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="flex items-center gap-1.5 text-[11px] font-medium opacity-85"
                        >
                          <span
                            style={{
                              backgroundColor:
                                msg.routeSource === 'omniroute'
                                  ? 'var(--md-success)'
                                  : msg.routeSource === 'gemini-direct'
                                    ? 'var(--md-primary)'
                                    : 'var(--md-outline)',
                            }}
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                          />
                          <span className="truncate">{msg.routeLabel}</span>
                        </div>
                      )}

                      <AssistantRichContent
                        text={msg.content}
                        onToggleChecklist={(lineIndex) =>
                          toggleChecklistItemInMessage(activeConv!.id, msg.id, lineIndex)
                        }
                      />

                      {msg.generatedImageUrl && (
                        <div
                          style={{
                            borderColor: 'var(--md-outline-variant)',
                            backgroundColor: 'var(--md-surface-container-low)',
                          }}
                          className="rounded-2xl overflow-hidden border max-w-md"
                        >
                          <img
                            src={msg.generatedImageUrl}
                            alt={msg.imagePreviewLabel || 'Gambar buatan NawakAi'}
                            className="w-full h-auto object-cover"
                            loading="lazy"
                          />
                          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                            <span
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="truncate"
                            >
                              {msg.imagePreviewLabel || 'Gambar siap diunduh'}
                            </span>
                            {msg.generatedImageDownloadUrl && (
                              <a
                                href={msg.generatedImageDownloadUrl}
                                download
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: 'var(--md-primary)' }}
                                className="font-semibold hover:underline shrink-0"
                              >
                                Unduh
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      {!msg.generatedImageUrl && msg.imagePreviewLabel && (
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
                        <div
                          style={{
                            borderColor: 'var(--md-outline-variant)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="w-full px-3.5 py-3 rounded-2xl border hover:border-[var(--md-primary)] m3-transition flex items-center justify-between gap-3 bg-transparent"
                        >
                          <button
                            type="button"
                            onClick={() => setPreviewArtifact(msg.artifact!)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left"
                          >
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
                          </button>
                          {msg.artifact.downloadUrl ? (
                            <a
                              href={msg.artifact.downloadUrl}
                              download={msg.artifact.title}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                backgroundColor: 'var(--md-primary)',
                                color: 'var(--md-on-primary)',
                              }}
                              className="min-h-[34px] px-3 rounded-xl text-xs font-semibold inline-flex items-center shrink-0 m3-pressable"
                            >
                              Unduh
                            </a>
                          ) : (
                            <ArrowRight
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="w-4 h-4 shrink-0"
                            />
                          )}
                        </div>
                      )}

                      {msg.citations && msg.citations.length > 0 && (
                        <div
                          style={{
                            borderColor: 'var(--md-outline-variant)',
                            backgroundColor: 'var(--md-surface-container-low)',
                          }}
                          className="rounded-2xl border p-3.5 space-y-2"
                        >
                          <div
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="text-[11px] font-semibold uppercase tracking-wide"
                          >
                            Sumber Web Terverifikasi ({msg.citations.length})
                          </div>
                          <div className="space-y-1.5">
                            {msg.citations.map((cit, cIdx) => (
                              <a
                                key={`${cit.url}-${cIdx}`}
                                href={cit.url}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  borderColor: 'var(--md-outline-variant)',
                                  color: 'var(--md-on-surface)',
                                }}
                                className="block px-3 py-2 rounded-xl border hover:border-[var(--md-primary)] m3-transition text-xs"
                              >
                                <div className="font-semibold truncate">{cit.title}</div>
                                <div
                                  style={{ color: 'var(--md-primary)' }}
                                  className="text-[11px] truncate"
                                >
                                  {cit.domain}
                                </div>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.workflow === 'light_task' && (() => {
                        const stats = getChecklistStats(msg.content);
                        return (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(`${msg.id}-light`, msg.content)}
                              style={{
                                backgroundColor: 'var(--md-surface-container-low)',
                                borderColor: 'var(--md-outline-variant)',
                                color:
                                  copiedId === `${msg.id}-light`
                                    ? 'var(--md-success)'
                                    : 'var(--md-on-surface)',
                              }}
                              className="min-h-[32px] px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition m3-pressable"
                            >
                              {copiedId === `${msg.id}-light` ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {copiedId === `${msg.id}-light` ? 'Tersalin' : 'Salin hasil'}
                              </span>
                            </button>
                            {stats.total > 0 && (
                              <span
                                style={{
                                  backgroundColor: 'var(--md-primary-container)',
                                  color: 'var(--md-on-primary-container)',
                                }}
                                className="min-h-[28px] px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <ListTodo className="w-3 h-3" />
                                {stats.done}/{stats.total} selesai
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      {msg.workflow === 'studio_handoff' && (
                        <div className="pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              const promptForStudio =
                                [...activeConv!.messages.slice(0, msgIdx)]
                                  .reverse()
                                  .find((m) => m.role === 'user')?.content || activeConv!.title;
                              handleEscalateToStudio(promptForStudio);
                            }}
                            style={{
                              backgroundColor: 'var(--md-primary-container)',
                              color: 'var(--md-on-primary-container)',
                              borderColor: 'var(--md-outline-variant)',
                            }}
                            className="min-h-[36px] px-4 rounded-full border text-xs font-semibold inline-flex items-center gap-2 hover:brightness-95 m3-transition m3-pressable touch-manipulation"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>{t.openInStudio}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
                          className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable"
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
                          className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable"
                        >
                          <ThumbsDown className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleShare(msg.content)}
                          aria-label="Bagikan balasan"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable"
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
                          className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable"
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
                          aria-label={t.moreOptions}
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable"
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
                          className="ml-auto w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable"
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
                                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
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
                                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                              >
                                <Layers style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                                {t.navStudio}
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
                          NawakAi dapat membuat kesalahan. Periksa kembali informasi penting.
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

              <AnimatePresence initial={false}>
                {attachSubPanel === 'library' ? (
                  <motion.div
                    key="library-panel"
                    initial={reducedMotion ? false : { opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.12, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-semibold text-sm">
                        {t.chooseFromLibrary}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAttachSubPanel('none')}
                        aria-label={t.closeLabel}
                        className="w-8 h-8 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-pressable"
                      >
                        <X className="w-4 h-4" />
                      </button>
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
                          className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive m3-transition m3-pressable"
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
                          className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive m3-transition m3-pressable"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{att.name}</div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11px] truncate"
                            >
                              {t.sampleLabel} · {att.sizeLabel}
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
                          label: t.attachPhoto,
                          icon: <ImageIcon className="w-5 h-5" />,
                          onClick: () => photoInputRef.current?.click(),
                        },
                        {
                          label: t.attachCamera,
                          icon: <Camera className="w-5 h-5" />,
                          onClick: () => {
                            void handleOpenCamera();
                          },
                        },
                        {
                          label: t.attachFile,
                          icon: <Paperclip className="w-5 h-5" />,
                          onClick: () => fileInputRef.current?.click(),
                        },
                        {
                          label: t.attachLibrary,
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
                          className="rounded-[20px] min-h-[72px] py-3 px-2 flex flex-col items-center justify-center gap-1.5 nawak-row-interactive m3-transition touch-manipulation"
                        >
                          <span style={{ color: 'var(--md-on-surface)' }}>{tile.icon}</span>
                          <span className="text-xs font-medium truncate max-w-full">{tile.label}</span>
                        </motion.button>
                      ))}
                    </div>

                    {/* Tool Mode Rows */}
                    <div className="space-y-1">
                      {(['image', 'canvas', 'research', 'learning'] as ComposerToolMode[]).map(
                        (mode) => {
                          const meta = toolModeMeta[mode];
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
                                window.setTimeout(() => {
                                  lastFocusAtRef.current = Date.now();
                                  textareaRef.current?.focus({ preventScroll: true });
                                }, 60);
                              }}
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: 'var(--md-primary-container)',
                                      color: 'var(--md-on-primary-container)',
                                    }
                                  : { color: 'var(--md-on-surface)' }
                              }
                              className="w-full px-3 py-2.5 rounded-2xl flex items-center gap-3.5 text-left nawak-row-interactive m3-transition touch-manipulation"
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

                      {/* Smart Nawak Agent + Labs Switch */}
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
                              Smart Nawak Agent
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

      {/* Bottom Floating Gemini-Exact Dynamic Chatbox (Sejajar persis dengan posisi bawah StudioView) */}
      <div
        ref={composerOverlayRef}
        data-docked={isDocked ? 'true' : 'false'}
        className="pointer-events-none absolute inset-x-0 bottom-0 pt-6 nawak-composer-dock nawak-bottom-fade"
      >
        <div className="nawak-chat-column relative pointer-events-auto">
          {/* Hidden File / Gallery / Camera Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.json,.kt,.ts,.tsx,.js,.jsx,.py,.zip,application/*,text/*"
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

          <CameraCaptureModal
            open={cameraModalOpen}
            reducedMotion={reducedMotion}
            labels={{
              title: t.cameraTitle,
              capture: t.cameraCapture,
              switchCamera: t.cameraSwitch,
              chooseGallery: t.attachPhoto,
              unavailable: t.cameraUnavailable,
              close: t.closeLabel,
            }}
            onClose={() => setCameraModalOpen(false)}
            onCaptureFile={(file) => {
              setCameraModalOpen(false);
              processPickedFiles([file], 'image');
            }}
            onFallbackInput={() => cameraInputRef.current?.click()}
          />

          {/* Off-screen single-line width mirror matching textarea typography */}
          <span
            ref={mirrorRef}
            aria-hidden="true"
            className="invisible fixed -z-10 whitespace-pre pointer-events-none text-[15.5px] font-sans"
          >
            {inputText}
          </span>

          {/* Dynamic Idle-vs-Active Package Wrapper (Ngobrol|Studio Pill + '+' + Chatbox) */}
          <div
            style={{
              transform: reducedMotion
                ? 'scale(1) translate3d(0,0,0)'
                : isNgobrolPackageActive
                  ? 'scale(1) translate3d(0,0,0)'
                  : 'scale(0.93) translate3d(0,0,0)',
              transformOrigin: 'bottom center',
              transition: reducedMotion
                ? 'none'
                : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
            }}
            className="nawak-gpu-layer"
          >
          {/* Floating Gemini-Style Mode Switcher Pill: Ngobrol | Studio */}
          <AnimatePresence initial={false}>
            {showModePill && (
              <motion.div
                key="ngobrol-studio-mode-pill"
                initial={reducedMotion ? false : { opacity: 0, y: 6, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 10 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 6, height: 0, marginBottom: 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
                }
                className="flex justify-center overflow-hidden"
              >
            <motion.div
              role="tablist"
              aria-label="Ngobrol / Studio"
              data-no-drawer-swipe="true"
              data-hidden={!showModePill ? 'true' : 'false'}
              onPanEnd={handlePillPanEnd}
              className="nawak-gemini-pill-track nawak-pill-switcher inline-flex items-center gap-0.5 p-0.5 rounded-full select-none touch-pan-y cursor-grab active:cursor-grabbing"
            >
              {(
                [
                  { id: 'ngobrol', label: t.navNgobrol },
                  { id: 'studio', label: t.navStudio },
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
                    className={`relative px-3.5 py-1 rounded-full text-[12.5px] font-medium tracking-[0.01em] transition-opacity duration-150 touch-manipulation ${
                      isActive ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="ngobrol-view-pill-indicator"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 560, damping: 36, mass: 0.65 }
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

          {/* Detached '+' Circle + Unified Gemini Composer Capsule OR Screenshot-6 Dictation Waveform Bar */}
          {isDictating ? (
            <DictationWaveformBar
              barLevels={dictationBars}
              liveTranscript={liveTranscript}
              statusHint={dictationHint}
              reducedMotion={reducedMotion}
              onPlusClick={() => {
                void triggerHapticLight(reducedMotion);
                cancelDictation();
                setAttachSheetOpen(true);
              }}
              onStop={() => {
                void triggerHapticLight(reducedMotion);
                stopDictationToEdit();
              }}
              onSend={() => {
                void triggerHapticLight(reducedMotion);
                stopDictationAndSend();
              }}
            />
          ) : (
          <>
          {!inputText.trim() && (
            <DynamicSuggestionPills
              surface="NGOBROL"
              selectedId={activeSuggestionId}
              className="mb-2 px-0.5"
              onSelect={(pill) => {
                setActiveSuggestionId(pill.id);
                setInputText(pill.starterText);
                window.setTimeout(() => {
                  textareaRef.current?.focus({ preventScroll: true });
                }, 0);
              }}
            />
          )}
          <div className="flex items-end gap-2.5">
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.88 }}
              onClick={handleToggleAttachSheet}
              aria-label={attachSheetOpen ? t.closeLabel : t.attachFile}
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
              className={`nawak-plus-fab border shadow-[0_4px_20px_-4px_rgba(0,0,0,0.2)] transition-colors duration-150 touch-manipulation ${
                attachSheetOpen ? '' : 'nawak-gemini-glass'
              }`}
            >
              <motion.span
                animate={{ rotate: attachSheetOpen ? 45 : 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 540, damping: 28, mass: 0.65 }
                }
                className="inline-flex items-center justify-center"
              >
                <Plus className="w-[22px] h-[22px] stroke-[1.9]" />
              </motion.span>
            </motion.button>

            <div
              ref={composerBoxRef}
              data-no-drawer-swipe="true"
              onClick={(e) => {
                if (!(e.target instanceof HTMLElement && e.target.closest('button, a, input, textarea'))) {
                  lastFocusAtRef.current = Date.now();
                  textareaRef.current?.focus({ preventScroll: true });
                }
              }}
              onFocus={() => {
                lastFocusAtRef.current = Date.now();
                setIsComposerFocused(true);
              }}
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
              className={`flex-1 min-w-0 border transition-colors duration-150 ${
                isDocked ? 'nawak-composer-active' : 'nawak-gemini-glass'
              } ${
                isComposerExpanded
                  ? 'rounded-[26px] pt-3 pb-2.5 px-4 flex flex-col gap-2'
                  : 'rounded-[30px] min-h-[56px] pl-5 pr-2 py-1.5 flex flex-col justify-center'
              }`}
            >
              {/* Inline Attachment Pill Strip Inside Composer */}
              <AnimatePresence initial={false}>
                {attachments.length > 0 && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: 6 }}
                    transition={{ duration: reducedMotion ? 0 : 0.16 }}
                    data-no-drawer-swipe="true"
                    className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5"
                  >
                    {attachments.map((att) => (
                      <AttachmentPill
                        key={att.id}
                        attachment={att}
                        removeLabel={`${t.removeAttachment} ${att.name}`}
                        onRemove={() =>
                          setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                        }
                        onPreviewImage={(name, url) => setPreviewImageModal({ name, url })}
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Unified Single-Row <-> Two-Row Textarea & Actions (Single-Line Truncated Placeholder) */}
              <div
                className={
                  isComposerExpanded
                    ? 'flex flex-col gap-2.5 w-full min-w-0'
                    : 'flex items-center gap-1.5 w-full min-w-0'
                }
              >
                <div className={`relative min-w-0 ${isComposerExpanded ? 'w-full flex-none' : 'flex-1'}`}>
                  {inputText.length === 0 && (
                    <span
                      aria-hidden="true"
                      style={{ color: 'var(--md-on-surface)' }}
                      className="pointer-events-none absolute inset-0 flex items-center text-[15.5px] leading-[24px] opacity-60 overflow-hidden"
                    >
                      <span className="block w-full truncate">{t.composerPlaceholder}</span>
                    </span>
                  )}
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
                    placeholder=""
                    aria-label={t.composerPlaceholder}
                    style={{ minHeight: '26px' }}
                    className="relative z-10 w-full block bg-transparent text-[15.5px] leading-[24px] resize-none max-h-[176px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none py-0.5"
                  />
                </div>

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
                      className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-xs font-medium max-w-[65%]"
                    >
                      <span className="shrink-0">{toolModeMeta[activeToolMode].icon}</span>
                      <span className="truncate">{toolModeMeta[activeToolMode].label}</span>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveToolMode(null);
                        }}
                        aria-label={t.removeAttachment}
                        className="relative z-20 pointer-events-auto ml-0.5 w-6 h-6 rounded-full hover:bg-black/10 inline-flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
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
                      aria-label={t.navVoice}
                      style={{ color: 'var(--md-on-surface)' }}
                      className="w-10 h-10 rounded-full nawak-row-interactive inline-flex items-center justify-center shrink-0 opacity-85 hover:opacity-100 transition-all touch-manipulation"
                    >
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
            </div>
          </div>
          </>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};
