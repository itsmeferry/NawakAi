import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { smartHistoryLimit } from '../services/smartAgent';
import { UnifiedThoughtTimeline } from './UnifiedThoughtTimeline';
import { classifyStudioProjectKind, validateStudioOutput } from '../services/timeline';
import type { TimelineEvent } from '../types/timeline';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Eye,
  FileCode2,
  FolderOpen,
  Hammer,
  Layers,
  Loader2,
  Menu,
  MessageSquare,
  Monitor,
  MoreHorizontal,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import { useApp } from '../state/AppContext';
import { bffClient, DEFAULT_NATIVE_BFF_URL, fetchBffStream, getBffBaseUrl } from '../services/bffClient';
import { buildBffDispatchPayload, routeIntent } from '../services/intentRouter';
import { isApprovalBlocked } from '../services/agentTasks';
import {
  normalizeExecutionMode,
  resolveActualAgentRoute,
  type AgentRouteMeta,
} from '../services/agentRoute';
import type { ExecutionMode } from '../types/nawakai';
import type { StudioProject } from '../types/nawakai';
import { SPEECH_LOCALES } from '../utils/i18n';
import { triggerHapticLight } from '../utils/nativeBridge';
import { GeminiRichContent } from './GeminiRichContent';
import { StudioPreviewStage } from './StudioPreviewStage';
import { resolveStudioPreviewHtml } from '../utils/reactPreviewRunner';
import { StudioRemoteBuildPanel } from './StudioRemoteBuildPanel';
import { isClientSensitiveFilePath, ShareLinkSheet } from './ShareLinkSheet';
import { autoResizeComposerTextarea, handleComposerTextareaKeyDown } from '../utils/composerKeyHandler';
import {
  buildActiveProjectContext,
  buildIncrementalStudioPrompt,
  buildStudioHistoryTurns,
  classifyStudioEditIntent,
  type StudioFileUndoSnapshot,
} from '../utils/studioContext';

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
  timelineEvents?: TimelineEvent[];
  timelineSummary?: string;
  isError?: boolean;
}

export interface StudioWorkspaceActions {
  openFiles: () => void;
  openShare: () => void;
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
  onOpenVoice?: () => void;
  onToast: (message: string) => void;
  onRenderHeader?: (actions: StudioWorkspaceActions) => React.ReactNode;
}

const formatNow = () =>
  new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

const STUDIO_MESSAGES_PREFIX = 'nawakai_studio_messages_v1_';
const STUDIO_AUTORUN_PREFIX = 'nawakai_studio_autorun_done_v1_';

function isPreseededReadyProject(project: StudioProject): boolean {
  return (
    project.id === 'proj-nawak-tracker' ||
    project.id === 'proj-toko-kopi' ||
    project.status === 'Build ready'
  );
}

