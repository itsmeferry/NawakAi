import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Eye,
  FileCode2,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getBffBaseUrl } from '../services/bffClient';
import { buildBffDispatchPayload, routeIntent } from '../services/intentRouter';
import type { StudioProject } from '../types/nawakai';
import { triggerHapticLight } from '../utils/nativeBridge';
import { StudioRemoteBuildPanel } from './StudioRemoteBuildPanel';

interface ThinkingStep {
  label: string;
  status: 'pending' | 'active' | 'done';
}

interface WorkspaceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  durationSec?: number;
  steps?: ThinkingStep[];
  isError?: boolean;
}

export interface StudioWorkspaceActions {
  openFiles: () => void;
  openBuild: () => void;
  openRename: () => void;
  openDelete: () => void;
}

interface StudioWorkspaceViewProps {
  project: StudioProject;
  activeLanguage: string;
  reducedMotion: boolean;
  onUpdateFile: (projectId: string, filePath: string, content: string) => void;
  onAddFile: (projectId: string, filePath: string, language: string, content: string) => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDeleteProject: (projectId: string) => void;
  onBack: () => void;
  onRunBuild: (projectId: string) => void;
  onOpenVoice: () => void;
  onToast: (message: string) => void;
  onRenderHeader: (actions: StudioWorkspaceActions) => React.ReactNode;
}

const formatNow = () =>
  new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

function buildContextualSteps(prompt: string): string[] {
  const lower = prompt.toLowerCase();
  if (/android|kotlin|compose|jetpack|apk|material 3/.test(lower)) {
    return [
      'Merancang arsitektur Jetpack Compose...',
      'Menulis screen Material 3 & state...',
      'Memeriksa struktur kode & kesiapan build...',
    ];
  }
  if (/game|2d|canvas|arcade|platformer|puzzle|tetris|snake/.test(lower)) {
    return [
      'Merancang loop permainan & kontrol...',
      'Menulis mekanik, fisika & tampilan kanvas...',
      'Menguji skor & responsivitas layar...',
    ];
  }
  if (/kasir|pos|toko|e-?commerce|keranjang|invoice|belanja/.test(lower)) {
    return [
      'Menyusun layout & state keranjang...',
      'Membangun UI responsif & alur transaksi...',
      'Validasi interaksi & tampilan mobile...',
    ];
  }
  if (/dashboard|admin|grafik|analitik|tabel|laporan/.test(lower)) {
    return [
      'Merancang struktur metrik & navigasi...',
      'Membangun komponen kartu & tabel data...',
      'Memeriksa kontras tema & responsivitas...',
    ];
  }
  return [
    'Menganalisis kebutuhan & struktur proyek...',
    'Membangun kode & tampilan interaktif...',
    'Memeriksa kerapian & kesiapan pratinjau...',
  ];
}

