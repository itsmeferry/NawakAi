import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  CornerDownRight,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Loader2,
  Menu,
  Mic,
  MoreHorizontal,
  Plus,
  Sparkles,
  Target,
  Upload,
  X,
} from 'lucide-react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { STUDIO_AGENT_MODES, STUDIO_STARTER_CHIPS } from '../lib/nawakStrings';
import {
  NawakLauncherPalette,
  StudioAgentMode,
  StudioAgentResultItem,
  WorkspaceProjectItem,
} from '../types/nawak';

interface StudioScreenProps {
  palette: NawakLauncherPalette;
  studioMode: StudioAgentMode;
  onChangeStudioMode: (m: StudioAgentMode) => void;
  prompt: string;
  onPromptChange: (v: string) => void;
  systemInstruction: string;
  onSystemInstructionChange: (v: string) => void;
  useJsonSchema: boolean;
  onToggleJsonSchema: (v: boolean) => void;
  useGrounding: boolean;
  onToggleGrounding: (v: boolean) => void;
  running: boolean;
  error: string | null;
  results: StudioAgentResultItem[];
  activeWorkspace: WorkspaceProjectItem | undefined;
  attachmentName: string | null;
  onSelectAttachment: (name: string | null) => void;
  onRunStudio: (overridePrompt?: string) => void;
  onResetToIdle: () => void;
  onOpenDrawer: () => void;
  onOpenVoiceLive: () => void;
  onCopyText: (txt: string) => void;
  onApplyToChat: (txt: string) => void;
}

