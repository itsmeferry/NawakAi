import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { BottomDockBar, DockCustomizerSheet } from './components/BottomDockBar';
import { NavigationDrawer } from './components/NavigationDrawer';
import { AttachmentModal } from './components/Overlays';
import { OfflineIndicator } from './components/PWAControls';
import { HistoryView, OmniBrainView } from './components/SecondaryViews';
import { StudioPanel } from './components/StudioPanel';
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
  BottomSwitchMode,
  ConversationItem,
  DockDestinationId,
  GroundingSource,
  HistoryFilter,
  NawakDestination,
  PreviewMessage,
  SkillModuleItem,
  StudioAgentResultItem,
  WorkspaceProjectItem,
} from './types/nawak';

const DOCK_VISIBLE_DESTINATIONS = new Set<NawakDestination>([
  'home',
  'workspace',
  'explore_skills',
  'history',
  'omnibrain',
  'settings',
]);

export default function App() {
  const [state, setState] = useState<NawakPersistedState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  const [destination, setDestination] = useState<NawakDestination>('home');
  const [bottomMode, setBottomMode] = useState<BottomSwitchMode>('obrolan');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showDockCustomizer, setShowDockCustomizer] = useState(false);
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
  const [studioPrompt, setStudioPrompt] = useState('');
  const [studioAttachment, setStudioAttachment] = useState<string | null>(null);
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
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      const matched = getPaletteToken(state.palette);
      themeMeta.setAttribute('content', isDark ? matched.darkBg : matched.lightBg);
    }
  }, [isDark, state.palette]);

  // Browser back behavior (Predictive Back web parity)
  useEffect(() => {
    const handlePop = () => {
      if (showVoiceLive) {
        setShowVoiceLive(false);
      } else if (drawerOpen) {
        setDrawerOpen(false);
      } else if (destination !== 'home') {
        setDestination('home');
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
    if (dest === 'obrolan') setBottomMode('obrolan');
    if (dest === 'studio') setBottomMode('studio');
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
    setBottomMode('obrolan');
    setActiveAttachment(null);
    setDrawerOpen(false);
  };

  const handleSelectConversation = (conv: ConversationItem) => {
    triggerNawakHaptic(state.hapticFeedback, 8);
    if (conv.id !== state.activeConvId) {
      streamAbortRef.current?.abort();
    }
    updateState((prev) => ({ ...prev, activeConvId: conv.id }));
    setBottomMode(conv.mode);
    setDestination(conv.mode === 'studio' ? 'studio' : 'obrolan');
    setDrawerOpen(false);
  };

  const runStudio = async (overridePrompt?: string) => {
    const targetPrompt = (overridePrompt ?? studioPrompt).trim();
    if (!targetPrompt || studioRunning) return;
    triggerNawakHaptic(state.hapticFeedback, 14);
    setStudioRunning(true);
    setStudioError(null);
    try {
      const modePrefix =
        state.studioMode === 'plan'
          ? '[MODE PLANNER: Susun arsitektur & rencana terstruktur] '
          : state.studioMode === 'max'
            ? '[MODE MAX 3X PARALEL: Planner + Researcher + Executor] '
            : '';
      const res = await fetch('/api/studio/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `${modePrefix}${targetPrompt}`,
          systemInstruction: studioSystemInstruction,
          useJsonSchema: studioJsonSchema,
          useGrounding: studioGrounding,
          language: state.language,
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; agents?: StudioAgentResultItem[]; error?: string } = {};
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
    triggerNawakHaptic(state.hapticFeedback, 12);

    if (bottomMode === 'studio' && destination === 'obrolan') {
      setStudioPrompt(clean);
      if (!overridePrompt) setDraft('');
      setDestination('studio');
      void runStudio(clean);
      return;
    }

    let targetId = activeConversation?.id;
    const priorHistory = activeConversation?.messages ?? [];
    const activePersonaObj =
      AGENT_PERSONAS.find((a) => a.id === state.agentPersona) ?? AGENT_PERSONAS[0];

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
      agentLabel: activePersonaObj.name,
      liveStatus: 'Auto-Combo OmniRoute',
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

  const activeDockId: DockDestinationId = DOCK_VISIBLE_DESTINATIONS.has(destination)
    ? (destination as DockDestinationId)
    : destination === 'studio'
      ? 'studio'
      : 'obrolan';

  const showBottomDock = DOCK_VISIBLE_DESTINATIONS.has(destination);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--nawak-bg)] text-[var(--nawak-text)]">
      {/* Persistent Drawer on Tablet/Desktop (md+) */}
      <div className="hidden md:block md:w-[276px] md:shrink-0">
        <NavigationDrawer
          destination={destination}
          nickname={state.nickname}
          onSelectDestination={navigateTo}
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

      {/* Mobile Slide-Out Drawer (Mockup 04: 80% width, 20% scrim) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="h-full w-4/5 max-w-[310px] shadow-2xl">
            <NavigationDrawer
              destination={destination}
              nickname={state.nickname}
              onSelectDestination={navigateTo}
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
                  notify(`Model aktif: ${found?.name ?? agentPersona}`);
                }}
                conversation={activeConversation}
                workspaces={state.workspaces}
                activeWorkspaceId={state.activeWorkspaceId}
                onSelectWorkspaceId={(activeWorkspaceId) =>
                  updateState((prev) => ({ ...prev, activeWorkspaceId }))
                }
                bottomMode={bottomMode}
                onChangeBottomMode={(m) => {
                  setBottomMode(m);
                  if (m === 'studio') {
                    navigateTo('studio');
                  }
                }}
                draft={draft}
                onDraftChange={setDraft}
                activeAttachment={activeAttachment}
                onClearAttachment={() => setActiveAttachment(null)}
                onOpenAttachmentPicker={() => setShowAttachmentModal(true)}
                isStreaming={isStreaming}
                onSend={(override) => void sendChatPrompt(override)}
                onStopStreaming={() => streamAbortRef.current?.abort()}
                onNewChat={handleNewChat}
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
                results={studioResults}
                activeWorkspace={activeWorkspace}
                attachmentName={studioAttachment}
                onSelectAttachment={setStudioAttachment}
                onRunStudio={(override) => void runStudio(override)}
                onResetToIdle={() => {
                  setStudioResults([]);
                  setStudioError(null);
                }}
                onOpenDrawer={() => setDrawerOpen(true)}
                onOpenVoiceLive={() => setShowVoiceLive(true)}
                onCopyText={(txt) => void handleCopy(txt)}
                onApplyToChat={(txt) => {
                  setDestination('obrolan');
                  setBottomMode('obrolan');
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
                    notify(`Agen dipilih: ${found?.name ?? agentPersona}`);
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
                    setBottomMode('obrolan');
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
                  onBack={() => navigateTo('home')}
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
                  onOpenDestination={navigateTo}
                  onOpenDockCustomizer={() => setShowDockCustomizer(true)}
                  onShowOnboarding={() => setShowOnboardingOverlay(true)}
                  onHandoffShare={() => void handleHandoffShare()}
                  onBack={() => navigateTo('home')}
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
                  onOpenOmniBrain={() => navigateTo('omnibrain')}
                  onExportBackupJson={handleExportBackupJson}
                  onResetAndSignOut={() => {
                    updateState((prev) => ({
                      ...prev,
                      onboardingDone: false,
                      googleConnected: false,
                    }));
                    setShowOnboardingOverlay(true);
                    navigateTo('home');
                  }}
                  onBack={() => navigateTo('home')}
                />
              )}

              {destination === 'history' && (
                <div className="mx-auto w-full max-w-[740px] space-y-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('home')}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] cursor-pointer"
                      aria-label="Kembali ke Home"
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

              {destination === 'omnibrain' && (
                <div className="mx-auto w-full max-w-[740px] space-y-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('home')}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] cursor-pointer"
                      aria-label="Kembali ke Home"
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
                  <OmniBrainView
                    customGatewayUrl={state.customGatewayUrl}
                    onChangeCustomGatewayUrl={(customGatewayUrl) =>
                      updateState((prev) => ({ ...prev, customGatewayUrl }))
                    }
                  />
                </div>
              )}
            </main>
          )}

          {/* Optional Foldable/Desktop 2-Pane Right Studio Inspector */}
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

        {/* Customizable Floating Bottom Dock (Mockup 02) */}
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

      {/* Onboarding 01 (1.1–1.4) */}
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
            setDestination('home');
          }}
        />
      )}

      {/* Voice Live 06 */}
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
          onClose={() => setShowVoiceLive(false)}
        />
      )}

      {/* Dock Customizer Modal 02.2 */}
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
