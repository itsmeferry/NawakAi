import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Archive,
  AudioLines,
  Columns2,
  Download,
  FolderKanban,
  FolderPlus,
  HelpCircle,
  History,
  Home,
  LayoutGrid,
  Library,
  Menu,
  MessageCircle,
  MessageSquare,
  Moon,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  SquarePen,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useApp } from '../state/AppContext';
import type { RouteId } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { copyTextSafely, isNativeApp, openExternalUrl, triggerHapticLight } from '../utils/nativeBridge';
import { NawakAppIcon } from './MascotAvatar';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallBanner';

interface AppShellProps {
  children: React.ReactNode;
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
    studioViewMode,
    projects,
    activeProjectId,
    onboarding,
    activeLanguage,
    activeThemeResolved,
    reducedMotion,
    setThemeMode,
    conversations,
    activeConversationId,
    setActiveConversationId,
    createNewChat,
    togglePinConversation,
    renameConversation,
    archiveConversation,
    deleteConversation,
    setDraftComposerText,
    previewArtifact,
    setPreviewArtifact,
    toastMessage,
    tasks,
    showToast,
    updateInfo,
    isDownloadingUpdate,
    otaProgress,
    installAppUpdate,
    updateBannerDismissed,
    dismissUpdateBanner,
    settings,
    updateSettings,
  } = useApp();

  const [drawerSearch, setDrawerSearch] = useState('');
  const [drawerSearchOpen, setDrawerSearchOpen] = useState(false);
  const [longPressConvId, setLongPressConvId] = useState<string | null>(null);
  const [convMenu, setConvMenu] = useState<{
    id: string;
    title: string;
    pinned: boolean;
    top: number;
    left: number;
    placeAbove: boolean;
  } | null>(null);
  const [renameModal, setRenameModal] = useState<{ id: string; title: string } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setLongPressConvId(null);
  };

  const startLongPress = (
    e: React.PointerEvent<HTMLElement>,
    conv: { id: string; title: string; pinned?: boolean }
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearLongPressTimer();
    longPressTriggeredRef.current = false;
    longPressOriginRef.current = { x: e.clientX, y: e.clientY };
    setLongPressConvId(conv.id);
    const targetEl = e.currentTarget;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setLongPressConvId(null);
      void triggerHapticLight(reducedMotion);
      const rect = targetEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const placeAbove = rect.bottom > vh - 260;
      setConvMenu({
        id: conv.id,
        title: conv.title,
        pinned: Boolean(conv.pinned),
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
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setDrawerOpen(true);
        setDrawerSearchOpen(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        const next = !settings.companionSplitEnabled;
        updateSettings({ companionSplitEnabled: next });
        showToast(next ? 'Mode Companion Split diaktifkan (Ngobrol | Studio).' : 'Mode Companion Split dimatikan.');
        return;
      }
      if (e.key === 'Escape') {
        if (renameModal) setRenameModal(null);
        else if (convMenu) setConvMenu(null);
        else if (previewArtifact) setPreviewArtifact(null);
        else if (accountSheetOpen) setAccountSheetOpen(false);
        else if (drawerOpen) setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [
    drawerOpen,
    previewArtifact,
    accountSheetOpen,
    setDrawerOpen,
    setPreviewArtifact,
    settings.companionSplitEnabled,
    updateSettings,
    showToast,
  ]);

  useEffect(() => {
    if (!drawerOpen) {
      setAccountSheetOpen(false);
      setConvMenu(null);
      clearLongPressTimer();
    }
  }, [drawerOpen]);

  const shouldIgnoreDrawerSwipe = (clientX: number, target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    if (
      target.closest(
        'input, textarea, select, [contenteditable="true"], [data-no-drawer-swipe="true"]'
      )
    ) {
      return true;
    }
    if (clientX <= 44) return false;
    let node: HTMLElement | null = target;
    while (node) {
      const style = window.getComputedStyle(node);
      if (
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        node.scrollWidth > node.clientWidth + 4 &&
        node.scrollLeft > 2
      ) {
        return true;
      }
      node = node.parentElement;
    }
    return false;
  };

  const beginOpenSwipe = (clientX: number, clientY: number, target: EventTarget | null) => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return;
    if (drawerOpen) return;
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
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return;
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
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx) * 0.9) {
        st.mode = 'ignored';
        return;
      }
      if (st.direction === 'open' && dx > 8 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        st.mode = 'dragging';
        setIsDraggingDrawer(true);
      } else if (st.direction === 'close' && dx < -8 && Math.abs(dx) > Math.abs(dy) * 1.1) {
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

  const filteredConversations = useMemo(() => {
    const activeConvs = conversations.filter((c) => !c.archived);
    const q = drawerSearch.trim().toLowerCase();
    if (!q) return activeConvs;
    return activeConvs.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.previewText.toLowerCase().includes(q)
    );
  }, [conversations, drawerSearch]);

  const pinnedConversations = useMemo(
    () => filteredConversations.filter((c) => c.pinned),
    [filteredConversations]
  );

  const recentConversations = useMemo(
    () => filteredConversations.filter((c) => !c.pinned),
    [filteredConversations]
  );

  const drawerMainItems: { id: RouteId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'home', label: t.navHome, icon: <Home className="w-[18px] h-[18px]" /> },
    { id: 'ngobrol', label: 'NawakNgobrol', icon: <MessageSquare className="w-[18px] h-[18px]" /> },
    { id: 'studio', label: 'NawakStudio', icon: <FolderKanban className="w-[18px] h-[18px]" /> },
    { id: 'voice', label: 'NawakVoice', icon: <AudioLines className="w-[18px] h-[18px]" /> },
    { id: 'library', label: 'Pustaka', icon: <Library className="w-[18px] h-[18px]" /> },
    { id: 'skills', label: 'Jelajahi Skills', icon: <LayoutGrid className="w-[18px] h-[18px]" /> },
    {
      id: 'tasks',
      label: 'Tugas & Aktivitas',
      icon: <Activity className="w-[18px] h-[18px]" />,
      badge: pendingApprovals > 0 ? String(pendingApprovals) : undefined,
    },
    { id: 'history', label: 'Riwayat', icon: <History className="w-[18px] h-[18px]" /> },
    { id: 'settings', label: 'Pengaturan', icon: <Settings className="w-[18px] h-[18px]" /> },
  ];

  const routeTitles: Record<RouteId, string> = {
    home: 'NawakAi',
    ngobrol: 'NawakNgobrol',
    studio: 'NawakStudio',
    voice: 'NawakVoice',
    skills: 'Skills Catalog',
    tasks: 'Tasks & Activity',
    library: 'Library & Files',
    history: 'History',
    settings: 'Pengaturan',
    profile: 'Profile',
    about: 'Help & About',
  };

  const settingsSectionLabels: Record<string, string> = {
    personalization: 'Personalization',
    account: 'Account & Profile',
    language: 'App Language',
    voice: 'Voice Preferences',
    notifications: 'Notifications',
    data: 'Data Controls',
    privacy: 'Privacy & Permissions',
    connected: 'Connected Services',
    about: 'About NawakAi',
  };

  const activeStudioProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const subHeader =
    route === 'settings' && settingsDetailOpen
      ? { parent: 'Settings', title: settingsSectionLabels[settingsSection] || 'Personalization' }
      : route === 'studio' && studioViewMode === 'workspace' && activeStudioProject
        ? { parent: 'NawakStudio', title: activeStudioProject.name }
        : null;

  const userInitial = (onboarding.nickname.trim() || 'N')[0].toUpperCase();

  const renderDrawerContent = () => (
    <div
      style={{
        backgroundColor: 'var(--md-navigation-container)',
        color: 'var(--md-on-surface)',
      }}
      className="relative flex flex-col h-full pt-safe"
    >
      {/* Top ChatGPT-style Brand Header + Circular Search & Theme/Close Controls */}
      <div className="px-4 pt-3 pb-2 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left min-h-[42px] m3-transition m3-pressable"
          >
            <NawakAppIcon iconStyleId={onboarding.appIconStyle} size={28} />
            <span className="font-display font-bold text-xl tracking-tight">NawakAi</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDrawerSearchOpen((v) => !v);
                if (drawerSearchOpen) setDrawerSearch('');
              }}
              aria-label={t.searchChats}
              style={{
                backgroundColor: drawerSearchOpen
                  ? 'var(--md-primary-container)'
                  : 'var(--md-surface-container-high)',
                color: drawerSearchOpen
                  ? 'var(--md-on-primary-container)'
                  : 'var(--md-on-surface)',
              }}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:brightness-95"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setThemeMode(activeThemeResolved === 'dark' ? 'light' : 'dark')}
              aria-label="Ubah mode terang atau gelap"
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                color: 'var(--md-on-surface)',
              }}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:brightness-95"
            >
              {activeThemeResolved === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" />
              ) : (
                <Moon className="w-[18px] h-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                color: 'var(--md-on-surface-variant)',
              }}
              className="lg:hidden w-10 h-10 rounded-full inline-flex items-center justify-center m3-transition m3-pressable"
            >
              <X className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Inline Expandable Search Input */}
        <AnimatePresence initial={false}>
          {drawerSearchOpen && (
            <motion.div
              key="drawer-search"
              initial={reducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden"
            >
              <Search
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                inputMode="search"
                role="searchbox"
                autoFocus
                value={drawerSearch}
                onChange={(e) => setDrawerSearch(e.target.value)}
                placeholder={t.searchChats}
                aria-label={t.searchChats}
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                  borderColor: 'var(--md-outline-variant)',
                }}
                className="w-full min-h-[40px] pl-10 pr-8 rounded-full border text-sm focus:outline-none placeholder:opacity-65"
              />
              {drawerSearch && (
                <button
                  type="button"
                  onClick={() => setDrawerSearch('')}
                  aria-label="Bersihkan pencarian"
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-[var(--md-selected)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Clean Scrollable Navigation & Grouped History (Disematkan & Obrolan) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 pt-1 pb-28 space-y-5">
        <nav aria-label="Navigasi utama" className="space-y-0.5">
          {drawerMainItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--md-navigation-selected)',
                        color: 'var(--md-on-primary-container)',
                      }
                    : { color: 'var(--md-on-surface)' }
                }
                className={`w-full min-h-[42px] px-3 rounded-xl text-[15px] flex items-center justify-between gap-2 m3-transition m3-pressable ${
                  active ? 'font-semibold' : 'font-normal hover:bg-[var(--md-selected)]'
                }`}
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span style={{ color: active ? 'var(--md-primary)' : 'var(--md-on-surface)' }}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    style={{
                      backgroundColor: 'var(--md-warning-container)',
                      color: 'var(--md-on-warning-container)',
                    }}
                    className="px-1.5 py-0.5 rounded-full text-[11px] font-mono tabular-nums"
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Disematkan (Pinned Conversations) */}
        {pinnedConversations.length > 0 && (
          <div className="space-y-1">
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-3 text-xs font-semibold"
            >
              Disematkan
            </div>
            <div className="space-y-0.5">
              {pinnedConversations.map((conv) => {
                const isSelected = route === 'ngobrol' && activeConversationId === conv.id;
                return (
                  <div
                    key={conv.id}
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
                        id: conv.id,
                        title: conv.title,
                        pinned: Boolean(conv.pinned),
                        top: placeAbove ? Math.max(16, rect.top - 8) : Math.min(vh - 240, rect.bottom + 6),
                        left: Math.max(12, Math.min(rect.left + 8, Math.max(12, drawerWidth - 236))),
                        placeAbove,
                      });
                    }}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--md-surface-container-highest)',
                            color: 'var(--md-on-surface)',
                          }
                        : { color: 'var(--md-on-surface)' }
                    }
                    className={`group flex items-center gap-1 rounded-xl px-1 m3-transition select-none hover:bg-[var(--md-selected)] ${
                      longPressConvId === conv.id ? 'nawak-longpress-active' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (longPressTriggeredRef.current) {
                          longPressTriggeredRef.current = false;
                          return;
                        }
                        setActiveConversationId(conv.id);
                        navigate('ngobrol');
                      }}
                      className="flex-1 min-w-0 text-left px-2 py-2.5 min-h-[42px] flex items-center gap-3 text-sm font-medium"
                    >
                      <MessageCircle
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="w-4 h-4 shrink-0"
                      />
                      <span className="truncate">{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePinConversation(conv.id)}
                      aria-label={`Lepas sematkan ${conv.title}`}
                      title="Lepas sematkan"
                      style={{ color: 'var(--md-primary)' }}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 opacity-75 hover:opacity-100 hover:bg-[var(--md-selected)] m3-transition"
                    >
                      <PinOff className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Obrolan (Unpinned Recent Conversations) */}
        <div className="space-y-1">
          <div
            style={{ color: 'var(--md-on-surface-variant)' }}
            className="px-3 text-xs font-semibold"
          >
            Obrolan
          </div>
          {recentConversations.length === 0 ? (
            <p
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="px-3 py-2 text-xs opacity-75"
            >
              {drawerSearch.trim()
                ? 'Tidak ada obrolan yang cocok.'
                : 'Semua obrolan disematkan atau belum ada obrolan baru.'}
            </p>
          ) : (
            <div className="space-y-0.5">
              {recentConversations.map((conv) => {
                const isSelected = route === 'ngobrol' && activeConversationId === conv.id;
                return (
                  <div
                    key={conv.id}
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
                        id: conv.id,
                        title: conv.title,
                        pinned: Boolean(conv.pinned),
                        top: placeAbove ? Math.max(16, rect.top - 8) : Math.min(vh - 240, rect.bottom + 6),
                        left: Math.max(12, Math.min(rect.left + 8, Math.max(12, drawerWidth - 236))),
                        placeAbove,
                      });
                    }}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--md-surface-container-highest)',
                            color: 'var(--md-on-surface)',
                          }
                        : { color: 'var(--md-on-surface)' }
                    }
                    className={`group flex items-center gap-1 rounded-xl px-1 m3-transition select-none hover:bg-[var(--md-selected)] ${
                      longPressConvId === conv.id ? 'nawak-longpress-active' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (longPressTriggeredRef.current) {
                          longPressTriggeredRef.current = false;
                          return;
                        }
                        setActiveConversationId(conv.id);
                        navigate('ngobrol');
                      }}
                      className="flex-1 min-w-0 text-left px-2 py-2.5 min-h-[42px] text-sm truncate"
                    >
                      <span className="truncate block">{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePinConversation(conv.id)}
                      aria-label={`Sematkan ${conv.title}`}
                      title="Sematkan ke atas"
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 opacity-45 group-hover:opacity-100 hover:bg-[var(--md-selected)] m3-transition"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Sticky Bottom Bar: Smooth Gradient Fade + Chatbox-Aligned "Obrolan" Pill & Profile Circle */}
      <div
        style={{
          paddingBottom:
            'calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)) + 1.15rem)',
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3.5 pt-10 nawak-drawer-bottom-fade"
      >
        {/* Account & Utilities Popover above the avatar */}
        <AnimatePresence>
          {accountSheetOpen && (
            <motion.div
              key="account-sheet"
              initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: 6, scale: 0.96 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="pointer-events-auto origin-bottom-right mb-3 rounded-2xl border p-2 shadow-xl space-y-1"
            >
              <PWAInstallButton variant="drawer" />
              <button
                type="button"
                onClick={() => {
                  setAccountSheetOpen(false);
                  navigate('profile');
                }}
                className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-2.5 hover:bg-[var(--md-selected)] m3-transition"
              >
                <User style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                <span className="truncate">{onboarding.nickname || 'Pengguna Lokal'} · Profil</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountSheetOpen(false);
                  navigate('settings');
                }}
                className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-2.5 hover:bg-[var(--md-selected)] m3-transition"
              >
                <Settings style={{ color: 'var(--md-on-surface-variant)' }} className="w-4 h-4" />
                <span>Pengaturan &amp; Tema Material You</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountSheetOpen(false);
                  navigate('about');
                }}
                className="w-full min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-2.5 hover:bg-[var(--md-selected)] m3-transition"
              >
                <HelpCircle style={{ color: 'var(--md-on-surface-variant)' }} className="w-4 h-4" />
                <span>Bantuan &amp; Masukan</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pointer-events-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => createNewChat()}
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="h-[56px] px-6 rounded-full text-[15px] font-semibold inline-flex items-center gap-2.5 shadow-md m3-transition m3-pressable hover:opacity-95"
          >
            <SquarePen className="w-[19px] h-[19px]" />
            <span className="whitespace-nowrap">Obrolan</span>
          </button>

          <button
            type="button"
            onClick={() => setAccountSheetOpen(!accountSheetOpen)}
            aria-label="Menu akun, pengaturan, dan bantuan"
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="w-[56px] h-[56px] rounded-full text-base font-bold inline-flex items-center justify-center shadow-md m3-transition m3-pressable hover:opacity-95 shrink-0"
          >
            {userInitial}
          </button>
        </div>
      </div>
    </div>
  );

  const isImmersive = route === 'voice' || route === 'ngobrol';
  const isViewportLocked = isImmersive || (route === 'studio' && studioViewMode === 'list');

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className={`flex overflow-x-clip ${isViewportLocked ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'}`}
    >
      {/* Desktop Persistent Sidebar */}
      {route !== 'voice' && (
        <aside
          style={{ borderColor: 'var(--md-outline-variant)' }}
          className="hidden lg:block w-[280px] shrink-0 border-r h-[100dvh] sticky top-0"
        >
          {renderDrawerContent()}
        </aside>
      )}

      {/* Smooth Spring-Animated & Swipe-Interactive Mobile Modal Drawer */}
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
        className={`fixed inset-0 z-50 lg:hidden flex ${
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
            borderColor: 'var(--md-outline-variant)',
            x: drawerX,
            width: `${drawerWidth}px`,
          }}
          className="relative z-10 h-full shadow-2xl border-r will-change-transform"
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
          if (e.pointerType === 'mouse' && e.button === 0 && e.clientX <= 72) {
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
        className={`flex-1 flex flex-col min-w-0 overflow-x-clip ${
          isViewportLocked ? 'h-[100dvh] min-h-0 overflow-hidden' : 'min-h-[100dvh]'
        }`}
      >
        {!isImmersive && route !== 'home' && (
          <header
            style={{
              backgroundColor: 'var(--md-surface)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
              paddingTop: 'env(safe-area-inset-top, 0px)',
            }}
            className="sticky top-0 z-30 border-b nawak-card-surface"
          >
            <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setDrawerOpen(true);
                }}
                aria-label="Buka menu navigasi"
                className="lg:hidden min-h-[42px] min-w-[42px] -ml-1.5 rounded-full inline-flex items-center justify-center shrink-0 m3-transition m3-pressable hover:bg-[var(--md-selected)]"
              >
                <Menu className="w-5 h-5" />
              </button>
              {subHeader ? (
                <div className="min-w-0 pl-0.5 leading-tight">
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-[11px] font-medium truncate lg:hidden"
                  >
                    {subHeader.parent}
                  </div>
                  <div className="font-display font-semibold text-base truncate lg:hidden">
                    {subHeader.title}
                  </div>
                  <span className="hidden lg:inline font-display font-semibold text-base truncate pl-1">
                    {routeTitles[route]}
                  </span>
                </div>
              ) : (
                <span className="font-display font-semibold text-base truncate pl-1">
                  {routeTitles[route]}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setThemeMode(activeThemeResolved === 'dark' ? 'light' : 'dark')}
                aria-label="Ubah tema terang/gelap"
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="min-h-[42px] min-w-[42px] rounded-full inline-flex items-center justify-center m3-transition m3-pressable hover:bg-[var(--md-selected)]"
              >
                {activeThemeResolved === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              {route === 'studio' && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !settings.companionSplitEnabled;
                    updateSettings({ companionSplitEnabled: next });
                    showToast(
                      next
                        ? 'Mode Companion Split aktif (Ngobrol | Studio).'
                        : 'Mode Companion Split dimatikan.'
                    );
                  }}
                  title="Mode Split Companion (Ctrl+Shift+S)"
                  aria-label="Toggle Companion Split"
                  style={
                    settings.companionSplitEnabled
                      ? {
                          backgroundColor: 'var(--md-primary-container)',
                          color: 'var(--md-on-primary-container)',
                          borderColor: 'var(--md-primary)',
                        }
                      : {
                          backgroundColor: 'var(--md-surface-container-high)',
                          color: 'var(--md-on-surface)',
                          borderColor: 'var(--md-outline-variant)',
                        }
                  }
                  className="hidden lg:inline-flex min-h-[38px] px-3 rounded-full border text-xs font-medium items-center gap-1.5 m3-transition m3-pressable"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Split</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => createNewChat()}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="min-h-[38px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 m3-transition m3-pressable hover:opacity-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="sm:hidden">Baru</span>
                <span className="hidden sm:inline">{t.newChat}</span>
              </button>
              </div>
            </div>
          </header>
        )}

        <OfflineIndicator />

        {updateInfo?.isNewer && !updateBannerDismissed && (
          <div
            style={{
              backgroundColor: 'var(--md-primary-container)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-primary-container)',
            }}
            className="mx-4 sm:mx-6 mt-2 px-3.5 py-2 rounded-2xl border flex items-center justify-between gap-2.5 shadow-xs z-20"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Download style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-xs font-medium truncate block">
                  {isDownloadingUpdate && otaProgress
                    ? otaProgress.message || `Mengunduh v${updateInfo.latestVersion} (${otaProgress.progress}%)`
                    : `NawakAi v${updateInfo.latestVersion} tersedia di GitHub Releases`}
                </span>
                {isDownloadingUpdate && otaProgress && (
                  <div className="mt-1 h-1 w-full rounded-full bg-black/15 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.max(4, otaProgress.progress)}%`,
                        backgroundColor: 'var(--md-primary)',
                      }}
                      className="h-full rounded-full transition-all duration-200"
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isNativeApp() ? (
                <button
                  type="button"
                  disabled={isDownloadingUpdate}
                  onClick={() => void installAppUpdate()}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold disabled:opacity-60"
                >
                  {isDownloadingUpdate ? `${otaProgress?.progress ?? 0}%` : 'Unduh & Pasang'}
                </button>
              ) : (
                <a
                  href={updateInfo.apkDownloadUrl || updateInfo.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (isNativeApp()) {
                      e.preventDefault();
                      void openExternalUrl(updateInfo.apkDownloadUrl || updateInfo.releaseUrl);
                    }
                  }}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold"
                >
                  Unduh APK
                </a>
              )}
              <button
                type="button"
                onClick={dismissUpdateBanner}
                aria-label="Tutup banner pembaruan"
                className="w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-black/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Active Page Viewport */}
        <main
          className={`flex-1 flex flex-col min-w-0 ${
            isViewportLocked ? 'min-h-0 overflow-hidden' : 'pb-safe'
          }`}
        >
          {children}
        </main>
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
                  aria-label="Tutup pratinjau artifact"
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center m3-transition hover:bg-[var(--md-selected)]"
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
                className="pt-4 border-t flex justify-end gap-2"
              >
                <button
                  type="button"
                  onClick={async () => {
                    const copied = await copyTextSafely(previewArtifact.previewContent);
                    showToast(
                      copied ? 'Isi artifact disalin.' : 'Gagal menyalin isi artifact.'
                    );
                  }}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[44px] px-4 rounded-xl border text-sm font-medium m3-transition m3-pressable hover:bg-[var(--md-selected)]"
                >
                  Salin isi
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
                  Tutup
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
                  togglePinConversation(convMenu.id);
                  setConvMenu(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl text-[13.5px] font-medium flex items-center gap-3 hover:bg-[var(--md-selected)] m3-transition text-left"
              >
                {convMenu.pinned ? <PinOff className="w-4 h-4 shrink-0" /> : <Pin className="w-4 h-4 shrink-0" />}
                <span>{convMenu.pinned ? 'Lepas sematkan' : 'Sematkan'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRenameModal({ id: convMenu.id, title: convMenu.title });
                  setConvMenu(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl text-[13.5px] font-medium flex items-center gap-3 hover:bg-[var(--md-selected)] m3-transition text-left"
              >
                <Pencil className="w-4 h-4 shrink-0" />
                <span>Ganti nama</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftComposerText(convMenu.title);
                  setConvMenu(null);
                  navigate('studio');
                  showToast('Konteks diteruskan ke NawakStudio.');
                }}
                className="w-full min-h-[42px] px-3 rounded-xl text-[13.5px] font-medium flex items-center gap-3 hover:bg-[var(--md-selected)] m3-transition text-left"
              >
                <FolderPlus className="w-4 h-4 shrink-0" />
                <span>Tambahkan ke proyek</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  archiveConversation(convMenu.id);
                  setConvMenu(null);
                }}
                className="w-full min-h-[42px] px-3 rounded-xl text-[13.5px] font-medium flex items-center gap-3 hover:bg-[var(--md-selected)] m3-transition text-left"
              >
                <Archive className="w-4 h-4 shrink-0" />
                <span>Arsipkan</span>
              </button>
              <div style={{ borderColor: 'var(--md-divider)' }} className="my-1 border-t" />
              <button
                type="button"
                onClick={() => {
                  deleteConversation(convMenu.id);
                  setConvMenu(null);
                }}
                style={{ color: 'var(--md-error)' }}
                className="w-full min-h-[42px] px-3 rounded-xl text-[13.5px] font-medium flex items-center gap-3 hover:bg-[var(--md-error-container)] m3-transition text-left"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Hapus</span>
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
                  renameConversation(renameModal.id, renameModal.title);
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
              <h3 className="font-display font-bold text-base">Ganti nama obrolan</h3>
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
                  className="min-h-[40px] px-4 rounded-xl border text-xs font-medium hover:bg-[var(--md-selected)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!renameModal.title.trim()}
                  style={{ backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-semibold disabled:opacity-50"
                >
                  Simpan
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            style={{
              backgroundColor: 'var(--md-inverse-surface)',
              color: 'var(--md-inverse-on-surface)',
              bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
            }}
            className="fixed left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-medium shadow-lg max-w-[90vw] text-center"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
