import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  AudioWaveform,
  Copy,
  ExternalLink,
  Menu,
  MessageSquare,
  Mic,
  MoreVertical,
  PanelRight,
  Plus,
  Sparkles,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NavigationDrawer } from './components/NavigationDrawer';
import { NawakMascotAvatar } from './components/NawakMascotAvatar';
import { AttachmentModal, OnboardingOverlay, VoiceLiveOverlay } from './components/Overlays';
import { OfflineIndicator } from './components/PWAControls';
import {
  HistoryView,
  OmniBrainView,
  SettingsView,
  SkillsView,
  WorkspaceView,
} from './components/SecondaryViews';
import { StudioPanel } from './components/StudioPanel';
import {
  INITIAL_STATE,
  loadNawakState,
  NawakPersistedState,
  saveNawakState,
} from './lib/nawakStore';
import { PALETTE_OPTIONS, stringsFor } from './lib/nawakStrings';
import {
  BottomSwitchMode,
  ConversationItem,
  GroundingSource,
  HistoryFilter,
  NawakDestination,
  PreviewMessage,
  SavedPromptItem,
  SkillModuleItem,
  StudioAgentResultItem,
  WorkspaceProjectItem,
} from './types/nawak';

export default function App() {
  const [state, setState] = useState<NawakPersistedState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  const [destination, setDestination] = useState<NawakDestination>('obrolan');
  const [bottomMode, setBottomMode] = useState<BottomSwitchMode>('obrolan');
  const [modeConfirmed, setModeConfirmed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showDesktopInspector, setShowDesktopInspector] = useState(false);

  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('semua');

  const [draft, setDraft] = useState('');
  const [activeAttachment, setActiveAttachment] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  // NawakStudio state
  const [studioSystemInstruction, setStudioSystemInstruction] = useState(
    'Fokus pada eksekusi teknis yang bersih, terukur, dan ramah pengguna.'
  );
  const [studioPrompt, setStudioPrompt] = useState(
    'Susun strategi peluncuran fitur baru NawakAi.'
  );
  const [studioJsonSchema, setStudioJsonSchema] = useState(false);
  const [studioGrounding, setStudioGrounding] = useState(false);
  const [studioRunning, setStudioRunning] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [studioResults, setStudioResults] = useState<StudioAgentResultItem[]>([]);

  // Overlays & Feedback
  const [showOnboardingOverlay, setShowOnboardingOverlay] = useState(false);
  const [showVoiceLive, setShowVoiceLive] = useState(false);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  const prefersReduced = useReducedMotion();
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  // Hydrate persisted state from IndexedDB
  useEffect(() => {
    let mounted = true;
    void loadNawakState().then((loaded) => {
      if (!mounted) return;
      setState(loaded);
      setShowOnboardingOverlay(!loaded.onboardingDone);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist changes back to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    void saveNawakState(state);
  }, [state, hydrated]);

  // Listen to OS color scheme
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark =
    state.themeMode === 'dark' || (state.themeMode === 'system' && systemPrefersDark);

  // Sync HTML theme class, palette attribute, and mobile status-bar theme-color
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-palette', state.palette);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      const matched = PALETTE_OPTIONS.find((p) => p.id === state.palette);
      const hex = matched
        ? isDark
          ? matched.darkBg
          : matched.lightBg
        : isDark
          ? '#0D0D0D'
          : '#FAF8FF';
      themeMeta.setAttribute('content', hex);
    }
  }, [isDark, state.palette]);

  // Cleanup toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const strings = useMemo(() => stringsFor(state.language), [state.language]);

  const activeConversation = useMemo(
    () =>
      state.activeConvId
        ? state.conversations.find((c) => c.id === state.activeConvId) ?? null
        : null,
    [state.conversations, state.activeConvId]
  );

  const activeWorkspace = useMemo(
    () =>
      state.workspaces.find((w) => w.id === state.activeWorkspaceId) ??
      state.workspaces[0],
    [state.workspaces, state.activeWorkspaceId]
  );

  const isEmptyChat = !activeConversation || activeConversation.messages.length === 0;

  // Keep transparent compact Obrolan|Studio switcher visible on empty canvas until user submits/enters active chat or studio
  const showModeSwitcher =
    destination === 'obrolan' && isEmptyChat && !isStreaming && !modeConfirmed;

  const notify = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  };

  const updateState = (updater: (prev: NawakPersistedState) => NawakPersistedState) => {
    setState((prev) => updater(prev));
  };

  const handleTogglePin = (id: string) => {
    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === id ? { ...c, pinned: !c.pinned } : c
      ),
    }));
  };

  const handleNewChat = () => {
    streamAbortRef.current?.abort();
    updateState((prev) => ({
      ...prev,
      activeConvId: '',
    }));
    setDestination('obrolan');
    setBottomMode('obrolan');
    setModeConfirmed(false);
    setActiveAttachment(null);
    setDrawerOpen(false);
  };

  const handleSelectConversation = (conv: ConversationItem) => {
    if (conv.id !== state.activeConvId) {
      streamAbortRef.current?.abort();
    }
    updateState((prev) => ({ ...prev, activeConvId: conv.id }));
    setBottomMode(conv.mode);
    setDestination(conv.mode === 'studio' ? 'studio' : 'obrolan');
    setModeConfirmed(conv.messages.length > 0 || conv.mode === 'studio');
    setDrawerOpen(false);
  };

  const runStudio = async (overridePrompt?: string) => {
    const targetPrompt = (overridePrompt ?? studioPrompt).trim();
    if (!targetPrompt || studioRunning) return;
    setStudioRunning(true);
    setStudioError(null);
    setModeConfirmed(true);
    try {
      const res = await fetch('/api/studio/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: targetPrompt,
          systemInstruction: studioSystemInstruction,
          useJsonSchema: studioJsonSchema,
          useGrounding: studioGrounding,
          language: state.language,
        }),
      });
      const rawText = await res.text();
      let data: {
        ok?: boolean;
        agents?: StudioAgentResultItem[];
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText) as {
          ok?: boolean;
          agents?: StudioAgentResultItem[];
          error?: string;
        };
      } catch {
        data = { ok: false, error: `HTTP ${res.status} dari server NawakStudio.` };
      }
      if (!res.ok || !data.ok) {
        setStudioError(data.error ?? 'Eksekusi paralel NawakStudio gagal.');
      } else {
        setStudioResults(data.agents ?? []);
      }
    } catch {
      setStudioError('Gagal menghubungi server NawakStudio.');
    } finally {
      setStudioRunning(false);
    }
  };

  const sendChatPrompt = async (overridePrompt?: string) => {
    const clean = (overridePrompt ?? draft).trim();
    if (!clean || isStreaming) return;

    if (bottomMode === 'studio' && destination === 'obrolan') {
      setStudioPrompt(clean);
      if (!overridePrompt) setDraft('');
      setModeConfirmed(true);
      setDestination('studio');
      void runStudio(clean);
      return;
    }

    let targetId = activeConversation?.id;
    const priorHistory = activeConversation?.messages ?? [];

    const userMsg: PreviewMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: 'Baru saja',
      attachmentLabel: activeAttachment ?? undefined,
    };
    const replyId = `a-${Date.now() + 1}`;
    const placeholder: PreviewMessage = {
      id: replyId,
      role: 'assistant',
      text: '',
      timestamp: 'Menyusun...',
      isStreaming: true,
    };

    if (!targetId) {
      targetId = `conv-${Date.now()}`;
      const created: ConversationItem = {
        id: targetId,
        title: clean.slice(0, 44),
        mode: 'obrolan',
        pinned: false,
        bucket: 'Hari Ini',
        messages: [userMsg, placeholder],
      };
      updateState((prev) => ({
        ...prev,
        activeConvId: targetId!,
        conversations: [created, ...prev.conversations],
      }));
    } else {
      updateState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id !== targetId
            ? c
            : {
                ...c,
                title: c.messages.length === 0 ? clean.slice(0, 44) : c.title,
                messages: [...c.messages, userMsg, placeholder],
              }
        ),
      }));
    }

    const attachmentUsed = activeAttachment ?? '';
    if (!overridePrompt) setDraft('');
    setActiveAttachment(null);
    setModeConfirmed(true);
    setDestination('obrolan');
    setDrawerOpen(false);
    setIsStreaming(true);

    window.setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);

    const controller = new AbortController();
    streamAbortRef.current = controller;
    let accumulated = '';

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: clean,
          personality: state.personality,
          language: state.language,
          workspaceProject: activeWorkspace
            ? `${activeWorkspace.name} — ${activeWorkspace.brief}`
            : '',
          history: priorHistory.slice(-10).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          activeSkills: state.skills
            .filter((s) => s.active)
            .map((s) => `${s.name}: ${s.instruction}`),
          attachmentLabel: attachmentUsed,
        }),
      });

      if (!response.ok || !response.body) {
        const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error ?? `HTTP ${response.status} dari server.`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalModel = 'gemini-4-hydrogen';
      let finalLatency: number | undefined;
      let groundingSources: GroundingSource[] = [];
      let streamError: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          try {
            const event = JSON.parse(jsonStr) as {
              type: string;
              text?: string;
              model?: string;
              latencyMs?: number;
              groundingSources?: GroundingSource[];
              error?: string;
            };
            if (event.type === 'delta' && event.text) {
              accumulated += event.text;
              updateState((prev) => ({
                ...prev,
                conversations: prev.conversations.map((c) =>
                  c.id !== targetId
                    ? c
                    : {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === replyId ? { ...m, text: accumulated } : m
                        ),
                      }
                ),
              }));
            } else if (event.type === 'done') {
              finalModel = event.model ?? finalModel;
              finalLatency = event.latencyMs;
              groundingSources = event.groundingSources ?? [];
            } else if (event.type === 'error') {
              streamError = event.error ?? 'Streaming gagal.';
            }
          } catch {
            // Ignore partial JSON frames
          }
        }
      }

      updateState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id !== targetId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === replyId
                    ? {
                        ...m,
                        isStreaming: false,
                        hasError: Boolean(streamError),
                        text: streamError
                          ? streamError
                          : accumulated || 'Respons kosong diterima.',
                        modelLabel: streamError ? undefined : finalModel,
                        latencyMs: streamError ? undefined : finalLatency,
                        groundingSources,
                        timestamp: 'Baru saja',
                      }
                    : m
                ),
              }
        ),
      }));
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const message = isAbort
        ? accumulated || 'Respons dihentikan.'
        : err instanceof Error
          ? err.message
          : 'Gagal terhubung ke server NawakAi.';
      updateState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id !== targetId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === replyId
                    ? {
                        ...m,
                        isStreaming: false,
                        hasError: !isAbort,
                        text: message,
                        timestamp: 'Baru saja',
                      }
                    : m
                ),
              }
        ),
      }));
    } finally {
      streamAbortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify('Disalin ke clipboard');
    } catch {
      notify('Tidak dapat mengakses clipboard');
    }
  };

  const handleMessageFeedback = (msgId: string, feedback: 'helpful' | 'needs_work') => {
    if (!activeConversation) return;
    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== activeConversation.id
          ? c
          : {
              ...c,
              messages: c.messages.map((m) => (m.id === msgId ? { ...m, feedback } : m)),
            }
      ),
    }));
    notify(feedback === 'helpful' ? 'Feedback membantu dicatat' : 'Catatan perbaikan disimpan');
  };

  const handleRunSavedPrompt = (tpl: SavedPromptItem) => {
    setStudioSystemInstruction(tpl.systemInstruction);
    setStudioPrompt(tpl.prompt);
    setBottomMode('studio');
    setModeConfirmed(true);
    setDestination('studio');
    void runStudio(tpl.prompt);
  };

  const handleHandoffShare = async () => {
    const summary = activeConversation
      ? `${activeConversation.title}\n\n${activeConversation.messages
          .slice(-4)
          .map((m) => `${m.role === 'user' ? 'User' : 'NawakAi'}: ${m.text}`)
          .join('\n')}`
      : strings.tagline;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'NawakAi Session Handoff',
          text: summary,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    await handleCopy(summary);
    notify('Ringkasan Handoff disalin ke clipboard');
  };

  const headerTitle =
    destination === 'obrolan'
      ? activeConversation?.title ?? 'NawakAi'
      : destination === 'studio'
        ? 'NawakStudio'
        : destination === 'workspace'
          ? 'Workspace'
          : destination === 'explore_skills'
            ? 'Explore skills'
            : destination === 'omnibrain'
              ? 'OmniBrain'
              : destination === 'history'
                ? 'History'
                : strings.settingsTitle;

  const glassHeaderClass =
    state.surfaceStyle === 'kaca'
      ? 'bg-[var(--nawak-bg)]/85 backdrop-blur-md'
      : 'bg-[var(--nawak-bg)]';

  const hasComposerText = draft.trim().length > 0;
  const composerBusy = isStreaming;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--nawak-bg)] text-[var(--nawak-text)]">
      {/* Persistent Sidebar on Tablet/Desktop (md+) */}
      <div className="hidden md:block md:w-[276px] md:shrink-0">
        <NavigationDrawer
          destination={destination}
          onSelectDestination={(dest) => {
            setDestination(dest);
            if (dest === 'obrolan') {
              setBottomMode('obrolan');
              if (isEmptyChat) setModeConfirmed(false);
            }
            if (dest === 'studio') {
              setBottomMode('studio');
              setModeConfirmed(true);
            }
          }}
          onNewChat={handleNewChat}
          conversations={state.conversations}
          activeConvId={state.activeConvId}
          onSelectConversation={handleSelectConversation}
          onTogglePin={handleTogglePin}
          historyQuery={historyQuery}
          onHistoryQueryChange={setHistoryQuery}
          historyFilter={historyFilter}
          onHistoryFilterChange={setHistoryFilter}
          isDark={isDark}
          onToggleTheme={() =>
            updateState((prev) => ({ ...prev, themeMode: isDark ? 'light' : 'dark' }))
          }
          palette={state.palette}
          surfaceStyle={state.surfaceStyle}
          strings={strings}
        />
      </div>

      {/* Mobile Slide-Out Drawer (80% width, 20% scrim) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="h-full w-4/5 max-w-[310px] shadow-2xl">
            <NavigationDrawer
              destination={destination}
              onSelectDestination={(dest) => {
                setDestination(dest);
                if (dest === 'obrolan') {
                  setBottomMode('obrolan');
                  if (isEmptyChat) setModeConfirmed(false);
                }
                if (dest === 'studio') {
                  setBottomMode('studio');
                  setModeConfirmed(true);
                }
                setDrawerOpen(false);
              }}
              onNewChat={handleNewChat}
              conversations={state.conversations}
              activeConvId={state.activeConvId}
              onSelectConversation={handleSelectConversation}
              onTogglePin={handleTogglePin}
              historyQuery={historyQuery}
              onHistoryQueryChange={setHistoryQuery}
              historyFilter={historyFilter}
              onHistoryFilterChange={setHistoryFilter}
              isDark={isDark}
              onToggleTheme={() =>
                updateState((prev) => ({ ...prev, themeMode: isDark ? 'light' : 'dark' }))
              }
              palette={state.palette}
              surfaceStyle={state.surfaceStyle}
              strings={strings}
              showCloseButton
              onClose={() => setDrawerOpen(false)}
            />
          </div>
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-black/25 backdrop-blur-[2px]"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimal Top App Bar */}
        <header
          className={`sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--nawak-border)]/70 px-4 ${glassHeaderClass}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] md:hidden cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-bold text-[var(--nawak-text)] sm:text-base">
              {headerTitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {((destination === 'obrolan' && !isEmptyChat) || destination === 'studio') && (
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)]/80 bg-[var(--nawak-surface)]/80 text-[var(--nawak-text)] transition hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                aria-label={strings.newChat}
                title={strings.newChat}
              >
                <SquarePen className="h-4 w-4" />
              </button>
            )}

            {destination === 'obrolan' && (
              <button
                type="button"
                onClick={() => setShowDesktopInspector((v) => !v)}
                className={`hidden xl:inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  showDesktopInspector
                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                }`}
              >
                <PanelRight className="h-3.5 w-3.5" />
                <span>2-Pane Studio</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowVoiceLive(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)]/80 bg-[var(--nawak-surface)]/80 px-3 py-1.5 text-xs font-semibold text-[var(--nawak-text)] transition hover:bg-[var(--nawak-surface-container)] whitespace-nowrap cursor-pointer"
            >
              <AudioWaveform className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
              <span>NawakLive</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace + Optional Right Foldable/Desktop Studio Split */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="nawak-a17-aura relative flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            {/* Ambient Android 17 Contour Curves (Image 4 Style) */}
            <svg
              viewBox="0 0 280 170"
              className="pointer-events-none absolute top-0 right-0 h-44 w-64 opacity-20"
              fill="none"
              aria-hidden="true"
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <path
                  key={i}
                  d={`M ${70 + i * 16} -12 C ${115 + i * 7} 48, ${150 - i * 5} 112, 286 ${70 + i * 14}`}
                  stroke="var(--nawak-primary)"
                  strokeWidth="1.05"
                />
              ))}
            </svg>

            <div className="relative z-10 mx-auto w-full max-w-[740px]">
              {destination === 'obrolan' && isEmptyChat && (
                <div className="pb-4">
                  <AnimatePresence mode="wait">
                    {bottomMode === 'obrolan' ? (
                      <motion.div
                        key="hero-obrolan"
                        initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.22 }}
                        className="space-y-5"
                      >
                        {/* Greeting Header Row (Image 4 Top Section) */}
                        <div className="flex items-center justify-between gap-3 pt-1">
                          <div className="flex items-center gap-2.5">
                            <NawakMascotAvatar
                              size={36}
                              palette={state.palette}
                              expression={state.expression}
                            />
                            <div>
                              <div className="text-sm font-bold text-[var(--nawak-text)]">
                                {strings.greetingTitle} <span aria-hidden="true">👋</span>
                              </div>
                              <div className="text-[11px] font-medium text-[var(--nawak-text-muted)]">
                                {strings.taglineShort} · {activeWorkspace?.name}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDestination('settings')}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-xs font-bold text-[var(--nawak-text)] cursor-pointer"
                            aria-label="Profil NawakAi"
                          >
                            IF
                          </button>
                        </div>

                        {/* Hero Headline */}
                        <h1 className="max-w-md text-[28px] font-bold leading-[1.15] tracking-tight text-[var(--nawak-text)] text-balance sm:text-[34px]">
                          {strings.heroChatTitle}
                        </h1>

                        {/* Asymmetric 1 + 2 Android 17 Rounded Bento Grid (Image 4) */}
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setShowVoiceLive(true)}
                            className="group flex min-h-[176px] flex-col justify-between rounded-[28px] bg-[var(--nawak-bento-1)] p-4 text-left text-[var(--nawak-bento-1-fg)] shadow-sm transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/15">
                                <AudioWaveform className="h-[18px] w-[18px]" />
                              </span>
                              <ArrowUpRight className="h-[18px] w-[18px] opacity-85 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </div>
                            <div className="space-y-1">
                              <div className="text-lg font-bold leading-tight sm:text-xl">
                                {state.language === 'en' ? 'Talk with Nawak' : 'Bicara dengan Nawak'}
                              </div>
                              <div className="text-[11px] font-semibold opacity-75">
                                NawakLive Voice
                              </div>
                            </div>
                          </button>

                          <div className="grid grid-rows-2 gap-3">
                            <button
                              type="button"
                              onClick={() => composerInputRef.current?.focus()}
                              className="group flex min-h-[82px] flex-col justify-between rounded-[24px] bg-[var(--nawak-bento-2)] p-3.5 text-left text-[var(--nawak-bento-2-fg)] shadow-sm transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
                            >
                              <div className="flex items-center justify-between">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/15">
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </span>
                                <ArrowUpRight className="h-4 w-4 opacity-85" />
                              </div>
                              <div className="text-sm font-bold leading-tight">
                                {state.language === 'en' ? 'Smart Chat' : 'Obrolan Pintar'}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setBottomMode('studio');
                                setModeConfirmed(true);
                                setDestination('studio');
                              }}
                              className="group flex min-h-[82px] flex-col justify-between rounded-[24px] border border-[var(--nawak-border)]/70 bg-[var(--nawak-bento-3)] p-3.5 text-left text-[var(--nawak-bento-3-fg)] shadow-sm transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
                            >
                              <div className="flex items-center justify-between">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/12">
                                  <Sparkles className="h-3.5 w-3.5" />
                                </span>
                                <ArrowUpRight className="h-4 w-4 opacity-85" />
                              </div>
                              <div className="text-sm font-bold leading-tight">
                                NawakStudio 3-Agen
                              </div>
                            </button>
                          </div>
                        </div>

                        {/* Quick Prompt Chip */}
                        <button
                          type="button"
                          onClick={() => {
                            setBottomMode('obrolan');
                            void sendChatPrompt(strings.startPromptSuggestion);
                          }}
                          className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--nawak-border)]/80 bg-[var(--nawak-surface)]/90 px-4 py-2 text-left text-xs font-medium text-[var(--nawak-text)] transition hover:border-[var(--nawak-primary)] cursor-pointer"
                        >
                          <span className="shrink-0 font-bold text-[var(--nawak-primary)]">01</span>
                          <span className="truncate">{strings.startPromptSuggestion}</span>
                        </button>

                        {/* History + See All (Image 4 Bottom List) */}
                        {state.conversations.length > 0 && (
                          <section className="space-y-2.5 pt-1">
                            <div className="flex items-center justify-between">
                              <h2 className="text-sm font-bold text-[var(--nawak-text)]">
                                History
                              </h2>
                              <button
                                type="button"
                                onClick={() => setDestination('history')}
                                className="text-xs font-semibold text-[var(--nawak-text-muted)] hover:text-[var(--nawak-primary)] cursor-pointer"
                              >
                                {state.language === 'en' ? 'See all' : 'Lihat semua'}
                              </button>
                            </div>

                            <div className="space-y-2">
                              {state.conversations.slice(0, 3).map((conv, idx) => {
                                const badgeClass =
                                  idx === 0
                                    ? 'bg-[var(--nawak-bento-1)] text-[var(--nawak-bento-1-fg)]'
                                    : idx === 1
                                      ? 'bg-[var(--nawak-bento-2)] text-[var(--nawak-bento-2-fg)]'
                                      : 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]';
                                return (
                                  <button
                                    key={conv.id}
                                    type="button"
                                    onClick={() => handleSelectConversation(conv)}
                                    className="flex min-h-[54px] w-full items-center gap-3 rounded-[22px] border border-[var(--nawak-border)]/75 bg-[var(--nawak-surface)]/92 px-3.5 py-2.5 text-left transition hover:border-[var(--nawak-primary)] cursor-pointer"
                                  >
                                    <span
                                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${badgeClass}`}
                                    >
                                      {conv.mode === 'studio' ? (
                                        <Sparkles className="h-3.5 w-3.5" />
                                      ) : idx === 0 ? (
                                        <AudioWaveform className="h-3.5 w-3.5" />
                                      ) : (
                                        <MessageSquare className="h-3.5 w-3.5" />
                                      )}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="truncate text-xs font-semibold text-[var(--nawak-text)]">
                                        {conv.title}
                                      </div>
                                      <div className="text-[10.5px] text-[var(--nawak-text-muted)]">
                                        {conv.mode === 'studio' ? 'Studio' : 'Obrolan'} · {conv.bucket}
                                      </div>
                                    </div>
                                    <MoreVertical className="h-4 w-4 shrink-0 text-[var(--nawak-text-muted)]" />
                                  </button>
                                );
                              })}
                            </div>
                          </section>
                        )}
                      </motion.div>
                    ) : (
                      <motion.div
                        key="hero-studio"
                        initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.22 }}
                        className="flex min-h-[calc(100dvh-260px)] flex-col items-center justify-center space-y-4 text-center"
                      >
                        <NawakMascotAvatar
                          size={56}
                          palette={state.palette}
                          expression={state.expression}
                        />
                        <h1 className="text-2xl font-bold tracking-tight text-[var(--nawak-text)] text-balance sm:text-[28px]">
                          {strings.heroStudioTitle}
                        </h1>
                        <p className="text-xs font-medium text-[var(--nawak-text-muted)]">
                          {strings.heroStudioSubtitle}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setStudioJsonSchema((v) => !v)}
                            className={`min-h-[36px] rounded-full border px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                              studioJsonSchema
                                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                                : 'border-[var(--nawak-border)]/75 bg-[var(--nawak-surface)]/80 text-[var(--nawak-text-muted)]'
                            }`}
                          >
                            JSON Schema
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudioGrounding((v) => !v)}
                            className={`min-h-[36px] rounded-full border px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                              studioGrounding
                                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                                : 'border-[var(--nawak-border)]/75 bg-[var(--nawak-surface)]/80 text-[var(--nawak-text-muted)]'
                            }`}
                          >
                            Google Search
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBottomMode('studio');
                              setModeConfirmed(true);
                              setDestination('studio');
                            }}
                            className="min-h-[36px] rounded-full border border-[var(--nawak-border)]/75 bg-[var(--nawak-surface)]/80 px-4 py-1.5 text-xs font-medium text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
                          >
                            Buka Panel
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {destination === 'obrolan' && !isEmptyChat && (
                <div className="space-y-6 pb-4">
                  {/* Messages */}
                  {activeConversation?.messages.map((msg) => {
                    if (msg.role === 'user') {
                      return (
                        <div key={msg.id} className="flex flex-col items-end">
                          <span className="mb-1 pr-2 text-[11px] font-medium text-[var(--nawak-text-muted)]">
                            User{msg.attachmentLabel ? ` · ${msg.attachmentLabel}` : ''}
                          </span>
                          <div className="max-w-[85%] sm:max-w-[75%] rounded-[24px] rounded-br-md bg-[var(--nawak-primary-container)] px-4 py-3 text-sm leading-relaxed text-[var(--nawak-on-primary-container)]">
                            {msg.text}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <article key={msg.id} className="space-y-3">
                        <div className="flex items-center gap-2">
                          <NawakMascotAvatar
                            size={28}
                            palette={state.palette}
                            expression={
                              msg.isStreaming
                                ? 'curious'
                                : msg.hasError
                                  ? 'frustrated'
                                  : msg.feedback === 'helpful'
                                    ? 'proud'
                                    : msg.feedback === 'needs_work'
                                      ? 'unsettled'
                                      : state.expression
                            }
                          />
                          <span className="text-sm font-bold text-[var(--nawak-text)]">NawakAi</span>
                        </div>

                        <div
                          className={`whitespace-pre-wrap text-[15px] leading-relaxed ${
                            msg.hasError ? 'text-red-600 dark:text-red-400' : 'text-[var(--nawak-text)]'
                          }`}
                        >
                          {msg.text || (msg.isStreaming ? 'Menyusun jawaban...' : '')}
                        </div>

                        {msg.steps && msg.steps.length > 0 && (
                          <div className="space-y-2.5 pt-1">
                            {msg.steps.map((step) => (
                              <div
                                key={step.number}
                                className="rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-4 py-3"
                              >
                                <div className="text-sm font-bold text-[var(--nawak-primary)]">
                                  {step.number} {step.title}
                                </div>
                                <div className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
                                  {step.subtitle}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {msg.groundingSources && msg.groundingSources.length > 0 && (
                          <div className="flex flex-wrap gap-3 text-xs">
                            {msg.groundingSources.map((src) => (
                              <a
                                key={src.uri}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--nawak-tertiary)] underline-offset-2 hover:underline"
                              >
                                <span>{src.title}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ))}
                          </div>
                        )}

                        {!msg.isStreaming && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="font-mono text-[11px] text-[var(--nawak-text-muted)] tabular-nums">
                              {msg.modelLabel
                                ? `${msg.modelLabel} · ${msg.latencyMs ?? 0}ms`
                                : msg.timestamp}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleCopy(msg.text)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] hover:text-[var(--nawak-text)] cursor-pointer"
                                aria-label="Salin pesan"
                              >
                                <Copy className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMessageFeedback(msg.id, 'helpful')}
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
                                onClick={() => handleMessageFeedback(msg.id, 'needs_work')}
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--nawak-surface-container)] cursor-pointer ${
                                  msg.feedback === 'needs_work'
                                    ? 'text-[var(--nawak-primary)]'
                                    : 'text-[var(--nawak-text-muted)]'
                                }`}
                                aria-label="Perlu perbaikan"
                              >
                                <ThumbsDown className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>
              )}

              {destination === 'studio' && (
                <StudioPanel
                  systemInstruction={studioSystemInstruction}
                  onSystemInstructionChange={setStudioSystemInstruction}
                  prompt={studioPrompt}
                  onPromptChange={setStudioPrompt}
                  useJsonSchema={studioJsonSchema}
                  onToggleJsonSchema={setStudioJsonSchema}
                  useGrounding={studioGrounding}
                  onToggleGrounding={setStudioGrounding}
                  running={studioRunning}
                  error={studioError}
                  results={studioResults}
                  onRunStudio={() => void runStudio()}
                  onCopyText={(txt) => void handleCopy(txt)}
                  onApplyToChat={(txt) => {
                    setDestination('obrolan');
                    setBottomMode('obrolan');
                    setDraft(txt.slice(0, 320));
                  }}
                  placeholder={strings.studioPlaceholder}
                />
              )}

              {destination === 'workspace' && (
                <WorkspaceView
                  workspaces={state.workspaces}
                  activeWorkspaceId={state.activeWorkspaceId}
                  onSelectWorkspace={(ws: WorkspaceProjectItem) => {
                    updateState((prev) => ({ ...prev, activeWorkspaceId: ws.id }));
                    notify(`Proyek aktif: ${ws.name}`);
                  }}
                  onAddWorkspace={(ws: WorkspaceProjectItem) => {
                    updateState((prev) => ({
                      ...prev,
                      activeWorkspaceId: ws.id,
                      workspaces: [ws, ...prev.workspaces],
                    }));
                    notify(`Proyek ${ws.name} ditambahkan`);
                  }}
                  onRunSavedPrompt={handleRunSavedPrompt}
                />
              )}

              {destination === 'explore_skills' && (
                <SkillsView
                  skills={state.skills}
                  onToggleSkill={(skillId) => {
                    updateState((prev) => ({
                      ...prev,
                      skills: prev.skills.map((s) =>
                        s.id === skillId ? { ...s, active: !s.active } : s
                      ),
                    }));
                  }}
                  onAddSkill={(skill: SkillModuleItem) => {
                    updateState((prev) => ({
                      ...prev,
                      skills: [skill, ...prev.skills],
                    }));
                    notify(`Skill ${skill.name} aktif`);
                  }}
                />
              )}

              {destination === 'omnibrain' && (
                <OmniBrainView
                  customGatewayUrl={state.customGatewayUrl}
                  onChangeCustomGatewayUrl={(url) =>
                    updateState((prev) => ({ ...prev, customGatewayUrl: url }))
                  }
                />
              )}

              {destination === 'history' && (
                <HistoryView
                  conversations={state.conversations}
                  query={historyQuery}
                  onQueryChange={setHistoryQuery}
                  filter={historyFilter}
                  onFilterChange={setHistoryFilter}
                  onOpenConversation={handleSelectConversation}
                  onTogglePin={handleTogglePin}
                  onDeleteConversation={(id) => {
                    if (id === state.activeConvId) {
                      streamAbortRef.current?.abort();
                    }
                    updateState((prev) => {
                      const next = prev.conversations.filter((c) => c.id !== id);
                      return {
                        ...prev,
                        conversations: next,
                        activeConvId:
                          prev.activeConvId === id ? next[0]?.id ?? '' : prev.activeConvId,
                      };
                    });
                  }}
                  onNewChat={handleNewChat}
                  strings={strings}
                />
              )}

              {destination === 'settings' && (
                <SettingsView
                  language={state.language}
                  onLanguageChange={(language) => updateState((prev) => ({ ...prev, language }))}
                  palette={state.palette}
                  onPaletteChange={(palette) => updateState((prev) => ({ ...prev, palette }))}
                  expression={state.expression}
                  onExpressionChange={(expression) =>
                    updateState((prev) => ({ ...prev, expression }))
                  }
                  voiceOrbTheme={state.voiceOrbTheme}
                  onVoiceOrbThemeChange={(voiceOrbTheme) =>
                    updateState((prev) => ({ ...prev, voiceOrbTheme }))
                  }
                  themeMode={state.themeMode}
                  onThemeModeChange={(themeMode) => updateState((prev) => ({ ...prev, themeMode }))}
                  surfaceStyle={state.surfaceStyle}
                  onSurfaceStyleChange={(surfaceStyle) =>
                    updateState((prev) => ({ ...prev, surfaceStyle }))
                  }
                  personality={state.personality}
                  onPersonalityChange={(personality) =>
                    updateState((prev) => ({ ...prev, personality }))
                  }
                  onOpenDestination={(dest) => setDestination(dest)}
                  onShowOnboarding={() => setShowOnboardingOverlay(true)}
                  onHandoffShare={() => void handleHandoffShare()}
                  strings={strings}
                />
              )}
            </div>
          </main>

          {/* Desktop / Foldable 2-Pane Right Inspector (Mockup 06 & 07) */}
          {destination === 'obrolan' && showDesktopInspector && (
            <aside className="hidden xl:block xl:w-[360px] xl:shrink-0 overflow-y-auto border-l border-[var(--nawak-border)] bg-[var(--nawak-surface-low)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--nawak-text)]">NawakStudio</h2>
                <button
                  type="button"
                  onClick={() => setShowDesktopInspector(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  aria-label="Tutup panel Studio"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <StudioPanel
                compact
                systemInstruction={studioSystemInstruction}
                onSystemInstructionChange={setStudioSystemInstruction}
                prompt={studioPrompt}
                onPromptChange={setStudioPrompt}
                useJsonSchema={studioJsonSchema}
                onToggleJsonSchema={setStudioJsonSchema}
                useGrounding={studioGrounding}
                onToggleGrounding={setStudioGrounding}
                running={studioRunning}
                error={studioError}
                results={studioResults}
                onRunStudio={() => void runStudio()}
                onCopyText={(txt) => void handleCopy(txt)}
                placeholder={strings.studioPlaceholder}
              />
            </aside>
          )}
        </div>

        {/* Gemini-Style Bottom Dock: Compact Transparent Auto-Hiding Mode Switcher + Concentric Capsule Chatbox */}
        {destination === 'obrolan' && (
          <div className="shrink-0 bg-gradient-to-t from-[var(--nawak-bg)] via-[var(--nawak-bg)]/95 to-transparent px-4 pt-1.5 pb-4">
            <div className="mx-auto flex w-full max-w-[740px] flex-col items-center gap-2.5">
              {/* Compact Transparent Sliding Mode Switcher — visible on empty state, auto-hides once chat/studio starts */}
              <AnimatePresence>
                {showModeSwitcher && (
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: 6 }}
                    transition={{ duration: 0.18 }}
                    role="tablist"
                    aria-label="Mode Asisten"
                    className="inline-flex items-center gap-1 bg-transparent"
                  >
                    {([
                      { id: 'obrolan', label: 'Obrolan' },
                      { id: 'studio', label: 'Studio' },
                    ] as const).map((mode) => {
                      const selected = bottomMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setBottomMode(mode.id)}
                          className={`relative min-h-[30px] rounded-full px-3.5 py-1 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                            selected
                              ? 'text-[var(--nawak-text)]'
                              : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="nawak-mode-pill"
                              transition={
                                prefersReduced
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 420, damping: 32 }
                              }
                              className="absolute inset-0 rounded-full border border-[var(--nawak-border)]/50 bg-[var(--nawak-surface-container)]/80 backdrop-blur-md"
                            />
                          )}
                          <span className="relative z-10">{mode.label}</span>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Gemini-Sized & Concentric Capsule Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendChatPrompt();
                }}
                className={`w-full bg-[var(--nawak-surface-container)] shadow-sm ring-1 ring-[var(--nawak-border)]/45 backdrop-blur-md ${
                  activeAttachment ? 'rounded-[26px] px-2 pt-2.5 pb-1.5' : 'rounded-full p-1.5 pl-2'
                }`}
              >
                {activeAttachment && (
                  <div className="mb-2 ml-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-xs font-medium text-[var(--nawak-on-primary-container)]">
                    <span>{activeAttachment}</span>
                    <button
                      type="button"
                      onClick={() => setActiveAttachment(null)}
                      aria-label="Hapus lampiran"
                      className="cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex min-h-[42px] items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowAttachmentModal(true)}
                    className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-[var(--nawak-text-muted)] transition hover:bg-[var(--nawak-surface-high)] hover:text-[var(--nawak-text)] cursor-pointer"
                    aria-label="Tambah lampiran"
                  >
                    <Plus className="h-5 w-5 stroke-[1.8]" />
                  </button>

                  <input
                    ref={composerInputRef}
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      bottomMode === 'studio'
                        ? strings.studioPromptShort
                        : strings.composerPlaceholder
                    }
                    className="min-h-[42px] min-w-0 flex-1 bg-transparent px-1.5 text-[15px] text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:outline-none sm:text-base"
                  />

                  <button
                    type="button"
                    onClick={() => setShowVoiceLive(true)}
                    className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-[var(--nawak-text-muted)] transition hover:bg-[var(--nawak-surface-high)] hover:text-[var(--nawak-text)] cursor-pointer"
                    aria-label="Input suara NawakLive"
                  >
                    <Mic className="h-[19px] w-[19px] stroke-[1.8]" />
                  </button>

                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={() => streamAbortRef.current?.abort()}
                      className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[var(--nawak-surface-high)] text-[var(--nawak-text)] transition hover:opacity-90 cursor-pointer"
                      aria-label="Hentikan respons"
                    >
                      <Square className="h-4 w-4 fill-current" />
                    </button>
                  ) : hasComposerText ? (
                    <button
                      type="submit"
                      disabled={composerBusy}
                      className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] transition hover:opacity-90 disabled:opacity-45 cursor-pointer"
                      aria-label="Kirim"
                    >
                      <ArrowUp className="h-5 w-5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowVoiceLive(true)}
                      className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[var(--nawak-primary)]/18 text-[var(--nawak-primary)] ring-1 ring-[var(--nawak-primary)]/25 transition hover:bg-[var(--nawak-primary)]/28 cursor-pointer"
                      aria-label="Buka NawakLive"
                    >
                      <AudioWaveform className="h-[19px] w-[19px]" />
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Overlays & Toasts */}
      {showOnboardingOverlay && (
        <OnboardingOverlay
          personality={state.personality}
          palette={state.palette}
          onSelectPersonality={(personality) =>
            updateState((prev) => ({ ...prev, personality }))
          }
          onStartChat={() => {
            updateState((prev) => ({ ...prev, onboardingDone: true }));
            setShowOnboardingOverlay(false);
          }}
          onOpenOmniBrain={() => {
            updateState((prev) => ({ ...prev, onboardingDone: true }));
            setShowOnboardingOverlay(false);
            setDestination('omnibrain');
          }}
          strings={strings}
        />
      )}

      {showVoiceLive && (
        <VoiceLiveOverlay
          personality={state.personality}
          language={state.language}
          workspaceBrief={
            activeWorkspace ? `${activeWorkspace.name} — ${activeWorkspace.brief}` : ''
          }
          orbTheme={state.voiceOrbTheme}
          onOrbThemeChange={(voiceOrbTheme) =>
            updateState((prev) => ({ ...prev, voiceOrbTheme }))
          }
          strings={strings}
          onSendToChat={(prompt) => void sendChatPrompt(prompt)}
          onClose={() => setShowVoiceLive(false)}
        />
      )}

      {showAttachmentModal && (
        <AttachmentModal
          onSelect={(label) => setActiveAttachment(label)}
          onClose={() => setShowAttachmentModal(false)}
        />
      )}

      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 whitespace-nowrap rounded-full bg-[var(--nawak-text)] px-4 py-2 text-xs font-semibold text-[var(--nawak-bg)] shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
