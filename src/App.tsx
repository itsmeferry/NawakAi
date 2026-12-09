import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { BottomDockBar, DockCustomizerSheet } from './components/BottomDockBar';
import { NavigationDrawer } from './components/NavigationDrawer';
import { AttachmentModal } from './components/Overlays';
import { OfflineIndicator } from './components/PWAControls';
import { HistoryView } from './components/SecondaryViews';
import {
  INITIAL_STATE,
  loadNawakState,
  NawakPersistedState,
  saveNawakState,
  triggerNawakHaptic,
} from './state/nawakStore';
import { AGENT_PERSONAS, stringsFor } from './lib/nawakStrings';
import { ChatScreen } from './screens/ChatScreen';
import { HomeHubScreen } from './screens/HomeHubScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StudioScreen } from './screens/StudioScreen';
import { VoiceLiveScreen } from './screens/VoiceLiveScreen';
import { WorkspaceSkillsScreen } from './screens/WorkspaceSkillsScreen';
import { getPaletteToken } from './theme/nawakPalettes';
import {
  ConversationItem,
  DockDestinationId,
  FlowGenerateKind,
  GroundingSource,
  HistoryFilter,
  MediaAttachment,
  NawakCoreMode,
  NawakDestination,
  PreviewMessage,
  SkillModuleItem,
  StudioBuildResult,
  WorkspaceProjectItem,
} from './types/nawak';

const DOCK_VISIBLE_DESTINATIONS = new Set<NawakDestination>([
  'home',
  'workspace',
  'explore_skills',
  'history',
  'settings',
]);

