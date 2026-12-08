import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  AudioWaveform,
  Camera,
  Check,
  ChevronDown,
  Code2,
  Copy,
  CornerDownRight,
  Eye,
  HardDrive,
  Loader2,
  Menu,
  MessageCircle,
  Mic,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { CORE_MODE_OPTIONS, STUDIO_AGENT_MODES, STUDIO_STARTER_CHIPS } from '../lib/nawakStrings';
import {
  NawakCoreMode,
  NawakLauncherPalette,
  StudioAgentMode,
  StudioBuildResult,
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
  buildResult: StudioBuildResult | null;
  activeWorkspace: WorkspaceProjectItem | undefined;
  attachmentName: string | null;
  onSelectAttachment: (name: string | null) => void;
  onRunStudio: (overridePrompt?: string) => void;
  onResetToIdle: () => void;
  onSwitchCoreMode: (mode: NawakCoreMode) => void;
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
  buildResult,
  activeWorkspace,
  attachmentName,
  onSelectAttachment,
  onRunStudio,
  onResetToIdle,
  onSwitchCoreMode,
  onOpenDrawer,
  onOpenVoiceLive,
  onCopyText,
  onApplyToChat,
}) => {
  const [subTab, setSubTab] = useState<'preview' | 'code'>('preview');
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [popover, setPopover] = useState<'none' | 'attach' | 'mode' | 'options'>('none');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const modeIdx = STUDIO_AGENT_MODES.findIndex((m) => m.id === studioMode);
  const currentModeObj = STUDIO_AGENT_MODES[modeIdx >= 0 ? modeIdx : 0];
  const isBuildActive = Boolean(buildResult) || running || Boolean(error);

  const submitStudio = (customPrompt?: string) => {
    const clean = (customPrompt ?? prompt).trim();
    if (!clean || running) return;
    setPopover('none');
    setSelectedFileIndex(0);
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

  const activeFile =
    buildResult?.files[Math.min(selectedFileIndex, Math.max(0, (buildResult?.files.length ?? 1) - 1))];

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFilePick}
      />

      {/* Clean Top Bar: Menu | Mode Dropdown (NawakStudio) | Parameters + Reset */}
      <header className="relative z-20 mx-auto flex w-full max-w-[820px] shrink-0 items-center justify-between gap-2 border-b border-[var(--nawak-border)]/60 px-4 pt-3 pb-2.5">
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] md:hidden cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative flex items-center">
          <button
            type="button"
            onClick={() => setModeMenuOpen((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] pl-1.5 pr-3.5 text-xs font-bold text-[var(--nawak-text)] shadow-xs hover:border-[var(--nawak-primary)] cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
              <NawakMascotAvatar size={22} palette={palette} expression="joyful" />
            </span>
            <span>NawakStudio</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--nawak-text-muted)]" />
          </button>

          {modeMenuOpen && (
            <div className="absolute left-0 top-12 z-30 w-68 space-y-1 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-2xl">
              {CORE_MODE_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setModeMenuOpen(false);
                    onSwitchCoreMode(m.id);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left transition cursor-pointer ${
                    m.id === 'studio'
                      ? 'bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)]'
                  }`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--nawak-surface)]/80">
                    {m.id === 'ngobrol' ? (
                      <MessageCircle className="h-4 w-4 text-[var(--nawak-primary)]" />
                    ) : m.id === 'studio' ? (
                      <Sparkles className="h-4 w-4 text-[var(--nawak-primary)]" />
                    ) : (
                      <AudioWaveform className="h-4 w-4 text-[var(--nawak-primary)]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold">{m.label}</div>
                    <div className="truncate text-[10.5px] opacity-75">{m.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Clean Preview | Code Segmented Toggle */}
        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-1">
          <button
            type="button"
            onClick={() => setSubTab('preview')}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition cursor-pointer ${
              subTab === 'preview'
                ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('code')}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition cursor-pointer ${
              subTab === 'code'
                ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)]'
                : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Code</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPopover((p) => (p === 'options' ? 'none' : 'options'))}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
              popover === 'options'
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
            }`}
            aria-label="Instruksi Sistem & Parameter"
            title="Instruksi Sistem & Parameter"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          {isBuildActive && (
            <button
              type="button"
              onClick={() => {
                onPromptChange('');
                setPopover('none');
                onResetToIdle();
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              aria-label="Sesi Studio baru"
              title="Sesi Studio baru"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-6">
        <div className="mx-auto flex h-full w-full max-w-[820px] flex-col">
          {!isBuildActive ? (
            <div className="flex min-h-[calc(100dvh-290px)] flex-col items-center justify-center space-y-5 py-8 text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nawak-text)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
                  <NawakMascotAvatar size={16} palette={palette} expression="joyful" />
                </span>
                <span>{activeWorkspace?.name ?? 'NawakStudio Builder'}</span>
              </span>

              <h1 className="max-w-sm text-3xl font-bold leading-tight tracking-tight text-[var(--nawak-text)] text-balance sm:text-4xl">
                Build your ideas with{' '}
                <span className="font-extrabold text-[var(--nawak-primary)]">NawakAi</span>
              </h1>

              <p className="max-w-md text-xs text-[var(--nawak-text-muted)]">
                Bangun website, aplikasi interaktif, atau game 2D lengkap dengan live Preview dan editor Code.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-3 pb-2">
              {running && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3.5 text-xs font-semibold text-[var(--nawak-text)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--nawak-primary)]" />
                  <span>Menyusun proyek ({currentModeObj.title})...</span>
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

              {buildResult && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-4 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--nawak-text)]">
                      {buildResult.appTitle}
                    </div>
                    <div className="truncate text-[11px] text-[var(--nawak-text-muted)]">
                      {buildResult.summary}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyToChat(buildResult.summary)}
                    className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 text-[11px] font-semibold text-[var(--nawak-primary)] cursor-pointer"
                  >
                    <CornerDownRight className="h-3 w-3" />
                    <span>Diskusi di Ngobrol</span>
                  </button>
                </div>
              )}

              {subTab === 'preview' ? (
                buildResult ? (
                  <div className="flex-1 overflow-hidden rounded-[24px] border border-[var(--nawak-border)] bg-white shadow-sm min-h-[380px]">
                    <iframe
                      title={buildResult.appTitle}
                      sandbox="allow-scripts"
                      srcDoc={buildResult.previewHtml}
                      className="h-full min-h-[380px] w-full border-0"
                    />
                  </div>
                ) : (
                  <div className="flex min-h-[260px] flex-1 items-center justify-center rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-6 text-center text-xs text-[var(--nawak-text-muted)]">
                    {running
                      ? 'Menyiapkan pratinjau interaktif...'
                      : 'Pratinjau langsung akan tampil di sini setelah build selesai.'}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  {buildResult ? (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {buildResult.files.map((f, idx) => (
                          <button
                            key={f.path}
                            type="button"
                            onClick={() => setSelectedFileIndex(idx)}
                            className={`min-h-[32px] rounded-full border px-3 font-mono text-[11px] font-semibold transition cursor-pointer ${
                              idx === selectedFileIndex
                                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)]'
                            }`}
                          >
                            {f.path}
                          </button>
                        ))}
                      </div>

                      {activeFile && (
                        <div className="overflow-hidden rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-low)]">
                          <div className="flex items-center justify-between border-b border-[var(--nawak-border)] px-4 py-2 text-xs">
                            <span className="font-mono text-[var(--nawak-text-muted)]">
                              {activeFile.path} · {activeFile.language}
                            </span>
                            <button
                              type="button"
                              onClick={() => onCopyText(activeFile.content)}
                              className="inline-flex items-center gap-1 font-semibold text-[var(--nawak-primary)] hover:underline cursor-pointer"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Salin</span>
                            </button>
                          </div>
                          <pre className="max-h-[380px] overflow-auto p-4 font-mono text-xs leading-relaxed text-[var(--nawak-text)]">
                            <code>{activeFile.content}</code>
                          </pre>
                        </div>
                      )}

                      {buildResult.agentNotes.length > 0 && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {buildResult.agentNotes.map((note) => (
                            <div
                              key={note.id}
                              className="rounded-2xl border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3 text-xs"
                            >
                              <div className="font-bold text-[var(--nawak-primary)]">{note.label}</div>
                              <p className="mt-0.5 text-[var(--nawak-text-muted)]">{note.summary}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="rounded-[24px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-6 text-center text-xs text-[var(--nawak-text-muted)]">
                      Kode hasil generate akan muncul di sini.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Interactive Studio Composer */}
      <div className="relative shrink-0 bg-gradient-to-t from-[var(--nawak-bg)] via-[var(--nawak-bg)]/95 to-transparent px-4 pb-4 pt-1.5">
        <div className="relative mx-auto w-full max-w-[820px] space-y-2.5">
          {popover === 'attach' && (
            <div className="absolute bottom-28 left-0 z-30 w-56 space-y-1 rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  onSelectAttachment('GoogleDrive-NawakAi-Spec.md');
                  setPopover('none');
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <HardDrive className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Drive</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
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
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-2xl px-3 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <Camera className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Camera</span>
              </button>
            </div>
          )}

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

          {popover === 'options' && (
            <div className="absolute bottom-28 right-0 z-30 w-full max-w-sm rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--nawak-text)]">
                  System Instructions &amp; Parameter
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
                <span>Structured JSON Output</span>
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

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitStudio();
            }}
            className="nawak-aurora-border rounded-[26px]"
          >
            <div className="rounded-[24.5px] bg-[var(--nawak-surface)] p-3 space-y-2">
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
                    ? 'Tambahkan fitur, ubah desain, atau perbaiki logika...'
                    : 'Deskripsikan website, aplikasi, atau game yang ingin dibangun...'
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
                    aria-label="Lampirkan konteks"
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

          {!isBuildActive && (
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
          )}
        </div>
      </div>
    </div>
  );
};