function extractCodeBlocks(
  text: string
): Array<{ lang: string; content: string; suggestedPath: string }> {
  const blocks: Array<{ lang: string; content: string; suggestedPath: string }> = [];
  const regex = /```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  let htmlIdx = 0;
  let ktIdx = 0;
  let jsIdx = 0;
  while ((match = regex.exec(text)) !== null) {
    const lang = (match[1] || 'txt').toLowerCase();
    const content = match[2].trim();
    if (!content) continue;
    let suggestedPath = `output_${blocks.length + 1}.${lang}`;
    if (lang === 'html') {
      htmlIdx += 1;
      suggestedPath = htmlIdx === 1 ? 'index.html' : `page_${htmlIdx}.html`;
    } else if (lang === 'kotlin' || lang === 'kt') {
      ktIdx += 1;
      const compMatch = content.match(/fun\s+([A-Z][A-Za-z0-9_]*)\s*\(/);
      suggestedPath =
        ktIdx === 1
          ? `app/src/${compMatch?.[1] || 'MainScreen'}.kt`
          : `app/src/${compMatch?.[1] || `Screen${ktIdx}`}.kt`;
    } else if (lang === 'tsx' || lang === 'ts' || lang === 'jsx' || lang === 'js') {
      jsIdx += 1;
      suggestedPath = jsIdx === 1 ? `src/App.${lang}` : `src/module_${jsIdx}.${lang}`;
    } else if (lang === 'css') {
      suggestedPath = 'styles.css';
    } else if (lang === 'sql') {
      suggestedPath = 'schema.sql';
    }
    blocks.push({ lang, content, suggestedPath });
  }
  return blocks;
}

function extractAndroidScreens(project: StudioProject): Array<{ title: string; snippet: string }> {
  const ktFiles = project.files.filter((f) => /\.(kt|java)$/i.test(f.path));
  const screens: Array<{ title: string; snippet: string }> = [];
  for (const f of ktFiles) {
    const regex = /@Composable\s+fun\s+([A-Z][A-Za-z0-9_]*)/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(f.content)) !== null) {
      screens.push({
        title: m[1],
        snippet: f.path,
      });
    }
    if (screens.length === 0) {
      screens.push({ title: f.path.split('/').pop() || f.path, snippet: f.content.slice(0, 140) });
    }
  }
  return screens;
}

function buildPreviewHtml(project: StudioProject): string | null {
  const htmlFile = project.files.find(
    (f) => f.path.toLowerCase().endsWith('.html') && /<html|<body|<canvas|<div|<main|<section/i.test(f.content)
  );
  if (htmlFile) return htmlFile.content;
  return null;
}

const WorkspaceMessageList = memo(
  ({
    messages,
    expandedProgressId,
    onToggleProgress,
  }: {
    messages: WorkspaceMessage[];
    expandedProgressId: string | null;
    onToggleProgress: (id: string) => void;
  }) => {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-4 pb-6 space-y-4">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="max-w-[85%] rounded-3xl rounded-br-lg px-4 py-3 text-[15px] leading-relaxed"
                >
                  {msg.text}
                </div>
              </div>
            );
          }

          const hasSteps = Boolean(msg.steps && msg.steps.length > 0);
          const isExpanded = expandedProgressId === msg.id;

          return (
            <div key={msg.id} className="space-y-2.5">
              {hasSteps && (
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="rounded-2xl border overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => onToggleProgress(msg.id)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold min-w-0">
                      <Sparkles
                        style={{ color: 'var(--md-primary)' }}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                      <span className="truncate">
                        {msg.durationSec
                          ? `Selesai dalam ${msg.durationSec.toFixed(1)} dtk`
                          : 'Ringkasan proses'}
                      </span>
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 shrink-0 opacity-70" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0 opacity-70" />
                    )}
                  </button>
                  {isExpanded && (
                    <div
                      style={{ borderColor: 'var(--md-outline-variant)' }}
                      className="px-3.5 pb-3 pt-2 border-t space-y-1.5"
                    >
                      {msg.steps!.map((step, idx) => (
                        <div
                          key={idx}
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="flex items-center gap-2 text-xs"
                        >
                          <Check
                            style={{
                              color:
                                step.status === 'done' ? 'var(--md-primary)' : 'var(--md-outline)',
                            }}
                            className="w-3.5 h-3.5 shrink-0"
                          />
                          <span>{step.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div
                style={{
                  color: msg.isError ? 'var(--md-error)' : 'var(--md-on-surface)',
                }}
                className="text-[15px] leading-relaxed whitespace-pre-wrap px-0.5 break-words"
              >
                {msg.text}
              </div>
            </div>
          );
        })}
      </div>
    );
  }
);
WorkspaceMessageList.displayName = 'WorkspaceMessageList';

export const StudioWorkspaceView: React.FC<StudioWorkspaceViewProps> = ({
  project,
  activeLanguage,
  reducedMotion,
  onUpdateFile,
  onAddFile,
  onRenameProject,
  onDeleteProject,
  onBack,
  onRunBuild,
  onOpenVoice,
  onToast,
  onRenderHeader,
}) => {
  const [pane, setPane] = useState<'chat' | 'preview'>('chat');
  const [filesDrawerOpen, setFilesDrawerOpen] = useState(false);
  const [buildModalOpen, setBuildModalOpen] = useState(false);
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState(project.name);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [selectedFilePath, setSelectedFilePath] = useState(project.files[0]?.path ?? '');
  const [newFileModal, setNewFileModal] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [expandedProgressId, setExpandedProgressId] = useState<string | null>(null);
  const [previewReadyToast, setPreviewReadyToast] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('');
  const [liveSteps, setLiveSteps] = useState<ThinkingStep[]>([]);
  const [composerText, setComposerText] = useState('');
  const [composerFocused, setComposerFocused] = useState(false);

  const [messages, setMessages] = useState<WorkspaceMessage[]>(() => [
    {
      id: `${project.id}-u1`,
      role: 'user',
      text: project.goal,
      timestamp: formatNow(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const autoStartedRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const previewHtml = useMemo(() => buildPreviewHtml(project), [project]);
  const androidScreens = useMemo(() => extractAndroidScreens(project), [project]);
  const activeFile = project.files.find((f) => f.path === selectedFilePath) ?? project.files[0];

  useEffect(() => {
    setRenameDraft(project.name);
    if (project.files.length > 0 && !project.files.some((f) => f.path === selectedFilePath)) {
      setSelectedFilePath(project.files[0].path);
    }
  }, [project.id, project.name, project.files, selectedFilePath]);

  useEffect(() => {
    if (pane === 'chat' && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, pane, isGenerating, liveSteps]);

  const applyExtractedFiles = useCallback(
    (outputText: string) => {
      const blocks = extractCodeBlocks(outputText);
      blocks.forEach((b) => {
        const existing = project.files.find((f) => f.path === b.suggestedPath);
        if (existing) {
          onUpdateFile(project.id, b.suggestedPath, b.content);
        } else {
          onAddFile(project.id, b.suggestedPath, b.lang, b.content);
        }
        setSelectedFilePath(b.suggestedPath);
      });
      return blocks.length;
    },
    [onAddFile, onUpdateFile, project.files, project.id]
  );

  const runStudioAgent = useCallback(
    async (promptText: string) => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      const routingInput = {
        text: promptText,
        originSurface: 'Studio' as const,
        forcedMode: 'STUDIO' as const,
        channel: 'studio' as const,
      };
      const route = routeIntent(routingInput);
      const dispatchPayload = buildBffDispatchPayload(routingInput, route);

      const contextualLabels = buildContextualSteps(promptText);
      let currentSteps: ThinkingStep[] = contextualLabels.map((label, idx) => ({
        label,
        status: idx === 0 ? 'active' : 'pending',
      }));

      setIsGenerating(true);
      setPreviewReadyToast(false);
      setConnectionStatus('Menghubungkan ke Studio Agent...');
      setLiveSteps(currentSteps);

      const startedAt = Date.now();
      const bffBase = getBffBaseUrl();
      let finalOutput = '';

      const stepTimer = window.setTimeout(() => {
        currentSteps = currentSteps.map((s, idx) => ({
          ...s,
          status: idx === 0 ? 'done' : idx === 1 ? 'active' : 'pending',
        }));
        setLiveSteps([...currentSteps]);
        setConnectionStatus(contextualLabels[1]);
      }, 2200);

      try {
        // 1. Primary: SSE real-time stream on BFF orchestrator (agentic_full)
        const streamRes = await fetch(`${bffBase}/orchestrator/stream`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: dispatchPayload.prompt,
            mode: 'studio',
            executionMode: dispatchPayload.executionMode,
            activeAgents: dispatchPayload.activeAgents,
            options: dispatchPayload.options,
          }),
          signal: ctrl.signal,
        });

        if (streamRes.ok && streamRes.body) {
          const reader = streamRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let eventName = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line) continue;
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                const jsonStr = line.slice(5).trim();
                try {
                  const data = JSON.parse(jsonStr);
                  if (eventName === 'steps' && Array.isArray(data.steps)) {
                    currentSteps = data.steps.map((lbl: string, idx: number) => ({
                      label: lbl,
                      status: idx === 0 ? 'active' : 'pending',
                    }));
                    setLiveSteps([...currentSteps]);
                    setConnectionStatus(data.steps[0] || '');
                  } else if (eventName === 'step' && typeof data.index === 'number') {
                    currentSteps = currentSteps.map((s, idx) =>
                      idx === data.index
                        ? { label: data.label || s.label, status: data.status }
                        : idx < data.index
                          ? { ...s, status: 'done' }
                          : s
                    );
                    setLiveSteps([...currentSteps]);
                    if (data.status === 'active' && data.label) {
                      setConnectionStatus(data.label);
                    }
                  } else if (eventName === 'done' && typeof data.output === 'string') {
                    finalOutput = data.output;
                  } else if (eventName === 'error' && data.message) {
                    throw new Error(String(data.message));
                  }
                } catch {
                  // Ignore malformed SSE fragment
                }
              }
            }
          }
        } else {
          // 2. Fallback: standard POST /orchestrator/run (handles older BFF deploys cleanly)
          setConnectionStatus('Menjalankan Studio Agent...');
          const runRes = await fetch(`${bffBase}/orchestrator/run`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: dispatchPayload.prompt,
              mode: 'studio',
              executionMode: dispatchPayload.executionMode,
            }),
            signal: ctrl.signal,
          });
          if (runRes.ok) {
            const runData = await runRes.json();
            if (Array.isArray(runData.steps)) {
              currentSteps = runData.steps.map((lbl: string) => ({ label: lbl, status: 'done' }));
            }
            if (typeof runData.output === 'string') {
              finalOutput = runData.output;
            }
          }
        }

        // 3. Secondary: if BFF endpoint is unreachable or empty, try /api/gemini/stream proxy
        if (!finalOutput.trim()) {
          const proxyRes = await fetch('/api/gemini/stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: `${promptText}\n\nBalas ringkas dalam bahasa Indonesia dan sertakan kode lengkap siap pakai dalam code block. Untuk Web/PWA/Game 2D sertakan satu blok \`\`\`html utuh dan interaktif. Untuk Android sertakan blok \`\`\`kotlin Jetpack Compose Material 3.`,
              systemInstruction: 'Kamu adalah Studio Engineer NawakAi. Jangan pernah menyebut istilah internal backend.',
            }),
            signal: ctrl.signal,
          });
          if (proxyRes.ok && proxyRes.body) {
            const reader = proxyRes.body.getReader();
            const decoder = new TextDecoder();
            let acc = '';
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              const chunk = decoder.decode(value, { stream: true });
              for (const line of chunk.split('\n')) {
                if (line.startsWith('data:')) {
                  const raw = line.slice(5).trim();
                  if (raw === '[DONE]') continue;
                  try {
                    const parsed = JSON.parse(raw);
                    acc += parsed.text || parsed.delta || '';
                  } catch {
                    acc += raw;
                  }
                }
              }
            }
            finalOutput = acc.trim();
          }
        }

        window.clearTimeout(stepTimer);
        if (!finalOutput.trim()) {
          throw new Error('Server Studio sedang bangun atau belum mengembalikan respons. Coba kirim ulang sebentar lagi.');
        }

        const extractedCount = applyExtractedFiles(finalOutput);
        const completedSteps: ThinkingStep[] = currentSteps.map((s) => ({
          ...s,
          status: 'done',
        }));
        const durationSec = Math.max(0.8, (Date.now() - startedAt) / 1000);

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text:
              extractedCount > 0
                ? `${finalOutput}\n\n(${extractedCount} berkas kode disimpan ke proyek. Buka menu ⋯ → Lihat Berkas Proyek untuk mengecek kodenya.)`
                : finalOutput,
            timestamp: formatNow(),
            durationSec,
            steps: completedSteps,
          },
        ]);
        setPreviewReadyToast(true);
      } catch (err) {
        window.clearTimeout(stepTimer);
        if ((err as Error).name === 'AbortError') return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal terhubung ke Studio Agent. Periksa koneksi lalu coba lagi.';
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: msg,
            timestamp: formatNow(),
            isError: true,
          },
        ]);
      } finally {
        setIsGenerating(false);
        setConnectionStatus('');
        setLiveSteps([]);
      }
    },
    [applyExtractedFiles]
  );

  // Auto-dispatch the initial prompt to the real BFF Studio Agent once per project
  useEffect(() => {
    if (autoStartedRef.current === project.id) return;
    autoStartedRef.current = project.id;
    void runStudioAgent(project.goal);
    return () => {
      abortRef.current?.abort();
    };
  }, [project.id, project.goal, runStudioAgent]);

  const handleSend = () => {
    const text = composerText.trim();
    if (!text || isGenerating) return;
    void triggerHapticLight(reducedMotion);
    setComposerText('');
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: formatNow(),
      },
    ]);
    void runStudioAgent(text);
  };

  const workspaceActions = useMemo<StudioWorkspaceActions>(
    () => ({
      openFiles: () => setFilesDrawerOpen(true),
      openBuild: () => {
        onRunBuild(project.id);
        setBuildModalOpen(true);
      },
      openRename: () => {
        setRenameDraft(project.name);
        setRenameModalOpen(true);
      },
      openDelete: () => setDeleteConfirmOpen(true),
    }),
    [onRunBuild, project.id, project.name]
  );

  const renderModeTogglePill = () => (
    <div className="flex justify-center">
      <div
        style={{
          backgroundColor: 'var(--md-surface-container-high)',
          borderColor: 'var(--md-outline-variant)',
        }}
        className="inline-flex items-center p-1 rounded-full border gap-1 shadow-xs"
      >
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            setPane('chat');
          }}
          style={
            pane === 'chat'
              ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
              : { color: 'var(--md-on-surface-variant)' }
          }
          className="h-8 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-transition"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Chat</span>
        </button>
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            setPreviewReadyToast(false);
            setPane('preview');
          }}
          style={
            pane === 'preview'
              ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
              : { color: 'var(--md-on-surface-variant)' }
          }
          className="h-8 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-transition"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="flex-1 flex flex-col min-h-0 h-full overflow-hidden"
    >
      {onRenderHeader(workspaceActions)}

      {/* Main Content Area: Chat OR Full-Screen Preview */}
      <div className="flex-1 min-h-0 relative overflow-hidden flex flex-col">
        {pane === 'chat' ? (
          <>
            <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto nawak-scroll-160hz">
              <WorkspaceMessageList
                messages={messages}
                expandedProgressId={expandedProgressId}
                onToggleProgress={(id) =>
                  setExpandedProgressId((prev) => (prev === id ? null : id))
                }
              />

              {/* Real-Time Dynamic Thinking Loader */}
              {isGenerating && (
                <div className="max-w-3xl mx-auto px-4 pb-6">
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="rounded-2xl border p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Loader2
                        style={{ color: 'var(--md-primary)' }}
                        className="w-4 h-4 animate-spin shrink-0"
                      />
                      <span className="truncate">
                        {connectionStatus || 'Menghubungkan ke Studio Agent...'}
                      </span>
                    </div>
                    <div className="space-y-1.5 pl-1">
                      {liveSteps.map((step, idx) => (
                        <div
                          key={idx}
                          style={{
                            color:
                              step.status === 'active'
                                ? 'var(--md-on-surface)'
                                : 'var(--md-on-surface-variant)',
                          }}
                          className="flex items-center gap-2 text-xs"
                        >
                          {step.status === 'done' ? (
                            <Check
                              style={{ color: 'var(--md-primary)' }}
                              className="w-3.5 h-3.5 shrink-0"
                            />
                          ) : step.status === 'active' ? (
                            <Loader2
                              style={{ color: 'var(--md-primary)' }}
                              className="w-3.5 h-3.5 animate-spin shrink-0"
                            />
                          ) : (
                            <span
                              style={{ backgroundColor: 'var(--md-outline-variant)' }}
                              className="w-2 h-2 rounded-full mx-[3px] shrink-0"
                            />
                          )}
                          <span className={step.status === 'active' ? 'font-medium' : ''}>
                            {step.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 1-Tap Preview Ready Chip */}
            <AnimatePresence>
              {previewReadyToast && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 8 }}
                  className="px-4 pb-2 flex justify-center shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setPreviewReadyToast(false);
                      setPane('preview');
                    }}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm m3-pressable"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Siap dicoba · Ketuk Preview</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom Solid Composer Area (Sejajar persis dengan NawakNgobrol) */}
            <div
              style={{ backgroundColor: 'var(--md-background)' }}
              className="shrink-0 px-3 pt-1.5 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))] space-y-2"
            >
              {renderModeTogglePill()}

              <div className="max-w-3xl mx-auto flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setFilesDrawerOpen(true);
                  }}
                  aria-label="Lihat berkas proyek"
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-[48px] h-[48px] rounded-full border inline-flex items-center justify-center shrink-0 m3-pressable"
                >
                  <Plus className="w-[22px] h-[22px] stroke-[1.9]" />
                </button>

                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container-high)',
                    borderColor: composerFocused ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="flex-1 min-w-0 min-h-[48px] rounded-[26px] border pl-4 pr-1.5 py-1 flex items-center gap-1.5 overflow-hidden transition-colors"
                >
                  <textarea
                    rows={1}
                    value={composerText}
                    onFocus={() => setComposerFocused(true)}
                    onBlur={() => setComposerFocused(false)}
                    onChange={(e) => setComposerText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={
                      activeLanguage === 'en'
                        ? 'Describe a change or feature...'
                        : 'Tulis revisi atau fitur baru...'
                    }
                    className="flex-1 min-w-0 bg-transparent text-[15px] leading-6 resize-none max-h-[120px] py-1 focus:outline-none"
                  />

                  {composerText.trim().length > 0 ? (
                    <button
                      type="button"
                      onClick={handleSend}
                      disabled={isGenerating}
                      aria-label="Kirim revisi"
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 m3-pressable disabled:opacity-50"
                    >
                      <ArrowUp className="w-[18px] h-[18px] stroke-[2.4]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        onOpenVoice();
                      }}
                      aria-label="Buka NawakVoice"
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 m3-pressable"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        className="w-4 h-4"
                        aria-hidden="true"
                      >
                        <line x1="6" y1="10" x2="6" y2="14" />
                        <line x1="10" y1="6" x2="10" y2="18" />
                        <line x1="14" y1="8" x2="14" y2="16" />
                        <line x1="18" y1="10" x2="18" y2="14" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Full-Screen Preview Mode + Pinned Chat | Preview Pill */
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 flex flex-col p-3 overflow-hidden">
              {previewHtml ? (
                <iframe
                  title={`Preview ${project.name}`}
                  sandbox="allow-scripts"
                  srcDoc={previewHtml}
                  className="w-full flex-1 min-h-0 rounded-2xl border bg-white"
                  style={{ borderColor: 'var(--md-outline-variant)' }}
                />
              ) : project.type === 'android' ? (
                <div className="flex-1 min-h-0 flex items-center justify-center overflow-y-auto py-2">
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container-lowest)',
                      borderColor: 'var(--md-outline)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-full max-w-[340px] min-h-[520px] rounded-[36px] border-[6px] flex flex-col overflow-hidden shadow-md"
                  >
                    <div
                      style={{
                        backgroundColor: 'var(--md-surface-container-low)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="px-5 py-3 text-xs font-semibold flex items-center justify-between"
                    >
                      <span>Android Compose</span>
                      <span className="truncate max-w-[160px]">{project.name}</span>
                    </div>
                    <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                      {androidScreens.length > 0 ? (
                        androidScreens.map((sc, idx) => (
                          <div
                            key={idx}
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              borderColor: 'var(--md-outline-variant)',
                            }}
                            className="p-3.5 rounded-2xl border space-y-1"
                          >
                            <div className="font-display font-semibold text-sm">{sc.title}</div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-[11px] font-mono truncate"
                            >
                              {sc.snippet}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="text-xs leading-relaxed p-3"
                        >
                          {isGenerating
                            ? 'Sedang menunggu kode layar Android dari Studio Agent...'
                            : 'Belum ada kode layar Compose yang dihasilkan. Kirim perintah di tab Chat atau cek menu ⋯ → Lihat Berkas Proyek.'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex items-center justify-center p-6 text-center">
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="max-w-sm space-y-2 text-xs leading-relaxed"
                  >
                    <div className="font-display font-semibold text-sm text-[var(--md-on-surface)]">
                      {isGenerating ? 'Merakit hasil pratinjau...' : 'Belum ada HTML pratinjau'}
                    </div>
                    <p>
                      Minta Studio Agent menghasilkan berkas HTML interaktif di tab Chat, atau buka
                      menu ⋯ → Lihat Berkas Proyek untuk meninjau kode.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div
              style={{ backgroundColor: 'var(--md-background)' }}
              className="shrink-0 px-3 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]"
            >
              {renderModeTogglePill()}
            </div>
          </div>
        )}
      </div>

      {/* Optional Files & Code Drawer */}
      <AnimatePresence>
        {filesDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFilesDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center"
          >
            <motion.div
              initial={reducedMotion ? false : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducedMotion ? undefined : { y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: 'var(--md-surface)',
                color: 'var(--md-on-surface)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="w-full max-w-2xl h-[78vh] rounded-t-[28px] border-t flex flex-col overflow-hidden"
            >
              <div
                style={{ borderColor: 'var(--md-outline-variant)' }}
                className="px-4 py-3 border-b flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 font-display font-semibold text-sm">
                  <Code2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                  <span>Berkas Proyek ({project.files.length})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNewFileModal(true)}
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilesDrawerOpen(false)}
                    aria-label="Tutup"
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div
                className="flex gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar border-b"
                style={{ borderColor: 'var(--md-outline-variant)' }}
              >
                {project.files.map((f) => {
                  const active = activeFile?.path === f.path;
                  return (
                    <button
                      key={f.path}
                      type="button"
                      onClick={() => setSelectedFilePath(f.path)}
                      style={
                        active
                          ? { backgroundColor: 'var(--md-primary)', color: 'var(--md-on-primary)' }
                          : {
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface-variant)',
                            }
                      }
                      className="px-3 py-1.5 rounded-full text-xs font-mono whitespace-nowrap inline-flex items-center gap-1.5 shrink-0"
                    >
                      <FileCode2 className="w-3.5 h-3.5" />
                      <span>{f.path}</span>
                    </button>
                  );
                })}
              </div>
              {activeFile && (
                <textarea
                  value={activeFile.content}
                  onChange={(e) => onUpdateFile(project.id, activeFile.path, e.target.value)}
                  style={{
                    backgroundColor: 'var(--md-surface-container-lowest)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="flex-1 w-full p-4 font-mono text-xs leading-relaxed resize-none focus:outline-none"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Remote CI Build Modal */}
      {buildModalOpen && (
        <div
          onClick={() => setBuildModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--md-surface)',
              color: 'var(--md-on-surface)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-3xl border p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold text-sm">Build APK (Remote CI)</span>
              <button
                type="button"
                onClick={() => setBuildModalOpen(false)}
                className="w-8 h-8 rounded-full inline-flex items-center justify-center nawak-row-interactive"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <StudioRemoteBuildPanel
              project={project}
              onRestoreFiles={(restoredFiles, label) => {
                restoredFiles.forEach((rf) => {
                  onUpdateFile(project.id, rf.path, rf.content);
                });
                onToast(`Snapshot dipulihkan: ${label}`);
              }}
            />
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameModalOpen && (
        <div
          onClick={() => setRenameModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--md-surface)',
              color: 'var(--md-on-surface)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="w-full max-w-sm rounded-3xl border p-5 space-y-4"
          >
            <div className="font-display font-semibold text-base">Ganti Nama Proyek</div>
            <input
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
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
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const clean = renameDraft.trim();
                  if (!clean) return;
                  onRenameProject(project.id, clean);
                  setRenameModalOpen(false);
                  onToast('Nama proyek diperbarui.');
                }}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="px-4 py-2 rounded-full text-xs font-semibold"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirmOpen && (
        <div
          onClick={() => setDeleteConfirmOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--md-surface)',
              color: 'var(--md-on-surface)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="w-full max-w-sm rounded-3xl border p-5 space-y-4"
          >
            <div className="font-display font-semibold text-base">Hapus "{project.name}"?</div>
            <p
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs leading-relaxed"
            >
              Tindakan ini akan menghapus proyek dari daftar Studio lokalmu.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold nawak-row-interactive"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  onDeleteProject(project.id);
                  onBack();
                  onToast('Proyek dihapus.');
                }}
                style={{
                  backgroundColor: 'var(--md-error)',
                  color: 'var(--md-on-error)',
                }}
                className="px-4 py-2 rounded-full text-xs font-semibold"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New File Modal inside Drawer */}
      {newFileModal && (
        <div
          onClick={() => setNewFileModal(false)}
          className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--md-surface)',
              color: 'var(--md-on-surface)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="w-full max-w-sm rounded-3xl border p-5 space-y-4"
          >
            <div className="font-display font-semibold text-base">Tambah Berkas Baru</div>
            <input
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="Contoh: index.html"
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full px-3.5 py-2.5 rounded-2xl border text-sm font-mono focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewFileModal(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold nawak-row-interactive"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const clean = newFileName.trim();
                  if (!clean) return;
                  const ext = clean.split('.').pop()?.toLowerCase() ?? 'txt';
                  onAddFile(project.id, clean, ext, `// ${clean}\n`);
                  setSelectedFilePath(clean);
                  setNewFileName('');
                  setNewFileModal(false);
                }}
                style={{
                  backgroundColor: 'var(--md-primary)',
                  color: 'var(--md-on-primary)',
                }}
                className="px-4 py-2 rounded-full text-xs font-semibold"
              >
                Tambah
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