export default function App() {
  const [state, setState] = useState<NawakPersistedState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  // Unified 3-Mode Default Landing: NawakNgobrol
  const [destination, setDestination] = useState<NawakDestination>('obrolan');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showDockCustomizer, setShowDockCustomizer] = useState(false);
  const [showDesktopSplit, setShowDesktopSplit] = useState(false);

  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('semua');

  const [draft, setDraft] = useState('');
  const [activeAttachment, setActiveAttachment] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  // NawakStudio Builder state
  const [studioSystemInstruction, setStudioSystemInstruction] = useState(
    'Fokus pada UI bersih, interaktif penuh, dan responsif di Android maupun Web.'
  );
  const [studioPrompt, setStudioPrompt] = useState('');
  const [studioAttachment, setStudioAttachment] = useState<string | null>(null);
  const [studioJsonSchema, setStudioJsonSchema] = useState(false);
  const [studioGrounding, setStudioGrounding] = useState(false);
  const [studioRunning, setStudioRunning] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [studioBuildResult, setStudioBuildResult] = useState<StudioBuildResult | null>(null);

  // Overlays & Feedback
  const [showOnboardingOverlay, setShowOnboardingOverlay] = useState(false);
  const [showVoiceLive, setShowVoiceLive] = useState(false);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  // Hydrate persisted state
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

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    void saveNawakState(state);
  }, [state, hydrated]);

  // Listen to OS dark mode
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark =
    state.themeMode === 'dark' || (state.themeMode === 'system' && systemPrefersDark);

  // Sync HTML dark class, data-palette & meta theme-color
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-palette', state.palette);
    document.documentElement.setAttribute('data-density', state.displayDensity ?? 'comfortable');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      const matched = getPaletteToken(state.palette);
      themeMeta.setAttribute('content', isDark ? matched.darkBg : matched.lightBg);
    }
  }, [isDark, state.palette, state.displayDensity]);

  // Browser back behavior (Predictive Back web parity)
  useEffect(() => {
    const handlePop = () => {
      if (showVoiceLive) {
        setShowVoiceLive(false);
      } else if (drawerOpen) {
        setDrawerOpen(false);
      } else if (destination !== 'obrolan') {
        setDestination('obrolan');
      }
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [showVoiceLive, drawerOpen, destination]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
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
      state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0],
    [state.workspaces, state.activeWorkspaceId]
  );

  const notify = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  };

  const updateState = (updater: (prev: NawakPersistedState) => NawakPersistedState) => {
    setState((prev) => updater(prev));
  };

  const navigateTo = (dest: NawakDestination) => {
    triggerNawakHaptic(state.hapticFeedback, 8);
    setDestination(dest);
    setDrawerOpen(false);
  };

  const handleSwitchCoreMode = (mode: NawakCoreMode) => {
    triggerNawakHaptic(state.hapticFeedback, 10);
    if (mode === 'live') {
      setShowVoiceLive(true);
    } else if (mode === 'studio') {
      setDestination('studio');
    } else {
      setDestination('obrolan');
    }
    setDrawerOpen(false);
  };

  const handleTogglePin = (id: string) => {
    triggerNawakHaptic(state.hapticFeedback, 10);
    updateState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === id ? { ...c, pinned: !c.pinned } : c
      ),
    }));
  };

  const handleNewChat = () => {
    triggerNawakHaptic(state.hapticFeedback, 10);
    streamAbortRef.current?.abort();
    updateState((prev) => ({ ...prev, activeConvId: '' }));
    setDestination('obrolan');
    setActiveAttachment(null);
    setDrawerOpen(false);
  };

  const handleSelectConversation = (conv: ConversationItem) => {
    triggerNawakHaptic(state.hapticFeedback, 8);
    if (conv.id !== state.activeConvId) {
      streamAbortRef.current?.abort();
    }
    updateState((prev) => ({ ...prev, activeConvId: conv.id }));
    setDestination(conv.mode === 'studio' ? 'studio' : 'obrolan');
    setDrawerOpen(false);
  };

  const runStudioBuild = async (overridePrompt?: string) => {
    const targetPrompt = (overridePrompt ?? studioPrompt).trim();
    if (!targetPrompt || studioRunning) return;
    triggerNawakHaptic(state.hapticFeedback, 14);
    setStudioRunning(true);
    setStudioError(null);
    try {
      const res = await fetch('/api/studio/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: targetPrompt,
          systemInstruction: studioSystemInstruction,
          mode: state.studioMode,
          language: state.language,
          previousSummary: studioBuildResult?.summary ?? '',
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; build?: StudioBuildResult; error?: string } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        data = { ok: false, error: `HTTP ${res.status} dari server NawakStudio.` };
      }
      if (!res.ok || !data.ok || !data.build) {
        setStudioError(data.error ?? 'Gagal membangun proyek di NawakStudio.');
      } else {
        setStudioBuildResult(data.build);
        setShowDesktopSplit(true);
      }
    } catch {
      setStudioError('Gagal menghubungi server NawakStudio.');
    } finally {
      setStudioRunning(false);
    }
  };

  const appendPlaceholderConversation = (
    clean: string,
    agentLabel: string,
    liveStatus: string,
    attachmentUsed: string | null
  ): { targetId: string; replyId: string; priorHistory: PreviewMessage[] } => {
    let targetId = activeConversation?.id ?? '';
    const priorHistory = activeConversation?.messages ?? [];

    const userMsg: PreviewMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: 'Baru saja',
      attachmentLabel: attachmentUsed ?? undefined,
    };
    const replyId = `a-${Date.now() + 1}`;
    const placeholder: PreviewMessage = {
      id: replyId,
      role: 'assistant',
      agentLabel,
      liveStatus,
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
        activeConvId: targetId,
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

    return { targetId, replyId, priorHistory };
  };

  const runFlowGenerate = async (clean: string, kind: FlowGenerateKind) => {
    const labelMap: Record<FlowGenerateKind, { agent: string; status: string }> = {
      image: { agent: 'NawakNgobrol', status: 'Membuat Gambar...' },
      video: { agent: 'Google Flow', status: 'Merender Video...' },
      pdf: { agent: 'NawakNgobrol', status: 'Menyusun PDF...' },
    };

    const { targetId, replyId } = appendPlaceholderConversation(
      clean,
      labelMap[kind].agent,
      labelMap[kind].status,
      activeAttachment
    );

    setActiveAttachment(null);
    setDestination('obrolan');
    setDrawerOpen(false);
    setIsStreaming(true);

    window.setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);

    try {
      const response = await fetch('/api/flow/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          prompt: clean,
          language: state.language,
        }),
      });
      const raw = await response.text();
      let payload: {
        ok?: boolean;
        kind?: FlowGenerateKind;
        mediaUrl?: string;
        mimeType?: string;
        filename?: string;
        caption?: string;
        title?: string;
        subtitle?: string;
        summary?: string;
        pageCount?: number;
        sizeBytes?: number;
        latencyMs?: number;
        groundingSources?: Array<{ title: string; uri: string }>;
        error?: string;
      } = {};
      try {
        payload = JSON.parse(raw) as typeof payload;
      } catch {
        payload = { ok: false, error: `HTTP ${response.status} dari server.` };
      }

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? 'Gagal membuat konten Google Flow.');
      }

      const attachment: MediaAttachment | undefined = payload.mediaUrl
        ? {
            kind: payload.kind ?? kind,
            url: payload.mediaUrl,
            filename: payload.filename ?? `nawakai-${kind}`,
            mimeType: payload.mimeType ?? 'application/octet-stream',
            title: payload.title,
            subtitle: payload.subtitle,
            sizeBytes: payload.sizeBytes,
            pageCount: payload.pageCount,
          }
        : undefined;

      const bodyText =
        kind === 'pdf'
          ? payload.summary || `Dokumen PDF "${payload.title ?? clean}" siap diunduh.`
          : payload.summary || payload.caption || `Hasil ${kind} berhasil dibuat.`;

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
                        hasError: false,
                        liveStatus:
                          kind === 'video'
                            ? attachment
                              ? 'Google Flow'
                              : 'Info Google Flow'
                            : kind === 'pdf'
                              ? 'PDF Siap'
                              : 'Gambar Siap',
                        text: bodyText,
                        media: attachment,
                        groundingSources: payload.groundingSources ?? [],
                        latencyMs: payload.latencyMs,
                        timestamp: 'Baru saja',
                      }
                    : m
                ),
              }
        ),
      }));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal membuat media di NawakNgobrol.';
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
                        hasError: true,
                        liveStatus: 'Gagal',
                        text: message,
                        timestamp: 'Baru saja',
                      }
                    : m
                ),
              }
        ),
      }));
    } finally {
      setIsStreaming(false);
    }
  };

  const sendChatPrompt = async (overridePrompt?: string, flowKind?: FlowGenerateKind) => {
    const clean = (overridePrompt ?? draft).trim();
    if (!clean || isStreaming) return;
    triggerNawakHaptic(state.hapticFeedback, 12);

    if (!overridePrompt) setDraft('');

    if (flowKind) {
      await runFlowGenerate(clean, flowKind);
      return;
    }

    const activePersonaObj =
      AGENT_PERSONAS.find((a) => a.id === state.agentPersona) ?? AGENT_PERSONAS[0];

    const { targetId, replyId, priorHistory } = appendPlaceholderConversation(
      clean,
      activePersonaObj.name,
      'Menyusun...',
      activeAttachment
    );

    const attachmentUsed = activeAttachment ?? '';
    setActiveAttachment(null);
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
          personality: activePersonaObj.personality ?? state.personality,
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
              finalLatency = event.latencyMs;
              groundingSources = event.groundingSources ?? [];
            } else if (event.type === 'error') {
              streamError = event.error ?? 'Streaming gagal.';
            }
          } catch {
            // ignore partial SSE JSON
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
                        liveStatus: streamError ? 'Terhenti' : 'Siap membantu',
                        text: streamError
                          ? streamError
                          : accumulated || 'Respons kosong diterima.',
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
                        liveStatus: isAbort ? 'Dihentikan' : 'Gagal',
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

  const handleSpeakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      notify('Pembacaan suara tidak didukung browser ini');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = state.language === 'en' ? 'en-US' : 'id-ID';
    window.speechSynthesis.speak(utter);
    notify('Membacakan respons NawakAi...');
  };

  const handleMessageFeedback = (msgId: string, feedback: 'helpful' | 'needs_work') => {
    if (!activeConversation) return;
    triggerNawakHaptic(state.hapticFeedback, 8);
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

  const handleExportBackupJson = () => {
    try {
      const payload = JSON.stringify(state, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nawakai-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('Cadangan JSON NawakAi berhasil diunduh');
    } catch {
      notify('Gagal mengekspor cadangan JSON');
    }
  };

  const handleSelectDock = (dockId: DockDestinationId) => {
    triggerNawakHaptic(state.hapticFeedback, 10);
    if (dockId === 'live') {
      setShowVoiceLive(true);
      return;
    }
    navigateTo(dockId);
  };

  const handleVoiceDispatchAction = (
    targetMode: 'ngobrol' | 'studio',
    actionType: string,
    actionPrompt: string
  ) => {
    setShowVoiceLive(false);
    if (targetMode === 'studio') {
      setDestination('studio');
      setStudioPrompt(actionPrompt);
      void runStudioBuild(actionPrompt);
      return;
    }

    setDestination('obrolan');
    const kind: FlowGenerateKind | undefined =
      actionType === 'image' || actionType === 'video' || actionType === 'pdf'
        ? actionType
        : undefined;
    void sendChatPrompt(actionPrompt, kind);
  };

  const activeDockId: DockDestinationId = DOCK_VISIBLE_DESTINATIONS.has(destination)
    ? (destination as DockDestinationId)
    : destination === 'studio'
      ? 'studio'
      : 'obrolan';

  const showBottomDock = DOCK_VISIBLE_DESTINATIONS.has(destination);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--nawak-bg)] text-[var(--nawak-text)]">
      {/* Persistent Drawer on Tablet/Desktop (md+) */}
      <div className="hidden md:block md:w-[272px] md:shrink-0">
        <NavigationDrawer
          destination={destination}
          nickname={state.nickname}
          onSelectDestination={navigateTo}
          onNewChat={handleNewChat}
          onOpenLive={() => setShowVoiceLive(true)}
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

      {/* Mobile Slide-Out Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="h-full w-4/5 max-w-[310px] shadow-2xl">
            <NavigationDrawer
              destination={destination}
              nickname={state.nickname}
              onSelectDestination={navigateTo}
              onNewChat={handleNewChat}
              onOpenLive={() => setShowVoiceLive(true)}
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
            className="flex-1 bg-black/30 backdrop-blur-[2px]"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {destination === 'obrolan' ? (
            <div className="nawak-a17-aura min-w-0 flex-1">
              <ChatScreen
                nickname={state.nickname}
                language={state.language}
                palette={state.palette}
                expression={state.expression}
                agentPersona={state.agentPersona}
                onChangeAgentPersona={(agentPersona) => {
                  const found = AGENT_PERSONAS.find((a) => a.id === agentPersona);
                  updateState((prev) => ({
                    ...prev,
                    agentPersona,
                    personality: found?.personality ?? prev.personality,
                  }));
                  notify(`Gaya Nawak: ${found?.name ?? agentPersona}`);
                }}
                conversation={activeConversation}
                workspaces={state.workspaces}
                activeWorkspaceId={state.activeWorkspaceId}
                onSelectWorkspaceId={(activeWorkspaceId) =>
                  updateState((prev) => ({ ...prev, activeWorkspaceId }))
                }
                draft={draft}
                onDraftChange={setDraft}
                activeAttachment={activeAttachment}
                onClearAttachment={() => setActiveAttachment(null)}
                onOpenAttachmentPicker={() => setShowAttachmentModal(true)}
                isStreaming={isStreaming}
                onSend={(override, flowKind) => void sendChatPrompt(override, flowKind)}
                onRegenerate={(prevPrompt) => void sendChatPrompt(prevPrompt)}
                onStopStreaming={() => streamAbortRef.current?.abort()}
                onNewChat={handleNewChat}
                onSwitchCoreMode={handleSwitchCoreMode}
                onOpenDrawer={() => setDrawerOpen(true)}
                onOpenProfile={() => navigateTo('profile')}
                onOpenLive={() => setShowVoiceLive(true)}
                onCopy={(t) => void handleCopy(t)}
                onSpeakText={handleSpeakText}
                onFeedback={handleMessageFeedback}
                onHandoffShare={() => void handleHandoffShare()}
                chatEndRef={chatEndRef}
              />
            </div>
          ) : destination === 'studio' ? (
            <div className="nawak-a17-aura min-w-0 flex-1">
              <StudioScreen
                palette={state.palette}
                studioMode={state.studioMode}
                onChangeStudioMode={(studioMode) => {
                  triggerNawakHaptic(state.hapticFeedback, 8);
                  updateState((prev) => ({ ...prev, studioMode }));
                }}
                prompt={studioPrompt}
                onPromptChange={setStudioPrompt}
                systemInstruction={studioSystemInstruction}
                onSystemInstructionChange={setStudioSystemInstruction}
                useJsonSchema={studioJsonSchema}
                onToggleJsonSchema={setStudioJsonSchema}
                useGrounding={studioGrounding}
                onToggleGrounding={setStudioGrounding}
                running={studioRunning}
                error={studioError}
                buildResult={studioBuildResult}
                activeWorkspace={activeWorkspace}
                attachmentName={studioAttachment}
                onSelectAttachment={setStudioAttachment}
                onRunStudio={(override) => void runStudioBuild(override)}
                onResetToIdle={() => {
                  setStudioBuildResult(null);
                  setStudioError(null);
                }}
                onSwitchCoreMode={handleSwitchCoreMode}
                onOpenDrawer={() => setDrawerOpen(true)}
                onOpenVoiceLive={() => setShowVoiceLive(true)}
                onCopyText={(txt) => void handleCopy(txt)}
                onApplyToChat={(txt) => {
                  setDestination('obrolan');
                  setDraft(txt.slice(0, 320));
                }}
              />
            </div>
          ) : (
            <main className="nawak-a17-aura flex-1 overflow-y-auto px-4 py-4 sm:px-6">
              {destination === 'home' && (
                <HomeHubScreen
                  nickname={state.nickname}
                  palette={state.palette}
                  agentPersona={state.agentPersona}
                  onChangeAgentPersona={(agentPersona) => {
                    const found = AGENT_PERSONAS.find((a) => a.id === agentPersona);
                    updateState((prev) => ({
                      ...prev,
                      agentPersona,
                      personality: found?.personality ?? prev.personality,
                    }));
                    notify(`Gaya dipilih: ${found?.name ?? agentPersona}`);
                  }}
                  workspaces={state.workspaces}
                  skills={state.skills}
                  conversations={state.conversations}
                  crossDeviceHandoff={state.crossDeviceHandoff}
                  homeSuggestions={state.homeSuggestions}
                  onOpenDrawer={() => setDrawerOpen(true)}
                  onOpenProfile={() => navigateTo('profile')}
                  onOpenLive={() => setShowVoiceLive(true)}
                  onOpenDestination={navigateTo}
                  onSelectConversation={handleSelectConversation}
                  onQuickPrompt={(p) => {
                    updateState((prev) => ({ ...prev, activeConvId: '' }));
                    setDestination('obrolan');
                    void sendChatPrompt(p);
                  }}
                />
              )}

              {(destination === 'explore_skills' || destination === 'workspace') && (
                <WorkspaceSkillsScreen
                  key={destination}
                  initialTab={destination === 'workspace' ? 'workspace' : 'skills'}
                  palette={state.palette}
                  skills={state.skills}
                  onToggleSkill={(skillId) => {
                    triggerNawakHaptic(state.hapticFeedback, 8);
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
                    notify(`Skill ${skill.name} ditambahkan`);
                  }}
                  connectors={state.connectors}
                  onToggleConnector={(id) => {
                    triggerNawakHaptic(state.hapticFeedback, 8);
                    updateState((prev) => ({
                      ...prev,
                      connectors: prev.connectors.map((c) =>
                        c.id === id ? { ...c, connected: !c.connected } : c
                      ),
                    }));
                  }}
                  workspaces={state.workspaces}
                  activeWorkspaceId={state.activeWorkspaceId}
                  onSelectWorkspace={(ws: WorkspaceProjectItem) => {
                    updateState((prev) => ({ ...prev, activeWorkspaceId: ws.id }));
                    notify(`Proyek aktif: ${ws.name}`);
                  }}
                  memories={state.memories}
                  onSyncMemories={() => {
                    triggerNawakHaptic(state.hapticFeedback, 12);
                    notify('Memori NawakAi tersinkron dengan Google Drive');
                  }}
                  onScopedFilesPicked={(names) => {
                    setActiveAttachment(names[0]);
                    notify(`${names.length} berkas dipilih via Scoped Picker`);
                  }}
                  onBack={() => navigateTo('obrolan')}
                />
              )}

              {destination === 'settings' && (
                <SettingsScreen
                  nickname={state.nickname}
                  onNicknameChange={(nickname) =>
                    updateState((prev) => ({ ...prev, nickname }))
                  }
                  language={state.language}
                  onLanguageChange={(language) =>
                    updateState((prev) => ({ ...prev, language }))
                  }
                  palette={state.palette}
                  onPaletteChange={(palette) => {
                    triggerNawakHaptic(state.hapticFeedback, 8);
                    updateState((prev) => ({ ...prev, palette }));
                  }}
                  expression={state.expression}
                  onExpressionChange={(expression) =>
                    updateState((prev) => ({ ...prev, expression }))
                  }
                  voiceOrbTheme={state.voiceOrbTheme}
                  onVoiceOrbThemeChange={(voiceOrbTheme) =>
                    updateState((prev) => ({ ...prev, voiceOrbTheme }))
                  }
                  themeMode={state.themeMode}
                  onThemeModeChange={(themeMode) => {
                    triggerNawakHaptic(state.hapticFeedback, 8);
                    updateState((prev) => ({ ...prev, themeMode }));
                  }}
                  surfaceStyle={state.surfaceStyle}
                  onSurfaceStyleChange={(surfaceStyle) =>
                    updateState((prev) => ({ ...prev, surfaceStyle }))
                  }
                  displayDensity={state.displayDensity ?? 'comfortable'}
                  onDisplayDensityChange={(displayDensity) => {
                    triggerNawakHaptic(state.hapticFeedback, 8);
                    updateState((prev) => ({ ...prev, displayDensity }));
                  }}
                  personality={state.personality}
                  onPersonalityChange={(personality) =>
                    updateState((prev) => ({ ...prev, personality }))
                  }
                  hapticFeedback={state.hapticFeedback}
                  onToggleHapticFeedback={(hapticFeedback) => {
                    triggerNawakHaptic(hapticFeedback, 12);
                    updateState((prev) => ({ ...prev, hapticFeedback }));
                  }}
                  visualAnswerMode={state.visualAnswerMode}
                  onVisualAnswerModeChange={(visualAnswerMode) =>
                    updateState((prev) => ({ ...prev, visualAnswerMode }))
                  }
                  homeSuggestions={state.homeSuggestions}
                  onToggleHomeSuggestions={(homeSuggestions) =>
                    updateState((prev) => ({ ...prev, homeSuggestions }))
                  }
                  appBubbles={state.appBubbles}
                  onToggleAppBubbles={(appBubbles) =>
                    updateState((prev) => ({ ...prev, appBubbles }))
                  }
                  liveUpdates={state.liveUpdates}
                  onToggleLiveUpdates={(liveUpdates) =>
                    updateState((prev) => ({ ...prev, liveUpdates }))
                  }
                  handoffApi={state.handoffApi}
                  onToggleHandoffApi={(handoffApi) =>
                    updateState((prev) => ({ ...prev, handoffApi }))
                  }
                  lanAccessEnabled={state.lanAccessEnabled}
                  onToggleLanAccessEnabled={(lanAccessEnabled) =>
                    updateState((prev) => ({ ...prev, lanAccessEnabled }))
                  }
                  lanServerUrl={state.lanServerUrl}
                  onLanServerUrlChange={(lanServerUrl) =>
                    updateState((prev) => ({ ...prev, lanServerUrl }))
                  }
                  onOpenDestination={navigateTo}
                  onOpenDockCustomizer={() => setShowDockCustomizer(true)}
                  onShowOnboarding={() => setShowOnboardingOverlay(true)}
                  onHandoffShare={() => void handleHandoffShare()}
                  onBack={() => navigateTo('obrolan')}
                  strings={strings}
                />
              )}

              {destination === 'profile' && (
                <ProfileScreen
                  nickname={state.nickname}
                  handle={state.handle}
                  palette={state.palette}
                  googleConnected={state.googleConnected}
                  crossDeviceHandoff={state.crossDeviceHandoff}
                  onUpdateProfile={(nickname, handle) => {
                    updateState((prev) => ({ ...prev, nickname, handle }));
                    notify('Profil NawakAi diperbarui');
                  }}
                  onToggleGoogleConnected={() => {
                    updateState((prev) => ({
                      ...prev,
                      googleConnected: !prev.googleConnected,
                    }));
                    notify(
                      state.googleConnected
                        ? 'Koneksi Google dijeda'
                        : 'Akun Google Workspace terhubung'
                    );
                  }}
                  onToggleCrossDeviceHandoff={(crossDeviceHandoff) => {
                    triggerNawakHaptic(state.hapticFeedback, 8);
                    updateState((prev) => ({ ...prev, crossDeviceHandoff }));
                  }}
                  onExportBackupJson={handleExportBackupJson}
                  onResetAndSignOut={() => {
                    updateState((prev) => ({
                      ...prev,
                      onboardingDone: false,
                      googleConnected: false,
                    }));
                    setShowOnboardingOverlay(true);
                    navigateTo('obrolan');
                  }}
                  onBack={() => navigateTo('obrolan')}
                />
              )}

              {destination === 'history' && (
                <div className="mx-auto w-full max-w-[740px] space-y-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('obrolan')}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] cursor-pointer"
                      aria-label="Kembali ke NawakNgobrol"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(true)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] md:hidden cursor-pointer"
                      aria-label="Menu"
                    >
                      <Menu className="h-4 w-4" />
                    </button>
                  </div>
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
                </div>
              )}
            </main>
          )}

          {/* Adaptive 2-Pane Split Preview on Desktop when a Studio build exists */}
          {destination === 'obrolan' && showDesktopSplit && studioBuildResult && (
            <aside className="hidden xl:flex xl:w-[420px] xl:shrink-0 flex-col border-l border-[var(--nawak-border)] bg-[var(--nawak-surface-low)] p-4 gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[var(--nawak-text)]">
                    {studioBuildResult.appTitle}
                  </div>
                  <div className="text-[11px] text-[var(--nawak-text-muted)]">
                    NawakStudio Live Preview
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDesktopSplit(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  aria-label="Tutup panel Preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <iframe
                title={studioBuildResult.appTitle}
                sandbox="allow-scripts"
                srcDoc={studioBuildResult.previewHtml}
                className="flex-1 w-full rounded-2xl border border-[var(--nawak-border)] bg-white"
              />
            </aside>
          )}
        </div>

        {/* Customizable Floating Bottom Dock on secondary destinations */}
        {showBottomDock && (
          <BottomDockBar
            items={state.dockItems}
            activeId={activeDockId}
            dockStyle={state.dockStyle}
            labelMode={state.dockLabelMode}
            onSelect={handleSelectDock}
            onOpenCustomizer={() => setShowDockCustomizer(true)}
          />
        )}
      </div>

      {/* Onboarding */}
      {showOnboardingOverlay && (
        <OnboardingScreen
          nickname={state.nickname}
          onChangeNickname={(nickname) => updateState((prev) => ({ ...prev, nickname }))}
          language={state.language}
          onChangeLanguage={(language) => updateState((prev) => ({ ...prev, language }))}
          themeMode={state.themeMode}
          onChangeThemeMode={(themeMode) => updateState((prev) => ({ ...prev, themeMode }))}
          palette={state.palette}
          onChangePalette={(palette) => updateState((prev) => ({ ...prev, palette }))}
          agentPersona={state.agentPersona}
          onChangeAgentPersona={(agentPersona) => {
            const found = AGENT_PERSONAS.find((a) => a.id === agentPersona);
            updateState((prev) => ({
              ...prev,
              agentPersona,
              personality: found?.personality ?? prev.personality,
            }));
          }}
          onGoogleConnect={() => {
            updateState((prev) => ({ ...prev, googleConnected: true }));
            notify('Akun Google terhubung ke Workspace NawakAi');
          }}
          onFinish={() => {
            triggerNawakHaptic(state.hapticFeedback, 12);
            updateState((prev) => ({ ...prev, onboardingDone: true }));
            setShowOnboardingOverlay(false);
            setDestination('obrolan');
          }}
        />
      )}

      {/* NawakLive Voice Assistant */}
      {showVoiceLive && (
        <VoiceLiveScreen
          personality={state.personality}
          language={state.language}
          workspaceBrief={
            activeWorkspace ? `${activeWorkspace.name} — ${activeWorkspace.brief}` : ''
          }
          orbTheme={state.voiceOrbTheme}
          onOrbThemeChange={(voiceOrbTheme) =>
            updateState((prev) => ({ ...prev, voiceOrbTheme }))
          }
          onSendToChat={(prompt) => {
            setDestination('obrolan');
            void sendChatPrompt(prompt);
          }}
          onDispatchAction={handleVoiceDispatchAction}
          onClose={() => setShowVoiceLive(false)}
        />
      )}

      {/* Dock Customizer Modal */}
      <DockCustomizerSheet
        open={showDockCustomizer}
        items={state.dockItems}
        dockStyle={state.dockStyle}
        labelMode={state.dockLabelMode}
        onChangeItems={(dockItems) => updateState((prev) => ({ ...prev, dockItems }))}
        onChangeStyle={(dockStyle) => updateState((prev) => ({ ...prev, dockStyle }))}
        onChangeLabelMode={(dockLabelMode) =>
          updateState((prev) => ({ ...prev, dockLabelMode }))
        }
        onClose={() => setShowDockCustomizer(false)}
      />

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
