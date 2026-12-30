import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  AudioLines,
  Check,
  Code2,
  Download,
  FileText,
  Clapperboard,
  Film,
  ImagePlus,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  SquarePen,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { isUntouchedEmptyConversation, useApp } from '../state/AppContext';
import { resolveBffMediaUrl } from '../services/bffClient';
import type { RouteId } from '../types/nawakai';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';
import { COPY, SPEECH_LOCALES } from '../utils/i18n';
import { copyTextSafely, triggerHapticLight } from '../utils/nativeBridge';
import {
  shouldHandleDrawerOpenSwipe,
  type DrawerSwipeCheckInput,
} from '../utils/android17Stabilization';
import { NawakAppIcon } from './MascotAvatar';
import { OfflineIndicator } from './PWAInstallBanner';

export { shouldHandleDrawerOpenSwipe, type DrawerSwipeCheckInput };

interface GlobalSearchSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface AppShellProps {
  children: React.ReactNode;
}

function NavHomeIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" clipRule="evenodd" d="M13.65 3.63C12.69 2.85 11.31 2.85 10.35 3.63L4.84 8.13C4.05 8.78 3.6 9.74 3.6 10.76V17.2C3.6 19.19 5.21 20.8 7.2 20.8H16.8C18.79 20.8 20.4 19.19 20.4 17.2V10.76C20.4 9.74 19.95 8.78 19.16 8.13L13.65 3.63ZM12 13.2C11.42 13.2 10.95 13.67 10.95 14.25V16.65C10.95 17.23 11.42 17.7 12 17.7C12.58 17.7 13.05 17.23 13.05 16.65V14.25C13.05 13.67 12.58 13.2 12 13.2Z" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.2 10.7C4.2 9.85 4.58 9.05 5.24 8.51L10.35 4.33C11.31 3.55 12.69 3.55 13.65 4.33L18.76 8.51C19.42 9.05 19.8 9.85 19.8 10.7V17.2C19.8 18.86 18.46 20.2 16.8 20.2H7.2C5.54 20.2 4.2 18.86 4.2 17.2V10.7Z" />
      <line x1="12" y1="14.2" x2="12" y2="16.8" />
    </svg>
  );
}

function PinnedMark({ label }: { label: string }) {
  return (
    <Pin
      aria-label={label}
      style={{ color: 'var(--md-primary)' }}
      className="w-[14px] h-[14px] shrink-0"
      strokeWidth={2}
    />
  );
}

function NavLibraryIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="3.5" y="4.2" width="3" height="15.6" rx="1.5" />
        <rect x="7.8" y="4.2" width="3" height="15.6" rx="1.5" />
        <rect x="12.1" y="4.2" width="3" height="15.6" rx="1.5" />
        <rect x="16.6" y="4.2" width="3" height="15.6" rx="1.5" transform="rotate(-14 18.1 12)" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="5" y1="5" x2="5" y2="19" />
      <line x1="9" y1="5" x2="9" y2="19" />
      <line x1="13" y1="5" x2="13" y2="19" />
      <line x1="16.4" y1="5.2" x2="19.6" y2="18.8" />
    </svg>
  );
}

function NavSkillsIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M7.2 3.2L11 7L7.2 10.8L3.4 7Z" />
        <path d="M16.8 3.4L20.6 10.2H13Z" />
        <rect x="3.9" y="13.4" width="6.6" height="6.6" rx="1.6" />
        <circle cx="16.8" cy="16.7" r="3.4" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.2 3.8L10.4 7L7.2 10.2L4 7Z" />
      <path d="M16.8 4L20.1 9.8H13.5Z" />
      <rect x="4.3" y="13.8" width="5.8" height="5.8" rx="1.3" />
      <circle cx="16.8" cy="16.7" r="3" />
    </svg>
  );
}

function NavTasksIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="2.8" y="3.8" width="18.4" height="16.4" rx="5.5" />
        <path d="M5.6 12.5H8.1L9.9 7.8L12.9 16.2L15 10.9L16.3 12.5H18.4" fill="none" stroke="var(--md-navigation-selected, #141418)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12.5H6.8L9.2 6.5L13.2 17.5L15.8 10.5L17.4 12.5H21" />
    </svg>
  );
}

function NavHistoryIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" clipRule="evenodd" d="M12 3C7.03 3 3 7.03 3 12C3 16.97 7.03 21 12 21C16.97 21 21 16.97 21 12C21 7.03 16.97 3 12 3ZM12.85 7.75C12.85 7.28 12.47 6.9 12 6.9C11.53 6.9 11.15 7.28 11.15 7.75V12.2C11.15 12.51 11.32 12.79 11.59 12.94L15.1 14.9C15.51 15.13 16.03 14.98 16.26 14.57C16.49 14.16 16.34 13.64 15.93 13.41L12.85 11.7V7.75Z" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 12A8.5 8.5 0 1 0 6 5.98L3.5 8.5" />
      <path d="M3.5 4.2V8.5H7.8" />
      <path d="M12 7.5V12L15 13.8" />
    </svg>
  );
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    route,
    navigate,
    drawerOpen,
    setDrawerOpen,
    accountSheetOpen,
    setAccountSheetOpen,
    settingsSection,
    settingsDetailOpen,
    onboarding,
    activeLanguage,
    activeThemeResolved,
    reducedMotion,
    setThemeMode,
    conversations,
    activeConversationId,
    setActiveConversationId,
    projects,
    activeProjectId,
    setActiveProjectId,
    setStudioViewMode,
    studioViewMode,
    generatingByConvId,
    library,
    createNewChat,
    togglePinConversation,
    renameConversation,
    archiveConversation,
    deleteConversation,
    renameStudioProject,
    togglePinStudioProject,
    archiveStudioProject,
    deleteStudioProject,
    setDraftComposerText,
    previewArtifact,
    setPreviewArtifact,
    tasks,
    settings,
    updateSettings,
    registerBackInterceptor,
  } = useApp();

  const [pinnedExpanded, setPinnedExpanded] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [globalSearchTab, setGlobalSearchTab] = useState<'all' | 'chats' | 'images' | 'documents'>('all');
  const [globalSearchListening, setGlobalSearchListening] = useState(false);
  const globalSearchInputRef = useRef<HTMLInputElement | null>(null);
  const globalSearchRecognitionRef = useRef<GlobalSearchSpeechRecognition | null>(null);
  const [longPressConvId, setLongPressConvId] = useState<string | null>(null);
  const [convMenu, setConvMenu] = useState<{
    kind: 'conv' | 'studio';
    id: string;
    title: string;
    pinned: boolean;
    top: number;
    left: number;
    placeAbove: boolean;
  } | null>(null);
  const [renameModal, setRenameModal] = useState<{
    kind: 'conv' | 'studio';
    id: string;
    title: string;
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);
  const [artifactCopyState, setArtifactCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [artifactDownloadMsg, setArtifactDownloadMsg] = useState<string | null>(null);
  const [voiceSearchHint, setVoiceSearchHint] = useState<string | null>(null);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setLongPressConvId(null);
  };

  const startLongPress = (
    e: React.PointerEvent<HTMLElement>,
    item: { id: string; title: string; pinned?: boolean },
    kind: 'conv' | 'studio' = 'conv'
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearLongPressTimer();
    longPressTriggeredRef.current = false;
    longPressOriginRef.current = { x: e.clientX, y: e.clientY };
    setLongPressConvId(`${kind}:${item.id}`);
    const targetEl = e.currentTarget;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setLongPressConvId(null);
      void triggerHapticLight(reducedMotion);
      const rect = targetEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const placeAbove = rect.bottom > vh - 260;
      setConvMenu({
        kind,
        id: item.id,
        title: item.title,
        pinned: Boolean(item.pinned),
        top: placeAbove ? Math.max(16, rect.top - 8) : Math.min(vh - 240, rect.bottom + 6),
        left: Math.max(12, Math.min(rect.left + 8, Math.max(12, drawerWidth - 236))),
        placeAbove,
      });
    }, 380);
  };

  const moveLongPress = (e: React.PointerEvent<HTMLElement>) => {
    const orig = longPressOriginRef.current;
    if (!orig) return;
    if (Math.hypot(e.clientX - orig.x, e.clientY - orig.y) > 8) {
      clearLongPressTimer();
    }
  };
  const [drawerWidth, setDrawerWidth] = useState(() =>
    typeof window !== 'undefined' ? Math.min(Math.round(window.innerWidth * 0.85), 320) : 304
  );
  const [isDraggingDrawer, setIsDraggingDrawer] = useState(false);
  const drawerX = useMotionValue(
    typeof window !== 'undefined' ? -Math.min(Math.round(window.innerWidth * 0.85), 320) : -304
  );
  const scrimOpacity = useTransform(drawerX, [-drawerWidth, 0], [0, 1]);

  const swipeStateRef = useRef<{
    active: boolean;
    mode: 'pending' | 'dragging' | 'ignored';
    direction: 'open' | 'close';
    startX: number;
    startY: number;
    lastX: number;
    startTime: number;
  }>({
    active: false,
    mode: 'ignored',
    direction: 'open',
    startX: 0,
    startY: 0,
    lastX: 0,
    startTime: 0,
  });

  const t = COPY[activeLanguage];

  useEffect(() => {
    const updateWidth = () => {
      const next = Math.min(Math.round(window.innerWidth * 0.85), 320);
      setDrawerWidth(next);
      if (!drawerOpen && !isDraggingDrawer) {
        drawerX.set(-next);
      }
    };
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [drawerOpen, isDraggingDrawer, drawerX]);

  useEffect(() => {
    if (isDraggingDrawer) return;
    const target = drawerOpen ? 0 : -drawerWidth;
    if (reducedMotion) {
      drawerX.set(target);
      return;
    }
    const controls = animate(drawerX, target, {
      type: 'spring',
      stiffness: 540,
      damping: 40,
      mass: 0.7,
    });
    return () => controls.stop();
  }, [drawerOpen, drawerWidth, isDraggingDrawer, reducedMotion, drawerX]);

  const pendingApprovals = tasks.filter((tk) => tk.status === 'Waiting for approval').length;

  useEffect(() => {
    if (!renameModal && !convMenu && !globalSearchOpen) return;
    const onLocalEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (renameModal) setRenameModal(null);
        else if (convMenu) setConvMenu(null);
        else if (globalSearchOpen) {
          setGlobalSearchOpen(false);
          setGlobalSearchQuery('');
        }
      }
    };
    window.addEventListener('keydown', onLocalEscape);
    return () => window.removeEventListener('keydown', onLocalEscape);
  }, [renameModal, convMenu, globalSearchOpen]);

  useEffect(() => {
    if (!renameModal && !convMenu && !globalSearchOpen) return;
    return registerBackInterceptor(() => {
      if (renameModal) {
        setRenameModal(null);
        return true;
      }
      if (convMenu) {
        setConvMenu(null);
        return true;
      }
      if (globalSearchOpen) {
        setGlobalSearchOpen(false);
        setGlobalSearchQuery('');
        return true;
      }
      return false;
    });
  }, [renameModal, convMenu, globalSearchOpen, registerBackInterceptor]);

  useEffect(() => {
    if (!globalSearchOpen) {
      if (globalSearchRecognitionRef.current) {
        try {
          globalSearchRecognitionRef.current.stop();
        } catch {
          // ignore
        }
        globalSearchRecognitionRef.current = null;
      }
      setGlobalSearchListening(false);
      return;
    }
    const timer = window.setTimeout(() => {
      globalSearchInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [globalSearchOpen]);

  useEffect(() => {
    if (!drawerOpen) {
      setAccountSheetOpen(false);
      setConvMenu(null);
      clearLongPressTimer();
    }
  }, [drawerOpen]);

  const shouldIgnoreDrawerSwipe = (clientX: number, target: EventTarget | null): boolean => {
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : 390;
    let inIgnoredTarget = false;
    if (target instanceof HTMLElement) {
      if (
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"], [data-no-drawer-swipe="true"], .nawak-snap-carousel, [role="tablist"]'
        )
      ) {
        inIgnoredTarget = true;
      } else {
        let node: HTMLElement | null = target;
        while (node) {
          const style = window.getComputedStyle(node);
          if (
            (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
            node.scrollWidth > node.clientWidth + 4 &&
            node.scrollLeft > 2
          ) {
            inIgnoredTarget = true;
            break;
          }
          node = node.parentElement;
        }
      }
    }
    return !shouldHandleDrawerOpenSwipe({
      clientX,
      viewportWidth: viewportW,
      inIgnoredTarget,
    });
  };

  const beginOpenSwipe = (clientX: number, clientY: number, target: EventTarget | null) => {
    if (typeof window !== 'undefined' && window.innerWidth >= 840) return;
    if (drawerOpen) return;
    // Di Pengaturan/Profil swipe tepi kiri adalah gesture Back Android
    // (satu tingkat hierarki), bukan buka drawer — cegah konflik gesture.
    if (route === 'settings' || route === 'profile') return;
    if (shouldIgnoreDrawerSwipe(clientX, target)) return;
    swipeStateRef.current = {
      active: true,
      mode: 'pending',
      direction: 'open',
      startX: clientX,
      startY: clientY,
      lastX: clientX,
      startTime: performance.now(),
    };
  };

  const beginCloseSwipe = (clientX: number, clientY: number) => {
    if (typeof window !== 'undefined' && window.innerWidth >= 840) return;
    if (!drawerOpen) return;
    swipeStateRef.current = {
      active: true,
      mode: 'pending',
      direction: 'close',
      startX: clientX,
      startY: clientY,
      lastX: clientX,
      startTime: performance.now(),
    };
  };

  const moveSwipe = (clientX: number, clientY: number) => {
    const st = swipeStateRef.current;
    if (!st.active || st.mode === 'ignored') return;
    const dx = clientX - st.startX;
    const dy = clientY - st.startY;
    st.lastX = clientX;

    if (st.mode === 'pending') {
      if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        st.mode = 'ignored';
        return;
      }
      if (st.direction === 'open' && dx > 10 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        st.mode = 'dragging';
        setIsDraggingDrawer(true);
      } else if (st.direction === 'close' && dx < -10 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        st.mode = 'dragging';
        setIsDraggingDrawer(true);
      }
    }

    if (st.mode === 'dragging') {
      if (st.direction === 'open') {
        const nextX = Math.max(-drawerWidth, Math.min(0, -drawerWidth + (dx - 8)));
        drawerX.set(nextX);
      } else {
        const nextX = Math.max(-drawerWidth, Math.min(0, dx + 8));
        drawerX.set(nextX);
      }
    }
  };

  const endSwipe = () => {
    const st = swipeStateRef.current;
    if (!st.active) return;
    const wasDragging = st.mode === 'dragging';
    const dx = st.lastX - st.startX;
    const dt = Math.max(16, performance.now() - st.startTime);
    const vx = dx / dt;
    st.active = false;
    st.mode = 'ignored';

    if (!wasDragging) return;
    const progress = (drawerWidth + drawerX.get()) / drawerWidth;
    setIsDraggingDrawer(false);

    if (st.direction === 'open') {
      const shouldOpen = progress > 0.3 || vx > 0.35;
      if (shouldOpen) {
        void triggerHapticLight(reducedMotion);
        setDrawerOpen(true);
      } else if (!reducedMotion) {
        animate(drawerX, -drawerWidth, {
          type: 'spring',
          stiffness: 540,
          damping: 40,
          mass: 0.7,
        });
      } else {
        drawerX.set(-drawerWidth);
      }
    } else {
      const shouldClose = progress < 0.72 || vx < -0.35;
      if (shouldClose) {
        setDrawerOpen(false);
      } else if (!reducedMotion) {
        animate(drawerX, 0, {
          type: 'spring',
          stiffness: 540,
          damping: 40,
          mass: 0.7,
        });
      } else {
        drawerX.set(0);
      }
    }
  };

  const activeConversations = useMemo(
    () => conversations.filter((c) => !c.archived && !isUntouchedEmptyConversation(c)),
    [conversations]
  );

  const pinnedConversations = useMemo(
    () => activeConversations.filter((c) => c.pinned),
    [activeConversations]
  );

  const pinnedStudioProjects = useMemo(
    () =>
      projects.filter(
        (p) => !p.archived && p.pinned && (p.files.length > 0 || p.goal.trim().length > 0)
      ),
    [projects]
  );

  const pinnedItems = useMemo(
    () => [
      ...pinnedConversations.map((conv) => ({ kind: 'conv' as const, id: conv.id, conv })),
      ...pinnedStudioProjects.map((proj) => ({ kind: 'studio' as const, id: proj.id, proj })),
    ],
    [pinnedConversations, pinnedStudioProjects]
  );

  const visiblePinnedItems = useMemo(
    () => (pinnedExpanded ? pinnedItems : pinnedItems.slice(0, 3)),
    [pinnedItems, pinnedExpanded]
  );

  const recentConversations = useMemo(
    () => activeConversations.filter((c) => !c.pinned),
    [activeConversations]
  );

  const recentStudioProjects = useMemo(
    () =>
      projects
        .filter((p) => !p.archived && !p.pinned && (p.files.length > 0 || p.goal.trim().length > 0))
        .slice(0, 12),
    [projects]
  );

  const isEnUi = activeLanguage === 'en';

  const searchableFiles = useMemo(() => {
    interface GlobalFileItem {
      id: string;
      title: string;
      subtitle: string;
      category: 'images' | 'documents';
      typeBadge: string;
      fileKind: 'image' | 'pdf' | 'code' | 'doc';
      thumbnailUrl?: string;
      conversationId?: string;
      searchBlob: string;
    }

    const items: GlobalFileItem[] = [];
    const seen = new Set<string>();

    for (const conv of activeConversations) {
      for (let i = conv.messages.length - 1; i >= 0; i -= 1) {
        const msg = conv.messages[i];
        if (msg.generatedImageUrl || msg.generatedImagePreviewDataUrl) {
          const title =
            msg.imagePreviewLabel ||
            (isEnUi ? 'Generated Image' : 'Gambar Hasil AI');
          const key = `gen:${msg.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            items.push({
              id: key,
              title,
              subtitle: `${isEnUi ? 'Image' : 'Gambar'} · ${conv.title}`,
              category: 'images',
              typeBadge: isEnUi ? 'Image' : 'Gambar',
              fileKind: 'image',
              thumbnailUrl:
                msg.generatedImagePreviewDataUrl || resolveBffMediaUrl(msg.generatedImageUrl),
              conversationId: conv.id,
              searchBlob: `${title} ${conv.title} ${msg.content} gambar image`.toLowerCase(),
            });
          }
        }
        if (msg.attachments?.length) {
          for (const att of msg.attachments) {
            const isImg = att.type === 'image';
            const badge = isImg
              ? isEnUi
                ? 'Image'
                : 'Gambar'
              : att.type === 'pdf'
                ? 'PDF'
                : att.type === 'code'
                  ? isEnUi
                    ? 'Code'
                    : 'Kode'
                  : isEnUi
                    ? 'Document'
                    : 'Dokumen';
            const key = `att:${conv.id}:${att.id}`;
            if (!seen.has(key)) {
              seen.add(key);
              items.push({
                id: key,
                title: att.name,
                subtitle: `${badge}${att.sizeLabel ? ` · ${att.sizeLabel}` : ''} · ${conv.title}`,
                category: isImg ? 'images' : 'documents',
                typeBadge: badge,
                fileKind: att.type,
                thumbnailUrl: isImg ? att.previewDataUrl : undefined,
                conversationId: conv.id,
                searchBlob: `${att.name} ${att.previewSummary} ${conv.title} ${badge}`.toLowerCase(),
              });
            }
          }
        }
        if (msg.artifact) {
          const isImg = msg.artifact.kind === 'image';
          const badge = isImg
            ? isEnUi
              ? 'Image'
              : 'Gambar'
            : msg.artifact.kind === 'code'
              ? isEnUi
                ? 'Code'
                : 'Kode'
              : msg.artifact.format?.toUpperCase() || (isEnUi ? 'Document' : 'Dokumen');
          const key = `art:${msg.artifact.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            items.push({
              id: key,
              title: msg.artifact.title,
              subtitle: `${badge} · ${conv.title}`,
              category: isImg ? 'images' : 'documents',
              typeBadge: badge,
              fileKind: isImg ? 'image' : msg.artifact.kind === 'code' ? 'code' : 'doc',
              conversationId: conv.id,
              searchBlob: `${msg.artifact.title} ${msg.artifact.summary} ${conv.title} ${badge}`.toLowerCase(),
            });
          }
        }
      }
    }

    for (const lib of library) {
      const isImg = lib.kind === 'image';
      const key = `lib:${lib.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        const badge = isImg
          ? isEnUi
            ? 'Image'
            : 'Gambar'
          : lib.kind === 'code'
            ? isEnUi
              ? 'Code'
              : 'Kode'
            : isEnUi
              ? 'Document'
              : 'Dokumen';
        items.push({
          id: key,
          title: lib.title,
          subtitle: `${badge} · ${lib.sizeLabel} · Library`,
          category: isImg ? 'images' : 'documents',
          typeBadge: badge,
          fileKind: isImg ? 'image' : lib.kind === 'code' ? 'code' : 'doc',
          searchBlob: `${lib.title} ${lib.content} ${badge} library`.toLowerCase(),
        });
      }
    }

    return items;
  }, [activeConversations, library, isEnUi]);

  const globalSearchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();

    const filteredFiles = searchableFiles.filter((file) => {
      if (globalSearchTab === 'images' && file.category !== 'images') return false;
      if (globalSearchTab === 'documents' && file.category !== 'documents') return false;
      if (globalSearchTab === 'chats') return false;
      if (!q) return true;
      return file.searchBlob.includes(q);
    });

    if (!q) {
      return {
        files: filteredFiles.slice(0, 18),
        chats: activeConversations.slice(0, 12).map((conv) => ({
          conv,
          snippet: conv.previewText || (isEnUi ? 'Tap to continue chat' : 'Ketuk untuk membuka obrolan'),
        })),
      };
    }

    const matchedChats: { conv: (typeof activeConversations)[number]; snippet: string }[] = [];
    if (globalSearchTab === 'all' || globalSearchTab === 'chats') {
      for (const conv of activeConversations) {
        const titleHit = conv.title.toLowerCase().includes(q);
        let snippet = '';
        for (const msg of conv.messages) {
          const text = msg.content || '';
          const idx = text.toLowerCase().indexOf(q);
          if (idx !== -1) {
            const start = Math.max(0, idx - 26);
            const end = Math.min(text.length, idx + q.length + 54);
            snippet = `${start > 0 ? '…' : ''}${text.slice(start, end).replace(/\s+/g, ' ').trim()}${end < text.length ? '…' : ''}`;
            break;
          }
          const attHit = msg.attachments?.find((a) => a.name.toLowerCase().includes(q));
          if (attHit) {
            snippet = attHit.name;
            break;
          }
          if (msg.artifact?.title.toLowerCase().includes(q)) {
            snippet = msg.artifact.title;
            break;
          }
        }
        if (titleHit || snippet || conv.previewText.toLowerCase().includes(q)) {
          matchedChats.push({
            conv,
            snippet:
              snippet ||
              conv.previewText ||
              (isEnUi ? 'Matched conversation' : 'Cocok di judul obrolan'),
          });
        }
      }
    }

    return {
      files: filteredFiles,
      chats: matchedChats,
    };
  }, [activeConversations, searchableFiles, globalSearchQuery, globalSearchTab, isEnUi]);

  const toggleGlobalSearchMic = () => {
    void triggerHapticLight(reducedMotion);
    if (globalSearchListening && globalSearchRecognitionRef.current) {
      try {
        globalSearchRecognitionRef.current.stop();
      } catch {
        // ignore
      }
      setGlobalSearchListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => GlobalSearchSpeechRecognition;
      webkitSpeechRecognition?: new () => GlobalSearchSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      globalSearchInputRef.current?.focus();
      const hint = isEnUi
        ? 'Voice search is unavailable on this browser.'
        : 'Pencarian suara belum didukung di browser ini.';
      setVoiceSearchHint(hint);
      window.setTimeout(() => setVoiceSearchHint((prev) => (prev === hint ? null : prev)), 2600);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = SPEECH_LOCALES[activeLanguage] || 'id-ID';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const result = event.results?.[0]?.[0]?.transcript;
        if (result) setGlobalSearchQuery(result);
      };
      rec.onerror = () => setGlobalSearchListening(false);
      rec.onend = () => {
        setGlobalSearchListening(false);
        globalSearchRecognitionRef.current = null;
      };
      globalSearchRecognitionRef.current = rec;
      setGlobalSearchListening(true);
      rec.start();
    } catch {
      setGlobalSearchListening(false);
      globalSearchInputRef.current?.focus();
    }
  };

  // Kreasi: kartu Material 3 Expressive — wadah ikon identik 48x48 radius 16
  // (squircle seragam), warna cerah primary/secondary/tertiary palet aktif.
  const drawerCreativeItems: {
    id: RouteId; label: string; sublabel: string; icon: React.ReactNode;
    container: string; onContainer: string; chip: string; onChip: string;
  }[] = [
    {
      id: 'images',
      label: t.navImages,
      sublabel: 'Gambar',
      icon: <ImagePlus className="w-5 h-5" strokeWidth={2.1} />,
      container: 'var(--md-primary-container)',
      onContainer: 'var(--md-on-primary-container)',
      chip: 'var(--md-primary)',
      onChip: 'var(--md-on-primary)',
    },
    {
      id: 'videos',
      label: t.navVideos,
      sublabel: 'Video',
      icon: <Clapperboard className="w-5 h-5" strokeWidth={2.1} />,
      container: 'var(--md-secondary-container)',
      onContainer: 'var(--md-on-secondary-container)',
      chip: 'var(--md-secondary)',
      onChip: 'var(--md-on-secondary)',
    },
    {
      id: 'voice',
      label: t.navAudio,
      sublabel: 'Suara',
      icon: <AudioLines className="w-5 h-5" strokeWidth={2.1} />,
      container: 'var(--md-tertiary-container)',
      onContainer: 'var(--md-on-tertiary-container)',
      chip: 'var(--md-tertiary)',
      onChip: 'var(--md-on-tertiary)',
    },
  ];

  const drawerMainItems: { id: RouteId; label: string; icon: (active: boolean) => React.ReactNode; badge?: string }[] = [
    { id: 'home', label: t.navHome, icon: (isActive) => <NavHomeIcon active={isActive} /> },
    { id: 'library', label: t.navLibrary, icon: (isActive) => <NavLibraryIcon active={isActive} /> },
    { id: 'skills', label: t.navSkills, icon: (isActive) => <NavSkillsIcon active={isActive} /> },
    {
      id: 'tasks',
      label: t.navTasks,
      icon: (isActive) => <NavTasksIcon active={isActive} />,
      badge: pendingApprovals > 0 ? String(pendingApprovals) : undefined,
    },
    { id: 'history', label: t.navHistory, icon: (isActive) => <NavHistoryIcon active={isActive} /> },
  ];

  // Haptic ringan global untuk tombol/kartu interaktif (hanya bila fitur
  // Haptic aktif; triggerHapticLight men-throttle agar tidak dobel).
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest('button, a, [role="button"]')) void triggerHapticLight(reducedMotion);
    };
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [reducedMotion]);

  const routeTitles: Record<RouteId, string> = {
    home: 'NawakAi',
    ngobrol: t.navNgobrol,
    studio: t.navStudio,
    images: t.navImages,
    videos: t.navVideos,
    voice: t.navAudio,
    skills: t.navSkills,
    tasks: t.navTasks,
    library: t.navLibrary,
    history: t.navHistory,
    settings: t.settingsTitle,
    profile: t.profileLabel,
    about: t.navAbout,
  };

  const settingsSectionLabels: Record<string, string> = {
    personalization: t.settingsPersonalization,
    account: t.settingsAccount,
    language: t.languageTitle,
    voice: t.settingsVoice,
    notifications: t.settingsNotifications,
    data: t.settingsData,
    privacy: t.settingsPrivacy,
    connected: t.settingsConnected,
    about: t.navAbout,
  };

  const subHeader =
    route === 'settings' && settingsDetailOpen
      ? {
          parent: t.settingsTitle,
          title: settingsSectionLabels[settingsSection] || t.settingsPersonalization,
        }
      : null;

  const renderDrawerContent = () => (
    <div
      style={{
        backgroundColor: 'var(--md-navigation-container)',
        color: 'var(--md-on-surface)',
      }}
      className="relative flex flex-col h-full rounded-r-[28px] min-[840px]:rounded-none overflow-hidden"
    >
      {/* Floating Top Brand Header aligned exactly with HomeView 'F' avatar + Smooth Blur Gradient */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20">
        <div
          aria-hidden="true"
          className="nawak-drawer-header-blur nawak-drawer-header-fade absolute inset-0 -bottom-6"
        />
        <div
          style={{
            paddingTop:
              'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.75rem)',
          }}
          className="relative z-10 px-4 pb-3 flex items-center justify-between gap-2"
        >
          <button
            type="button"
            onClick={() => navigate('home')}
            className="pointer-events-auto flex items-center gap-2.5 text-left h-10 m3-transition m3-pressable"
          >
            <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={28} />
            <span
              style={{ color: 'var(--md-on-surface)', letterSpacing: '-0.02em' }}
              className="font-display font-bold text-xl leading-none"
            >
              Nawak<span style={{ color: 'var(--md-primary)' }}>Ai</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setThemeMode(activeThemeResolved === 'dark' ? 'light' : 'dark')}
            aria-label="Ubah mode terang atau gelap"
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              color: 'var(--md-on-surface)',
            }}
            className="pointer-events-auto w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:brightness-95"
          >
            {activeThemeResolved === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>
        </div>
      </div>

      {/* Smooth 60-120fps Scrollable Navigation & Grouped History (Kreasi, Navigasi, Disematkan, Obrolan & Studio) */}
      <div
        style={{
          paddingBottom:
            'calc(88px + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
        }}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-clip px-3 pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+4.25rem)] space-y-4 nawak-scroll-160hz"
      >
        {/* Kreasi: Images (Gambar), Videos (Video), Audio (Suara) */}
        <section aria-label={t.drawerCreateSection} className="space-y-1.5">
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="px-2.5 nk-text-caption font-semibold uppercase tracking-[0.06em]"
          >
            {t.drawerCreateSection}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {drawerCreativeItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    navigate(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  style={
                    active
                      ? {
                          backgroundColor: item.container,
                          color: item.onContainer,
                        }
                      : {
                          backgroundColor: 'var(--md-surface-container-low)',
                          color: 'var(--md-on-surface)',
                        }
                  }
                  className={`relative min-h-[104px] px-2 py-3 rounded-[24px] flex flex-col items-center justify-center gap-1.5 ${
                    active ? 'font-semibold' : 'font-medium nawak-row-interactive'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: item.chip, color: item.onChip }}
                    className="w-12 h-12 rounded-[16px] inline-flex items-center justify-center shrink-0"
                  >
                    {item.icon}
                  </span>
                  <span className="nk-text-body-sm leading-tight truncate max-w-full">{item.label}</span>
                  <span
                    style={{ color: active ? item.onContainer : 'var(--md-on-surface-variant)', opacity: active ? 0.75 : 1 }}
                    className="nk-text-caption leading-none truncate max-w-full"
                  >
                    {item.sublabel}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <nav aria-label="Navigasi utama" className="space-y-1.5 pb-3">
          {drawerMainItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  navigate(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                style={{
                  backgroundColor: active ? 'var(--md-navigation-selected)' : 'transparent',
                  color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface-variant)',
                }}
                className={`nawak-nav-pill w-full min-h-[46px] px-3.5 rounded-full nk-text-body flex items-center justify-between gap-2 ${
                  active ? 'font-semibold' : 'font-medium nawak-row-interactive'
                }`}
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`nawak-nav-icon ${active ? 'is-active' : ''} w-[22px] h-[22px] inline-flex items-center justify-center shrink-0`}
                  >
                    {item.icon(active)}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    style={{
                      backgroundColor: 'var(--md-warning-container)',
                      color: 'var(--md-on-warning-container)',
                    }}
                    className="px-1.5 py-0.5 rounded-full nk-text-caption font-mono tabular-nums"
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Disematkan (Pinned Conversations & Studio Projects — Collapsible Max 3) */}
        {pinnedItems.length > 0 && (
          <div
            style={{ borderColor: 'var(--nk-divider)' }}
            className="pt-4 border-t space-y-1"
          >
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-3 text-xs font-semibold"
            >
              {t.pinnedSection}
            </div>
            <div className="space-y-0.5">
              {visiblePinnedItems.map((entry) => {
                if (entry.kind === 'studio') {
                  const proj = entry.proj;
                  const isSelected =
                    route === 'studio' &&
                    studioViewMode === 'workspace' &&
                    activeProjectId === proj.id;
                  return (
                    <button
                      key={`studio:${proj.id}`}
                      type="button"
                      onPointerDown={(e) =>
                        startLongPress(e, { id: proj.id, title: proj.name, pinned: true }, 'studio')
                      }
                      onPointerMove={moveLongPress}
                      onPointerUp={clearLongPressTimer}
                      onPointerCancel={clearLongPressTimer}
                      onPointerLeave={clearLongPressTimer}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        const rect = e.currentTarget.getBoundingClientRect();
                        const vh = window.innerHeight || 800;
                        const placeAbove = rect.bottom > vh - 260;
                        void triggerHapticLight(reducedMotion);
                        setConvMenu({
                          kind: 'studio',
                          id: proj.id,
                          title: proj.name,
                          pinned: true,
                          top: placeAbove ? Math.max(16, rect.top - 8) : Math.min(vh - 240, rect.bottom + 6),
                          left: Math.max(12, Math.min(rect.left + 8, Math.max(12, drawerWidth - 236))),
                          placeAbove,
                        });
                      }}
                      onClick={() => {
                        if (longPressTriggeredRef.current) {
                          longPressTriggeredRef.current = false;
                          return;
                        }
                        void triggerHapticLight(reducedMotion);
                        setActiveProjectId(proj.id);
                        navigate('studio');
                        setStudioViewMode('workspace');
                      }}
                      style={
                        isSelected
                          ? {
                              backgroundColor: 'var(--md-surface-container-highest)',
                              color: 'var(--md-on-surface)',
                              fontWeight: 500,
                            }
                          : { color: 'var(--md-on-surface)' }
                      }
                      className={`w-full min-h-[40px] px-3 rounded-full text-left flex items-center gap-2.5 nk-text-body-md transition-colors duration-150 select-none ${
                        isSelected ? '' : 'nawak-row-interactive'
                      } ${longPressConvId === `studio:${proj.id}` ? 'nawak-longpress-active' : ''}`}
                    >
                      <PinnedMark label={t.pinLabel} />
                      <Layers
                        style={{ color: 'var(--md-primary)' }}
                        className="w-3.5 h-3.5 shrink-0 opacity-85"
                      />
                      <span className="truncate flex-1">{proj.name}</span>
                    </button>
                  );
                }
                const conv = entry.conv;
                const isSelected = route === 'ngobrol' && activeConversationId === conv.id;
                const isGenerating = Boolean(generatingByConvId[conv.id]);
                return (
                  <button
                    key={`conv:${conv.id}`}
                    type="button"
                    onPointerDown={(e) => startLongPress(e, conv)}
                    onPointerMove={moveLongPress}
                    onPointerUp={clearLongPressTimer}
                    onPointerCancel={clearLongPressTimer}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const vh = window.innerHeight || 800;
                      const placeAbove = rect.bottom > vh - 260;
                      setConvMenu({
                        kind: 'conv',
                        id: conv.id,
                        title: conv.title,
                        pinned: Boolean(conv.pinned),
                        top: placeAbove ? Math.max(16, rect.top - 8) : Math.min(vh - 240, rect.bottom + 6),
                        left: Math.max(12, Math.min(rect.left + 8, Math.max(12, drawerWidth - 236))),
                        placeAbove,
                      });
                    }}
                    onClick={() => {
                      if (longPressTriggeredRef.current) {
                        longPressTriggeredRef.current = false;
                        return;
                      }
                      setActiveConversationId(conv.id);
                      navigate('ngobrol');
                    }}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--md-surface-container-highest)',
                            color: 'var(--md-on-surface)',
                            fontWeight: 500,
                          }
                        : { color: 'var(--md-on-surface)' }
                    }
                    className={`w-full min-h-[40px] px-3 rounded-full text-left flex items-center gap-2.5 nk-text-body-md transition-colors duration-150 select-none ${
                      isSelected ? '' : 'nawak-row-interactive'
                    } ${longPressConvId === `conv:${conv.id}` ? 'nawak-longpress-active' : ''}`}
                  >
                    <PinnedMark label={t.pinLabel} />
                    {conv.originSurface === 'Voice' && (
                      <Mic
                        style={{ color: 'var(--md-primary)' }}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                    )}
                    <span className="truncate flex-1">{conv.title}</span>
                    {isGenerating && (
                      <span
                        aria-label={isEnUi ? 'Generating' : 'Sedang memproses'}
                        className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 ml-auto"
                      />
                    )}
                  </button>
                );
              })}

              {pinnedItems.length > 3 && (
                <button
                  type="button"
                  onClick={() => setPinnedExpanded((prev) => !prev)}
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="w-full min-h-[36px] px-3 rounded-full text-left flex items-center gap-2 text-xs font-semibold opacity-80 hover:opacity-100 nawak-row-interactive transition-colors duration-150"
                >
                  <span>
                    {pinnedExpanded
                      ? isEnUi
                        ? 'Show less'
                        : 'Tampilkan lebih sedikit'
                      : isEnUi
                        ? `Show more (${pinnedItems.length - 3})`
                        : `Lihat selengkapnya (${pinnedItems.length - 3})`}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Obrolan (Unpinned Recent Conversations) */}
        <div
          style={{ borderColor: 'var(--nk-divider)' }}
          className="pt-4 border-t space-y-1"
        >
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="px-3 text-xs font-semibold"
          >
            {t.chatsSection}
          </div>
          {recentConversations.length === 0 ? (
            <p
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-3 py-2 text-xs opacity-75"
            >
              {t.drawerAllPinned}
            </p>
          ) : (
            <div className="space-y-0.5">
              {recentConversations.map((conv) => {
                const isSelected = route === 'ngobrol' && activeConversationId === conv.id;
                const isGenerating = Boolean(generatingByConvId[conv.id]);
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onPointerDown={(e) => startLongPress(e, conv)}
                    onPointerMove={moveLongPress}
                    onPointerUp={clearLongPressTimer}
                    onPointerCancel={clearLongPressTimer}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const vh = window.innerHeight || 800;
                      const placeAbove = rect.bottom > vh - 260;
                      setConvMenu({
                        kind: 'conv',
                        id: conv.id,
                        title: conv.title,
                        pinned: Boolean(conv.pinned),
                        top: placeAbove ? Math.max(16, rect.top - 8) : Math.min(vh - 240, rect.bottom + 6),
                        left: Math.max(12, Math.min(rect.left + 8, Math.max(12, drawerWidth - 236))),
                        placeAbove,
                      });
                    }}
                    onClick={() => {
                      if (longPressTriggeredRef.current) {
                        longPressTriggeredRef.current = false;
                        return;
                      }
                      setActiveConversationId(conv.id);
                      navigate('ngobrol');
                    }}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--md-surface-container-highest)',
                            color: 'var(--md-on-surface)',
                            fontWeight: 500,
                          }
                        : { color: 'var(--md-on-surface)' }
                    }
                    className={`w-full min-h-[40px] px-3 rounded-full text-left flex items-center gap-2.5 nk-text-body-md transition-colors duration-150 select-none ${
                      isSelected ? '' : 'nawak-row-interactive'
                    } ${longPressConvId === `conv:${conv.id}` ? 'nawak-longpress-active' : ''}`}
                  >
                    {conv.originSurface === 'Voice' && (
                      <Mic
                        style={{ color: 'var(--md-primary)' }}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                    )}
                    <span className="truncate flex-1">{conv.title}</span>
                    {isGenerating && (
                      <span
                        aria-label={isEnUi ? 'Generating' : 'Sedang memproses'}
                        className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 ml-auto"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Studio (Recent Active NawakStudio Projects) */}
        {recentStudioProjects.length > 0 && (
          <div
            style={{ borderColor: 'var(--nk-divider)' }}
            className="pt-4 border-t space-y-1"
          >
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-3 text-xs font-semibold"
            >
              {t.navStudio}
            </div>
            <div className="space-y-0.5">
              {recentStudioProjects.map((proj) => {
                const isSelected =
                  route === 'studio' &&
                  studioViewMode === 'workspace' &&
                  activeProjectId === proj.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onPointerDown={(e) =>
                      startLongPress(e, { id: proj.id, title: proj.name, pinned: proj.pinned }, 'studio')
                    }
                    onPointerMove={moveLongPress}
                    onPointerUp={clearLongPressTimer}
                    onPointerCancel={clearLongPressTimer}
                    onPointerLeave={clearLongPressTimer}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const vh = window.innerHeight || 800;
                      const placeAbove = rect.bottom > vh - 260;
                      void triggerHapticLight(reducedMotion);
                      setConvMenu({
                        kind: 'studio',
                        id: proj.id,
                        title: proj.name,
                        pinned: Boolean(proj.pinned),
                        top: placeAbove ? Math.max(16, rect.top - 8) : Math.min(vh - 240, rect.bottom + 6),
                        left: Math.max(12, Math.min(rect.left + 8, Math.max(12, drawerWidth - 236))),
                        placeAbove,
                      });
                    }}
                    onClick={() => {
                      if (longPressTriggeredRef.current) {
                        longPressTriggeredRef.current = false;
                        return;
                      }
                      void triggerHapticLight(reducedMotion);
                      setActiveProjectId(proj.id);
                      navigate('studio');
                      setStudioViewMode('workspace');
                    }}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--md-surface-container-highest)',
                            color: 'var(--md-on-surface)',
                            fontWeight: 500,
                          }
                        : { color: 'var(--md-on-surface)' }
                    }
                    className={`w-full min-h-[40px] px-3 rounded-full text-left flex items-center gap-2.5 nk-text-body-md transition-colors duration-150 select-none ${
                      isSelected ? '' : 'nawak-row-interactive'
                    } ${longPressConvId === `studio:${proj.id}` ? 'nawak-longpress-active' : ''}`}
                  >
                    <Layers
                      style={{ color: 'var(--md-primary)' }}
                      className="w-3.5 h-3.5 shrink-0 opacity-85"
                    />
                    <span className="truncate flex-1">{proj.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Floating Sticky Bottom Bar: Smooth Gradient Fade + Balanced "Obrolan" Pill & [ 🔍 | ⚙️ ] Capsule */}
      <div
        style={{
          paddingBottom:
            'calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)) + 1.15rem)',
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3.5 pt-5 nawak-drawer-bottom-fade"
      >
        <div className="pointer-events-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => createNewChat()}
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="h-[46px] px-[18px] rounded-full nk-text-body-md font-semibold inline-flex items-center gap-2 m3-transition m3-pressable hover:opacity-95"
          >
            <SquarePen className="w-[17px] h-[17px]" />
            <span className="whitespace-nowrap">{t.chatsSection}</span>
          </button>

          <div
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              border: 0,
              outline: 'none',
            }}
            className="h-[46px] p-[3px] rounded-full inline-flex items-center gap-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setGlobalSearchOpen(true);
              }}
              aria-label={t.searchChats}
              aria-pressed={globalSearchOpen}
              style={{
                backgroundColor: globalSearchOpen
                  ? 'var(--md-primary-container)'
                  : 'transparent',
                color: globalSearchOpen
                  ? 'var(--md-on-primary-container)'
                  : 'var(--md-on-surface)',
              }}
              className="nawak-capsule-btn w-[40px] h-[40px] rounded-full inline-flex items-center justify-center touch-manipulation"
            >
              <Search className="w-[18px] h-[18px] stroke-[2]" />
            </button>

            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setAccountSheetOpen(false);
                navigate('settings');
              }}
              aria-label={t.settingsTitle}
              style={{
                color: 'var(--md-on-surface)',
              }}
              className="nawak-capsule-btn w-[40px] h-[40px] rounded-full inline-flex items-center justify-center touch-manipulation"
            >
              <Settings className="w-[18px] h-[18px] stroke-[2]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const isImmersive =
    route === 'voice' ||
    route === 'ngobrol' ||
    route === 'studio' ||
    route === 'images' ||
    route === 'videos';
  const isViewportLocked =
    isImmersive || route === 'home' || route === 'settings' || route === 'profile';
  const isCenteredMinimalHeaderRoute =
    route === 'history' || route === 'tasks' || route === 'skills' || route === 'library';

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="flex flex-1 min-h-0 h-full w-full overflow-hidden overflow-x-clip"
    >
      {/* Tablet/Desktop Persistent Navigation Rail (>= 840px) */}
      {route !== 'voice' && (
        <aside
          style={{ borderColor: 'var(--md-outline-variant)' }}
          className="hidden min-[840px]:block w-[280px] shrink-0 border-r h-full sticky top-0"
        >
          {renderDrawerContent()}
        </aside>
      )}

      {/* Smooth Spring-Animated & Swipe-Interactive Mobile Modal Drawer (< 840px) */}
      <div
        aria-hidden={!drawerOpen && !isDraggingDrawer}
        onTouchStart={(e) => {
          if (e.touches.length === 1) {
            beginCloseSwipe(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 1) {
            moveSwipe(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchEnd={endSwipe}
        onTouchCancel={endSwipe}
        className={`fixed inset-0 z-50 min-[840px]:hidden flex ${
          drawerOpen || isDraggingDrawer ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
      >
        <motion.div
          style={{
            backgroundColor: 'var(--md-scrim)',
            opacity: scrimOpacity,
          }}
          className="fixed inset-0 will-change-opacity"
          onClick={() => setDrawerOpen(false)}
        />
        <motion.div
          style={{
            x: drawerX,
            width: `${drawerWidth}px`,
          }}
          className="relative z-10 h-full rounded-r-[28px] overflow-hidden shadow-2xl will-change-transform"
        >
          {renderDrawerContent()}
        </motion.div>
      </div>

      {/* Main Content Area (Supports Smooth Swipe Right Anywhere in Chat to Open Drawer) */}
      <div
        onTouchStart={(e) => {
          if (e.touches.length === 1) {
            beginOpenSwipe(e.touches[0].clientX, e.touches[0].clientY, e.target);
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 1) {
            moveSwipe(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchEnd={endSwipe}
        onTouchCancel={endSwipe}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button === 0) {
            beginOpenSwipe(e.clientX, e.clientY, e.target);
          }
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && swipeStateRef.current.active) {
            moveSwipe(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'mouse') {
            endSwipe();
          }
        }}
        onPointerCancel={(e) => {
          if (e.pointerType === 'mouse') {
            endSwipe();
          }
        }}
        className="relative flex-1 flex flex-col min-w-0 h-full min-h-0 overflow-hidden overflow-x-clip"
      >
        {!isImmersive && route !== 'home' && route !== 'settings' && route !== 'profile' && (
          isCenteredMinimalHeaderRoute ? (
            <header
              style={{
                paddingTop:
                  'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
              }}
              className="nawak-header-scrim pointer-events-none absolute inset-x-0 top-0 z-40 px-3.5 sm:px-5 pb-6 grid grid-cols-[44px_1fr_44px] items-center gap-2"
            >
              <div className="w-11 h-11 flex items-center justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setDrawerOpen(true);
                  }}
                  aria-label={t.openNavMenu}
                  className="nawak-subpage-header-pill min-[840px]:hidden pointer-events-auto w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable touch-manipulation"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </div>

              <div className="nawak-subpage-header-pill pointer-events-auto justify-self-center h-11 px-5 rounded-full inline-flex items-center justify-center min-w-0 max-w-full">
                <span className="font-display font-semibold nk-text-body whitespace-nowrap truncate">
                  {subHeader ? subHeader.title : routeTitles[route]}
                </span>
              </div>

              <div className="w-11 h-11 shrink-0" aria-hidden="true" />
            </header>
          ) : (
            <header
              style={{
                paddingTop:
                  'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
              }}
              className="nawak-header-scrim pointer-events-none absolute inset-x-0 top-0 z-40 px-3.5 sm:px-5 pb-6 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setDrawerOpen(true);
                  }}
                  aria-label={t.openNavMenu}
                  style={{
                    backgroundColor:
                      'rgba(var(--md-surface-container-high-rgb), 0.94)',
                    color: 'var(--md-on-surface)',
                    backdropFilter: 'blur(24px) saturate(160%)',
                    WebkitBackdropFilter: 'blur(24px) saturate(160%)',
                    boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.24)',
                  }}
                  className="min-[840px]:hidden pointer-events-auto w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable touch-manipulation"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </div>

              <div
                style={{
                  backgroundColor:
                    'rgba(var(--md-surface-container-high-rgb), 0.94)',
                  color: 'var(--md-on-surface)',
                  backdropFilter: 'blur(24px) saturate(160%)',
                  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
                  boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.2)',
                }}
                className="pointer-events-auto h-9 px-3.5 rounded-full inline-flex items-center justify-center min-w-0 max-w-full"
              >
                <span className="font-display font-semibold nk-text-body truncate">
                  {subHeader ? subHeader.title : routeTitles[route]}
                </span>
              </div>

              <div
                style={{
                  backgroundColor:
                    'rgba(var(--md-surface-container-high-rgb), 0.94)',
                  color: 'var(--md-on-surface)',
                  backdropFilter: 'blur(24px) saturate(160%)',
                  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
                  boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.24)',
                }}
                className="pointer-events-auto h-10 p-1 rounded-full inline-flex items-center gap-1 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setThemeMode(activeThemeResolved === 'dark' ? 'light' : 'dark')}
                  aria-label={t.toggleTheme}
                  style={{ color: 'var(--md-on-surface)' }}
                  className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
                >
                  {activeThemeResolved === 'dark' ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    createNewChat();
                  }}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 m3-transition m3-pressable hover:opacity-95 touch-manipulation"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="sm:hidden">{t.newButton}</span>
                  <span className="hidden sm:inline">{t.newChat}</span>
                </button>
              </div>
            </header>
          )
        )}

        {(isImmersive || route === 'home' || route === 'settings' || route === 'profile') && (
          <OfflineIndicator />
        )}

        <main
          className={`flex-1 flex flex-col min-w-0 min-h-0 ${
            isViewportLocked
              ? 'overflow-hidden'
              : 'overflow-y-auto overflow-x-clip nawak-scroll-160hz pb-safe pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+64px)]'
          }`}
        >
          {!isImmersive && route !== 'home' && route !== 'settings' && route !== 'profile' && (
            <OfflineIndicator />
          )}
          {children}
        </main>
        {!isImmersive && (
          <div aria-hidden="true" className="nawak-bottom-scrim" />
        )}
      </div>

      {/* Global Artifact Preview Modal */}
      <AnimatePresence>
        {previewArtifact && (
          <motion.div
            key="artifact-preview-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewArtifact(null);
            }}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border p-6 max-h-[85vh] flex flex-col shadow-2xl"
            >
              <div
                style={{ borderColor: 'var(--md-outline-variant)' }}
                className="flex items-start justify-between gap-4 pb-4 border-b"
              >
                <div>
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                    Artifact Preview · {previewArtifact.kind}
                  </p>
                  <h2 className="font-display font-bold text-lg mt-0.5">{previewArtifact.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewArtifact(null)}
                  aria-label={t.closeLabel}
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center m3-transition nawak-row-interactive"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto py-4">
                <pre
                  style={{ color: 'var(--md-on-surface)' }}
                  className="whitespace-pre-wrap text-sm font-sans leading-relaxed"
                >
                  {previewArtifact.previewContent}
                </pre>
              </div>
              <div
                style={{ borderColor: 'var(--md-outline-variant)' }}
                className="pt-4 border-t flex flex-wrap items-center justify-end gap-2"
              >
                {artifactDownloadMsg && (
                  <span
                    role="status"
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="mr-auto nk-text-label font-medium"
                  >
                    {artifactDownloadMsg}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    void downloadArtifactToDevice({
                      url: previewArtifact.downloadUrl,
                      contentText: previewArtifact.previewContent,
                      fileName: previewArtifact.title,
                      mimeType: previewArtifact.mimeType || 'text/markdown',
                      onToast: (msg) => setArtifactDownloadMsg(msg),
                    })
                  }
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-primary)',
                  }}
                  className="min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 m3-transition m3-pressable nawak-row-interactive"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const copied = await copyTextSafely(previewArtifact.previewContent);
                    setArtifactCopyState(copied ? 'copied' : 'error');
                    window.setTimeout(() => setArtifactCopyState('idle'), 1700);
                  }}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: artifactCopyState === 'error' ? 'var(--md-error)' : 'var(--md-on-surface)',
                  }}
                  className="min-h-[44px] px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable nawak-row-interactive"
                >
                  {artifactCopyState === 'copied' && <Check className="w-4 h-4 text-emerald-400" />}
                  <span>
                    {artifactCopyState === 'copied'
                      ? 'Tersalin'
                      : artifactCopyState === 'error'
                        ? 'Gagal menyalin'
                        : t.copyContent}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewArtifact(null)}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="min-h-[44px] px-5 rounded-xl text-sm font-medium m3-transition m3-pressable hover:opacity-95"
                >
                  {t.closeLabel}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ChatGPT-Style Long-Press Context Menu for Drawer Conversations */}
      <AnimatePresence>
        {convMenu && (
          <>
            <motion.div
              key="conv-menu-backdrop"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.12 }}
              onClick={() => setConvMenu(null)}
              className="fixed inset-0 z-[60] bg-black/25 backdrop-blur-[1px]"
            />
            <motion.div
              key="conv-menu-popover"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.92, y: convMenu.placeAbove ? 8 : -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.92, y: convMenu.placeAbove ? 6 : -6 }}
              transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 32 }}
              style={{
                top: convMenu.placeAbove ? undefined : `${convMenu.top}px`,
                bottom: convMenu.placeAbove ? `${Math.max(16, (typeof window !== 'undefined' ? window.innerHeight : 800) - convMenu.top)}px` : undefined,
                left: `${convMenu.left}px`,
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="fixed z-[61] w-[228px] rounded-[22px] border p-1.5 shadow-2xl space-y-0.5"
            >
              <button
                type="button"
                onClick={() => {
                  if (convMenu.kind === 'studio') {
                    togglePinStudioProject(convMenu.id);
                  } else {
                    togglePinConversation(convMenu.id);
                  }
                  setConvMenu(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl nk-text-body-md font-medium flex items-center gap-3 nawak-row-interactive m3-transition text-left"
              >
                {convMenu.pinned ? <PinOff className="w-4 h-4 shrink-0" /> : <Pin className="w-4 h-4 shrink-0" />}
                <span>{convMenu.pinned ? t.unpinLabel : t.pinLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRenameModal({ kind: convMenu.kind, id: convMenu.id, title: convMenu.title });
                  setConvMenu(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl nk-text-body-md font-medium flex items-center gap-3 nawak-row-interactive m3-transition text-left"
              >
                <Pencil className="w-4 h-4 shrink-0" />
                <span>{t.renameLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftComposerText(convMenu.title);
                  setConvMenu(null);
                  navigate('studio');
                }}
                className="w-full min-h-[42px] px-3 rounded-xl nk-text-body-md font-medium flex items-center gap-3 nawak-row-interactive m3-transition text-left"
              >
                <FolderPlus className="w-4 h-4 shrink-0" />
                <span>{t.addToProject}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (convMenu.kind === 'studio') {
                    archiveStudioProject(convMenu.id);
                  } else {
                    archiveConversation(convMenu.id);
                  }
                  setConvMenu(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl nk-text-body-md font-medium flex items-center gap-3 nawak-row-interactive m3-transition text-left"
              >
                <Archive className="w-4 h-4 shrink-0" />
                <span>{t.archiveLabel}</span>
              </button>
              <div style={{ borderColor: 'var(--md-divider)' }} className="my-1 border-t" />
              <button
                type="button"
                onClick={() => {
                  if (convMenu.kind === 'studio') {
                    deleteStudioProject(convMenu.id);
                  } else {
                    deleteConversation(convMenu.id);
                  }
                  setConvMenu(null);
                }}
                style={{ color: 'var(--md-error)' }}
                className="w-full min-h-[42px] px-3 rounded-xl nk-text-body-md font-medium flex items-center gap-3 hover:bg-[var(--md-error-container)] m3-transition text-left"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{t.deleteAction}</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Rename Conversation Modal */}
      <AnimatePresence>
        {renameModal && (
          <motion.div
            key="rename-conv-modal"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            onClick={() => setRenameModal(null)}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-[70] backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                if (renameModal.title.trim()) {
                  if (renameModal.kind === 'studio') {
                    renameStudioProject(renameModal.id, renameModal.title);
                  } else {
                    renameConversation(renameModal.id, renameModal.title);
                  }
                  setRenameModal(null);
                }
              }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-sm rounded-[28px] border p-5 space-y-4 shadow-2xl"
            >
              <h3 className="font-display font-bold text-base">{renameModal.kind === 'studio' ? (isEnUi ? 'Rename Studio project' : 'Ganti nama proyek Studio') : t.renameChatTitle}</h3>
              <input
                type="text"
                autoFocus
                value={renameModal.title}
                onChange={(e) => setRenameModal({ ...renameModal, title: e.target.value })}
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full min-h-[44px] px-4 rounded-2xl border text-sm focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameModal(null)}
                  style={{ borderColor: 'var(--md-outline-variant)', color: 'var(--md-on-surface)' }}
                  className="min-h-[40px] px-4 rounded-xl border text-xs font-medium nawak-row-interactive"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={!renameModal.title.trim()}
                  style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-semibold disabled:opacity-50"
                >
                  {t.saveLabel}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ChatGPT-Style Full-Screen Global Search Overlay */}
      <AnimatePresence>
        {globalSearchOpen && (
          <motion.div
            key="global-search-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={t.searchChats}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 12 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{
              backgroundColor: 'var(--md-background)',
              color: 'var(--md-on-background)',
              paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px), var(--native-nav-top, 0px))',
            }}
            className="fixed inset-0 z-[55] flex flex-col overflow-hidden"
          >
            {/* Top Horizontally Scrollable Filter Tabs */}
            <div
              style={{ borderColor: 'var(--md-divider)' }}
              className="shrink-0 px-4 pb-3 border-b"
            >
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: isEnUi ? 'All' : 'Semua' },
                    { id: 'chats', label: isEnUi ? 'Chats' : 'Obrolan' },
                    { id: 'images', label: isEnUi ? 'Images' : 'Gambar' },
                    { id: 'documents', label: isEnUi ? 'Documents' : 'Dokumen' },
                  ] as const
                ).map((tab) => {
                  const active = globalSearchTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        setGlobalSearchTab(tab.id);
                      }}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--md-surface-container-highest)',
                              color: 'var(--md-on-surface)',
                            }
                          : {
                              backgroundColor: 'transparent',
                              color: 'var(--md-on-surface-variant)',
                            }
                      }
                      className={`min-h-[36px] px-4 rounded-full nk-text-body-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                        active ? 'font-semibold' : 'font-medium nawak-row-interactive'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Search Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-3 nawak-footer-pad space-y-5 nawak-scroll-160hz">
              {!globalSearchQuery.trim() ? (
                <>
                  {globalSearchTab !== 'chats' && (
                    <div className="space-y-2">
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="px-1 text-xs font-semibold"
                      >
                        {isEnUi ? 'Recent files' : 'File terbaru'}
                      </div>
                      {globalSearchResults.files.length === 0 ? (
                        <p
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="px-1 py-3 text-sm opacity-75"
                        >
                          {isEnUi ? 'No recent files or images yet.' : 'Belum ada file atau gambar terbaru.'}
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {globalSearchResults.files.map((file) => (
                            <button
                              key={file.id}
                              type="button"
                              onClick={() => {
                                void triggerHapticLight(reducedMotion);
                                setGlobalSearchOpen(false);
                                setGlobalSearchQuery('');
                                setDrawerOpen(false);
                                if (file.conversationId) {
                                  setActiveConversationId(file.conversationId);
                                  navigate('ngobrol');
                                } else {
                                  navigate('library');
                                }
                              }}
                              className="w-full px-2 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 nawak-row-interactive transition-colors duration-150"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="nk-text-body font-medium truncate">
                                  {file.title}
                                </div>
                                <div
                                  style={{ color: 'var(--md-on-surface-variant)' }}
                                  className="text-xs truncate mt-0.5 opacity-80"
                                >
                                  {file.subtitle}
                                </div>
                              </div>
                              {file.thumbnailUrl ? (
                                <img
                                  src={file.thumbnailUrl}
                                  alt={file.title}
                                  className="w-11 h-11 rounded-xl object-cover shrink-0"
                                />
                              ) : (
                                <span
                                  style={{
                                    backgroundColor: 'var(--md-surface-container-high)',
                                    color: 'var(--md-on-surface-variant)',
                                  }}
                                  className="w-11 h-11 rounded-xl inline-flex items-center justify-center shrink-0"
                                >
                                  {file.fileKind === 'image' ? (
                                    <ImageIcon className="w-5 h-5" />
                                  ) : file.fileKind === 'code' ? (
                                    <Code2 className="w-5 h-5" />
                                  ) : (
                                    <FileText className="w-5 h-5" />
                                  )}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {(globalSearchTab === 'all' || globalSearchTab === 'chats') &&
                    globalSearchResults.chats.length > 0 && (
                      <div className="space-y-2">
                        <div
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="px-1 text-xs font-semibold"
                        >
                          {isEnUi ? 'Recent chats' : 'Obrolan terbaru'}
                        </div>
                        <div className="space-y-0.5">
                          {globalSearchResults.chats.map(({ conv, snippet }) => (
                            <button
                              key={conv.id}
                              type="button"
                              onClick={() => {
                                void triggerHapticLight(reducedMotion);
                                setGlobalSearchOpen(false);
                                setGlobalSearchQuery('');
                                setActiveConversationId(conv.id);
                                navigate('ngobrol');
                              }}
                              className="w-full px-2.5 py-2.5 rounded-2xl text-left flex items-center gap-3 nawak-row-interactive transition-colors duration-150"
                            >
                              <span
                                style={{
                                  backgroundColor: 'var(--md-surface-container-high)',
                                  color: 'var(--md-on-surface-variant)',
                                }}
                                className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                              >
                                {conv.originSurface === 'Voice' ? (
                                  <Mic className="w-4 h-4" />
                                ) : (
                                  <MessageSquare className="w-4 h-4" />
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="nk-text-body font-medium truncate flex items-center gap-1.5">
                                  {conv.pinned && <PinnedMark label={t.pinLabel} />}
                                  <span className="truncate">{conv.title}</span>
                                </div>
                                <div
                                  style={{ color: 'var(--md-on-surface-variant)' }}
                                  className="text-xs opacity-70 truncate mt-0.5"
                                >
                                  {snippet}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                </>
              ) : globalSearchResults.files.length === 0 &&
                globalSearchResults.chats.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center gap-3">
                  <span
                    style={{
                      backgroundColor: 'var(--md-surface-container-high)',
                      color: 'var(--md-on-surface-variant)',
                    }}
                    className="w-12 h-12 rounded-2xl inline-flex items-center justify-center"
                  >
                    <Search className="w-5 h-5" />
                  </span>
                  <p
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-sm font-medium"
                  >
                    {isEnUi ? 'No matching results' : 'Tidak ada hasil yang cocok'}
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {globalSearchResults.chats.length > 0 && (
                    <div className="space-y-1.5">
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="px-1 text-xs font-semibold"
                      >
                        {isEnUi ? 'Chats' : 'Obrolan'}
                      </div>
                      <div className="space-y-0.5">
                        {globalSearchResults.chats.map(({ conv, snippet }) => (
                          <button
                            key={conv.id}
                            type="button"
                            onClick={() => {
                              void triggerHapticLight(reducedMotion);
                              setGlobalSearchOpen(false);
                              setGlobalSearchQuery('');
                              setActiveConversationId(conv.id);
                              navigate('ngobrol');
                            }}
                            className="w-full px-2.5 py-2.5 rounded-2xl text-left flex items-center gap-3 nawak-row-interactive transition-colors duration-150"
                          >
                            <span
                              style={{
                                backgroundColor: 'var(--md-surface-container-high)',
                                color: 'var(--md-on-surface-variant)',
                              }}
                              className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                            >
                              {conv.originSurface === 'Voice' ? (
                                <Mic className="w-4 h-4" />
                              ) : (
                                <MessageSquare className="w-4 h-4" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="nk-text-body font-medium truncate flex items-center gap-1.5">
                                {conv.pinned && <PinnedMark label={t.pinLabel} />}
                                <span className="truncate">{conv.title}</span>
                              </div>
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-xs opacity-70 truncate mt-0.5"
                              >
                                {snippet}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {globalSearchResults.files.length > 0 && (
                    <div className="space-y-1.5">
                      <div
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="px-1 text-xs font-semibold"
                      >
                        {isEnUi ? 'Files & Media' : 'File & Media'}
                      </div>
                      <div className="space-y-1">
                        {globalSearchResults.files.map((file) => (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => {
                              void triggerHapticLight(reducedMotion);
                              setGlobalSearchOpen(false);
                              setGlobalSearchQuery('');
                              setDrawerOpen(false);
                              if (file.conversationId) {
                                setActiveConversationId(file.conversationId);
                                navigate('ngobrol');
                              } else {
                                navigate('library');
                              }
                            }}
                            className="w-full px-2 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 nawak-row-interactive transition-colors duration-150"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="nk-text-body font-medium truncate">
                                {file.title}
                              </div>
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-xs truncate mt-0.5 opacity-80"
                              >
                                {file.subtitle}
                              </div>
                            </div>
                            {file.thumbnailUrl ? (
                              <img
                                src={file.thumbnailUrl}
                                alt={file.title}
                                className="w-11 h-11 rounded-xl object-cover shrink-0"
                              />
                            ) : (
                              <span
                                style={{
                                  backgroundColor: 'var(--md-surface-container-high)',
                                  color: 'var(--md-on-surface-variant)',
                                }}
                                className="w-11 h-11 rounded-xl inline-flex items-center justify-center shrink-0"
                              >
                                {file.fileKind === 'image' ? (
                                  <ImageIcon className="w-5 h-5" />
                                ) : file.fileKind === 'code' ? (
                                  <Code2 className="w-5 h-5" />
                                ) : (
                                  <FileText className="w-5 h-5" />
                                )}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom-Anchored Floating Search Bar Above Keyboard / Safe-Area */}
            <div
              style={{
                background:
                  'linear-gradient(to top, var(--md-background) 65%, transparent 100%)',
                paddingBottom:
                  'calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)) + 0.85rem)',
              }}
              className="shrink-0 px-4 pt-4"
            >
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[50px] px-1.5 rounded-full flex items-center gap-1.5 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setGlobalSearchOpen(false);
                    setGlobalSearchQuery('');
                  }}
                  aria-label={isEnUi ? 'Close search' : 'Tutup pencarian'}
                  style={{ color: 'var(--md-on-surface)' }}
                  className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 nawak-row-interactive"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <input
                  ref={globalSearchInputRef}
                  type="text"
                  inputMode="search"
                  role="searchbox"
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder={isEnUi ? 'Search' : 'Cari'}
                  aria-label={isEnUi ? 'Search chats and files' : 'Cari obrolan dan file'}
                  style={{ color: 'var(--md-on-surface)' }}
                  className="flex-1 min-w-0 bg-transparent nk-text-body focus:outline-none placeholder:opacity-60"
                />

                {globalSearchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearchQuery('');
                      globalSearchInputRef.current?.focus();
                    }}
                    aria-label={isEnUi ? 'Clear search' : 'Bersihkan pencarian'}
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 nawak-row-interactive"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={toggleGlobalSearchMic}
                    aria-label={isEnUi ? 'Voice search' : 'Cari dengan suara'}
                    style={{
                      color: globalSearchListening
                        ? 'var(--md-primary)'
                        : 'var(--md-on-surface-variant)',
                    }}
                    className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 nawak-row-interactive"
                  >
                    <Mic className="w-[18px] h-[18px]" />
                  </button>
                )}
              </div>
              {voiceSearchHint && (
                <div
                  role="status"
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface-variant)',
                  }}
                  className="mt-2 px-3 py-1.5 rounded-full border nk-text-label font-medium text-center"
                >
                  {voiceSearchHint}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
