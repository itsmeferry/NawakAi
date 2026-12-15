import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  Eye,
  FileCode2,
  FolderOpen,
  Hammer,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { StudioProject } from '../types/nawakai';
import { StudioRemoteBuildPanel } from './StudioRemoteBuildPanel';
import { triggerHapticLight } from '../utils/nativeBridge';

interface WorkspaceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  durationSec?: number;
  steps?: { label: string; done: boolean }[];
}

interface StudioWorkspaceViewProps {
  project: StudioProject;
  activeLanguage: string;
  reducedMotion: boolean;
  onBack: () => void;
  onUpdateFile: (projectId: string, filePath: string, content: string) => void;
  onAddFile: (projectId: string, filePath: string, language: string, content: string) => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDeleteProject: (projectId: string) => void;
  onExportProject: () => void;
  onRunBuild: (projectId: string) => void;
  onOpenVoice: () => void;
  onToast: (message: string) => void;
  onRenderHeader: () => React.ReactNode;
}

const formatNow = () =>
  new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

function buildPreviewHtml(project: StudioProject): string {
  const htmlFile = project.files.find((f) => f.path.toLowerCase().endsWith('.html'));
  if (htmlFile && /<html|<body|<canvas|<div/i.test(htmlFile.content)) {
    return htmlFile.content;
  }

  const safeName = project.name.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeGoal = project.goal.replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (project.type === 'game') {
    return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeName}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0f172a; color: #f8fafc; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; padding: 16px; gap: 12px; }
  .hud { display: flex; justify-content: space-between; width: 100%; max-width: 360px; font-size: 14px; font-weight: 700; }
  canvas { background: #1e293b; border-radius: 16px; border: 2px solid #38bdf8; width: 100%; max-width: 360px; touch-action: none; }
  button { background: #38bdf8; color: #0f172a; border: 0; border-radius: 999px; padding: 10px 20px; font-weight: 700; cursor: pointer; }
  p { font-size: 12px; color: #94a3b8; text-align: center; max-width: 360px; }
</style>
</head>
<body>
  <div class="hud"><span>${safeName}</span><span id="score">Skor: 0</span></div>
  <canvas id="game" width="360" height="420"></canvas>
  <button id="restart">Mulai Ulang</button>
  <p>Geser atau ketuk area permainan untuk menangkap bintang.</p>
<script>
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const scoreEl = document.getElementById('score');
  let px = 180, score = 0, stars = [], alive = true;
  function spawn() {
    stars.push({ x: 24 + Math.random() * 312, y: -12, s: 2.2 + Math.random() * 2.2 });
  }
  function reset() { px = 180; score = 0; stars = []; alive = true; scoreEl.textContent = 'Skor: 0'; }
  document.getElementById('restart').onclick = reset;
  function move(clientX) {
    const r = c.getBoundingClientRect();
    px = Math.max(24, Math.min(336, ((clientX - r.left) / r.width) * 360));
  }
  c.addEventListener('pointermove', e => move(e.clientX));
  c.addEventListener('pointerdown', e => move(e.clientX));
  setInterval(() => { if (alive) spawn(); }, 650);
  function loop() {
    ctx.clearRect(0, 0, 360, 420);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.roundRect(px - 28, 376, 56, 16, 8); ctx.fill();
    for (let i = stars.length - 1; i >= 0; i--) {
      const st = stars[i];
      st.y += st.s;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(st.x, st.y, 9, 0, Math.PI * 2); ctx.fill();
      if (st.y >= 370 && st.y <= 394 && Math.abs(st.x - px) < 34) {
        score += 10; scoreEl.textContent = 'Skor: ' + score; stars.splice(i, 1);
      } else if (st.y > 432) {
        stars.splice(i, 1);
      }
    }
    requestAnimationFrame(loop);
  }
  loop();
</script>
</body>
</html>`;
  }

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeName}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; padding: 20px; }
  .card { max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 20px; box-shadow: 0 2px 10px rgba(15,23,42,.06); }
  h1 { font-size: 20px; margin-bottom: 8px; }
  p { font-size: 14px; color: #475569; line-height: 1.5; margin-bottom: 16px; }
  .row { display: flex; gap: 8px; margin-bottom: 12px; }
  input { flex: 1; border: 1px solid #cbd5e1; border-radius: 12px; padding: 10px 12px; font-size: 14px; }
  button { background: #2563eb; color: #fff; border: 0; border-radius: 12px; padding: 10px 14px; font-weight: 600; cursor: pointer; }
  ul { list-style: none; display: grid; gap: 8px; }
  li { background: #f1f5f9; border-radius: 12px; padding: 10px 12px; font-size: 14px; display: flex; justify-content: space-between; align-items: center; }
  .del { background: transparent; color: #64748b; padding: 2px 6px; font-size: 13px; }
</style>
</head>
<body>
  <div class="card">
    <h1>${safeName}</h1>
    <p>${safeGoal}</p>
    <div class="row">
      <input id="inp" placeholder="Tambahkan item baru..." />
      <button id="add">Tambah</button>
    </div>
    <ul id="list"></ul>
  </div>
<script>
  const list = document.getElementById('list');
  const inp = document.getElementById('inp');
  const items = ['Beranda aktif', 'Tampilan responsif'];
  function render() {
    list.innerHTML = '';
    items.forEach((t, i) => {
      const li = document.createElement('li');
      const sp = document.createElement('span'); sp.textContent = t;
      const bt = document.createElement('button'); bt.className = 'del'; bt.textContent = 'Hapus';
      bt.onclick = () => { items.splice(i, 1); render(); };
      li.append(sp, bt); list.append(li);
    });
  }
  document.getElementById('add').onclick = () => {
    const v = inp.value.trim(); if (!v) return; items.unshift(v); inp.value = ''; render();
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('add').click(); });
  render();
</script>
</body>
</html>`;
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
                          : 'Sedang membangun...'}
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
                            style={{ color: step.done ? 'var(--md-primary)' : 'var(--md-outline)' }}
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
                style={{ color: 'var(--md-on-surface)' }}
                className="text-[15px] leading-relaxed whitespace-pre-wrap px-0.5"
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
  onBack,
  onUpdateFile,
  onAddFile,
  onRenameProject,
  onDeleteProject,
  onExportProject,
  onRunBuild,
  onOpenVoice,
  onToast,
  onRenderHeader,
}) => {
  const [pane, setPane] = useState<'chat' | 'preview'>('chat');
  const [filesDrawerOpen, setFilesDrawerOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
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
  const [composerText, setComposerText] = useState('');
  const [composerFocused, setComposerFocused] = useState(false);
  const [androidTab, setAndroidTab] = useState<'home' | 'detail' | 'settings'>('home');
  const [androidCount, setAndroidCount] = useState(1);

  const [messages, setMessages] = useState<WorkspaceMessage[]>(() => [
    {
      id: `${project.id}-u1`,
      role: 'user',
      text: project.goal,
      timestamp: formatNow(),
    },
    {
      id: `${project.id}-a1`,
      role: 'assistant',
      text:
        activeLanguage === 'en'
          ? `Ready! "${project.name}" is prepared as a ${project.type.toUpperCase()} workspace. Tap Preview below to try it or describe any revision you want.`
          : `Siap! "${project.name}" sudah dirakit sebagai proyek ${project.type.toUpperCase()}. Ketuk Preview di bawah untuk langsung mencoba, atau tulis revisi yang diinginkan.`,
      timestamp: formatNow(),
      durationSec: 2.8,
      steps: [
        { label: 'Menyiapkan konsep & struktur', done: true },
        { label: 'Merakit tampilan interaktif', done: true },
        { label: 'Memeriksa kerapian & responsivitas', done: true },
      ],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const previewHtml = useMemo(() => buildPreviewHtml(project), [project]);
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
  }, [messages.length, pane, isGenerating]);

  const handleSend = () => {
    const text = composerText.trim();
    if (!text || isGenerating) return;
    void triggerHapticLight(reducedMotion);
    setComposerText('');
    setPreviewReadyToast(false);
    const userMsg: WorkspaceMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: formatNow(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsGenerating(true);

    const startedAt = Date.now();
    window.setTimeout(() => {
      const durationSec = Math.max(1.2, (Date.now() - startedAt) / 1000);
      const reply: WorkspaceMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text:
          activeLanguage === 'en'
            ? `Updated "${project.name}" based on your request: "${text}". Tap Preview to test the latest interactive version.`
            : `Perubahan untuk "${project.name}" sudah diterapkan sesuai perintahmu: "${text}". Ketuk Preview untuk langsung mencobanya.`,
        timestamp: formatNow(),
        durationSec,
        steps: [
          { label: 'Menyiapkan konsep perubahan...', done: true },
          { label: 'Merakit tampilan & interaksi...', done: true },
          { label: 'Menyiapkan pratinjau siap coba', done: true },
        ],
      };
      setMessages((prev) => [...prev, reply]);
      setIsGenerating(false);
      setPreviewReadyToast(true);
    }, 900);
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="flex-1 flex flex-col min-h-0 h-full overflow-hidden"
    >
      {onRenderHeader()}

      {/* Main Content Area: Chat OR Full-Screen Preview */}
      <div className="flex-1 min-h-0 relative overflow-hidden flex flex-col">
        {pane === 'chat' ? (
          <>
            <div
              ref={scrollRef}
              className="flex-1 min-h-0 overflow-y-auto nawak-scroll-160hz"
            >
              <WorkspaceMessageList
                messages={messages}
                expandedProgressId={expandedProgressId}
                onToggleProgress={(id) =>
                  setExpandedProgressId((prev) => (prev === id ? null : id))
                }
              />

              {isGenerating && (
                <div className="max-w-3xl mx-auto px-4 pb-6">
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-medium"
                  >
                    <Sparkles
                      style={{ color: 'var(--md-primary)' }}
                      className="w-3.5 h-3.5 animate-pulse"
                    />
                    <span>Merakit tampilan & interaksi...</span>
                  </div>
                </div>
              )}
            </div>

            {/* 1-Tap Preview Ready Toast */}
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
                    className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm m3-pressable"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Siap dicoba · Ketuk Preview</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Existing NawakAi Chatbox Dock (100% solid, zero bleed) */}
            <div
              style={{ backgroundColor: 'var(--md-background)' }}
              className="shrink-0 px-3 pt-1 pb-2"
            >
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
                    ref={textareaRef}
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
                      aria-label="Kirim revisi"
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 m3-pressable"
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
          /* Full-Screen Interactive Preview Mode */
          <div className="flex-1 min-h-0 flex flex-col p-3 overflow-hidden">
            {project.type === 'android' ? (
              <div className="flex-1 min-h-0 flex items-center justify-center overflow-y-auto py-2">
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container-lowest)',
                    borderColor: 'var(--md-outline)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full max-w-[320px] min-h-[540px] rounded-[36px] border-[6px] flex flex-col overflow-hidden shadow-md"
                >
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="px-5 py-3 text-xs font-semibold flex items-center justify-between"
                  >
                    <span>9:41</span>
                    <span className="truncate max-w-[160px]">{project.name}</span>
                    <span>100%</span>
                  </div>
                  <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                    {androidTab === 'home' && (
                      <>
                        <div
                          style={{
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }}
                          className="rounded-2xl p-4 space-y-1.5"
                        >
                          <div className="text-xs font-semibold opacity-80">Aplikasi Android</div>
                          <div className="font-display text-lg font-bold">{project.name}</div>
                          <p className="text-xs leading-relaxed opacity-90">{project.goal}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAndroidCount((c) => c + 1)}
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="w-full py-3 rounded-2xl text-sm font-semibold m3-pressable"
                        >
                          Aksi Utama ({androidCount})
                        </button>
                      </>
                    )}
                    {androidTab === 'detail' && (
                      <div className="space-y-2.5">
                        <div className="font-display font-bold text-base">Daftar Fitur</div>
                        {project.planSteps.map((s, i) => (
                          <div
                            key={i}
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="p-3 rounded-xl text-xs"
                          >
                            {s}
                          </div>
                        ))}
                      </div>
                    )}
                    {androidTab === 'settings' && (
                      <div className="space-y-2 text-xs">
                        <div className="font-display font-bold text-base">Pengaturan</div>
                        <div
                          style={{ backgroundColor: 'var(--md-surface-container)' }}
                          className="p-3 rounded-xl"
                        >
                          Tema: Material 3 Expressive
                        </div>
                        <div
                          style={{ backgroundColor: 'var(--md-surface-container)' }}
                          className="p-3 rounded-xl"
                        >
                          Status: Siap dicoba
                        </div>
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="grid grid-cols-3 border-t py-2 text-[11px] font-semibold"
                  >
                    {(['home', 'detail', 'settings'] as const).map((tb) => (
                      <button
                        key={tb}
                        type="button"
                        onClick={() => setAndroidTab(tb)}
                        style={{
                          color:
                            androidTab === tb ? 'var(--md-primary)' : 'var(--md-on-surface-variant)',
                        }}
                        className="py-1.5 capitalize"
                      >
                        {tb === 'home' ? 'Beranda' : tb === 'detail' ? 'Fitur' : 'Setelan'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <iframe
                title={`Preview ${project.name}`}
                sandbox="allow-scripts"
                srcDoc={previewHtml}
                className="w-full flex-1 min-h-0 rounded-2xl border bg-white"
                style={{ borderColor: 'var(--md-outline-variant)' }}
              />
            )}
          </div>
        )}
      </div>

      {/* Compact Bottom Control Bar: [ ← ]  [ Chat | Preview ]  [ 📁 ]  [ ⋯ ] */}
      <div
        style={{
          backgroundColor: 'var(--md-background)',
          borderColor: 'var(--md-outline-variant)',
        }}
        className="shrink-0 border-t px-3 pt-2 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              onBack();
            }}
            aria-label="Kembali ke daftar proyek"
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              color: 'var(--md-on-surface)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="w-10 h-10 rounded-full border inline-flex items-center justify-center shrink-0 m3-pressable"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="inline-flex items-center p-1 rounded-full border gap-1"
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

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setFilesDrawerOpen(true);
              }}
              aria-label="Buka berkas proyek"
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                color: 'var(--md-on-surface)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="w-10 h-10 rounded-full border inline-flex items-center justify-center m3-pressable"
            >
              <FolderOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setMoreMenuOpen(true);
              }}
              aria-label="Menu aksi proyek"
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                color: 'var(--md-on-surface)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="w-10 h-10 rounded-full border inline-flex items-center justify-center m3-pressable"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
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
              <div className="flex gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar border-b" style={{ borderColor: 'var(--md-outline-variant)' }}>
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
                          : { backgroundColor: 'var(--md-surface-container)', color: 'var(--md-on-surface-variant)' }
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

      {/* More Actions Sheet (Build APK, Export ZIP, Rename, Delete) */}
      <AnimatePresence>
        {moreMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMoreMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center p-3"
          >
            <motion.div
              initial={reducedMotion ? false : { y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducedMotion ? undefined : { y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: 'var(--md-surface)',
                color: 'var(--md-on-surface)',
                borderColor: 'var(--md-outline-variant)',
              }}
              className="w-full max-w-md rounded-3xl border p-2 space-y-1 shadow-xl"
            >
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onRunBuild(project.id);
                  setBuildModalOpen(true);
                }}
                className="w-full px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-3 nawak-row-interactive text-left"
              >
                <Hammer style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                <span>Build APK via Remote CI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onExportProject();
                }}
                className="w-full px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-3 nawak-row-interactive text-left"
              >
                <Download style={{ color: 'var(--md-primary)' }} className="w-4 h-4" />
                <span>Ekspor ZIP / Arsip Proyek</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setRenameDraft(project.name);
                  setRenameModalOpen(true);
                }}
                className="w-full px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-3 nawak-row-interactive text-left"
              >
                <Pencil className="w-4 h-4" />
                <span>Ganti Nama</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setDeleteConfirmOpen(true);
                }}
                style={{ color: 'var(--md-error)' }}
                className="w-full px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-3 nawak-row-interactive text-left"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus Proyek</span>
              </button>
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
              <span className="font-display font-semibold text-sm">Build APK via Remote CI</span>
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
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs leading-relaxed">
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