function loadPersistedStudioMessages(project: StudioProject): WorkspaceMessage[] {
  try {
    const raw = localStorage.getItem(`${STUDIO_MESSAGES_PREFIX}${project.id}`);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceMessage[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage error
  }
  const initial: WorkspaceMessage[] = [
    {
      id: `${project.id}-u1`,
      role: 'user',
      text: project.goal,
      timestamp: formatNow(),
    },
  ];
  if (isPreseededReadyProject(project)) {
    initial.push({
      id: `${project.id}-a1`,
      role: 'assistant',
      text: `Workspace **${project.name}** siap ditinjau (${project.files.length} berkas). Kamu bisa langsung melihat pratinjau, membuka daftar berkas, atau mengirim revisi di bawah.`,
      timestamp: project.updatedAt || formatNow(),
    });
  }
  return initial;
}

function savePersistedStudioMessages(projectId: string, list: WorkspaceMessage[]): void {
  try {
    localStorage.setItem(`${STUDIO_MESSAGES_PREFIX}${projectId}`, JSON.stringify(list.slice(-50)));
  } catch {
    // Ignore storage error
  }
}

function hasStudioAutoRunCompleted(project: StudioProject, list: WorkspaceMessage[]): boolean {
  if (isPreseededReadyProject(project)) return true;
  if (list.some((m) => m.role === 'assistant' && !m.isError)) return true;
  try {
    return localStorage.getItem(`${STUDIO_AUTORUN_PREFIX}${project.id}`) === '1';
  } catch {
    return false;
  }
}

function markStudioAutoRunCompleted(projectId: string): void {
  try {
    localStorage.setItem(`${STUDIO_AUTORUN_PREFIX}${projectId}`, '1');
  } catch {
    // Ignore storage error
  }
}

function buildContextualSteps(prompt: string): string[] {
  const lower = prompt.toLowerCase();
  if (/(\bnawak\s*clone\b|\breplica\b|\bklon\b|duplikasi\s*ui|clone\s*ui)/.test(lower)) {
    return [
      '01 Recon · Memetakan struktur & komponen target...',
      '02 Architect · Merancang arsitektur antarmuka & data...',
      '03 Design System · Menentukan palet, tema & tipografi...',
      '04 Layout · Menyusun kerangka grid & navigasi...',
      '05 Components · Membangun elemen UI interaktif...',
      '06 State & Flow · Menghubungkan interaksi pengguna...',
      '07 Responsive · Menyelaraskan tampilan mobile & desktop...',
      '08 Content · Mengisi data nyata & salinan lokal...',
      '09 QA Check · Memeriksa konsistensi & aksesibilitas...',
      '10 Polish · Menyempurnakan detail & transisi...',
      '11 Deploy · Menyiapkan pratinjau siap coba...',
    ];
  }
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

interface AndroidScreenSpec {
  title: string;
  filePath: string;
  texts: string[];
  buttons: string[];
  hasTextField: boolean;
  navTabs: string[];
}

function extractAndroidScreens(project: StudioProject): AndroidScreenSpec[] {
  const ktFiles = project.files.filter((f) => /\.(kt|java)$/i.test(f.path));
  const screens: AndroidScreenSpec[] = [];
  for (const f of ktFiles) {
    const fnRegex = /@Composable\s+fun\s+([A-Z][A-Za-z0-9_]*)/g;
    const matches: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = fnRegex.exec(f.content)) !== null) {
      matches.push(m[1]);
    }
    const textLiterals = Array.from(f.content.matchAll(/Text\(\s*(?:text\s*=\s*)?"([^"]{2,64})"/g))
      .map((x) => x[1])
      .filter((s, i, arr) => arr.indexOf(s) === i)
      .slice(0, 6);
    const buttonLabels = Array.from(
      f.content.matchAll(/(?:Button|FilledTonalButton|FloatingActionButton|ElevatedButton)[\s\S]{0,140}?Text\(\s*(?:text\s*=\s*)?"([^"]{2,36})"/g)
    )
      .map((x) => x[1])
      .filter((s, i, arr) => arr.indexOf(s) === i)
      .slice(0, 3);
    const navTabs = Array.from(
      f.content.matchAll(/NavigationBarItem[\s\S]{0,160}?Text\(\s*(?:text\s*=\s*)?"([^"]{2,20})"/g)
    )
      .map((x) => x[1])
      .filter((s, i, arr) => arr.indexOf(s) === i)
      .slice(0, 4);
    const hasTextField = /(?:Outlined)?TextField|SearchBar/i.test(f.content);

    if (matches.length > 0) {
      matches.slice(0, 4).forEach((name, idx) => {
        screens.push({
          title: name,
          filePath: f.path,
          texts: idx === 0 ? textLiterals : textLiterals.slice(0, 3),
          buttons: idx === 0 ? buttonLabels : [],
          hasTextField: idx === 0 && hasTextField,
          navTabs: idx === 0 ? navTabs : [],
        });
      });
    } else {
      screens.push({
        title: f.path.split('/').pop() || f.path,
        filePath: f.path,
        texts: textLiterals,
        buttons: buttonLabels,
        hasTextField,
        navTabs,
      });
    }
  }
  return screens;
}

function buildPreviewHtml(project: StudioProject, activeFilePath?: string): string | null {
  return resolveStudioPreviewHtml(project.files, project.name, activeFilePath).html;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface StudioSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

const PREVIEW_INTENT_REGEX =
  /\b(buat|buatkan|bikin|ubah|revisi|desain|tampilan|ui|ux|screen|halaman|komponen|aplikasi|app|android|compose|web|website|html|react|preview|prototype|mockup)\b/i;

const TOOL_STEP_PATTERN =
  /menulis|membuat|memvalidasi|memeriksa|file|screen|build|komponen|write|create|check/i;

function studioTimelineEvents(steps: ThinkingStep[], complete: boolean, filesCount = 0, durationMs = 0): TimelineEvent[] {
  const now = Date.now();
  const visible = complete ? steps : steps.filter((x) => x.status !== 'pending');
  const events: TimelineEvent[] = visible.map((step, i) => ({
    id: `studio-step-${i}`,
    type: 'action',
    icon: /validasi|memeriksa|qa|cek/i.test(step.label) ? 'check' : /file|menulis|membuat|membangun|screen|komponen/i.test(step.label) ? 'code' : 'wrench',
    label: step.label.replace(/\.\.\.$/, ''),
    status: complete || step.status === 'done' ? 'done' : 'running',
    timestamp: now + i,
  }));
  if (complete && filesCount > 0) events.push({ id: 'studio-files', type: 'files', files: Array.from({ length: filesCount }, (_, i) => ({ path: `file-${i + 1}`, action: 'updated' as const, lang: '' })), timestamp: now + events.length });
  if (complete) events.push({ id: 'studio-done', type: 'done', label: 'Selesai', durationMs, timestamp: now + events.length + 1 });
  return events;
}

const WorkspaceMessageList = memo(
  ({
    messages,
    expandedProgressId,
    filesCount,
    isGenerating,
    activeLanguage,
    onToggleProgress,
    onOpenFiles,
    onRegenerate,
    onToast,
  }: {
    messages: WorkspaceMessage[];
    expandedProgressId: string | null;
    filesCount: number;
    isGenerating: boolean;
    activeLanguage: string;
    onToggleProgress: (id: string) => void;
    onOpenFiles: () => void;
    onRegenerate: (id: string) => void;
    onToast: (message: string) => void;
  }) => {
    const [expandedUserIds, setExpandedUserIds] = useState<Record<string, boolean>>({});
    const [feedbackById, setFeedbackById] = useState<Record<string, 'up' | 'down' | undefined>>({});
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
    const [openMoreMsgId, setOpenMoreMsgId] = useState<string | null>(null);

    useEffect(() => {
      return () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      };
    }, []);

    useEffect(() => {
      if (!openMoreMsgId) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setOpenMoreMsgId(null);
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [openMoreMsgId]);

    const handleCopy = async (id: string, text: string) => {
      const ok = await copyTextSafe(text);
      if (ok) {
        setCopiedId(id);
        onToast('Tersalin ke papan klip');
        window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      } else {
        onToast('Tidak dapat menyalin otomatis di browser ini.');
      }
    };

    const handleShare = async (text: string) => {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: 'NawakAi Studio', text });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
        }
      }
      const copied = await copyTextSafe(text);
      onToast(
        copied
          ? 'Respons disalin untuk dibagikan.'
          : 'Berbagi tidak tersedia; silakan salin teks secara manual.'
      );
    };

    const handleReadAloud = (msgId: string, text: string) => {
      if (speakingMsgId === msgId) {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        setSpeakingMsgId(null);
        return;
      }
      setSpeakingMsgId(msgId);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(text.replace(/\*\*/g, ''));
          utter.lang = SPEECH_LOCALES[activeLanguage as keyof typeof SPEECH_LOCALES] || 'id-ID';
          utter.onend = () => setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
          utter.onerror = () => setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
          window.speechSynthesis.speak(utter);
          return;
        } catch {
          // Fallback timeout below
        }
      }
      onToast('Pemutar suara browser tidak tersedia pada perangkat ini.');
      window.setTimeout(() => {
        setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
      }, 2800);
    };

    return (
      <div className="nawak-message-list max-w-3xl mx-auto px-4 pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+64px)] pb-6 space-y-5">
        {messages.map((msg, msgIdx) => {
          if (msg.role === 'user') {
            const isCollapsible = msg.text.length > 110 || msg.text.split('\n').length > 3;
            const isUserExpanded = Boolean(expandedUserIds[msg.id]);

            return (
              <div key={msg.id} className="flex justify-end">
                <div
                  style={{
                    backgroundColor: 'var(--nawak-user-bubble-bg)',
                    color: 'var(--nawak-user-bubble-fg)',
                    border: 'none',
                  }}
                  className="relative w-fit max-w-[85%] sm:max-w-[76%] min-w-0 rounded-[24px] px-[18px] py-[14px] border-0 text-sm sm:text-[15px] leading-[1.55]"
                >
                  <div
                    className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                      isCollapsible ? (isUserExpanded ? 'pr-7' : 'line-clamp-3 pr-7') : ''
                    }`}
                  >
                    {msg.text}
                  </div>
                  {isCollapsible && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUserIds((prev) => ({
                          ...prev,
                          [msg.id]: !prev[msg.id],
                        }))
                      }
                      aria-label={isUserExpanded ? 'Lipat pesan' : 'Tampilkan seluruh pesan'}
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="absolute bottom-2 right-2.5 w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 touch-manipulation"
                    >
                      {isUserExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          }

          const hasSteps = Boolean(msg.steps && msg.steps.length > 0);
          const isExpanded = expandedProgressId === msg.id;
          const feedback = feedbackById[msg.id];

          return (
            <div key={msg.id} className="space-y-3">
              {(msg.timelineEvents?.length || hasSteps) && (
                <UnifiedThoughtTimeline
                  mode="studio"
                  events={msg.timelineEvents?.length ? msg.timelineEvents : studioTimelineEvents(msg.steps!, true, filesCount, (msg.durationSec ?? 0) * 1000)}
                  summaryText={msg.timelineSummary || (msg.durationSec ? `Selesai dalam ${msg.durationSec.toFixed(1).replace('.', ',')} dtk` : 'Ringkasan proses')}
                  durationMs={(msg.durationSec ?? 0) * 1000}
                  isComplete
                  onOpenFiles={onOpenFiles}
                />
              )}
              {msg.isError ? (
                <div
                  style={{ color: 'var(--md-error)' }}
                  className="text-[15px] leading-relaxed whitespace-pre-wrap px-0.5 break-words"
                >
                  {msg.text}
                </div>
              ) : (
                <>
                  <GeminiRichContent text={msg.text} onToast={onToast} />
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="relative flex items-center gap-0.5 pt-0.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setFeedbackById((prev) => ({
                          ...prev,
                          [msg.id]: prev[msg.id] === 'up' ? undefined : 'up',
                        }))
                      }
                      aria-label="Suka jawaban ini"
                      aria-pressed={feedback === 'up'}
                      title="Membantu"
                      style={{
                        color:
                          feedback === 'up'
                            ? 'var(--md-primary)'
                            : 'var(--md-on-surface-variant)',
                      }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive m3-transition m3-pressable touch-manipulation"
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFeedbackById((prev) => ({
                          ...prev,
                          [msg.id]: prev[msg.id] === 'down' ? undefined : 'down',
                        }))
                      }
                      aria-label="Kurang sesuai"
                      aria-pressed={feedback === 'down'}
                      title="Kurang sesuai"
                      style={{
                        color:
                          feedback === 'down'
                            ? 'var(--md-error)'
                            : 'var(--md-on-surface-variant)',
                      }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive m3-transition m3-pressable touch-manipulation"
                    >
                      <ThumbsDown className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShare(msg.text)}
                      aria-label="Bagikan jawaban"
                      title="Bagikan"
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive m3-transition m3-pressable touch-manipulation"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.text)}
                      aria-label="Salin jawaban"
                      title="Salin"
                      style={{
                        color:
                          copiedId === msg.id
                            ? 'var(--md-success)'
                            : 'var(--md-on-surface-variant)',
                      }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive m3-transition m3-pressable touch-manipulation"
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
                      aria-label="Opsi lainnya"
                      title="Opsi lainnya"
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive m3-transition m3-pressable touch-manipulation"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReadAloud(msg.id, msg.text)}
                      aria-label="Bacakan jawaban"
                      title="Bacakan"
                      style={{
                        color:
                          speakingMsgId === msg.id
                            ? 'var(--md-primary)'
                            : 'var(--md-on-surface-variant)',
                      }}
                      className="ml-auto w-9 h-9 rounded-full inline-flex items-center justify-center nawak-row-interactive m3-transition m3-pressable touch-manipulation"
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
                        className="absolute left-0 bottom-11 z-20 w-52 rounded-2xl border shadow-xl p-1.5 space-y-0.5 origin-bottom-left nawak-card-surface"
                      >
                        <button
                          type="button"
                          disabled={isGenerating}
                          onClick={() => {
                            setOpenMoreMsgId(null);
                            onRegenerate(msg.id);
                          }}
                          className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition disabled:opacity-40 disabled:pointer-events-none"
                        >
                          <RefreshCw
                            style={{ color: 'var(--md-primary)' }}
                            className="w-4 h-4 shrink-0"
                          />
                          <span className="truncate">Buat ulang jawaban</span>
                        </button>
                      </div>
                    )}
                  </div>
                  {msgIdx === messages.length - 1 && !isGenerating && (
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
  onToast,
}) => {
  const {
    setDrawerOpen,
    settings,
    registerBackInterceptor,
    tasks,
    startAgentTask,
    reportAgentTaskEvent,
    registerAgentTaskAbort,
    studioAgentRunRequest,
    clearStudioAgentRunRequest,
  } = useApp();
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const [studioMenuOpen, setStudioMenuOpen] = useState(false);
  const [pane, setPane] = useState<'chat' | 'preview'>('chat');
  const [filesDrawerOpen, setFilesDrawerOpen] = useState(false);
  const [buildModalOpen, setBuildModalOpen] = useState(false);
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState(project.name);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  const [selectedFilePath, setSelectedFilePath] = useState(project.files[0]?.path ?? '');
  const [newFileModal, setNewFileModal] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [expandedProgressId, setExpandedProgressId] = useState<string | null>(null);
  const [liveTimelineOpen, setLiveTimelineOpen] = useState(true);
  const [hasPreviewableOutput, setHasPreviewableOutput] = useState(() => {
    const initialMsgs = loadPersistedStudioMessages(project);
    return (
      hasStudioAutoRunCompleted(project, initialMsgs) &&
      (Boolean(buildPreviewHtml(project)) || extractAndroidScreens(project).length > 0)
    );
  });
  const [previewReadyToast, setPreviewReadyToast] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('');
  const [liveSteps, setLiveSteps] = useState<ThinkingStep[]>([]);
  const [composerText, setComposerText] = useState('');
  const [composerFocused, setComposerFocused] = useState(false);
  const [isWorkspaceMultiline, setIsWorkspaceMultiline] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [undoStackCount, setUndoStackCount] = useState(0);
  const undoStackByProjectRef = useRef<Record<string, StudioFileUndoSnapshot[]>>({});
  const projectRef = useRef(project);
  projectRef.current = project;

  const [sessionState, setSessionState] = useState<{
    projectId: string;
    messages: WorkspaceMessage[];
  }>(() => ({
    projectId: project.id,
    messages: loadPersistedStudioMessages(project),
  }));

  const messages = useMemo(
    () =>
      sessionState.projectId === project.id
        ? sessionState.messages
        : loadPersistedStudioMessages(project),
    [project, sessionState]
  );

  const updateProjectMessages = useCallback(
    (
      targetProjectId: string,
      updater: (prev: WorkspaceMessage[]) => WorkspaceMessage[]
    ) => {
      setSessionState((prev) => {
        const base =
          prev.projectId === targetProjectId
            ? prev.messages
            : loadPersistedStudioMessages(project);
        const next = updater(base);
        savePersistedStudioMessages(targetProjectId, next);
        return { projectId: targetProjectId, messages: next };
      });
    },
    [project]
  );

  const activeProjectIdRef = useRef(project.id);
  activeProjectIdRef.current = project.id;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const autoStartedRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<StudioSpeechRecognition | null>(null);

  const activeFile = project.files.find((f) => f.path === selectedFilePath) ?? project.files[0];
  const preferredPreviewPath =
    activeFile?.path || project.files[project.files.length - 1]?.path || undefined;
  const previewHtml = useMemo(
    () => buildPreviewHtml(project, preferredPreviewPath),
    [preferredPreviewPath, project]
  );
  const androidScreens = useMemo(() => extractAndroidScreens(project), [project]);

  const isPreviewIntent = useCallback(
    (promptText: string, filesUpdated: number) =>
      filesUpdated > 0 ||
      (PREVIEW_INTENT_REGEX.test(promptText) &&
        (Boolean(previewHtml) || androidScreens.length > 0)),
    [androidScreens.length, previewHtml]
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const handleToggleWorkspaceMic = useCallback(() => {
    void triggerHapticLight(reducedMotion);
    if (isDictating && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      setIsDictating(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => StudioSpeechRecognition;
      webkitSpeechRecognition?: new () => StudioSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      onToast(
        activeLanguage === 'en'
          ? 'Speech recognition is not supported on this browser.'
          : 'Dikte suara belum didukung di peramban ini.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = activeLanguage === 'en' ? 'en-US' : 'id-ID';
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          const text = item?.[0]?.transcript?.trim();
          if (text) parts.push(text);
        }
        const spoken = parts.join(' ').trim();
        if (spoken) {
          setComposerText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
          window.setTimeout(() => {
            composerTextareaRef.current?.focus({ preventScroll: true });
          }, 40);
        }
      };
      rec.onerror = () => {
        setIsDictating(false);
        recognitionRef.current = null;
      };
      rec.onend = () => {
        setIsDictating(false);
        recognitionRef.current = null;
      };
      recognitionRef.current = rec;
      setIsDictating(true);
      rec.start();
    } catch {
      setIsDictating(false);
      recognitionRef.current = null;
      onToast(
        activeLanguage === 'en'
          ? 'Could not access microphone.'
          : 'Gagal mengakses mikrofon.'
      );
    }
  }, [activeLanguage, isDictating, onToast, reducedMotion]);

  const isWorkspaceExpanded = isWorkspaceMultiline;

  useEffect(() => {
    if (!previewReadyToast || pane !== 'chat') return;
    const timer = window.setTimeout(() => {
      setPreviewReadyToast(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [previewReadyToast, pane]);

  useLayoutEffect(() => {
    const el = composerTextareaRef.current;
    if (!el) return;
    const scrollH = autoResizeComposerTextarea(el);
    const nextMultiline = composerText.includes('\n') || scrollH > 48;
    setIsWorkspaceMultiline((prev) => (prev === nextMultiline ? prev : nextMultiline));
  }, [composerText]);

  useEffect(() => {
    setRenameDraft(project.name);
    if (project.files.length > 0 && !project.files.some((f) => f.path === selectedFilePath)) {
      setSelectedFilePath(project.files[0].path);
    }
  }, [project.id, project.name, project.files, selectedFilePath]);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    setUndoStackCount((undoStackByProjectRef.current[project.id] ?? []).length);
  }, [project.id]);

  // Strict LIFO Predictive Back: close topmost modal/sheet/drawer/menu before returning from Preview to Chat
  useEffect(() => {
    const hasOverlay =
      newFileModal ||
      renameModalOpen ||
      deleteConfirmOpen ||
      buildModalOpen ||
      filesDrawerOpen ||
      studioMenuOpen ||
      pane === 'preview';
    if (!hasOverlay) return;
    return registerBackInterceptor(() => {
      if (newFileModal) {
        setNewFileModal(false);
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
      if (buildModalOpen) {
        setBuildModalOpen(false);
        return true;
      }
      if (filesDrawerOpen) {
        setFilesDrawerOpen(false);
        return true;
      }
      if (studioMenuOpen) {
        setStudioMenuOpen(false);
        return true;
      }
      if (pane === 'preview') {
        setPane('chat');
        return true;
      }
      return false;
    });
  }, [
    newFileModal,
    renameModalOpen,
    deleteConfirmOpen,
    buildModalOpen,
    filesDrawerOpen,
    studioMenuOpen,
    pane,
    registerBackInterceptor,
  ]);

  const handleUndoLastFileEdit = useCallback(() => {
    const stack = undoStackByProjectRef.current[project.id] ?? [];
    if (stack.length === 0) return;
    const latest = stack[stack.length - 1];
    undoStackByProjectRef.current[project.id] = stack.slice(0, -1);
    setUndoStackCount(undoStackByProjectRef.current[project.id].length);
    void triggerHapticLight(reducedMotion);
    latest.files.forEach((f) => {
      if (f.existed) {
        onUpdateFile(project.id, f.path, f.content);
      }
    });
    onToast(
      activeLanguage === 'en'
        ? `Reverted to previous version (${latest.label}).`
        : `Dikembalikan ke versi sebelumnya (${latest.label}).`
    );
  }, [activeLanguage, onToast, onUpdateFile, project.id, reducedMotion]);

  const handleScrollViewport = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 120;
    userScrolledUpRef.current = scrolledUp;
    setShowScrollToBottom(scrolledUp);
  }, []);

  useEffect(() => {
    if (pane === 'chat' && scrollRef.current && !userScrolledUpRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      setShowScrollToBottom(false);
    }
  }, [messages.length, pane, isGenerating, liveSteps]);

  useEffect(() => {
    if (pane !== 'chat' || !composerFocused || userScrolledUpRef.current) return;
    const tid = window.setTimeout(() => {
      if (scrollRef.current && !userScrolledUpRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 260);
    return () => window.clearTimeout(tid);
  }, [composerFocused, pane]);

  const applyExtractedFiles = useCallback(
    (outputText: string, editLabel?: string) => {
      const blocks = extractCodeBlocks(outputText);
      if (blocks.length === 0) return 0;
      const currentProject = projectRef.current;
      const backupEntries: StudioFileUndoSnapshot['files'] = blocks.map((b) => {
        const existing = currentProject.files.find((f) => f.path === b.suggestedPath);
        return {
          path: b.suggestedPath,
          lang: existing?.language || b.lang,
          content: existing?.content ?? '',
          existed: Boolean(existing),
        };
      });
      if (backupEntries.some((entry) => entry.existed)) {
        const prevStack = undoStackByProjectRef.current[currentProject.id] ?? [];
        const nextStack: StudioFileUndoSnapshot[] = [
          ...prevStack.slice(-9),
          {
            id: `undo-${Date.now()}`,
            label: (editLabel || currentProject.name || 'revisi').slice(0, 32),
            files: backupEntries,
          },
        ];
        undoStackByProjectRef.current[currentProject.id] = nextStack;
        setUndoStackCount(nextStack.length);
      }
      blocks.forEach((b) => {
        const existing = currentProject.files.find((f) => f.path === b.suggestedPath);
        if (existing) {
          onUpdateFile(currentProject.id, b.suggestedPath, b.content);
        } else {
          onAddFile(currentProject.id, b.suggestedPath, b.lang, b.content);
        }
        setSelectedFilePath(b.suggestedPath);
      });
      return blocks.length;
    },
    [onAddFile, onUpdateFile]
  );

  const runStudioAgent = useCallback(
    async (promptText: string, existingTaskId?: string) => {
      const runProjectId = project.id;
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      // Tugas NawakAgent: pakai tugas proyek yang masih antre (autorun/
      // approve/retry), selain itu buat tugas baru untuk edit ini.
      const routingInput = {
        text: promptText,
        originSurface: 'Studio' as const,
        forcedMode: 'STUDIO' as const,
        channel: 'studio' as const,
        memoryOptIn: settings.memoryOptIn ?? false,
        personalIntelligence: settings.personalIntelligence,
      };
      const route = routeIntent(routingInput);
      const dispatchPayload = buildBffDispatchPayload(routingInput, route);
      const linkedTask = project.linkedTaskId
        ? tasksRef.current.find((t) => t.id === project.linkedTaskId)
        : undefined;
      const existingTask = existingTaskId
        ? tasksRef.current.find((t) => t.id === existingTaskId)
        : undefined;
      const approvedRun = Boolean(existingTask && !isApprovalBlocked(existingTask));
      // Kunci proyek: selama ada tugas menunggu approval, prompt lain
      // tidak boleh jalan di proyek yang sama (anti-bypass), dan prompt
      // yang ditahan tidak tertukar prompt terbaru.
      const blockedTask = tasksRef.current.find(
        (t) => t.projectId === runProjectId && isApprovalBlocked(t)
      );
      if (blockedTask && !approvedRun) {
        onToast(
          blockedTask.prompt === promptText
            ? 'Tugas Studio ini menunggu persetujuan di NawakAgent.'
            : 'Proyek terkunci: selesaikan persetujuan tugas sebelumnya di NawakAgent dulu.'
        );
        return;
      }
      if (route.requiresApproval && !approvedRun) {
        const waitingTaskId =
          linkedTask && isApprovalBlocked(linkedTask)
            ? linkedTask.id
            : startAgentTask({
                title: promptText.replace(/\s+/g, ' ').slice(0, 44) || project.name,
                prompt: promptText,
                originSurface: 'Studio',
                destination: 'STUDIO',
                executionMode: 'agentic_full',
                projectId: runProjectId,
                requiresApproval: true,
                approvalReason: route.approvalReason,
              });
        reportAgentTaskEvent(waitingTaskId, {
          status: 'Waiting for approval',
          stage: 'Intent Analyst',
          action: route.approvalReason || 'Menunggu persetujuan sebelum NawakAgent menjalankan Studio.',
          executionMode: 'agentic_full',
          projectId: runProjectId,
          requiresApproval: true,
          approvalReason: route.approvalReason,
        });
        onToast('Tugas Studio menunggu persetujuan di NawakAgent.');
        return;
      }
      const agentTaskId =
        existingTaskId ??
        (linkedTask && (linkedTask.status === 'Queued' || linkedTask.status === 'Planning')
          ? linkedTask.id
          : startAgentTask({
              title: promptText.replace(/\s+/g, ' ').slice(0, 44) || project.name,
              prompt: promptText,
              originSurface: 'Studio',
              destination: 'STUDIO',
              executionMode: 'agentic_full',
              projectId: runProjectId,
            }));
      registerAgentTaskAbort(agentTaskId, ctrl);
      reportAgentTaskEvent(agentTaskId, {
        status: 'Planning',
        stage: 'Planner',
        action: 'NawakAgent menyusun rencana Studio.',
        executionMode: 'agentic_full',
        projectId: runProjectId,
      });

      // Multi-turn history + locked active project code for incremental edits
      const currentProjectSnapshot = projectRef.current;
      const conversationHistory = buildStudioHistoryTurns(messagesRef.current, promptText, smartHistoryLimit(settings.personalIntelligence));
      const activeProjectContext = buildActiveProjectContext(
        currentProjectSnapshot,
        selectedFilePath
      );
      const studioEditIntent = classifyStudioEditIntent(promptText, activeProjectContext);
      const incrementalPrompt = buildIncrementalStudioPrompt(
        promptText,
        activeProjectContext,
        studioEditIntent
      );

      const contextualLabels = buildContextualSteps(promptText);
      let currentSteps: ThinkingStep[] = contextualLabels.map((label, idx) => ({
        label,
        status: idx === 0 ? 'active' : 'pending',
      }));

      setIsGenerating(true);
      setLiveTimelineOpen(true);
      setHasPreviewableOutput(false);
      setPreviewReadyToast(false);
      setConnectionStatus(contextualLabels[0] || 'Menghubungkan ke Studio Agent...');
      setLiveSteps(currentSteps);

      const startedAt = Date.now();
      const primaryBase = getBffBaseUrl();
      const bffCandidates =
        primaryBase === '/api/bff/v1'
          ? [primaryBase, `${DEFAULT_NATIVE_BFF_URL}/api/bff/v1`]
          : [primaryBase];

      let finalOutput = '';
      // Tier AKTUAL hasil orchestrator Studio (clone = Tier 3), diisi dari
      // event done/respons run, bukan tebakan dispatch sebelum kirim.
      let finalExecutionMode: ExecutionMode = 'agentic_full';
      let finalRoute: AgentRouteMeta | undefined;
      let receivedRealSseSteps = false;

      const wakeUpTimer = window.setTimeout(() => {
        if (ctrl.signal.aborted || activeProjectIdRef.current !== runProjectId) return;
        setConnectionStatus('Membangunkan server Studio (20–30 dtk)...');
      }, 3500);

      const clearFallbackTimers = () => {};
      const timeoutId = window.setTimeout(() => {
        ctrl.abort(new Error('Batas waktu koneksi server Studio terlampaui.'));
      }, 65000);

      const streamFromBff = async (
        baseUrl: string
      ): Promise<{
        output: string;
        routeSource: string;
        executionMode: ExecutionMode;
        route?: AgentRouteMeta;
      }> => {
        let output = '';
        let routeSource = '';
        let actualExecutionMode: ExecutionMode = 'agentic_full';
        let actualRoute: AgentRouteMeta | undefined;
        const captureActual = (
          data: { executionMode?: unknown; route?: AgentRouteMeta },
          endpoint: string
        ) => {
          actualExecutionMode = normalizeExecutionMode(data.executionMode, actualExecutionMode);
          actualRoute = resolveActualAgentRoute({
            route: data.route,
            executionMode: data.executionMode,
            surface: 'Studio',
            branch: 'studio',
            endpoint: data.route?.endpoint ?? endpoint,
            fallbackTier: actualExecutionMode,
          });
        };

        // Semua kandidat host (utama + fallback native) dan kedua
        // endpoint (stream + run) lewat helper BFF ber-auth yang sama:
        // refresh proaktif single-flight + Authorization selalu terkirim.
        const doFetchWithTimeout = async (path: string, body: string) => {
          const reqCtrl = new AbortController();
          const onExternalAbort = () => reqCtrl.abort(ctrl.signal.reason);
          if (ctrl.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }
          ctrl.signal.addEventListener('abort', onExternalAbort, { once: true });
          const perReqTimer = window.setTimeout(() => {
            reqCtrl.abort(new Error('TIMEOUT_45S'));
          }, 45000);
          try {
            return await fetchBffStream(
              path,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Accept: path.endsWith('/stream') ? 'text/event-stream' : 'application/json',
                },
                body,
                signal: reqCtrl.signal,
              },
              { baseUrl, timeoutMs: 45000 }
            );
          } finally {
            window.clearTimeout(perReqTimer);
            ctrl.signal.removeEventListener('abort', onExternalAbort);
          }
        };

        const isNawakCloneRun =
          /(\bnawak\s*clone\b|\breplica\b|\bklon\b|duplikasi\s*ui|clone\s*ui)/i.test(promptText);
        const streamBody = JSON.stringify({
          prompt: dispatchPayload.prompt,
          mode: 'studio',
          executionMode: isNawakCloneRun ? 'nawak_clone_11_stage' : dispatchPayload.executionMode,
          conversationHistory,
          activeProjectContext,
          activeAgents: dispatchPayload.activeAgents,
          options: dispatchPayload.options,
          requiresApproval: dispatchPayload.requiresApproval,
          route: dispatchPayload.route,
        });

        let streamRes: Response | null = null;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            const candidateRes = await doFetchWithTimeout('/orchestrator/stream', streamBody);
            if ((candidateRes.status === 502 || candidateRes.status === 503 || candidateRes.status === 504) && attempt === 0) {
              setConnectionStatus('Membangunkan server Studio (mencoba ulang)...');
              await new Promise((r) => window.setTimeout(r, 900));
              continue;
            }
            streamRes = candidateRes;
            break;
          } catch (err) {
            if (ctrl.signal.aborted) throw err;
            if (attempt === 0) {
              setConnectionStatus('Membangunkan server Studio (mencoba ulang)...');
              await new Promise((r) => window.setTimeout(r, 900));
              continue;
            }
          }
        }

        if (streamRes && streamRes.ok && streamRes.body) {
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
                    receivedRealSseSteps = true;
                    window.clearTimeout(wakeUpTimer);
                    clearFallbackTimers();
                    currentSteps = data.steps.map((lbl: string, idx: number) => ({
                      label: lbl,
                      status: idx === 0 ? 'active' : 'pending',
                    }));
                    setLiveSteps([...currentSteps]);
                    setConnectionStatus(data.steps[0] || '');
                    reportAgentTaskEvent(agentTaskId, {
                      status: 'Running',
                      stage: 'Studio Engineer',
                      action: data.steps[0] || 'Studio mulai bekerja.',
                      planSteps: currentSteps.map((st) => ({
                        label: st.label,
                        done: st.status === 'done',
                      })),
                    });
                  } else if (eventName === 'step' && typeof data.index === 'number') {
                    receivedRealSseSteps = true;
                    window.clearTimeout(wakeUpTimer);
                    clearFallbackTimers();
                    currentSteps = currentSteps.map((s, idx) =>
                      idx === data.index
                        ? { label: data.label || s.label, status: data.status }
                        : idx < data.index
                          ? { ...s, status: 'done' }
                          : s
                    );
                    setLiveSteps([...currentSteps]);
                    if (data.label) {
                      reportAgentTaskEvent(agentTaskId, {
                        status: 'Running',
                        stage: /periksa|validasi|cek/i.test(data.label)
                          ? 'QA Reviewer'
                          : 'Studio Engineer',
                        action: data.label,
                        planSteps: currentSteps.map((st) => ({
                          label: st.label,
                          done: st.status === 'done',
                        })),
                      });
                    }
                    if (data.status === 'active' && data.label) {
                      setConnectionStatus(data.label);
                    }
                  } else if (eventName === 'done' && typeof data.output === 'string') {
                    output = data.output;
                    if (typeof data.routeSource === 'string') {
                      routeSource = data.routeSource;
                    }
                    captureActual(data, '/orchestrator/stream');
                  } else if (eventName === 'error' && data.message) {
                    throw new Error(String(data.message));
                  }
                } catch {
                  // Ignore malformed SSE fragment
                }
              }
            }
          }
          return { output, routeSource, executionMode: actualExecutionMode, route: actualRoute };
        }

        // Fallback to standard POST /orchestrator/run on the same BFF host (45s + 1x retry)
        setConnectionStatus('Menjalankan Studio Agent...');
        const runBody = JSON.stringify({
          prompt: dispatchPayload.prompt,
          mode: 'studio',
          executionMode: isNawakCloneRun ? 'nawak_clone_11_stage' : dispatchPayload.executionMode,
          conversationHistory,
          activeProjectContext,
          activeAgents: dispatchPayload.activeAgents,
          options: dispatchPayload.options,
          requiresApproval: dispatchPayload.requiresApproval,
          route: dispatchPayload.route,
        });
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            const runRes = await doFetchWithTimeout('/orchestrator/run', runBody);
            if ((runRes.status === 502 || runRes.status === 503 || runRes.status === 504) && attempt === 0) {
              await new Promise((r) => window.setTimeout(r, 900));
              continue;
            }
            if (runRes.ok) {
              const runData = await runRes.json();
              if (Array.isArray(runData.steps)) {
                currentSteps = runData.steps.map((lbl: string) => ({ label: lbl, status: 'done' }));
              }
              if (typeof runData.output === 'string') {
                output = runData.output;
              }
              if (typeof runData.routeSource === 'string') {
                routeSource = runData.routeSource;
              }
              captureActual(runData, '/orchestrator/run');
            }
            break;
          } catch (err) {
            if (ctrl.signal.aborted) throw err;
            if (attempt === 0) {
              await new Promise((r) => window.setTimeout(r, 900));
              continue;
            }
          }
        }
        return { output, routeSource, executionMode: actualExecutionMode, route: actualRoute };
      };

      try {
        for (let i = 0; i < bffCandidates.length; i += 1) {
          const candidate = bffCandidates[i];
          const isLastCandidate = i === bffCandidates.length - 1;
          try {
            if (i > 0) {
              setConnectionStatus('Menghubungkan ke server Studio utama (20–30 dtk)...');
              receivedRealSseSteps = false;
            }
            const res = await streamFromBff(candidate);
            const hasRealAiOutput =
              res.output.trim().length > 0 &&
              (res.routeSource !== 'local-safe' || isLastCandidate);
            if (hasRealAiOutput && res.routeSource !== 'local-safe') {
              finalOutput = res.output;
              finalExecutionMode = res.executionMode;
              finalRoute = res.route;
              break;
            }
            if (isLastCandidate && res.output.trim()) {
              finalOutput = res.output;
              finalExecutionMode = res.executionMode;
              finalRoute = res.route;
            }
          } catch (candidateErr) {
            if ((candidateErr as Error).name === 'AbortError' || isLastCandidate) {
              if ((candidateErr as Error).name === 'AbortError') throw candidateErr;
            }
          }
        }

        window.clearTimeout(wakeUpTimer);
        clearFallbackTimers();
        window.clearTimeout(timeoutId);

        if (!finalOutput.trim()) {
          throw new Error(
            'NawakAgent · Tier 3 Agentik belum mendapat respons dari BFF Studio. Coba kirim ulang sebentar lagi.'
          );
        }

        if (ctrl.signal.aborted || activeProjectIdRef.current !== runProjectId) return;

        // Validasi output global + tepat 1x perbaikan otomatis sebelum berkas diterapkan.
        let validationIssues: string[] = [];
        {
          const kind = classifyStudioProjectKind(promptText, extractCodeBlocks(finalOutput).map((b) => ({ path: b.suggestedPath, lang: b.lang })));
          const toFiles = (text: string) => extractCodeBlocks(text).map((b) => ({ path: b.suggestedPath, lang: b.lang, content: b.content }));
          validationIssues = validateStudioOutput(kind, toFiles(finalOutput));
          if (validationIssues.length > 0 && !ctrl.signal.aborted) {
            currentSteps = [...currentSteps.map((x) => ({ ...x, status: 'done' as const })), { label: 'Menemukan output belum lengkap — memperbaiki struktur file...', status: 'active' as const }];
            setLiveSteps([...currentSteps]);
            setConnectionStatus('Memperbaiki struktur file...');
            reportAgentTaskEvent(agentTaskId, {
              status: 'Running',
              stage: 'QA Reviewer',
              action: 'Validasi menemukan output belum lengkap; memperbaiki 1x.',
            });
            try {
              const repair = await bffClient.runOrchestrator(
                {
                  prompt: `Perbaiki output Studio berikut menjadi berkas lengkap siap pakai. Keluarkan hanya blok kode berlabel bahasa yang benar, tanpa placeholder.\n\nPermintaan: ${promptText}\nJenis project: ${kind}\nMasalah validasi: ${validationIssues.join('; ')}\n\nOutput sebelumnya:\n${finalOutput}`,
                  mode: 'studio',
                  surface: 'Studio',
                  executionMode: 'agentic_full',
                  activeAgents: dispatchPayload.activeAgents,
                  options: dispatchPayload.options,
                  route: dispatchPayload.route,
                },
                ctrl.signal
              );
              if (repair?.output && validateStudioOutput(kind, toFiles(repair.output)).length < validationIssues.length) {
                finalOutput = repair.output;
                finalExecutionMode = normalizeExecutionMode(repair.executionMode, finalExecutionMode);
                finalRoute = resolveActualAgentRoute({
                  route: repair.route,
                  executionMode: repair.executionMode,
                  surface: 'Studio',
                  branch: 'studio',
                  endpoint: '/orchestrator/run',
                  fallbackTier: finalExecutionMode,
                });
              }
            } catch { /* perbaikan gagal: lanjut jujur dengan catatan */ }
            validationIssues = validateStudioOutput(kind, toFiles(finalOutput));
            currentSteps = currentSteps.map((x) => ({ ...x, status: 'done' as const }));
            setLiveSteps([...currentSteps]);
          }
        }
        const extractedBlocks = extractCodeBlocks(finalOutput);
        const extractedCount = applyExtractedFiles(finalOutput, promptText);
        const completedSteps: ThinkingStep[] = currentSteps.map((s) => ({
          ...s,
          status: 'done',
        }));
        const durationSec = Math.max(0.8, (Date.now() - startedAt) / 1000);

        reportAgentTaskEvent(agentTaskId, {
          status: 'Completed',
          stage: 'QA Reviewer',
          action:
            validationIssues.length > 0
              ? `Selesai dengan catatan validasi (${extractedCount} berkas).`
              : `Selesai membangun ${extractedCount} berkas.`,
          // Tugas selesai memakai tier AKTUAL orchestrator, bukan rencana.
          executionMode: finalExecutionMode,
          planSteps: currentSteps.map((st) => ({ label: st.label, done: true })),
        });
        markStudioAutoRunCompleted(runProjectId);
        setLiveTimelineOpen(false);
        setExpandedProgressId(null);
        updateProjectMessages(runProjectId, (prev) => [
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
            timelineSummary: `${finalRoute?.label ?? 'NawakAgent · Tier 3 Agentik · Studio · BFF'} · ${extractedCount > 0 ? `Selesai membangun ${extractedCount} berkas` : 'Selesai menyusun hasil Studio'}`,
            timelineEvents: [
              ...studioTimelineEvents(completedSteps, false),
              ...(extractedBlocks.length > 0 ? [{ id: 'studio-files-real', type: 'files' as const, files: extractedBlocks.map((b) => ({ path: b.suggestedPath, action: 'updated' as const, lang: b.lang })), timestamp: Date.now() }] : []),
              { id: 'studio-done-real', type: 'done' as const, label: validationIssues.length > 0 ? 'Selesai dengan catatan' as const : 'Selesai' as const, durationMs: durationSec * 1000, timestamp: Date.now() + 1 },
            ],
          },
        ]);
        const previewable = isPreviewIntent(promptText, extractedCount);
        setHasPreviewableOutput(previewable);
        if (previewable) {
          setPreviewReadyToast(true);
        }
      } catch (err) {
        window.clearTimeout(wakeUpTimer);
        clearFallbackTimers();
        window.clearTimeout(timeoutId);
        if ((err as Error).name === 'AbortError' && !err?.toString().includes('Batas waktu')) {
          reportAgentTaskEvent(agentTaskId, {
            status: 'Cancelled',
            stage: 'Orchestrator',
            action: 'Generate Studio dibatalkan sebelum selesai.',
          });
          return;
        }
        reportAgentTaskEvent(agentTaskId, {
          status: 'Failed',
          stage: 'QA Reviewer',
          action: 'Generate Studio gagal.',
          errorMessage: err instanceof Error ? err.message : 'Gagal terhubung ke Studio.',
        });
        if (activeProjectIdRef.current !== runProjectId) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal terhubung ke Studio Agent. Periksa koneksi lalu coba lagi.';
        updateProjectMessages(runProjectId, (prev) => [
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
        registerAgentTaskAbort(agentTaskId, null);
        if (activeProjectIdRef.current === runProjectId) {
          setIsGenerating(false);
          setConnectionStatus('');
          setLiveSteps([]);
        }
      }
    },
    [
      applyExtractedFiles,
      isPreviewIntent,
      project.id,
      project.linkedTaskId,
      project.name,
      registerAgentTaskAbort,
      reportAgentTaskEvent,
      selectedFilePath,
      settings.memoryOptIn,
      startAgentTask,
      updateProjectMessages,
    ]
  );

  // Hydrate persisted messages on project change & auto-dispatch ONLY once for brand-new projects
  useEffect(() => {
    abortRef.current?.abort();
    const persistedMsgs = loadPersistedStudioMessages(project);
    setSessionState({ projectId: project.id, messages: persistedMsgs });
    setIsGenerating(false);
    setConnectionStatus('');
    setLiveSteps([]);
    setExpandedProgressId(null);
    setPreviewReadyToast(false);
    setPane('chat');
    setHasPreviewableOutput(
      hasStudioAutoRunCompleted(project, persistedMsgs) &&
        (Boolean(buildPreviewHtml(project)) || extractAndroidScreens(project).length > 0)
    );

    const linkedTask = project.linkedTaskId
      ? tasksRef.current.find((t) => t.id === project.linkedTaskId)
      : undefined;
    if (
      autoStartedRef.current !== project.id &&
      !hasStudioAutoRunCompleted(project, persistedMsgs) &&
      !isApprovalBlocked(linkedTask)
    ) {
      autoStartedRef.current = project.id;
      void runStudioAgent(project.goal);
    } else {
      autoStartedRef.current = project.id;
    }

    return () => {
      abortRef.current?.abort();
    };
  }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Approve/retry dari halaman NawakAgent menjalankan Studio sungguhan.
  useEffect(() => {
    if (!studioAgentRunRequest || studioAgentRunRequest.projectId !== project.id) return;
    const req = studioAgentRunRequest;
    clearStudioAgentRunRequest(req.nonce);
    updateProjectMessages(project.id, (prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: req.prompt, timestamp: formatNow() },
    ]);
    void runStudioAgent(req.prompt, req.taskId);
  }, [clearStudioAgentRunRequest, project.id, runStudioAgent, studioAgentRunRequest, updateProjectMessages]);

  const handleSend = () => {
    const text = composerText.trim();
    if (!text || isGenerating) return;
    void triggerHapticLight(reducedMotion);
    userScrolledUpRef.current = false;
    setShowScrollToBottom(false);
    setHasPreviewableOutput(false);
    setPreviewReadyToast(false);
    setComposerText('');
    updateProjectMessages(project.id, (prev) => [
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

  const handleRegenerate = useCallback(
    (assistantMessageId: string) => {
      if (isGenerating) return;
      void triggerHapticLight(reducedMotion);
      userScrolledUpRef.current = false;
      setShowScrollToBottom(false);
      const targetIndex = messages.findIndex((m) => m.id === assistantMessageId);
      let promptToRun = project.goal;
      if (targetIndex > 0) {
        for (let i = targetIndex - 1; i >= 0; i -= 1) {
          if (messages[i].role === 'user') {
            promptToRun = messages[i].text;
            break;
          }
        }
      }
      updateProjectMessages(project.id, (prev) =>
        prev.filter((m) => m.id !== assistantMessageId)
      );
      void runStudioAgent(promptToRun);
    },
    [isGenerating, messages, project.goal, project.id, reducedMotion, runStudioAgent, updateProjectMessages]
  );

  const workspaceActions = useMemo<StudioWorkspaceActions>(
    () => ({
      openFiles: () => setFilesDrawerOpen(true),
      openShare: () => setShareSheetOpen(true),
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
          backgroundColor: 'rgba(var(--md-surface-container-high-rgb), 0.84)',
          borderColor: 'rgba(var(--md-outline-variant-rgb), 0.55)',
          backdropFilter: 'blur(20px) saturate(155%)',
          WebkitBackdropFilter: 'blur(20px) saturate(155%)',
          boxShadow: '0 8px 24px -6px rgba(0, 0, 0, 0.28)',
        }}
        className="pointer-events-auto inline-flex items-center p-1 rounded-full border gap-1"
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
      className="nawak-inchat-oled relative flex-1 flex flex-col min-h-0 h-full overflow-hidden"
    >
      {/* Floating Transparent On-Chat Studio Header (hidden in full-screen Preview mode) */}
      {pane === 'chat' && (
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
            aria-label={activeLanguage === 'en' ? 'Open navigation menu' : 'Buka menu navigasi'}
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
            {hasPreviewableOutput && pane === 'chat' && !isGenerating && (
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setPreviewReadyToast(false);
                  setPane('preview');
                }}
                aria-label={activeLanguage === 'en' ? 'Open Preview' : 'Buka Preview'}
                className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
              >
                <Eye className="w-[18px] h-[18px]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                workspaceActions.openFiles();
              }}
              aria-label={activeLanguage === 'en' ? 'Project files' : 'Berkas proyek'}
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
            >
              <FolderOpen className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setStudioMenuOpen((o) => !o);
              }}
              aria-label={activeLanguage === 'en' ? 'More options' : 'Opsi lainnya'}
              aria-expanded={studioMenuOpen}
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
            >
              <MoreVertical className="w-[18px] h-[18px]" />
            </button>
          </div>

          <AnimatePresence>
            {studioMenuOpen && (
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
                <div className="text-xs font-medium opacity-65 px-3 py-1.5 truncate">
                  {project.name}
                </div>
                {hasPreviewableOutput && pane === 'chat' && !isGenerating && (
                  <button
                    type="button"
                    onClick={() => {
                      setStudioMenuOpen(false);
                      setPreviewReadyToast(false);
                      setPane('preview');
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                  >
                    <Eye style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {activeLanguage === 'en' ? 'Open Preview' : 'Buka Preview'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStudioMenuOpen(false);
                    workspaceActions.openFiles();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <FolderOpen className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">
                    {activeLanguage === 'en'
                      ? `Project files (${project.files.length})`
                      : `Lihat Berkas Proyek (${project.files.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioMenuOpen(false);
                    void triggerHapticLight(reducedMotion);
                    setShareSheetOpen(true);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <Share2 className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">
                    {activeLanguage === 'en' ? 'Share Project' : 'Bagikan Proyek'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioMenuOpen(false);
                    workspaceActions.openBuild();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <Hammer className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">Build APK (Remote CI)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioMenuOpen(false);
                    workspaceActions.openRename();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <Pencil className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">
                    {activeLanguage === 'en' ? 'Rename project' : 'Ganti Nama Proyek'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioMenuOpen(false);
                    onBack();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <Layers className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">
                    {activeLanguage === 'en' ? 'All Studio projects' : 'Semua Proyek Studio'}
                  </span>
                </button>
                <div
                  style={{ borderColor: 'var(--md-divider)' }}
                  className="my-1 border-t"
                />
                <button
                  type="button"
                  onClick={() => {
                    setStudioMenuOpen(false);
                    workspaceActions.openDelete();
                  }}
                  style={{ color: 'var(--md-error)' }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {activeLanguage === 'en' ? 'Delete project' : 'Hapus Proyek'}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
      )}

      {/* Main Content Area: Chat OR Full-Screen Preview */}
      <div className="flex-1 min-h-0 relative overflow-hidden flex flex-col">
        {pane === 'chat' ? (
          <>
            <div
              ref={scrollRef}
              onScroll={handleScrollViewport}
              style={{
                scrollPaddingBottom:
                  'calc(152px + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)))',
              }}
              className="relative z-10 flex-1 min-h-0 overflow-y-auto pb-[calc(9.5rem+max(env(safe-area-inset-bottom,0px),var(--native-nav-bottom,0px),var(--kb-inset,0px)))] nawak-scroll-160hz"
            >
              <WorkspaceMessageList
                messages={messages}
                expandedProgressId={expandedProgressId}
                filesCount={project.files.length}
                isGenerating={isGenerating}
                activeLanguage={activeLanguage}
                onToggleProgress={(id) =>
                  setExpandedProgressId((prev) => (prev === id ? null : id))
                }
                onOpenFiles={() => setFilesDrawerOpen(true)}
                onRegenerate={handleRegenerate}
                onToast={onToast}
              />

              {/* Real-Time Gemini Borderless Vertical Thinking Timeline */}
              {isGenerating && (
                <div className="max-w-3xl mx-auto px-4 pb-6">
                  <UnifiedThoughtTimeline
                    mode="studio"
                    events={studioTimelineEvents(liveSteps, false)}
                    summaryText={connectionStatus || 'Sedang berpikir'}
                    defaultExpanded
                    onOpenFiles={() => setFilesDrawerOpen(true)}
                  />
                </div>
              )}
            </div>

            {/* Bottom Floating Transparent Composer Area with Upward Gradient Scrim */}
            <div className="nawak-composer-dock nawak-composer-dock-scrim">
              <div
                data-expanded={isWorkspaceExpanded ? 'true' : 'false'}
                className="nawak-composer-shell nawak-chat-column relative z-10"
              >
                {undoStackCount > 0 && !isGenerating && !previewReadyToast && (
                  <div className="flex justify-center mb-2">
                    <button
                      type="button"
                      onClick={handleUndoLastFileEdit}
                      style={{
                        backgroundColor: 'rgba(var(--md-surface-container-high-rgb), 0.94)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="h-8 px-3.5 rounded-full border text-[11.5px] font-medium inline-flex items-center gap-1.5 shadow-md m3-pressable touch-manipulation"
                    >
                      <Undo2 className="w-3.5 h-3.5 opacity-80" />
                      <span>
                        {activeLanguage === 'en'
                          ? 'Undo last edit'
                          : 'Urungkan revisi terakhir'}
                      </span>
                    </button>
                  </div>
                )}
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      userScrolledUpRef.current = false;
                      setShowScrollToBottom(false);
                      const el = scrollRef.current;
                      if (el) {
                        el.scrollTo({
                          top: el.scrollHeight,
                          behavior: reducedMotion ? 'auto' : 'smooth',
                        });
                      }
                    }}
                    aria-label="Gulir ke pesan terbaru"
                    aria-hidden={!showScrollToBottom}
                    tabIndex={showScrollToBottom ? 0 : -1}
                    style={{
                      transform: showScrollToBottom
                        ? 'translate3d(-50%, 0, 0) scale(1)'
                        : 'translate3d(-50%, 10px, 0) scale(0.86)',
                      opacity: showScrollToBottom ? 1 : 0,
                    }}
                    className={`nawak-scroll-bottom-btn absolute left-1/2 -top-12 z-30 touch-manipulation ${
                      showScrollToBottom ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                  >
                    <ArrowDown className="w-[18px] h-[18px] stroke-[1.9]" />
                  </button>
                )}

                {/* 1-Tap Preview Ready Chip (Auto-hides after 4.5s, never overlapped by ↓ arrow) */}
                {previewReadyToast && (
                  <div className="mb-2.5 flex justify-center pointer-events-none">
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
                        boxShadow: '0 8px 24px -6px rgba(0, 0, 0, 0.34)',
                      }}
                      className="pointer-events-auto px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable touch-manipulation"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Siap dicoba · Ketuk Preview</span>
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2.5 w-full min-w-0">
                  <button
                    type="button"
                    data-focused={composerFocused ? 'true' : 'false'}
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      setFilesDrawerOpen(true);
                    }}
                    aria-label="Lihat berkas proyek"
                    style={{ color: 'var(--md-on-surface)' }}
                    className="pointer-events-auto self-end nawak-plus-detached inline-flex items-center justify-center shrink-0 touch-manipulation"
                  >
                    <Plus className="w-6 h-6 stroke-[1.9]" />
                  </button>

                  <div
                    data-focused={composerFocused ? 'true' : 'false'}
                    data-expanded={isWorkspaceExpanded ? 'true' : 'false'}
                    onClick={(e) => {
                      if (!(e.target instanceof HTMLElement && e.target.closest('button, a, input, textarea'))) {
                        composerTextareaRef.current?.focus({ preventScroll: true });
                      }
                    }}
                    style={{ color: 'var(--md-on-surface)' }}
                    className="pointer-events-auto nawak-composer-capsule flex-1 min-w-0 flex flex-col justify-center overflow-hidden"
                  >
                    <div className="flex items-end gap-1.5 w-full min-w-0">
                      <div className="relative flex-1 min-w-0">
                        {composerText.length === 0 && (
                          <span
                            aria-hidden="true"
                            className="nawak-composer-placeholder pointer-events-none absolute overflow-hidden"
                          >
                            <span className="block w-full truncate">
                              {activeLanguage === 'en'
                                ? 'Describe a change or feature...'
                                : 'Tulis revisi atau fitur baru...'}
                            </span>
                          </span>
                        )}
                        <textarea
                          ref={composerTextareaRef}
                          rows={1}
                          enterKeyHint="enter"
                          value={composerText}
                          onFocus={() => setComposerFocused(true)}
                          onBlur={() => setComposerFocused(false)}
                          onChange={(e) => setComposerText(e.target.value)}
                          onKeyDown={(e) =>
                            handleComposerTextareaKeyDown(e, handleSend, settings.enterToSend)
                          }
                          placeholder=""
                          aria-label={
                            activeLanguage === 'en'
                              ? 'Describe a change or feature...'
                              : 'Tulis revisi atau fitur baru...'
                          }
                          style={{ height: '42px' }}
                          className="nawak-composer-textarea relative z-10 w-full block bg-transparent resize-none min-h-[42px] max-h-[148px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center shrink-0">
                        {isGenerating ? (
                          <button
                            type="button"
                            onClick={() => {
                              abortRef.current?.abort();
                              abortRef.current = null;
                              setIsGenerating(false);
                              setConnectionStatus('');
                              setLiveSteps([]);
                            }}
                            aria-label="Hentikan Studio Agent"
                            style={{
                              backgroundColor: 'var(--md-primary)',
                              color: 'var(--md-on-primary)',
                            }}
                            className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center shrink-0 shadow-sm transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 hover:opacity-95 touch-manipulation"
                          >
                            <span className="w-3.5 h-3.5 rounded-[2px] bg-current block" />
                          </button>
                        ) : composerText.trim().length > 0 ? (
                          <button
                            type="button"
                            onClick={handleSend}
                            aria-label="Kirim revisi"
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
                            onClick={handleToggleWorkspaceMic}
                            aria-label={
                              isDictating
                                ? activeLanguage === 'en'
                                  ? 'Stop voice dictation'
                                  : 'Hentikan dikte suara'
                                : activeLanguage === 'en'
                                  ? 'Voice dictation'
                                  : 'Dikte suara'
                            }
                            aria-pressed={isDictating}
                            style={{
                              color: isDictating ? 'var(--md-primary)' : 'var(--md-on-surface-variant)',
                            }}
                            className={`w-[42px] h-[42px] rounded-full nawak-row-interactive inline-flex items-center justify-center shrink-0 transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 touch-manipulation ${
                              isDictating ? 'opacity-100' : 'hover:opacity-100'
                            }`}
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
              </div>
            </div>
          </>
        ) : (
          /* Studio Preview v2: Clean Full-Screen OLED Edge-to-Edge Stage (Header Hidden) */
          <div
            style={{
              paddingTop: 'max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px))',
              backgroundColor: '#000000',
            }}
            className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black"
          >
            <StudioPreviewStage
              project={project}
              previewHtml={previewHtml}
              activeFilePath={preferredPreviewPath}
              androidScreens={androidScreens}
              isGenerating={isGenerating}
              reducedMotion={reducedMotion}
              onOpenFiles={() => setFilesDrawerOpen(true)}
            />

            <div className="shrink-0 bg-transparent px-3 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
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
                  enterKeyHint="enter"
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

      <ShareLinkSheet
        open={shareSheetOpen}
        onClose={() => setShareSheetOpen(false)}
        surface="studio"
        conversationId={project.id}
        title={project.name}
        messages={messages.map((m) => ({
          role: m.role,
          content: m.text,
          createdAt: m.timestamp,
        }))}
        files={project.files
          .filter((f) => !isClientSensitiveFilePath(f.path))
          .map((f) => ({
            path: f.path,
            language: f.language,
            content: f.content,
          }))}
        reducedMotion={reducedMotion}
      />
    </div>
  );
};