export const StudioScreen: React.FC<StudioScreenProps> = ({
  palette,
  studioMode,
  onChangeStudioMode,
  prompt,
  onPromptChange,
  systemInstruction,
  onSystemInstructionChange,
  useJsonSchema,
  onToggleJsonSchema,
  useGrounding,
  onToggleGrounding,
  running,
  error,
  results,
  activeWorkspace,
  attachmentName,
  onSelectAttachment,
  onRunStudio,
  onResetToIdle,
  onOpenDrawer,
  onOpenVoiceLive,
  onCopyText,
  onApplyToChat,
}) => {
  const [hasSubmitted, setHasSubmitted] = useState(results.length > 0 || running);
  const [subTab, setSubTab] = useState<'chat' | 'preview' | 'files'>('chat');
  const [popover, setPopover] = useState<'none' | 'attach' | 'mode' | 'options'>('none');
  const [actionHistoryOpen, setActionHistoryOpen] = useState(false);
  const [lastPromptSent, setLastPromptSent] = useState(
    'Oke lanjutkan, rapikan UI Android 17 dan sesuaikan menu bar bawah dengan desain mockup.'
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const modeIdx = STUDIO_AGENT_MODES.findIndex((m) => m.id === studioMode);
  const currentModeObj = STUDIO_AGENT_MODES[modeIdx >= 0 ? modeIdx : 0];
  const isBuildActive = hasSubmitted || running || results.length > 0;

  const submitStudio = (customPrompt?: string) => {
    const clean = (customPrompt ?? prompt).trim();
    if (!clean || running) return;
    setLastPromptSent(clean);
    setHasSubmitted(true);
    setPopover('none');
    onRunStudio(clean);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectAttachment(file.name);
      setPopover('none');
    }
    e.target.value = '';
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFilePick}
      />

      {/* Mockup 05 Header: Idle vs Build Active */}
      {!isBuildActive ? (
        <header className="mx-auto flex w-full max-w-[760px] shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] md:hidden cursor-pointer"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden md:block w-10" />
          <span className="text-xs font-semibold text-[var(--nawak-text-muted)]">
            {activeWorkspace?.name ?? 'NawakStudio'}
          </span>
          <button
            type="button"
            onClick={() => {
              setHasSubmitted(true);
              setSubTab('files');
            }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
            aria-label="Lihat file proyek"
          >
            <Target className="h-4 w-4" />
          </button>
        </header>
      ) : (
        <header className="mx-auto flex w-full max-w-[760px] shrink-0 items-center justify-between gap-3 border-b border-[var(--nawak-border)]/70 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--nawak-primary)]" />
            <h1 className="truncate text-sm font-bold text-[var(--nawak-text)]">
              NawakAi — {activeWorkspace?.name ?? 'Android 17 Companion'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setHasSubmitted(false);
              onPromptChange('');
              setPopover('none');
              onResetToIdle();
            }}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
            aria-label="Sesi Studio baru"
          >
            <Plus className="h-4 w-4" />
          </button>
        </header>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-[740px]">
          {!isBuildActive ? (
            /* State 1: Idle ("Build your ideas with NawakAi") */
            <div className="flex min-h-[calc(100dvh-290px)] flex-col items-center justify-center space-y-5 py-8 text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nawak-text)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
                  <NawakMascotAvatar size={16} palette={palette} expression="joyful" />
                </span>
                <span>NawakStudio 3x is here</span>
              </span>

              <h1 className="max-w-sm text-3xl font-bold leading-tight tracking-tight text-[var(--nawak-text)] text-balance sm:text-4xl">
                Build your ideas with{' '}
                <span className="font-extrabold text-[var(--nawak-primary)]">NawakAi</span>
              </h1>

              <p className="max-w-md text-xs text-[var(--nawak-text-muted)]">
                Pilih mode Default, Plan, atau Max 3 Agen Paralel untuk merancang &amp; membangun aplikasi Android 17 atau Web PWA.
              </p>
            </div>
          ) : (
            /* State 2: Build Active (Chat | Preview | Files) */
            <div className="space-y-4 pb-4">
              {subTab === 'chat' && (
                <>
                  {/* OmniRoute Run Header + Summary */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--nawak-text-muted)]">
                      <span>
                        NawakStudio OmniRoute ·{' '}
                        {running
                          ? 'Menjalankan agen...'
                          : results.length > 0
                            ? `${results.length} agen selesai`
                            : 'Ran for 2m 26s'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActionHistoryOpen((v) => !v)}
                          className="inline-flex items-center gap-1 text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onApplyToChat(results.map((r) => r.text).join('\n\n') || lastPromptSent)
                          }
                          className="inline-flex items-center gap-1 text-[var(--nawak-text-muted)] hover:text-[var(--nawak-primary)] cursor-pointer"
                          title="Kirim ke Obrolan Utama"
                        >
                          <CornerDownRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {results.length === 0 && !running && !error && (
                      <div className="space-y-2 text-sm leading-relaxed text-[var(--nawak-text)]">
                        <p>
                          File <code className="font-mono text-xs text-[var(--nawak-primary)]">NawakTheme.kt</code> sudah diselaraskan dengan 13 palet launcher &amp; token Material 3 Expressive API 37.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* User Prompt Bubble + Attachment Chip (Mockup 05.2) */}
                  <div className="flex justify-end">
                    <div className="max-w-[88%] space-y-2 rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3.5 text-sm text-[var(--nawak-text)]">
                      <p className="leading-relaxed">{lastPromptSent}</p>
                      <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 py-1.5 text-xs font-medium text-[var(--nawak-text-muted)]">
                        <FolderOpen className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                        <span className="truncate">
                          {attachmentName || 'Screenshot_NawakAi_Android17.png'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action History Expandable Section */}
                  <div className="space-y-2">
                    <div className="text-xs text-[var(--nawak-text-muted)]">
                      NawakStudio OmniRoute · {currentModeObj.shortLabel} Mode
                    </div>
                    <button
                      type="button"
                      onClick={() => setActionHistoryOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3 py-1 text-xs font-semibold text-[var(--nawak-text)] cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                      <span>Action history</span>
                      {actionHistoryOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {actionHistoryOpen && (
                      <div className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-low)] p-3 text-xs space-y-1.5 text-[var(--nawak-text-muted)]">
                        <div>1. Validasi token 13 palet WCAG AA &amp; tema Dark/Light</div>
                        <div>2. Sinkronisasi komponen Web PWA &amp; Android Jetpack Compose</div>
                        <div>3. Mode aktif: {currentModeObj.title} ({currentModeObj.desc})</div>
                      </div>
                    )}
                  </div>

                  {running && (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 text-xs font-semibold text-[var(--nawak-text)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--nawak-primary)]" />
                      <span>Menjalankan {currentModeObj.title} melalui OmniRoute...</span>
                    </div>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-300"
                    >
                      {error}
                    </div>
                  )}

                  {results.length > 0 && (
                    <div className="space-y-3">
                      {results.map((agent) => (
                        <article
                          key={agent.id}
                          className="rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--nawak-primary)]">
                              {agent.label}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--nawak-text-muted)] tabular-nums">
                              {agent.model} · {agent.latencyMs}ms
                            </span>
                          </div>
                          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--nawak-text)]">
                            {agent.text}
                          </pre>
                          {agent.sources && agent.sources.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                              {agent.sources.map((src) => (
                                <a
                                  key={src.uri}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[var(--nawak-tertiary)] hover:underline"
                                >
                                  <span>{src.title}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => onCopyText(agent.text)}
                              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] px-3 text-[11px] font-semibold text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)] cursor-pointer"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Salin</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyToChat(agent.text)}
                              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] px-3 text-[11px] font-semibold text-[var(--nawak-primary)] cursor-pointer"
                            >
                              <span>Buka di Obrolan</span>
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}

              {subTab === 'preview' && (
                <div className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[var(--nawak-text)]">
                      Pratinjau Langsung Material 3 Expressive
                    </h2>
                    <span className="rounded-full bg-[var(--nawak-primary-container)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--nawak-on-primary-container)]">
                      API 37 Parity
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--nawak-text-muted)]">
                    Seluruh perubahan tema 13 palet, sudut membulat 24dp–28dp, VoiceOrb 3D, dan mode agen di Web Preview ini terhubung langsung ke struktur modul Android Jetpack Compose.
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {['NawakTheme', 'NawakVoiceOrb', 'BottomDock'].map((item) => (
                      <div
                        key={item}
                        className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-3 text-center text-xs font-semibold text-[var(--nawak-text)]"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {subTab === 'files' && (
                <div className="rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-4 space-y-2">
                  <div className="px-1 text-xs font-bold text-[var(--nawak-text)]">
                    Struktur Modul Proyek (9 Layar)
                  </div>
                  {[
                    'theme/NawakTheme.kt & nawakPalettes.ts',
                    'state/NawakPreviewState.kt & nawakStore.ts',
                    'components/NawakVoiceOrb.kt & BottomDockBar.tsx',
                    'screens/OnboardingScreen (01) .. ProfileScreen (09)',
                  ].map((filePath) => (
                    <div
                      key={filePath}
                      className="flex items-center gap-2.5 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 py-2.5 font-mono text-xs text-[var(--nawak-text)]"
                    >
                      <Code2 className="h-4 w-4 shrink-0 text-[var(--nawak-primary)]" />
                      <span className="truncate">{filePath}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Interactive Studio Composer + Popovers ((+) Popover & Mode Slider Popover) */}
      <div className="relative shrink-0 bg-gradient-to-t from-[var(--nawak-bg)] via-[var(--nawak-bg)]/95 to-transparent px-4 pb-4 pt-1.5">
        <div className="relative mx-auto w-full max-w-[740px] space-y-2.5">
          {/* State 3: (+) Popover (Drive / Upload Files / Camera) */}
          {popover === 'attach' && (
            <div className="absolute bottom-28 left-0 z-30 w-56 space-y-1 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  onSelectAttachment('GoogleDrive-NawakAi-Spec.md');
                  setPopover('none');
                }}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <HardDrive className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Drive</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <Upload className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Upload Files</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectAttachment('Camera_Capture_Android17.png');
                  setPopover('none');
                }}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <Camera className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Camera</span>
              </button>
            </div>
          )}

          {/* State 4: Slider Popover (DEFAULT | PLAN | MAX) */}
          {popover === 'mode' && (
            <div className="absolute bottom-28 left-0 right-0 z-30 mx-auto max-w-md rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 shadow-2xl space-y-3">
              <div className="grid grid-cols-3 text-center text-[11px] font-bold tracking-wide">
                {STUDIO_AGENT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeStudioMode(m.id)}
                    className={`py-1 transition cursor-pointer ${
                      studioMode === m.id
                        ? 'text-[var(--nawak-primary)]'
                        : 'text-[var(--nawak-text-muted)]'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                ))}
              </div>

              <input
                type="range"
                min={0}
                max={2}
                step={1}
                value={modeIdx >= 0 ? modeIdx : 0}
                onChange={(e) => {
                  const next = STUDIO_AGENT_MODES[Number(e.target.value)]?.id ?? 'default';
                  onChangeStudioMode(next);
                }}
                aria-label="Mode Eksekusi NawakStudio"
                className="w-full accent-[var(--nawak-primary)] cursor-pointer"
              />

              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[var(--nawak-text)]">
                    {currentModeObj.title}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--nawak-text-muted)]">
                    {currentModeObj.desc}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPopover('none')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  aria-label="Tutup slider"
                >
                  <Check className="h-4 w-4 text-[var(--nawak-primary)]" />
                </button>
              </div>
            </div>
          )}

          {/* Extra Studio Options Popover (System Instruction, JSON Schema, Grounding) */}
          {popover === 'options' && (
            <div className="absolute bottom-28 right-0 z-30 w-full max-w-sm rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--nawak-text)]">
                  Pengaturan Eksekusi Studio
                </span>
                <button
                  type="button"
                  onClick={() => setPopover('none')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--nawak-text-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                value={systemInstruction}
                onChange={(e) => onSystemInstructionChange(e.target.value)}
                rows={2}
                placeholder="System instruction..."
                className="w-full rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-2.5 text-xs text-[var(--nawak-text)] focus:outline-none"
              />
              <label className="flex items-center justify-between text-xs text-[var(--nawak-text)] cursor-pointer">
                <span>JSON Schema Terstruktur</span>
                <input
                  type="checkbox"
                  checked={useJsonSchema}
                  onChange={(e) => onToggleJsonSchema(e.target.checked)}
                  className="h-4 w-4 accent-[var(--nawak-primary)]"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-[var(--nawak-text)] cursor-pointer">
                <span>Google Search Grounding</span>
                <input
                  type="checkbox"
                  checked={useGrounding}
                  onChange={(e) => onToggleGrounding(e.target.checked)}
                  className="h-4 w-4 accent-[var(--nawak-primary)]"
                />
              </label>
            </div>
          )}

          {/* Aurora Glow Prompt Card (Idle & Build Active) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitStudio();
            }}
            className="nawak-aurora-border rounded-[26px]"
          >
            <div className="rounded-[24.5px] bg-[var(--nawak-surface)] p-3 space-y-2.5">
              {attachmentName && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-[11px] font-semibold text-[var(--nawak-on-primary-container)]">
                  <span>{attachmentName}</span>
                  <button
                    type="button"
                    onClick={() => onSelectAttachment(null)}
                    className="cursor-pointer"
                    aria-label="Hapus lampiran"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              <textarea
                value={prompt}
                onChange={(e) => onPromptChange(e.target.value)}
                rows={isBuildActive ? 2 : 3}
                placeholder={
                  isBuildActive
                    ? 'Make changes, add new features, ask for anything'
                    : 'Describe an app and let NawakAi do the rest'
                }
                className="w-full resize-none bg-transparent px-1 text-sm text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPopover((p) => (p === 'attach' ? 'none' : 'attach'))}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                      popover === 'attach'
                        ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                        : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text)]'
                    }`}
                    aria-label="Lampirkan dari Drive, Upload, atau Kamera"
                  >
                    <Plus className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPopover((p) => (p === 'mode' ? 'none' : 'mode'))}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-xs font-semibold text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
                  >
                    <span>{currentModeObj.label}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--nawak-text-muted)]" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenVoiceLive}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text)] hover:text-[var(--nawak-primary)] cursor-pointer"
                    aria-label="Input suara"
                  >
                    <Mic className="h-4 w-4" />
                  </button>

                  <button
                    type="submit"
                    disabled={running || !prompt.trim()}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-sm transition hover:brightness-105 disabled:opacity-45 cursor-pointer"
                    aria-label="Jalankan NawakStudio"
                  >
                    {running ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isBuildActive ? (
                      <ArrowUp className="h-4 w-4" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Bottom Bar: Idle Starter Chips vs Build Active Dock (← | Chat | Preview | Files | ⋯) */}
          {!isBuildActive ? (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              {STUDIO_STARTER_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    onPromptChange(chip.prompt);
                    submitStudio(chip.prompt);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 text-xs font-medium text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] cursor-pointer"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: chip.accent }}
                  />
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-2 py-1.5">
              <button
                type="button"
                onClick={() => {
                  setHasSubmitted(false);
                  onResetToIdle();
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface)] cursor-pointer"
                aria-label="Kembali ke Studio Idle"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              {(['chat', 'preview', 'files'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSubTab(t)}
                  className={`min-h-[34px] flex-1 rounded-full px-3 text-xs font-bold capitalize transition cursor-pointer ${
                    subTab === t
                      ? 'bg-[var(--nawak-surface)] text-[var(--nawak-text)] shadow-xs'
                      : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
                  }`}
                >
                  {t}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPopover((p) => (p === 'options' ? 'none' : 'options'))}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition cursor-pointer ${
                  popover === 'options'
                    ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                    : 'text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface)]'
                }`}
                aria-label="Opsi Studio lainnya"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
