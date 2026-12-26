import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SMART_AGENT_SUBTEXT } from '../services/smartAgent';
import {
  AlertCircle,
  Archive,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  AudioLines,
  BookOpen,
  BookmarkPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Code2,
  Compass,
  Copy,
  Download,
  FileText,
  Film,
  FolderSearch,
  Hammer,
  Image as ImageIcon,
  Languages,
  Layers,
  Lightbulb,
  ListChecks,
  ListTodo,
  Loader2,
  Maximize2,
  Menu,
  MessageCircle,
  Mic,
  MoreHorizontal,
  MoreVertical,
  Paperclip,
  PenLine,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  Wand2,
  X,
  LayoutTemplate,
  Brain,
  Bot,
} from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SAMPLE_ATTACHMENTS } from '../data/appData';
import { useKeyboardOpen } from '../hooks/useAndroid17System';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { routeIntent } from '../services/intentRouter';
import { resolveComposerToolMode } from '../services/ngobrolRoute';
import {
  buildAttachmentPromptContext,
  capExtractedText,
  extractAttachmentContent,
  MAX_ATTACHMENT_BYTES,
} from '../services/attachmentText';
import { bffClient, resolveBffMediaUrl } from '../services/bffClient';
import { buildCorrectionPayload } from '../services/correctionCandidate';
import { DynamicSuggestionPills } from './DynamicSuggestionPills';
import { useApp } from '../state/AppContext';
import type { AttachmentItem, ComposerToolMode } from '../types/nawakai';
import { COPY, SPEECH_LOCALES } from '../utils/i18n';
import { copyMediaToClipboard, shareMediaAsset } from '../utils/imageEncoding';
import {
  copyTextSafely,
  ensureCameraPermission,
  isNativeApp,
  openQuickChatBubble,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { AttachmentPill } from './AttachmentPill';
import { CameraCaptureModal } from './CameraCaptureModal';
import { DictationWaveformBar } from './DictationWaveformBar';
import { GeminiCodeBlock, GeminiRichContent } from './GeminiRichContent';
import { MediaEditorModal, type MediaEditorTarget } from './MediaEditorModal';
import { MediaLightboxViewer, type LightboxMediaPayload } from './MediaLightboxViewer';
import { PhotoPickerModal, type PickedPhotoResult } from './PhotoPickerModal';
import { ShareLinkSheet } from './ShareLinkSheet';
import { SkillMentionPopover, type MentionSkillItem } from './SkillMentionPopover';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';
import { autoResizeComposerTextarea, handleComposerTextareaKeyDown } from '../utils/composerKeyHandler';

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

const SKILL_TAG_TO_MODE: Record<string, ComposerToolMode> = {
  risetweb: 'research',
  buatgambar: 'image',
  buatvideo: 'video',
  buatpdf: 'pdf',
  ringkasdokumen: 'summarize',
  studiobuilder: 'studio',
  rencanatugas: 'task_plan',
};

function parseSkillMention(raw: string): {
  detectedMode: ComposerToolMode | null;
  cleanedText: string;
} {
  const match = raw.match(
    /(?:^|\s)@(risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\b/i
  );
  const detectedMode = match ? SKILL_TAG_TO_MODE[match[1].toLowerCase()] ?? null : null;
  const cleanedText = raw
    .replace(
      /(?:^|\s)@(?:risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\b\s*/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
  return { detectedMode, cleanedText };
}

interface UserMessageBubbleProps {
  content: string;
  reducedMotion: boolean;
  isSelected?: boolean;
  onLongPress?: (anchorRect: DOMRect) => void;
}

const UserMessageBubble: React.FC<UserMessageBubbleProps> = ({
  content,
  reducedMotion,
  isSelected = false,
  onLongPress,
}) => {
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const pointerOriginRef = useRef<{ x: number; y: number } | null>(null);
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

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerOriginRef.current = null;
  };

  return (
    <div
      ref={bubbleRef}
      onPointerDown={(e) => {
        if (!onLongPress) return;
        if (e.button && e.button !== 0) return;
        if (e.target instanceof HTMLElement && e.target.closest('button, a')) return;
        clearLongPress();
        pointerOriginRef.current = { x: e.clientX, y: e.clientY };
        longPressTimerRef.current = window.setTimeout(() => {
          longPressTimerRef.current = null;
          pointerOriginRef.current = null;
          const rect = bubbleRef.current?.getBoundingClientRect();
          if (rect) {
            void triggerHapticLight(reducedMotion);
            onLongPress(rect);
          }
        }, 420);
      }}
      onPointerMove={(e) => {
        const origin = pointerOriginRef.current;
        if (!origin) return;
        if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 8) {
          clearLongPress();
        }
      }}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      onContextMenu={(e) => {
        if (onLongPress) e.preventDefault();
      }}
      style={{
        backgroundColor: 'var(--nawak-user-bubble-bg)',
        color: 'var(--nawak-user-bubble-fg)',
        border: 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        boxShadow: isSelected ? '0 0 0 2px var(--md-primary)' : undefined,
      }}
      className="w-fit max-w-[85%] sm:max-w-[76%] min-w-0 select-none rounded-[24px] px-[18px] py-[14px] border-0 transition-[box-shadow] duration-200"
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
        <div className="flex justify-end pt-1 -mr-1 -mb-0.5">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setExpanded((prev) => !prev);
            }}
            aria-expanded={expanded}
            aria-label={expanded ? 'Ciutkan teks pesan' : 'Lihat seluruh isi pesan'}
            style={{
              backgroundColor: 'rgba(var(--md-on-surface-rgb), 0.1)',
              color: 'var(--md-on-surface-variant)',
            }}
            className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:brightness-95 m3-transition m3-pressable touch-manipulation"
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
    togglePinConversation,
    renameConversation,
    archiveConversation,
    deleteConversation,
    sendMessageToConversation,
    updateChatMessageImage,
    retryLastMessage,
    regenerateAssistantMessage,
    editUserMessageAndResend,
    setMessageFeedback,
    toggleChecklistItemInMessage,
    draftComposerText,
    setDraftComposerText,
    draftAttachments: attachments,
    setDraftAttachments: setAttachments,
    activeToolMode,
    setActiveToolMode,
    generatingByConvId,
    generatingToolMode,
    liveThinkingSteps,
    activeThinkingStepIndex,
    cancelReplyGeneration,
    setPreviewArtifact,
    createRoutedTask,
    createStudioProject,
    library,
    addLibraryItem,
    settings,
    updateSettings,
    route,
    navigate,
    registerBackInterceptor,
    coldStartMessage,
  } = useApp();
  const [inlineStatus, setInlineStatus] = useState<string | null>(null);
  const inlineStatusTimerRef = useRef<number | null>(null);
  const flashInlineStatus = useCallback((msg: string) => {
    setInlineStatus(msg);
    if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    inlineStatusTimerRef.current = window.setTimeout(() => setInlineStatus(null), 2400);
  }, []);
  useEffect(() => {
    return () => {
      if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    };
  }, []);

  const [inputText, setInputText] = useState<string>(() => {
    try {
      return localStorage.getItem('nawakai_ngobrol_draft_text_v1') || '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    try {
      if (inputText) localStorage.setItem('nawakai_ngobrol_draft_text_v1', inputText);
      else localStorage.removeItem('nawakai_ngobrol_draft_text_v1');
    } catch {
      // Ignore storage quota errors
    }
  }, [inputText]);
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(null);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [attachSubPanel, setAttachSubPanel] = useState<'none' | 'library'>('none');
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [expandedThinkingMap, setExpandedThinkingMap] = useState<Record<string, boolean>>({});
  const [liveThinkingExpanded, setLiveThinkingExpanded] = useState(true);
  const [lightboxMedia, setLightboxMedia] = useState<LightboxMediaPayload | null>(null);
  const [editorTarget, setEditorTarget] = useState<MediaEditorTarget | null>(null);
  const [mediaCardMenuId, setMediaCardMenuId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [openHeaderMenu, setOpenHeaderMenu] = useState(false);
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [chatSearchCursor, setChatSearchCursor] = useState(0);
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  const [shareSheetFocusMsgId, setShareSheetFocusMsgId] = useState<string | null>(null);
  const [openMoreMsgId, setOpenMoreMsgId] = useState<string | null>(null);
  const [userBubbleMenu, setUserBubbleMenu] = useState<{
    messageId: string;
    content: string;
    attachments?: AttachmentItem[];
    toolMode?: ComposerToolMode | null;
    top: number;
    right: number;
  } | null>(null);
  const [editingMessage, setEditingMessage] = useState<{
    id: string;
    originalContent: string;
    attachments?: AttachmentItem[];
    toolMode?: ComposerToolMode | null;
  } | null>(null);
  const [isComposerFocused, setIsComposerFocused] = useState(false);
  const [isMultiline, setIsMultiline] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [pendingMode, setPendingMode] = useState<'ngobrol' | 'studio' | null>(null);
  const pillMode: 'ngobrol' | 'studio' = pendingMode ?? (route === 'studio' ? 'studio' : 'ngobrol');
  const studioNavTimerRef = useRef<number | null>(null);
  const chatSearchInputRef = useRef<HTMLInputElement | null>(null);

  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const pillsContainerRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerBoxRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastFocusAtRef = useRef<number>(0);
  const manualKeyboardDismissedRef = useRef<boolean>(false);
  const isKeyboardOpen = useKeyboardOpen();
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
      video: {
        label: t.toolVideoLabel,
        subtitle: t.toolVideoSub,
        icon: <Film className="w-[18px] h-[18px]" />,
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
      pdf: {
        label: 'Buat PDF',
        subtitle: 'Susun dokumen rapi siap unduh ke HP',
        icon: <FileText className="w-[18px] h-[18px]" />,
      },
      summarize: {
        label: 'Ringkas Dokumen',
        subtitle: 'Sari pati teks, PDF, atau lampiran panjang',
        icon: <FileText className="w-[18px] h-[18px]" />,
      },
      studio: {
        label: 'Studio Builder',
        subtitle: 'Rakit aplikasi Web, Android, atau Game 2D',
        icon: <Hammer className="w-[18px] h-[18px]" />,
      },
      task_plan: {
        label: 'Rencana Tugas',
        subtitle: 'Pecah ide menjadi checklist kerja interaktif',
        icon: <ListChecks className="w-[18px] h-[18px]" />,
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
  const isActiveConvGenerating = Boolean(activeConv && generatingByConvId[activeConv.id]);
  const greetingName = onboarding.nickname || 'Nawak';
  const hasDraftInput = Boolean(inputText.trim() || attachments.length > 0);
  const showModePill = !hasMessages;
  const collapseModePillForKeyboard = isComposerFocused || isKeyboardOpen;

  useEffect(() => {
    setPendingMode(null);
  }, [route]);

  useEffect(() => {
    setChatSearchOpen(false);
    setChatSearchQuery('');
    setChatSearchCursor(0);
    setOpenHeaderMenu(false);
    setUserBubbleMenu(null);
    setEditingMessage(null);
    setLiveThinkingExpanded(true);
  }, [activeConv?.id]);

  useEffect(() => {
    if (isActiveConvGenerating) {
      setLiveThinkingExpanded(true);
    }
  }, [isActiveConvGenerating]);

  const chatSearchMatchIndices = useMemo(() => {
    const q = chatSearchQuery.trim().toLowerCase();
    if (!q || !activeConv) return [];
    const indices: number[] = [];
    activeConv.messages.forEach((m, idx) => {
      if (m.content.toLowerCase().includes(q)) {
        indices.push(idx);
      }
    });
    return indices;
  }, [activeConv, chatSearchQuery]);

  useEffect(() => {
    if (!chatSearchOpen) return;
    const tid = window.setTimeout(() => {
      chatSearchInputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(tid);
  }, [chatSearchOpen]);

  useEffect(() => {
    if (chatSearchMatchIndices.length === 0) {
      setChatSearchCursor(0);
      return;
    }
    const safeIdx = Math.min(chatSearchCursor, chatSearchMatchIndices.length - 1);
    messageVirtualizer.scrollToIndex(chatSearchMatchIndices[safeIdx], { align: 'center' });
  }, [chatSearchCursor, chatSearchMatchIndices, messageVirtualizer]);

  useEffect(() => {
    return () => {
      if (studioNavTimerRef.current !== null) {
        window.clearTimeout(studioNavTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    let maxSeenHeight = vv?.height ?? window.innerHeight;
    let hadShrunkWhileFocused = false;
    const onViewportResize = () => {
      const nextHeight = vv?.height ?? window.innerHeight;
      if (nextHeight > maxSeenHeight) maxSeenHeight = nextHeight;
      const focusedTextarea = document.activeElement === textareaRef.current;
      if (focusedTextarea && nextHeight <= maxSeenHeight - 100) {
        hadShrunkWhileFocused = true;
      } else if (!focusedTextarea) {
        hadShrunkWhileFocused = false;
      }
      if (hadShrunkWhileFocused && nextHeight >= maxSeenHeight - 40 && focusedTextarea) {
        hadShrunkWhileFocused = false;
        manualKeyboardDismissedRef.current = true;
        textareaRef.current?.blur();
      }
    };
    vv?.addEventListener('resize', onViewportResize);
    window.addEventListener('resize', onViewportResize);
    return () => {
      vv?.removeEventListener('resize', onViewportResize);
      window.removeEventListener('resize', onViewportResize);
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

  const isComposerExpanded =
    isMultiline ||
    attachments.length > 0 ||
    activeToolMode !== null;

  // Smooth natural auto-grow without forced reflow or height transition jitter
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    const scrollH = autoResizeComposerTextarea(el);
    const nextMultiline = inputText.includes('\n') || scrollH > 48;
    setIsMultiline((prev) => (prev === nextMultiline ? prev : nextMultiline));
  }, [inputText, attachments.length, activeToolMode]);

  useEffect(() => {
    userScrolledUpRef.current = false;
    setShowScrollToBottom(false);
  }, [activeConv?.id]);

  useEffect(() => {
    if (userScrolledUpRef.current) return;
    if (messageCount > 0) {
      messageVirtualizer.scrollToIndex(messageCount - 1, { align: 'end' });
    }
    messagesEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
    setShowScrollToBottom(false);
  }, [
    messageCount,
    isActiveConvGenerating,
    activeThinkingStepIndex,
    reducedMotion,
    messageVirtualizer,
  ]);

  useEffect(() => {
    if (!isComposerFocused || userScrolledUpRef.current || !hasMessages) return;
    const tid = window.setTimeout(() => {
      if (userScrolledUpRef.current) return;
      if (messageCount > 0) {
        messageVirtualizer.scrollToIndex(messageCount - 1, { align: 'end' });
      }
      messagesEndRef.current?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }, 260);
    return () => window.clearTimeout(tid);
  }, [isComposerFocused, hasMessages, messageCount, messageVirtualizer, reducedMotion]);

  const handleScrollViewport = () => {
    const el = scrollViewportRef.current;
    if (!el) return;
    if (userBubbleMenu) {
      setUserBubbleMenu(null);
    }
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 120;
    userScrolledUpRef.current = scrolledUp;
    setShowScrollToBottom(scrolledUp);
  };

  useEffect(() => {
    return registerBackInterceptor(() => {
      if (cameraModalOpen) {
        setCameraModalOpen(false);
        return true;
      }
      if (renameModalOpen) {
        setRenameModalOpen(false);
        return true;
      }
      if (deleteConfirmOpen) {
        setDeleteConfirmOpen(false);
        return true;
      }
      if (mediaCardMenuId) {
        setMediaCardMenuId(null);
        return true;
      }
      if (openMoreMsgId) {
        setOpenMoreMsgId(null);
        return true;
      }
      if (openHeaderMenu) {
        setOpenHeaderMenu(false);
        return true;
      }
      if (userBubbleMenu) {
        setUserBubbleMenu(null);
        return true;
      }
      if (attachSheetOpen) {
        if (attachSubPanel !== 'none') {
          setAttachSubPanel('none');
        } else {
          setAttachSheetOpen(false);
        }
        return true;
      }
      if (chatSearchOpen) {
        setChatSearchOpen(false);
        setChatSearchQuery('');
        return true;
      }
      return false;
    });
  }, [
    registerBackInterceptor,
    cameraModalOpen,
    renameModalOpen,
    deleteConfirmOpen,
    mediaCardMenuId,
    openMoreMsgId,
    openHeaderMenu,
    userBubbleMenu,
    attachSheetOpen,
    attachSubPanel,
    chatSearchOpen,
  ]);

  useEffect(() => {
    if (!attachSheetOpen && !openHeaderMenu && !openMoreMsgId && !mediaCardMenuId && !userBubbleMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAttachSheetOpen(false);
        setAttachSubPanel('none');
        setOpenHeaderMenu(false);
        setOpenMoreMsgId(null);
        setMediaCardMenuId(null);
        setUserBubbleMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attachSheetOpen, openHeaderMenu, openMoreMsgId, mediaCardMenuId, userBubbleMenu]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSend = (overrideText?: string) => {
    const rawText = (overrideText ?? inputText).trim();
    if ((!rawText && attachments.length === 0) || isActiveConvGenerating) return;
    const { detectedMode, cleanedText } = parseSkillMention(rawText);
    const effectiveToolMode = resolveComposerToolMode({
      activeToolMode,
      detectedMode,
      attachments,
    });
    // If user typed only "@NamaSkill" and hit Enter without prompt, convert to pill cleanly
    if (!cleanedText && detectedMode && attachments.length === 0) {
      setActiveToolMode(detectedMode);
      setInputText('');
      window.setTimeout(() => {
        textareaRef.current?.focus({ preventScroll: true });
      }, 20);
      return;
    }
    void triggerHapticLight(reducedMotion);
    userScrolledUpRef.current = false;
    setShowScrollToBottom(false);
    const finalPrompt =
      cleanedText || `Periksa ${attachments.map((a) => a.name).join(', ')}`;

    const isCloneRequest =
      /(\bnawak\s*clone\b|\breplica\b|\bklon\b|duplikasi\s*ui|clone\s*ui)/i.test(finalPrompt) ||
      (settings.nawakCloneEnabled && /\b(buat|bangun|tirukan|mirip|aplikasi|web)\b/i.test(finalPrompt));

    if (isCloneRequest || effectiveToolMode === 'studio') {
      const studioGoal = isCloneRequest
        ? finalPrompt.includes('Nawak Clone')
          ? finalPrompt
          : `Nawak Clone (11 aspek panduan): ${finalPrompt}`
        : finalPrompt;
      createStudioProject({
        name: finalPrompt.replace(/\s+/g, ' ').slice(0, 32),
        type: /android|apk|kotlin|compose/i.test(finalPrompt)
          ? 'android'
          : /game|tetris|arcade|2d/i.test(finalPrompt)
            ? 'game'
            : 'web',
        goal: studioGoal,
        template: isCloneRequest ? 'Modern Storefront Web' : 'Web App Modern',
        planSteps: isCloneRequest
          ? [
              '01 Recon & Architect',
              '02 Design System & Layout',
              '03 Components, QA & Deploy',
            ]
          : [
              'Analisa Kebutuhan & Arsitektur',
              'Implementasi Kode Multi-File',
              'Review & Preview Interaktif',
            ],
        originSurface: 'Ngobrol',
      });
      setInputText('');
      setActiveToolMode(null);
      setActiveSuggestionId(null);
      setAttachments([]);
      setAttachSheetOpen(false);
      setAttachSubPanel('none');
      return;
    }

    if (editingMessage && activeConv) {
      editUserMessageAndResend(
        activeConv.id,
        editingMessage.id,
        finalPrompt,
        attachments,
        effectiveToolMode ?? null
      );
      setEditingMessage(null);
      setInputText('');
      setActiveToolMode(null);
      setActiveSuggestionId(null);
      setAttachments([]);
      setAttachSheetOpen(false);
      setAttachSubPanel('none');
      return;
    }

    let targetConvId = activeConv?.id;
    if (!targetConvId) {
      targetConvId = createNewChat();
    }
    sendMessageToConversation(
      targetConvId,
      finalPrompt,
      attachments,
      false,
      effectiveToolMode,
      activeSuggestionId ?? undefined
    );
    setInputText('');
    setActiveToolMode(null);
    setActiveSuggestionId(null);
    setAttachments([]);
    setAttachSheetOpen(false);
    setAttachSubPanel('none');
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
    onInfoToast: flashInlineStatus,
  });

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
      if (file.size > MAX_ATTACHMENT_BYTES) {
        flashInlineStatus(
          `${file.name} melebihi batas 10 MB dan tidak dilampirkan.`
        );
        return;
      }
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
          setAttachments((prev) => [
            ...prev,
            { ...baseItem, previewDataUrl: dataUrl, extractionStatus: 'not_applicable' as const },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        const pending: AttachmentItem = { ...baseItem, extractionStatus: 'pending' };
        setAttachments((prev) => [...prev, pending]);
        void extractAttachmentContent(file).then((result) => {
          setAttachments((prev) =>
            prev.map((a) => (a.id === pending.id ? { ...a, ...result } : a))
          );
          if (result.extractionStatus === 'unavailable') {
            flashInlineStatus(`Isi ${file.name} tidak terbaca; Nawak akan menyampaikannya dengan jujur.`);
          }
        });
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
        flashInlineStatus(t.cameraPermissionDenied);
        return;
      }
    }
    setCameraModalOpen(true);
  };

  const handleCopy = async (id: string, text: string) => {
    const copied = await copyTextSafely(text);
    if (copied) {
      setCopiedId(id);
      flashInlineStatus('Teks disalin.');
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } else {
      flashInlineStatus('Tidak dapat menyalin otomatis di browser ini.');
    }
  };

  const shareSheetMessages = useMemo(() => {
    const source = activeConv?.messages ?? [];
    const selected = shareSheetFocusMsgId
      ? source.filter((m) => m.id === shareSheetFocusMsgId)
      : source;
    return selected.map((m) => {
      const rawImg = m.generatedImageUrl || '';
      const resolved = rawImg ? resolveBffMediaUrl(rawImg) : '';
      const safePreview =
        resolved && /^(https?:\/\/|\/api\/bff\/v1\/)/i.test(resolved) ? resolved : undefined;
      return {
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
        ...(safePreview ? { previewUrl: safePreview } : {}),
      };
    });
  }, [activeConv?.messages, shareSheetFocusMsgId]);

  const openShareConversationSheet = (focusMsgId?: string) => {
    void triggerHapticLight(reducedMotion);
    setShareSheetFocusMsgId(focusMsgId ?? null);
    setShareSheetOpen(true);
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
    flashInlineStatus('Pemutar suara browser tidak tersedia pada perangkat ini.');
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
    flashInlineStatus('Konteks percakapan diteruskan ke NawakStudio.');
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
      className="nawak-inchat-oled relative flex-1 min-h-0 flex flex-col h-full w-full overflow-hidden"
    >
      {/* Floating Transparent On-Chat Header with Anti-Text-Bleed Gradient Scrim */}
      <header
        style={{
          paddingTop:
            'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
        }}
        className="nawak-header-scrim pointer-events-none absolute inset-x-0 top-0 z-40 px-3.5 sm:px-5 pb-6 flex items-center justify-between gap-2"
      >
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setDrawerOpen(true);
            }}
            aria-label={t.openNavMenu}
            style={{
              backgroundColor:
                'rgba(var(--md-surface-container-high-rgb), 0.84)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
            }}
            className="lg:hidden pointer-events-auto w-10 h-10 rounded-full inline-flex items-center justify-center m3-pressable touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <div className="relative flex items-center justify-end">
          <div
            style={{
              backgroundColor:
                'rgba(var(--md-surface-container-high-rgb), 0.84)',
              color: 'var(--md-on-surface)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
            }}
            className="pointer-events-auto h-10 px-1 rounded-full inline-flex items-center gap-0.5"
          >
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                navigate('voice');
              }}
              aria-label={t.navVoice}
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
            >
              <AudioLines className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setOpenHeaderMenu((o) => !o);
              }}
              aria-label={t.moreOptions}
              aria-expanded={openHeaderMenu}
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
            >
              <MoreVertical className="w-[18px] h-[18px]" />
            </button>
          </div>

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
                className="pointer-events-auto absolute right-0 top-12 w-64 rounded-[22px] border shadow-xl p-1.5 space-y-0.5 z-50 origin-top-right nawak-card-surface"
              >
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    createNewChat();
                    setOpenHeaderMenu(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <SquarePen style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {activeLanguage === 'en' ? 'New chat' : 'Obrolan baru'}
                  </span>
                </button>

                <div
                  style={{ borderColor: 'var(--md-divider)' }}
                  className="my-1 border-t"
                />

                <div className="text-xs font-medium opacity-65 px-3 py-1.5 truncate">
                  {activeConv?.title || t.navNgobrol}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpenHeaderMenu(false);
                    openShareConversationSheet();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <Share2 className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">
                    {activeLanguage === 'en' ? 'Share' : 'Bagikan'}
                  </span>
                </button>

                {activeConv && (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      togglePinConversation(activeConv.id);
                      setOpenHeaderMenu(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                  >
                    {activeConv.pinned ? (
                      <PinOff className="w-4 h-4 shrink-0 opacity-80" />
                    ) : (
                      <Pin className="w-4 h-4 shrink-0 opacity-80" />
                    )}
                    <span className="truncate">
                      {activeConv.pinned
                        ? activeLanguage === 'en'
                          ? 'Unpin'
                          : 'Lepas sematan'
                        : activeLanguage === 'en'
                          ? 'Pin'
                          : 'Sematkan'}
                    </span>
                  </button>
                )}

                {activeConv && (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setRenameDraft(activeConv.title);
                      setRenameModalOpen(true);
                      setOpenHeaderMenu(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                  >
                    <Pencil className="w-4 h-4 shrink-0 opacity-80" />
                    <span className="truncate">
                      {activeLanguage === 'en' ? 'Rename' : 'Ubah nama'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    const opened = await openQuickChatBubble(
                      activeConv?.title || t.navNgobrol,
                      activeConv?.previewText || t.openBubble
                    );
                    setOpenHeaderMenu(false);
                    flashInlineStatus(
                      opened
                        ? 'Bubble obrolan cepat dibuka di Android 17.'
                        : 'Mode App Bubble tersedia saat aplikasi dipasang di Android 17.'
                    );
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <MessageCircle className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">{t.openBubble}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenHeaderMenu(false);
                    handleEscalateToStudio(
                      activeConv?.messages.find((m) => m.role === 'user')?.content ||
                        activeConv?.title ||
                        t.navNgobrol
                    );
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <Layers className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">
                    {activeLanguage === 'en' ? 'Continue in Studio' : 'Lanjutkan di Studio'}
                  </span>
                </button>

                {hasMessages && (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setChatSearchOpen(true);
                      setOpenHeaderMenu(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                  >
                    <Search className="w-4 h-4 shrink-0 opacity-80" />
                    <span className="truncate">
                      {activeLanguage === 'en' ? 'Search in chat' : 'Cari di chat'}
                    </span>
                  </button>
                )}

                {activeConv && (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      archiveConversation(activeConv.id);
                      setOpenHeaderMenu(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                  >
                    <Archive className="w-4 h-4 shrink-0 opacity-80" />
                    <span className="truncate">
                      {activeLanguage === 'en' ? 'Archive' : 'Arsipkan'}
                    </span>
                  </button>
                )}

                {activeConv && (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setDeleteConfirmOpen(true);
                      setOpenHeaderMenu(false);
                    }}
                    style={{ color: 'var(--md-error)' }}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {activeLanguage === 'en' ? 'Delete' : 'Hapus'}
                    </span>
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Compact Floating In-Chat Search Strip */}
      <AnimatePresence>
        {chatSearchOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            style={{
              top: 'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 3.6rem)',
            }}
            className="pointer-events-none absolute inset-x-0 z-30 px-3.5 sm:px-5 flex justify-center"
          >
            <div
              style={{
                backgroundColor:
                  'rgba(var(--md-surface-container-high-rgb), 0.92)',
                color: 'var(--md-on-surface)',
                backdropFilter: 'blur(20px) saturate(155%)',
                WebkitBackdropFilter: 'blur(20px) saturate(155%)',
                boxShadow: '0 8px 24px -6px rgba(0, 0, 0, 0.28)',
              }}
              className="pointer-events-auto w-full max-w-md h-11 px-3 rounded-full flex items-center gap-2"
            >
              <Search className="w-4 h-4 opacity-70 shrink-0" />
              <input
                ref={chatSearchInputRef}
                type="text"
                value={chatSearchQuery}
                onChange={(e) => {
                  setChatSearchQuery(e.target.value);
                  setChatSearchCursor(0);
                }}
                placeholder={activeLanguage === 'en' ? 'Search in chat...' : 'Cari di chat...'}
                style={{ color: 'var(--md-on-surface)' }}
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm focus:outline-none placeholder:opacity-60"
              />
              {chatSearchQuery.trim() && (
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-[11px] font-mono tabular-nums px-1"
                  >
                    {chatSearchMatchIndices.length > 0
                      ? `${chatSearchCursor + 1}/${chatSearchMatchIndices.length}`
                      : '0'}
                  </span>
                  {chatSearchMatchIndices.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setChatSearchCursor(
                          (prev) => (prev + 1) % chatSearchMatchIndices.length
                        )
                      }
                      aria-label={activeLanguage === 'en' ? 'Next match' : 'Hasil berikutnya'}
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center nawak-row-interactive"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setChatSearchOpen(false);
                  setChatSearchQuery('');
                }}
                aria-label={t.closeLabel}
                className="w-7 h-7 rounded-full inline-flex items-center justify-center nawak-row-interactive shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Scrollable Message Viewport */}
      <div
        ref={scrollViewportRef}
        onScroll={handleScrollViewport}
        onClick={() => {
          if (openHeaderMenu) setOpenHeaderMenu(false);
          if (openMoreMsgId) setOpenMoreMsgId(null);
          if (mediaCardMenuId) setMediaCardMenuId(null);
        }}
        style={{
          scrollPaddingBottom:
            'calc(152px + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)))',
        }}
        className="relative z-10 flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-clip px-4 sm:px-6 pb-[calc(9.5rem+max(env(safe-area-inset-bottom,0px),var(--native-nav-bottom,0px),var(--kb-inset,0px)))] nawak-scroll-160hz nawak-scroll-region"
      >
        {!hasMessages ? (
          /* Clean Empty Home: Centered Greeting + 2x2 Bento Grid of Recent Chats + '+ Obrolan Baru' */
          <div className="nawak-chat-column pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+62px)] pb-4 space-y-6">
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

            {/* Single Unified Dynamic Suggestion Pills Row (Empty Home Only, Follows Active Theme) */}
            {showLightTaskChips && (
              <div
                ref={pillsContainerRef}
                data-no-drawer-swipe="true"
                className="pt-1 nawak-hide-in-pip transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <DynamicSuggestionPills
                  surface="NGOBROL"
                  selectedId={activeSuggestionId}
                  className="justify-start sm:justify-center"
                  onSelect={(pill) => {
                    setActiveSuggestionId(pill.id);
                    setInputText(pill.starterText);
                    window.requestAnimationFrame(() => {
                      const el = textareaRef.current;
                      if (!el) return;
                      if (!manualKeyboardDismissedRef.current && document.activeElement !== el) {
                        lastFocusAtRef.current = Date.now();
                        el.focus({ preventScroll: true });
                      }
                      if (document.activeElement === el) {
                        const len = pill.starterText.length;
                        el.setSelectionRange(len, len);
                      }
                    });
                    window.setTimeout(() => {
                      pillsContainerRef.current?.scrollIntoView({
                        block: 'nearest',
                        behavior: reducedMotion ? 'auto' : 'smooth',
                      });
                    }, 150);
                  }}
                />
              </div>
            )}
          </div>
        ) : (
          /* Gemini-Style Virtualized Chat Stream: contain: layout style paint + GPU opacity */
          <div className="nawak-chat-column nawak-message-list pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+64px)] space-y-6 min-w-0">
            <div
              style={{ height: `${messageVirtualizer.getTotalSize()}px` }}
              className="relative w-full min-w-0 nawak-message-list"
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
                    style={{ transform: `translate3d(0, ${vItem.start}px, 0)` }}
                    className="absolute top-0 left-0 w-full min-w-0 pb-6"
                  >
                    {msg.role === 'user' ? (
                      <div className="flex flex-col items-end gap-2 w-full min-w-0">
                        {msg.attachments && msg.attachments.length > 0 && (() => {
                          const imageAtts = msg.attachments.filter(
                            (att) => att.type === 'image' && Boolean(att.previewDataUrl)
                          );
                          const docAtts = msg.attachments.filter(
                            (att) => !(att.type === 'image' && Boolean(att.previewDataUrl))
                          );
                          return (
                            <div className="flex flex-col items-end gap-1.5 max-w-[86%] sm:max-w-[76%]">
                              {imageAtts.length > 0 && (
                                <div className="flex flex-wrap justify-end gap-2">
                                  {imageAtts.map((att) => (
                                    <button
                                      key={att.id}
                                      type="button"
                                      onClick={() =>
                                        setLightboxMedia({
                                          name: att.name,
                                          url: att.previewDataUrl!,
                                          type: 'image',
                                        })
                                      }
                                      style={{
                                        borderColor:
                                          'rgba(var(--md-outline-variant-rgb), 0.55)',
                                      }}
                                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-[18px] overflow-hidden border m3-pressable touch-manipulation"
                                    >
                                      <img
                                        src={att.previewDataUrl}
                                        alt={att.name}
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                      />
                                    </button>
                                  ))}
                                </div>
                              )}
                              {docAtts.length > 0 && (
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {docAtts.map((att) => (
                                    <div
                                      key={att.id}
                                      style={{
                                        backgroundColor: 'var(--md-surface-container-high)',
                                        color: 'var(--md-on-surface)',
                                      }}
                                      className="h-12 px-3 rounded-[16px] flex items-center gap-2.5 min-w-[144px] max-w-[224px] nawak-card-surface"
                                    >
                                      <div
                                        style={{
                                          backgroundColor: 'var(--md-primary-container)',
                                          color: 'var(--md-on-primary-container)',
                                        }}
                                        className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                                      >
                                        {att.type === 'image' ? (
                                          <ImageIcon className="w-3.5 h-3.5" />
                                        ) : att.type === 'code' ? (
                                          <Code2 className="w-3.5 h-3.5" />
                                        ) : att.type === 'pdf' || att.type === 'doc' ? (
                                          <FileText className="w-3.5 h-3.5" />
                                        ) : (
                                          <Paperclip className="w-3.5 h-3.5" />
                                        )}
                                      </div>
                                      <div className="min-w-0 text-left">
                                        <div className="text-xs font-medium truncate leading-tight">
                                          {att.name}
                                        </div>
                                        <div
                                          style={{ color: 'var(--md-on-surface-variant)' }}
                                          className="text-[10.5px] uppercase tracking-wide truncate leading-tight mt-0.5"
                                        >
                                          {att.type} · {att.sizeLabel}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {msg.referenceThumbnailUrl &&
                          !(msg.attachments ?? []).some(
                            (att) => att.type === 'image' && Boolean(att.previewDataUrl)
                          ) && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxMedia({
                                  name: 'Foto referensi',
                                  url: msg.referenceThumbnailUrl!,
                                  type: 'image',
                                })
                              }
                              style={{
                                borderColor:
                                  'rgba(var(--md-outline-variant-rgb), 0.55)',
                              }}
                              className="w-24 h-24 sm:w-28 sm:h-28 rounded-[18px] overflow-hidden border m3-pressable touch-manipulation"
                            >
                              <img
                                src={msg.referenceThumbnailUrl}
                                alt="Foto referensi"
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </button>
                          )}

                        {(msg.templateBadge || msg.toolMode) && (
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {msg.templateBadge && (
                              <span
                                style={{
                                  backgroundColor: 'var(--md-primary-container)',
                                  color: 'var(--md-on-primary-container)',
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                              >
                                <LayoutTemplate className="w-3 h-3" />
                                <span>{msg.templateBadge}</span>
                              </span>
                            )}
                            {msg.toolMode && !msg.templateBadge && (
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
                          </div>
                        )}

                        {/* Gemini Soft Tonal Right-Aligned User Capsule */}
                        <UserMessageBubble
                          content={msg.content}
                          reducedMotion={reducedMotion}
                          isSelected={userBubbleMenu?.messageId === msg.id}
                          onLongPress={(rect) => {
                            const placeAbove = rect.bottom + 64 > window.innerHeight - 108;
                            const top = placeAbove
                              ? Math.max(64, rect.top - 52)
                              : Math.min(window.innerHeight - 140, rect.bottom + 8);
                            const right = Math.max(16, window.innerWidth - rect.right);
                            setUserBubbleMenu({
                              messageId: msg.id,
                              content: msg.content,
                              attachments: msg.attachments,
                              toolMode: msg.toolMode ?? null,
                              top,
                              right,
                            });
                          }}
                        />
                      </div>
                    ) : (
                      /* Assistant Message: Pure Background-Free Canvas Prose + Gemini Action Row */
                      <div className="space-y-3 bg-transparent w-full min-w-0">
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
                            {/* Compact Collapsible Thinking Row for Ngobrol */}
                            {msg.thinkingSteps && msg.thinkingSteps.length > 0 && (() => {
                              const isThinkingOpen = Boolean(expandedThinkingMap[msg.id]);
                              return (
                                <div className="bg-transparent">
                                  <button
                                    type="button"
                                    aria-expanded={isThinkingOpen}
                                    onClick={() => {
                                      void triggerHapticLight(reducedMotion);
                                      setExpandedThinkingMap((prev) => ({
                                        ...prev,
                                        [msg.id]: !prev[msg.id],
                                      }));
                                    }}
                                    style={{ color: 'var(--nawak-thinking-fg)' }}
                                    className="inline-flex items-center gap-1.5 py-1 pr-2 rounded-lg text-xs font-medium hover:opacity-100 opacity-95 m3-transition touch-manipulation"
                                  >
                                    <span>
                                      {isThinkingOpen
                                        ? 'Sembunyikan proses berpikir'
                                        : 'Tampilkan proses berpikir'}
                                    </span>
                                    <ChevronDown
                                      className={`w-3.5 h-3.5 shrink-0 opacity-80 transition-transform duration-200 ${
                                        isThinkingOpen ? 'rotate-0' : '-rotate-90'
                                      }`}
                                    />
                                  </button>

                                  {isThinkingOpen && (
                                    <div
                                      style={{
                                        borderColor: 'var(--md-outline-variant)',
                                        color: 'var(--md-on-surface-variant)',
                                      }}
                                      className="mt-1.5 mb-1 pl-3 border-l-2 space-y-2"
                                    >
                                      {msg.thinkingSteps.map((step) => (
                                        <div key={step.id} className="text-xs leading-relaxed">
                                          <div
                                            style={{ color: 'var(--md-on-surface)' }}
                                            className="font-medium"
                                          >
                                            {step.title}
                                          </div>
                                          <div className="opacity-85">{step.detail}</div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Pure Background-Free Unboxed Prose, Tables, Code Blocks & Checklists */}
                            <GeminiRichContent
                              text={msg.content}
                              onToggleChecklist={(lineIndex) =>
                                toggleChecklistItemInMessage(activeConv!.id, msg.id, lineIndex)
                              }
                              onToast={flashInlineStatus}
                            />

                            {/* Interactive AI Image with 2 Frosted Corner Controls (Download + Menu) & Tap-to-Edit */}
                            {(msg.generatedImageUrl || msg.generatedImagePreviewDataUrl) && (() => {
                              const remoteImgUrl = resolveBffMediaUrl(msg.generatedImageUrl);
                              const primaryImgUrl = msg.generatedImagePreviewDataUrl || remoteImgUrl;
                              const downloadImgUrl =
                                resolveBffMediaUrl(
                                  msg.generatedImageDownloadUrl || msg.generatedImageUrl
                                ) || msg.generatedImagePreviewDataUrl;
                              const imgMenuKey = `img-${msg.id}`;
                              const openImgMenu = mediaCardMenuId === imgMenuKey;
                              const editorRatio = (
                                ['16:9', '4:3', '1:1', '3:4', '9:16'].includes(
                                  msg.mediaAspectRatio || ''
                                )
                                  ? msg.mediaAspectRatio
                                  : '1:1'
                              ) as '16:9' | '4:3' | '1:1' | '3:4' | '9:16';

                              return (
                              <div className="space-y-2.5">
                                <div className="relative w-full rounded-[22px] overflow-hidden border border-[var(--md-outline-variant)]/50 shadow-sm">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void triggerHapticLight(reducedMotion);
                                      setEditorTarget({
                                        conversationId: activeConv!.id,
                                        messageId: msg.id,
                                        title: msg.imagePreviewLabel || 'Gambar NawakAi',
                                        imageUrl: primaryImgUrl,
                                        downloadUrl: downloadImgUrl,
                                        aspectRatio: editorRatio,
                                      });
                                    }}
                                    aria-label="Ketuk untuk membuka editor gambar interaktif"
                                    className="block w-full text-left focus:outline-none"
                                  >
                                    <img
                                      src={primaryImgUrl}
                                      alt={msg.imagePreviewLabel || 'Gambar buatan NawakAi'}
                                      className="w-full h-auto max-h-[460px] block object-cover"
                                      loading="lazy"
                                      onError={(e) => {
                                        if (remoteImgUrl && e.currentTarget.src !== remoteImgUrl) {
                                          e.currentTarget.src = remoteImgUrl;
                                        }
                                      }}
                                    />
                                  </button>

                                  {/* Exactly 2 Frosted Round Corner Controls: Download + ⋮ */}
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="absolute top-3 right-3 flex items-center gap-1.5"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void downloadArtifactToDevice({
                                          url: downloadImgUrl,
                                          fileName: msg.imagePreviewLabel || 'nawak-image.png',
                                          mimeType: 'image/png',
                                          onToast: flashInlineStatus,
                                        })
                                      }
                                      aria-label="Unduh gambar"
                                      style={{
                                        backgroundColor: 'rgba(12, 16, 24, 0.62)',
                                        backdropFilter: 'blur(14px)',
                                        WebkitBackdropFilter: 'blur(14px)',
                                        color: '#FFFFFF',
                                      }}
                                      className="w-10 h-10 rounded-full inline-flex items-center justify-center border border-white/15 hover:bg-black/80 m3-transition m3-pressable touch-manipulation"
                                    >
                                      <Download className="w-4 h-4" />
                                    </button>
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          void triggerHapticLight(reducedMotion);
                                          setMediaCardMenuId(openImgMenu ? null : imgMenuKey);
                                        }}
                                        aria-label="Opsi media lainnya"
                                        aria-expanded={openImgMenu}
                                        style={{
                                          backgroundColor: 'rgba(12, 16, 24, 0.62)',
                                          backdropFilter: 'blur(14px)',
                                          WebkitBackdropFilter: 'blur(14px)',
                                          color: '#FFFFFF',
                                        }}
                                        className="w-10 h-10 rounded-full inline-flex items-center justify-center border border-white/15 hover:bg-black/80 m3-transition m3-pressable touch-manipulation"
                                      >
                                        <MoreVertical className="w-4 h-4" />
                                      </button>

                                      <AnimatePresence>
                                        {openImgMenu && (
                                          <motion.div
                                            initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: -4 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: -4 }}
                                            transition={{ duration: reducedMotion ? 0 : 0.14 }}
                                            style={{
                                              backgroundColor: 'rgba(18, 20, 28, 0.95)',
                                              borderColor: 'rgba(255, 255, 255, 0.14)',
                                              color: '#FFFFFF',
                                            }}
                                            className="absolute right-0 top-11 z-30 w-44 rounded-2xl border p-1.5 shadow-2xl space-y-0.5 origin-top-right"
                                          >
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setMediaCardMenuId(null);
                                                const res = await copyMediaToClipboard({
                                                  url: primaryImgUrl,
                                                  fallbackText: downloadImgUrl || primaryImgUrl,
                                                });
                                                flashInlineStatus(
                                                  res === 'image'
                                                    ? 'Gambar disalin.'
                                                    : res === 'text'
                                                      ? 'Tautan gambar disalin.'
                                                      : 'Tidak dapat menyalin gambar.'
                                                );
                                              }}
                                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 hover:bg-white/10"
                                            >
                                              <Copy className="w-3.5 h-3.5" />
                                              <span>Salin</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setMediaCardMenuId(null);
                                                const res = await shareMediaAsset({
                                                  url: downloadImgUrl || primaryImgUrl,
                                                  title: msg.imagePreviewLabel || 'Gambar NawakAi',
                                                  mimeType: 'image/png',
                                                });
                                                if (res === 'copied') {
                                                  flashInlineStatus('Tautan gambar disalin.');
                                                }
                                              }}
                                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 hover:bg-white/10"
                                            >
                                              <Share2 className="w-3.5 h-3.5" />
                                              <span>Bagikan</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setMediaCardMenuId(null);
                                                setLightboxMedia({
                                                  name: msg.imagePreviewLabel || 'Gambar buatan NawakAi',
                                                  url: primaryImgUrl,
                                                  downloadUrl: downloadImgUrl,
                                                  type: 'image',
                                                  ratioLabel: msg.mediaAspectRatio,
                                                });
                                              }}
                                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 hover:bg-white/10"
                                            >
                                              <Maximize2 className="w-3.5 h-3.5" />
                                              <span>Perbesar</span>
                                            </button>
                                          </motion.div>
                                        )}
                                      </AnimatePresence>
                                    </div>
                                  </div>
                                </div>

                                {/* Beneath generated image: Buat Animasi / Klip + Edit + Ratio badge */}
                                <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={isActiveConvGenerating}
                                      onClick={() => {
                                        void triggerHapticLight(reducedMotion);
                                        sendMessageToConversation(
                                          activeConv!.id,
                                          `Animasikan gambar "${msg.imagePreviewLabel || 'karya ini'}" menjadi klip gerakan halus sinematik`,
                                          [
                                            {
                                              id: `anim-kf-${msg.id}`,
                                              name: msg.imagePreviewLabel || 'keyframe.png',
                                              type: 'image',
                                              mimeType: 'image/png',
                                              sizeLabel: 'Keyframe',
                                              previewSummary: 'Gambar hasil AI untuk dianimasikan',
                                              previewDataUrl: primaryImgUrl,
                                            },
                                          ],
                                          false,
                                          'video',
                                          undefined,
                                          {
                                            templateBadge: 'Animasikan gambar',
                                            referenceThumbnailUrl: primaryImgUrl,
                                            aspectRatio: '9:16',
                                            outputFormat: 'mp4',
                                          }
                                        );
                                      }}
                                      style={{
                                        backgroundColor: 'var(--md-primary-container)',
                                        color: 'var(--md-on-primary-container)',
                                      }}
                                      className="min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable touch-manipulation disabled:opacity-45"
                                    >
                                      <Film className="w-3.5 h-3.5" />
                                      <span>Buat Animasi / Klip</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void triggerHapticLight(reducedMotion);
                                        setEditorTarget({
                                          conversationId: activeConv!.id,
                                          messageId: msg.id,
                                          title: msg.imagePreviewLabel || 'Gambar NawakAi',
                                          imageUrl: primaryImgUrl,
                                          downloadUrl: downloadImgUrl,
                                          aspectRatio: editorRatio,
                                        });
                                      }}
                                      style={{
                                        backgroundColor: 'var(--md-surface-container-high)',
                                        color: 'var(--md-on-surface)',
                                      }}
                                      className="min-h-[36px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable touch-manipulation"
                                    >
                                      <Wand2 className="w-3.5 h-3.5" />
                                      <span>Edit</span>
                                    </button>
                                  </div>

                                  {msg.mediaAspectRatio && (
                                    <span
                                      style={{ color: 'var(--md-on-surface-variant)' }}
                                      className="text-[11px] font-mono"
                                    >
                                      {msg.mediaAspectRatio}
                                    </span>
                                  )}
                                </div>
                              </div>
                              );
                            })()}

                            {/* AI Video / HD WebP Clip Output with 2 Frosted Corner Controls */}
                            {msg.generatedVideoUrl && (() => {
                              const resolvedVideoSrc = resolveBffMediaUrl(msg.generatedVideoUrl);
                              const resolvedPosterSrc = msg.generatedVideoPosterUrl
                                ? resolveBffMediaUrl(msg.generatedVideoPosterUrl)
                                : undefined;
                              const resolvedVideoDownload = resolveBffMediaUrl(
                                msg.generatedVideoDownloadUrl || msg.generatedVideoUrl
                              );
                              const isWebpClip =
                                msg.mediaOutputFormat === 'webp_clip' ||
                                /\.webp(\?|$)/i.test(resolvedVideoSrc);
                              const vidMenuKey = `vid-${msg.id}`;
                              const openVidMenu = mediaCardMenuId === vidMenuKey;
                              return (
                              <div className="space-y-2">
                                <div className="relative w-full rounded-[22px] overflow-hidden bg-black/90 border border-[var(--md-outline-variant)]/40">
                                  {isWebpClip ? (
                                    <img
                                      src={resolvedVideoSrc}
                                      alt={msg.imagePreviewLabel || 'Klip animasi HD NawakAi'}
                                      className="w-full max-h-[420px] block object-contain mx-auto"
                                    />
                                  ) : (
                                    <video
                                      src={resolvedVideoSrc}
                                      poster={resolvedPosterSrc}
                                      controls
                                      playsInline
                                      loop
                                      preload="metadata"
                                      className="w-full max-h-[420px] block object-contain"
                                    />
                                  )}

                                  {/* Exactly 2 Frosted Corner Controls: Download + ⋮ */}
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="absolute top-3 right-3 flex items-center gap-1.5"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void downloadArtifactToDevice({
                                          url: resolvedVideoDownload,
                                          fileName:
                                            msg.imagePreviewLabel ||
                                            (isWebpClip ? 'nawak-clip.webp' : 'nawak-video.mp4'),
                                          mimeType: isWebpClip ? 'image/webp' : 'video/mp4',
                                          onToast: flashInlineStatus,
                                        })
                                      }
                                      aria-label="Unduh video"
                                      style={{
                                        backgroundColor: 'rgba(12, 16, 24, 0.62)',
                                        backdropFilter: 'blur(14px)',
                                        WebkitBackdropFilter: 'blur(14px)',
                                        color: '#FFFFFF',
                                      }}
                                      className="w-10 h-10 rounded-full inline-flex items-center justify-center border border-white/15 hover:bg-black/80 m3-transition m3-pressable touch-manipulation"
                                    >
                                      <Download className="w-4 h-4" />
                                    </button>
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          void triggerHapticLight(reducedMotion);
                                          setMediaCardMenuId(openVidMenu ? null : vidMenuKey);
                                        }}
                                        aria-label="Opsi video lainnya"
                                        aria-expanded={openVidMenu}
                                        style={{
                                          backgroundColor: 'rgba(12, 16, 24, 0.62)',
                                          backdropFilter: 'blur(14px)',
                                          WebkitBackdropFilter: 'blur(14px)',
                                          color: '#FFFFFF',
                                        }}
                                        className="w-10 h-10 rounded-full inline-flex items-center justify-center border border-white/15 hover:bg-black/80 m3-transition m3-pressable touch-manipulation"
                                      >
                                        <MoreVertical className="w-4 h-4" />
                                      </button>

                                      <AnimatePresence>
                                        {openVidMenu && (
                                          <motion.div
                                            initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: -4 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: -4 }}
                                            transition={{ duration: reducedMotion ? 0 : 0.14 }}
                                            style={{
                                              backgroundColor: 'rgba(18, 20, 28, 0.95)',
                                              borderColor: 'rgba(255, 255, 255, 0.14)',
                                              color: '#FFFFFF',
                                            }}
                                            className="absolute right-0 top-11 z-30 w-44 rounded-2xl border p-1.5 shadow-2xl space-y-0.5 origin-top-right"
                                          >
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setMediaCardMenuId(null);
                                                const res = await copyMediaToClipboard({
                                                  url: resolvedVideoSrc,
                                                  fallbackText: resolvedVideoDownload || resolvedVideoSrc,
                                                  isVideo: !isWebpClip,
                                                });
                                                flashInlineStatus(
                                                  res !== 'failed'
                                                    ? 'Tautan media disalin.'
                                                    : 'Tidak dapat menyalin tautan.'
                                                );
                                              }}
                                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 hover:bg-white/10"
                                            >
                                              <Copy className="w-3.5 h-3.5" />
                                              <span>Salin</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setMediaCardMenuId(null);
                                                const res = await shareMediaAsset({
                                                  url: resolvedVideoDownload || resolvedVideoSrc,
                                                  title: msg.imagePreviewLabel || 'Klip NawakAi',
                                                  mimeType: isWebpClip ? 'image/webp' : 'video/mp4',
                                                });
                                                if (res === 'copied') {
                                                  flashInlineStatus('Tautan klip disalin.');
                                                }
                                              }}
                                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 hover:bg-white/10"
                                            >
                                              <Share2 className="w-3.5 h-3.5" />
                                              <span>Bagikan</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setMediaCardMenuId(null);
                                                setLightboxMedia({
                                                  name: msg.imagePreviewLabel || 'Video buatan NawakAi',
                                                  url: resolvedVideoSrc,
                                                  downloadUrl: resolvedVideoDownload,
                                                  posterUrl: resolvedPosterSrc,
                                                  type: isWebpClip ? 'image' : 'video',
                                                  mimeType: isWebpClip ? 'image/webp' : 'video/mp4',
                                                  ratioLabel: msg.mediaAspectRatio,
                                                });
                                              }}
                                              className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 hover:bg-white/10"
                                            >
                                              <Maximize2 className="w-3.5 h-3.5" />
                                              <span>Perbesar</span>
                                            </button>
                                          </motion.div>
                                        )}
                                      </AnimatePresence>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-2 px-0.5">
                                  <span
                                    style={{ color: 'var(--md-on-surface-variant)' }}
                                    className="text-xs truncate"
                                  >
                                    {isWebpClip ? 'Klip HD WebP' : 'Video AI · 60fps'}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isActiveConvGenerating}
                                    onClick={() => regenerateAssistantMessage(activeConv!.id, msg.id)}
                                    style={{
                                      backgroundColor: 'var(--md-surface-container-high)',
                                      color: 'var(--md-on-surface)',
                                    }}
                                    className="min-h-[30px] px-2.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1 m3-pressable touch-manipulation disabled:opacity-40"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    <span>Buat ulang</span>
                                  </button>
                                </div>
                              </div>
                              );
                            })()}

                            {/* Cinematic Director Prompt Card Fallback (when videoProviderConfigured === false) */}
                            {msg.cinematicPromptCard && (
                              <div
                                style={{
                                  backgroundColor: 'var(--md-surface-container)',
                                  borderColor: 'var(--md-outline-variant)',
                                }}
                                className="rounded-[24px] border p-4 space-y-3 shadow-sm"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      style={{
                                        backgroundColor: 'var(--md-primary-container)',
                                        color: 'var(--md-on-primary-container)',
                                      }}
                                      className="w-9 h-9 rounded-2xl inline-flex items-center justify-center shrink-0"
                                    >
                                      <Clapperboard className="w-4 h-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <div className="font-display font-bold text-sm truncate">
                                        {msg.cinematicPromptCard.title}
                                      </div>
                                      <div
                                        style={{ color: 'var(--md-on-surface-variant)' }}
                                        className="text-[11px] font-mono"
                                      >
                                        {msg.cinematicPromptCard.aspectRatio} · {msg.cinematicPromptCard.fpsSpec}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div
                                  style={{
                                    backgroundColor: 'var(--md-surface-container-low)',
                                    borderColor: 'var(--md-outline-variant)',
                                  }}
                                  className="rounded-2xl border p-3 text-xs leading-relaxed whitespace-pre-wrap select-text"
                                >
                                  {msg.cinematicPromptCard.promptText}
                                </div>

                                <div className="flex flex-wrap items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      void triggerHapticLight(reducedMotion);
                                      const ok = await copyTextSafely(msg.cinematicPromptCard!.promptText);
                                      if (ok) flashInlineStatus('Prompt sutradara disalin.');
                                    }}
                                    style={{
                                      backgroundColor: 'var(--md-surface-container-high)',
                                      color: 'var(--md-on-surface)',
                                    }}
                                    className="min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Salin</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void triggerHapticLight(reducedMotion);
                                      addLibraryItem({
                                        title: `Prompt Video: ${msg.cinematicPromptCard!.title}`,
                                        kind: 'brief',
                                        sourceSurface: 'Ngobrol',
                                        sizeLabel: `${msg.cinematicPromptCard!.aspectRatio} · ${msg.cinematicPromptCard!.fpsSpec}`,
                                        content: msg.cinematicPromptCard!.promptText,
                                        conversationId: activeConv?.id,
                                      });
                                      flashInlineStatus('Prompt sutradara disimpan ke Pustaka.');
                                    }}
                                    style={{
                                      backgroundColor: 'var(--md-primary)',
                                      color: 'var(--md-on-primary)',
                                    }}
                                    className="min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
                                  >
                                    <BookmarkPlus className="w-3.5 h-3.5" />
                                    <span>Simpan</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {!msg.generatedImageUrl && !msg.generatedImagePreviewDataUrl && !msg.generatedVideoUrl && msg.imagePreviewLabel && (
                              <div className="py-1 flex items-center gap-2 bg-transparent">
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
                              <GeminiCodeBlock
                                language={msg.codeBlock.language}
                                code={msg.codeBlock.code}
                                onCopied={flashInlineStatus}
                              />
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
                                {msg.artifact.downloadUrl || msg.artifact.previewContent ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void downloadArtifactToDevice({
                                        url: msg.artifact?.downloadUrl,
                                        contentText: msg.artifact?.previewContent,
                                        fileName: msg.artifact?.title || 'Dokumen-NawakAi.pdf',
                                        mimeType:
                                          msg.artifact?.mimeType ||
                                          (msg.artifact?.format === 'pdf'
                                            ? 'application/pdf'
                                            : msg.artifact?.format === 'docx'
                                              ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                                              : msg.artifact?.format === 'xlsx'
                                                ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                                                : msg.artifact?.format === 'csv'
                                                  ? 'text/csv'
                                                  : 'text/markdown'),
                                        onToast: flashInlineStatus,
                                      })
                                    }
                                    style={{
                                      backgroundColor: 'var(--md-primary)',
                                      color: 'var(--md-on-primary)',
                                    }}
                                    className="min-h-[34px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 shrink-0 m3-pressable"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Unduh</span>
                                  </button>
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
                              if (stats.total === 0) return null;
                              return (
                                <div
                                  style={{ color: 'var(--md-on-surface-variant)' }}
                                  className="inline-flex items-center gap-1.5 text-xs font-medium pt-0.5 tabular-nums"
                                >
                                  <ListTodo
                                    style={{ color: 'var(--md-primary)' }}
                                    className="w-3.5 h-3.5 shrink-0"
                                  />
                                  <span>
                                    {stats.done}/{stats.total} selesai
                                  </span>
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

                            {/* Gemini Single-Row Minimalist Action Bar: 👍 👎 ↗ 📋 ⋯ on left + 🔊 Speaker on right */}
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
                                className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
                              >
                                <ThumbsUp className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const next = msg.feedback === 'dislike' ? null : 'dislike';
                                  setMessageFeedback(activeConv!.id, msg.id, next);
                                  if (next === 'dislike') {
                                    // Fase 3: 👎 menjadi kandidat dataset bila
                                    // consent memori opt-in aktif (dicek server).
                                    const prevPrompt = [...activeConv!.messages.slice(0, msgIdx)]
                                      .reverse()
                                      .find((m) => m.role === 'user')?.content;
                                    const payload = buildCorrectionPayload(prevPrompt, msg.content);
                                    if (payload) void bffClient.submitCorrection(payload).catch(() => {});
                                  }
                                }}
                                aria-label="Kurang sesuai"
                                style={{
                                  color:
                                    msg.feedback === 'dislike'
                                      ? 'var(--md-error)'
                                      : 'var(--md-on-surface-variant)',
                                }}
                                className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
                              >
                                <ThumbsDown className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => openShareConversationSheet(msg.id)}
                                aria-label="Bagikan tautan obrolan"
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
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
                                className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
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
                                className="w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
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
                                className="ml-auto w-9 h-9 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-transition m3-pressable touch-manipulation"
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
                                        setOpenMoreMsgId(null);
                                        openShareConversationSheet();
                                      }}
                                      className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                                    >
                                      <Share2
                                        style={{ color: 'var(--md-primary)' }}
                                        className="w-4 h-4 shrink-0"
                                      />
                                      <span className="truncate">Bagikan Tautan Obrolan</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMoreMsgId(null);
                                        regenerateAssistantMessage(activeConv!.id, msg.id);
                                      }}
                                      className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                                    >
                                      <RefreshCw
                                        style={{ color: 'var(--md-primary)' }}
                                        className="w-4 h-4 shrink-0"
                                      />
                                      <span className="truncate">Buat ulang respons</span>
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
                                      <Layers
                                        style={{ color: 'var(--md-primary)' }}
                                        className="w-4 h-4 shrink-0"
                                      />
                                      <span className="truncate">{t.navStudio}</span>
                                    </button>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>

                            {msgIdx === activeConv!.messages.length - 1 && !isActiveConvGenerating && (
                              <p
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-[12px] opacity-80 pt-0.5 pb-1"
                              >
                                {activeLanguage === 'en'
                                  ? 'NawakAi can make mistakes.'
                                  : 'NawakAi dapat membuat kesalahan.'}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Gemini-Style Progressive Step-by-Step Thinking Accordion while Generating */}
            <AnimatePresence initial={false}>
              {isActiveConvGenerating && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -2 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="py-1 space-y-2 bg-transparent"
                >
                  {(() => {
                    const totalSteps = liveThinkingSteps.length;
                    const safeActiveIdx =
                      totalSteps > 0
                        ? Math.min(Math.max(activeThinkingStepIndex, 0), totalSteps - 1)
                        : 0;
                    const activeStep = liveThinkingSteps[safeActiveIdx];
                    const revealedSteps = liveThinkingSteps.slice(0, safeActiveIdx + 1);

                    return (
                      <div className="space-y-3">
                        {(generatingToolMode === 'image' || generatingToolMode === 'video') && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs sm:text-[13px] font-semibold">
                              <Brain
                                style={{ color: 'var(--md-primary)' }}
                                className={`w-4 h-4 shrink-0 ${reducedMotion ? '' : 'animate-pulse'}`}
                              />
                              <span>
                                {activeThinkingStepIndex <= 0
                                  ? 'Menentukan pendekatan visual...'
                                  : generatingToolMode === 'video'
                                    ? 'Membuat klip animasi Anda...'
                                    : 'Membuat gambar Anda...'}
                              </span>
                            </div>
                            <div
                              style={{ borderColor: 'var(--md-outline-variant)' }}
                              className="nawak-media-shimmer w-full max-w-sm aspect-[4/3] rounded-[24px] border flex flex-col justify-end p-4"
                            >
                              <div className="relative z-10 flex items-center gap-2 text-xs font-medium opacity-75">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>
                                  {generatingToolMode === 'video'
                                    ? 'Merender klip & pencahayaan 60fps...'
                                    : 'Menyusun piksel & detail warna...'}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          aria-expanded={liveThinkingExpanded}
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            setLiveThinkingExpanded((prev) => !prev);
                          }}
                          style={{ color: 'var(--nawak-thinking-fg)' }}
                          className="inline-flex items-center gap-2 py-1 pr-2 rounded-lg text-xs sm:text-[13px] font-medium hover:opacity-100 transition-opacity touch-manipulation"
                        >
                          <span className="truncate">
                            {activeStep?.title || 'Memahami permintaan...'}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 shrink-0 opacity-80 transition-transform duration-200 ${
                              liveThinkingExpanded ? 'rotate-0' : '-rotate-90'
                            }`}
                          />
                        </button>

                        {liveThinkingExpanded && revealedSteps.length > 0 && (
                          <div className="relative pl-6 pt-0.5 space-y-2 before:content-[''] before:absolute before:left-[8px] before:top-1.5 before:bottom-1.5 before:w-[1.5px] before:bg-[var(--md-outline-variant)]">
                            {revealedSteps.map((step, idx) => {
                              const isCurrent = idx === safeActiveIdx;
                              return (
                                <motion.div
                                  key={step.id}
                                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: reducedMotion ? 0 : 0.18,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  style={{
                                    color: isCurrent
                                      ? 'var(--md-on-surface)'
                                      : 'var(--md-on-surface-variant)',
                                  }}
                                  className="relative text-xs leading-relaxed"
                                >
                                  <span
                                    style={{ backgroundColor: 'var(--md-background)' }}
                                    className="absolute -left-[24px] top-[2px] w-4 h-4 rounded-full flex items-center justify-center"
                                  >
                                    {isCurrent ? (
                                      <Loader2
                                        style={{ color: 'var(--md-primary)' }}
                                        className="w-3.5 h-3.5 animate-spin"
                                      />
                                    ) : (
                                      <Check
                                        style={{ color: 'var(--md-primary)' }}
                                        className="w-3 h-3 stroke-[2.4]"
                                      />
                                    )}
                                  </span>
                                  <div className={isCurrent ? 'font-medium' : 'opacity-90'}>
                                    {step.title}
                                  </div>
                                  {isCurrent && step.detail && (
                                    <div
                                      style={{ color: 'var(--md-on-surface-variant)' }}
                                      className="text-[11px] opacity-80 mt-0.5"
                                    >
                                      {step.detail}
                                    </div>
                                  )}
                                </motion.div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </motion.div>
              )}
            </AnimatePresence>

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Unified Fullscreen Media Lightbox Viewer & Interactive Image Editor */}
      <MediaLightboxViewer
        media={lightboxMedia}
        onClose={() => setLightboxMedia(null)}
        onOpenEditor={
          lightboxMedia && lightboxMedia.type === 'image' && activeConv
            ? () => {
                const targetUrl = lightboxMedia.url;
                const matchedMsg = activeConv.messages.find(
                  (m) =>
                    m.generatedImagePreviewDataUrl === targetUrl ||
                    resolveBffMediaUrl(m.generatedImageUrl) === targetUrl
                );
                setLightboxMedia(null);
                setEditorTarget({
                  conversationId: activeConv.id,
                  messageId: matchedMsg?.id,
                  title: lightboxMedia.name,
                  imageUrl: targetUrl,
                  downloadUrl: lightboxMedia.downloadUrl,
                });
              }
            : undefined
        }
      />

      <MediaEditorModal
        target={editorTarget}
        onClose={() => setEditorTarget(null)}
        onImageUpdated={(updated) => {
          if (editorTarget?.conversationId && editorTarget?.messageId) {
            updateChatMessageImage(editorTarget.conversationId, editorTarget.messageId, updated);
          }
        }}
      />

      <PhotoPickerModal
        open={photoPickerOpen}
        title="Pilih Foto & Koleksi"
        onClose={() => setPhotoPickerOpen(false)}
        onConfirm={(photo: PickedPhotoResult) => {
          const item: AttachmentItem = {
            id: `pick-${Date.now()}`,
            name: photo.name,
            type: 'image',
            mimeType: photo.mimeType,
            sizeLabel: 'Foto',
            previewSummary: 'Gambar lampiran',
            previewDataUrl: photo.dataUrl,
          };
          setAttachments((prev) => [...prev, item]);
          setPhotoPickerOpen(false);
          window.setTimeout(() => {
            lastFocusAtRef.current = Date.now();
            textareaRef.current?.focus({ preventScroll: true });
          }, 60);
        }}
        onOpenCamera={() => {
          setPhotoPickerOpen(false);
          void handleOpenCamera();
        }}
      />

      {/* In-View Rename Chat Modal */}
      <AnimatePresence>
        {renameModalOpen && activeConv && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={() => setRenameModalOpen(false)}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={reducedMotion ? false : { scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reducedMotion ? undefined : { scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                const clean = renameDraft.trim();
                if (!clean) return;
                renameConversation(activeConv.id, clean);
                setRenameModalOpen(false);
                flashInlineStatus('Nama obrolan diperbarui.');
              }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-sm rounded-[26px] border p-5 space-y-4 shadow-2xl"
            >
              <div className="font-display font-semibold text-base">
                {activeLanguage === 'en' ? 'Rename chat' : 'Ubah nama obrolan'}
              </div>
              <input
                type="text"
                autoFocus
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl border text-sm focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold nawak-row-interactive"
                >
                  {activeLanguage === 'en' ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="submit"
                  disabled={!renameDraft.trim()}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="px-4 py-2 rounded-full text-xs font-semibold disabled:opacity-40"
                >
                  {activeLanguage === 'en' ? 'Save' : 'Simpan'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* In-View Delete Chat Confirm Modal */}
      <AnimatePresence>
        {deleteConfirmOpen && activeConv && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={() => setDeleteConfirmOpen(false)}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reducedMotion ? undefined : { scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-sm rounded-[26px] border p-5 space-y-4 shadow-2xl"
            >
              <div className="font-display font-semibold text-base">
                {activeLanguage === 'en'
                  ? `Delete "${activeConv.title}"?`
                  : `Hapus "${activeConv.title}"?`}
              </div>
              <p
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs leading-relaxed"
              >
                {activeLanguage === 'en'
                  ? 'This conversation will be removed from your local history.'
                  : 'Percakapan ini akan dihapus permanen dari riwayat lokalmu.'}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold nawak-row-interactive"
                >
                  {activeLanguage === 'en' ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteConversation(activeConv.id);
                    setDeleteConfirmOpen(false);
                  }}
                  style={{
                    backgroundColor: 'var(--md-error)',
                    color: 'var(--md-on-error)',
                  }}
                  className="px-4 py-2 rounded-full text-xs font-semibold"
                >
                  {activeLanguage === 'en' ? 'Delete' : 'Hapus'}
                </button>
              </div>
            </motion.div>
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
                              extractedText: capExtractedText(lib.content).text,
                              extractionStatus: capExtractedText(lib.content).truncated
                                ? ('partial' as const)
                                : ('ready' as const),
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
                          onClick: () => {
                            setAttachSheetOpen(false);
                            setAttachSubPanel('none');
                            setPhotoPickerOpen(true);
                          },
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
                      {(
                        [
                          'research',
                          'image',
                          'video',
                          'pdf',
                          'summarize',
                          'studio',
                          'task_plan',
                          'canvas',
                          'learning',
                        ] as ComposerToolMode[]
                      ).map((mode) => {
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
                            <Bot className="w-[18px] h-[18px]" />
                          </span>
                          <div className="flex flex-col min-w-0"><div className="flex items-center gap-2 min-w-0">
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
                          <p className="text-[11px] leading-snug opacity-70 mt-0.5">
                            {SMART_AGENT_SUBTEXT}
                          </p>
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

      {/* Bottom Gemini-Style Dynamic Chatbox (with upward OLED gradient scrim during active chat) */}
      <div className="nawak-composer-dock nawak-composer-dock-scrim">
        <div
          data-expanded={isComposerExpanded ? 'true' : 'false'}
          className="nawak-composer-shell nawak-chat-column relative z-10"
        >
          {/* Floating Scroll-to-Bottom Button anchored smoothly above composer */}
          {hasMessages && (
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                userScrolledUpRef.current = false;
                setShowScrollToBottom(false);
                messagesEndRef.current?.scrollIntoView({
                  behavior: reducedMotion ? 'auto' : 'smooth',
                });
              }}
              aria-label="Gulir ke pesan terbaru"
              aria-hidden={!showScrollToBottom || attachSheetOpen}
              tabIndex={showScrollToBottom && !attachSheetOpen ? 0 : -1}
              style={{
                transform:
                  showScrollToBottom && !attachSheetOpen
                    ? 'translate3d(-50%, 0, 0) scale(1)'
                    : 'translate3d(-50%, 10px, 0) scale(0.86)',
                opacity: showScrollToBottom && !attachSheetOpen ? 1 : 0,
              }}
              className={`nawak-scroll-bottom-btn absolute left-1/2 -top-12 z-30 touch-manipulation ${
                showScrollToBottom && !attachSheetOpen
                  ? 'pointer-events-auto'
                  : 'pointer-events-none'
              }`}
            >
              <ArrowDown className="w-[18px] h-[18px] stroke-[1.9]" />
            </button>
          )}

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

          <div className="nawak-gpu-layer">
            {/* Stable Mode Switcher Pill: Ngobrol | Studio (Menyingkir mulus saat keyboard aktif agar pill saran tidak tertindih) */}
            {showModePill && (
              <div
                aria-hidden={collapseModePillForKeyboard}
                className={`flex justify-center transition-[max-height,opacity,margin] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  collapseModePillForKeyboard
                    ? 'max-h-0 opacity-0 mb-0 overflow-hidden pointer-events-none'
                    : 'max-h-12 opacity-100 mb-2.5'
                }`}
              >
                <motion.div
                  role="tablist"
                  aria-label="Ngobrol / Studio"
                  data-no-drawer-swipe="true"
                  onPanEnd={handlePillPanEnd}
                  className="pointer-events-auto nawak-gemini-pill-track relative grid grid-cols-2 items-center p-0.5 rounded-full select-none touch-pan-y cursor-grab active:cursor-grabbing"
                >
                  <span
                    aria-hidden="true"
                    style={{
                      transform:
                        pillMode === 'studio'
                          ? 'translate3d(100%, 0, 0)'
                          : 'translate3d(0%, 0, 0)',
                      transition: reducedMotion
                        ? 'none'
                        : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="nawak-gemini-pill-active pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full border"
                  />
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
                        tabIndex={collapseModePillForKeyboard ? -1 : 0}
                        onClick={() => handleSelectPillMode(tab.id)}
                        style={{ color: 'var(--md-on-surface)' }}
                        className={`relative z-10 px-3.5 py-1 rounded-full text-[12.5px] font-medium tracking-[0.01em] text-center transition-opacity duration-150 touch-manipulation ${
                          isActive ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </motion.div>
              </div>
            )}

            {/* Gemini-Style @ Mention Skill Popover */}
            {(() => {
              const mentionMatch = !isDictating ? inputText.match(/(?:^|\s)@([a-zA-Z0-9_-]*)$/) : null;
              if (!mentionMatch) return null;
              const handleSelectMention = (skill: MentionSkillItem) => {
                void triggerHapticLight(reducedMotion);
                if (skill.toolMode) {
                  setActiveToolMode(skill.toolMode);
                  setInputText((prev) =>
                    prev
                      .replace(/(?:^|\s)@([a-zA-Z0-9_-]*)$/, (m) => (m.startsWith(' ') ? ' ' : ''))
                      .replace(/^\s+/, '')
                  );
                } else {
                  setInputText((prev) => prev.replace(/@([a-zA-Z0-9_-]*)$/, `@${skill.tag} `));
                }
                window.setTimeout(() => {
                  textareaRef.current?.focus({ preventScroll: true });
                }, 20);
              };
              return <SkillMentionPopover query={mentionMatch[1] ?? ''} onSelect={handleSelectMention} />;
            })()}

            {/* Gemini-Style Editing User Message Banner */}
            {editingMessage && (
              <div
                style={{
                  backgroundColor:
                    'rgba(var(--md-surface-container-high-rgb), 0.94)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                  backdropFilter: 'blur(18px)',
                  WebkitBackdropFilter: 'blur(18px)',
                }}
                className="pointer-events-auto mb-2 px-3.5 py-2 rounded-2xl border flex items-center justify-between gap-3 shadow-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Pencil style={{ color: 'var(--md-primary)' }} className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-semibold truncate">Mengedit pesan</span>
                  <span
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs truncate hidden sm:inline"
                  >
                    · {editingMessage.originalContent}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setEditingMessage(null);
                    setInputText('');
                    setAttachments([]);
                    setActiveToolMode(null);
                  }}
                  style={{ color: 'var(--md-primary)' }}
                  className="text-xs font-semibold px-2 py-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 shrink-0 touch-manipulation"
                >
                  Batal
                </button>
              </div>
            )}

            {(coldStartMessage || inlineStatus) && (
              <div
                role="status"
                style={{
                  backgroundColor: '#1e1f20',
                  borderColor: coldStartMessage ? 'rgba(251, 191, 36, 0.35)' : 'var(--md-outline-variant)',
                  color: coldStartMessage ? '#FCD34D' : 'var(--md-on-surface)',
                }}
                className="pointer-events-auto mb-2 px-3.5 py-2 rounded-2xl border text-[12px] font-medium flex items-center gap-2"
              >
                {coldStartMessage ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                <span className="truncate">{coldStartMessage || inlineStatus}</span>
              </div>
            )}

            {/* Gemini Row: Detached '+' Circle on Left (items-center) + Expandable Solid Capsule on Right */}
            {isDictating ? (
              <div className="pointer-events-auto">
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
              </div>
            ) : (
              <div className="flex items-end gap-2.5 w-full min-w-0">
                <button
                  type="button"
                  onClick={handleToggleAttachSheet}
                  data-focused={isComposerFocused ? 'true' : 'false'}
                  aria-label={attachSheetOpen ? t.closeLabel : t.attachFile}
                  aria-expanded={attachSheetOpen}
                  style={
                    attachSheetOpen
                      ? {
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                        }
                      : {
                          color: 'var(--md-on-surface)',
                        }
                  }
                  className="pointer-events-auto self-end nawak-plus-detached inline-flex items-center justify-center shrink-0 touch-manipulation"
                >
                  <Plus
                    style={{
                      transform: attachSheetOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                      transition: reducedMotion
                        ? 'none'
                        : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="w-6 h-6 stroke-[1.9]"
                  />
                </button>

                <div
                  ref={composerBoxRef}
                  data-no-drawer-swipe="true"
                  data-focused={isComposerFocused ? 'true' : 'false'}
                  data-expanded={isComposerExpanded ? 'true' : 'false'}
                  onClick={(e) => {
                    if (!(e.target instanceof HTMLElement && e.target.closest('button, a, input, textarea'))) {
                      manualKeyboardDismissedRef.current = false;
                      lastFocusAtRef.current = Date.now();
                      textareaRef.current?.focus({ preventScroll: true });
                    }
                  }}
                  onFocus={() => {
                    manualKeyboardDismissedRef.current = false;
                    lastFocusAtRef.current = Date.now();
                    setIsComposerFocused(true);
                  }}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setIsComposerFocused(false);
                      manualKeyboardDismissedRef.current = true;
                    }
                  }}
                  style={{ color: 'var(--md-on-surface)' }}
                  className="pointer-events-auto nawak-composer-capsule flex-1 min-w-0 flex flex-col justify-center overflow-hidden"
                >
                  {/* Compact Attachment & Active Tool Strip (only when non-empty) */}
                  {(attachments.length > 0 || activeToolMode !== null) && (
                    <div
                      data-no-drawer-swipe="true"
                      className="flex items-center gap-2 overflow-x-auto pb-1.5"
                    >
                      {activeToolMode && (
                        <span
                          style={{
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }}
                          className="shrink-0 inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium"
                        >
                          <span className="shrink-0">{toolModeMeta[activeToolMode].icon}</span>
                          <span className="truncate max-w-[140px]">{toolModeMeta[activeToolMode].label}</span>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setActiveToolMode(null);
                            }}
                            aria-label={t.removeAttachment}
                            className="w-5 h-5 rounded-full hover:bg-black/10 inline-flex items-center justify-center shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )}
                      {attachments.map((att) => (
                        <AttachmentPill
                          key={att.id}
                          attachment={att}
                          removeLabel={`${t.removeAttachment} ${att.name}`}
                          onRemove={() =>
                            setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                          }
                          onPreviewImage={(name, url) =>
                            setLightboxMedia({ name, url, type: 'image' })
                          }
                        />
                      ))}
                    </div>
                  )}

                  {/* Single Horizontal Inline Row: Auto-grow Textarea + [Mic/Send/Stop] anchored at bottom */}
                  <div className="flex items-end gap-1.5 w-full min-w-0">
                    <div className="relative flex-1 min-w-0">
                      {inputText.length === 0 && (
                        <span
                          aria-hidden="true"
                          className="nawak-composer-placeholder pointer-events-none absolute overflow-hidden"
                        >
                          <span className="block w-full truncate">{t.composerPlaceholder}</span>
                        </span>
                      )}
                      <textarea
                        ref={textareaRef}
                        rows={1}
                        enterKeyHint="enter"
                        value={inputText}
                        onPointerDown={() => {
                          manualKeyboardDismissedRef.current = false;
                        }}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          const completedMention = nextVal.match(
                            /(?:^|\s)@(risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\s+/i
                          );
                          if (completedMention) {
                            const mode = SKILL_TAG_TO_MODE[completedMention[1].toLowerCase()];
                            if (mode) {
                              setActiveToolMode(mode);
                              const stripped = nextVal
                                .replace(
                                  /(?:^|\s)@(?:risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\s+/gi,
                                  ' '
                                )
                                .replace(/^\s+/, '');
                              setInputText(stripped);
                              return;
                            }
                          }
                          setInputText(nextVal);
                        }}
                        onKeyDown={(e) =>
                          handleComposerTextareaKeyDown(e, handleSend, settings.enterToSend)
                        }
                        placeholder=""
                        aria-label={t.composerPlaceholder}
                        style={{ height: '42px' }}
                        className="nawak-composer-textarea relative z-10 w-full block bg-transparent resize-none min-h-[42px] max-h-[148px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center shrink-0">
                      {isActiveConvGenerating ? (
                        <button
                          type="button"
                          onClick={() => cancelReplyGeneration(activeConv?.id)}
                          aria-label="Hentikan respons"
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center shrink-0 shadow-sm transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 hover:opacity-95 touch-manipulation"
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
                          className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center shrink-0 shadow-sm transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 hover:opacity-95 touch-manipulation"
                        >
                          <ArrowUp className="w-5 h-5 stroke-[2.25]" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleMicToggle}
                          aria-label="Dikte suara"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="w-[42px] h-[42px] rounded-full nawak-row-interactive inline-flex items-center justify-center shrink-0 hover:opacity-100 transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 touch-manipulation"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-[20px] h-[20px]"
                            aria-hidden="true"
                          >
                            <rect x="9" y="3" width="6" height="10" rx="3" />
                            <path d="M5 10a7 7 0 0 0 14 0" />
                            <line x1="12" y1="17" x2="12" y2="21" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gemini-Style Floating Long-Press Pill Menu (Salin & Edit) for User Bubbles */}
      <AnimatePresence>
        {userBubbleMenu && (
          <>
            <div
              onClick={() => setUserBubbleMenu(null)}
              onContextMenu={(e) => e.preventDefault()}
              className="fixed inset-0 z-50 bg-transparent"
            />
            <motion.div
              role="menu"
              aria-label="Aksi pesan pengguna"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.92, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.92, y: 4 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{
                top: `${userBubbleMenu.top}px`,
                right: `${userBubbleMenu.right}px`,
                backgroundColor: 'rgba(28, 30, 35, 0.96)',
                color: '#F5F6FA',
                borderColor: 'rgba(255, 255, 255, 0.14)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                boxShadow: '0 10px 28px -6px rgba(0, 0, 0, 0.45)',
              }}
              className="fixed z-50 rounded-full border px-1.5 py-1 flex items-center gap-0.5"
            >
              <button
                type="button"
                role="menuitem"
                onClick={async () => {
                  void triggerHapticLight(reducedMotion);
                  await copyTextSafely(userBubbleMenu.content);
                  flashInlineStatus('Tersalin');
                  setUserBubbleMenu(null);
                }}
                className="min-h-[36px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 hover:bg-white/10 active:bg-white/15 m3-transition touch-manipulation"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin</span>
              </button>
              <span
                aria-hidden="true"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
                className="w-px h-4"
              />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  const menu = userBubbleMenu;
                  setUserBubbleMenu(null);
                  setEditingMessage({
                    id: menu.messageId,
                    originalContent: menu.content,
                    attachments: menu.attachments,
                    toolMode: menu.toolMode ?? null,
                  });
                  setInputText(menu.content);
                  if (menu.attachments && menu.attachments.length > 0) {
                    setAttachments(menu.attachments);
                  }
                  if (menu.toolMode) {
                    setActiveToolMode(menu.toolMode);
                  }
                  manualKeyboardDismissedRef.current = false;
                  window.requestAnimationFrame(() => {
                    const el = textareaRef.current;
                    if (!el) return;
                    lastFocusAtRef.current = Date.now();
                    el.focus({ preventScroll: true });
                    el.setSelectionRange(menu.content.length, menu.content.length);
                  });
                }}
                className="min-h-[36px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 hover:bg-white/10 active:bg-white/15 m3-transition touch-manipulation"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ShareLinkSheet
        open={shareSheetOpen}
        onClose={() => {
          setShareSheetOpen(false);
          setShareSheetFocusMsgId(null);
        }}
        surface="ngobrol"
        conversationId={activeConv?.id ?? null}
        title={activeConv?.title || t.navNgobrol}
        messages={shareSheetMessages}
        reducedMotion={reducedMotion}
      />
    </div>
  );
};
