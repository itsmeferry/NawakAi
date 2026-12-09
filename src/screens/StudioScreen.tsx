import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  AudioWaveform,
  Camera,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  Eye,
  HardDrive,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { NawakCodeBlock, NawakExpressiveTopBar } from '../components/NawakChrome';
import { NawakMascotAvatar } from '../components/NawakMascotAvatar';
import { STUDIO_AGENT_MODES, STUDIO_STARTER_CHIPS } from '../lib/nawakStrings';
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
  onExportHtml?: (title: string, html: string) => void;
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
  onExportHtml,
}) => {
  const [subTab, setSubTab] = useState<'preview' | 'code'>('preview');
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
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

  const handleExport = () => {
    if (!buildResult) return;
    if (onExportHtml) {
      onExportHtml(buildResult.appTitle, buildResult.previewHtml);
      return;
    }
    const slug =
      buildResult.appTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'nawakai-studio';
    const blob = new Blob([buildResult.previewHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <input ref={fileInputRef} type="file" className="hidden" onChange={handleFilePick} />

      {/* Top Bar ala LastChat M3 Expressive */}
      <NawakExpressiveTopBar
        activeMode="studio"
        palette={palette}
        expression="joyful"
        onOpenDrawer={onOpenDrawer}
        onSwitchCoreMode={onSwitchCoreMode}
        onNewAction={() => {
          setPopover('none');
          setSelectedFileIndex(0);
          onResetToIdle();
        }}
        newActionLabel="Sesi Studio Baru"
        trailingExtra={
          <button
            type="button"
            onClick={() => setPopover((p) => (p === 'options' ? 'none' : 'options'))}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition cursor-pointer ${
              popover === 'options'
                ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/90 text-[var(--nawak-text)] hover:border-[var(--nawak-primary)]'
            }`}
            aria-label="Instruksi & parameter Studio"
          >
            <SlidersHorizontal className="h-4.5 w-4.5" />
          </button>
        }
      />

      {/* Segmented Header Pill (Preview | Code) + Quick Actions */}
      <div className="mx-auto flex w-full max-w-[820px] shrink-0 flex-wrap items-center justify-between gap-2 px-4 pb-2">
        <div className="inline-flex rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setSubTab('preview')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              subTab === 'preview'
                ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-xs'
                : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('code')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              subTab === 'code'
                ? 'bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-xs'
                : 'text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Code</span>
          </button>
        </div>

        {buildResult && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onCopyText(
                  subTab === 'code' && activeFile ? activeFile.content : buildResult.previewHtml
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] px-3 py-1.5 text-xs font-bold text-[var(--nawak-text)] transition hover:border-[var(--nawak-primary)] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
              <span>Salin Kode</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1.5 text-xs font-bold text-[var(--nawak-on-primary-container)] transition hover:brightness-95 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh / Export</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Canvas / Output Viewport */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
        {!isBuildActive ? (
          <div className="mx-auto flex min-h-full max-w-[660px] flex-col items-center justify-center py-6 text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-[30px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] shadow-sm">
              <NawakMascotAvatar size={72} palette={palette} expression="proud" />
            </div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-[var(--nawak-text)] sm:text-3xl">
              NawakStudio
            </h1>
            <p className="mt-1.5 max-w-md text-sm text-[var(--nawak-text-muted)]">
              Bangun website interaktif, prototipe aplikasi, atau game 2D dengan live Preview &amp; ekspor kode.
            </p>
            {activeWorkspace && (
              <div className="mt-3.5 inline-flex items-center gap-2 rounded-full bg-[var(--nawak-secondary-container)] px-3.5 py-1.5 text-xs font-bold text-[var(--nawak-on-secondary-container)]">
                <span>Workspace: {activeWorkspace.name}</span>
                <span>·</span>
                <span>{currentModeObj.shortLabel}</span>
              </div>
            )}

            {/* 3 Starter Idea Cards */}
            <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 text-left">
              {STUDIO_STARTER_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    onPromptChange(chip.prompt);
                    submitStudio(chip.prompt);
                  }}
                  className="flex flex-col justify-between gap-2 rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/90 transition hover:border-[var(--nawak-primary)]/60 hover:bg-[var(--nawak-surface-high)]/50 cursor-pointer"
                  style={{ padding: 'var(--nawak-card-pad)' }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: chip.accent }}
                    />
                    <Sparkles className="h-3.5 w-3.5 text-[var(--nawak-primary)]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--nawak-text)]">{chip.label}</div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] text-[var(--nawak-text-muted)]">
                      {chip.prompt}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex h-full w-full max-w-[820px] flex-col gap-3">
            {/* Clean Build Progress Card */}
            {running && (
              <div
                className="rounded-[22px] border border-[var(--nawak-primary)]/35 bg-[var(--nawak-surface-container)] space-y-2.5"
                style={{ padding: 'var(--nawak-card-pad)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-xs font-bold text-[var(--nawak-text)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--nawak-primary)]" />
                    <span>Menyusun proyek NawakStudio...</span>
                  </div>
                  <span className="rounded-full bg-[var(--nawak-primary-container)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--nawak-on-primary-container)]">
                    {currentModeObj.shortLabel}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nawak-surface-high)]">
                  <div className="h-full w-2/3 animate-pulse rounded-full bg-[var(--nawak-primary)]" />
                </div>
              </div>
            )}

            {error && (
              <div
                className="rounded-[20px] border border-red-500/40 bg-red-500/10 text-xs text-red-400"
                style={{ padding: 'var(--nawak-card-pad)' }}
              >
                {error}
              </div>
            )}

            {buildResult && (
              <>
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[22px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]"
                  style={{ padding: 'var(--nawak-card-pad)' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[var(--nawak-text)]">
                      {buildResult.appTitle}
                    </div>
                    <div className="truncate text-xs text-[var(--nawak-text-muted)]">
                      {buildResult.summary}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyToChat(buildResult.summary)}
                    className="inline-flex min-h-[32px] items-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3 text-xs font-bold text-[var(--nawak-primary)] hover:border-[var(--nawak-primary)] cursor-pointer"
                  >
                    Diskusikan
                  </button>
                </div>

                {subTab === 'preview' ? (
                  <div className="min-h-[380px] flex-1 overflow-hidden rounded-[24px] border border-[var(--nawak-border)] bg-white shadow-sm">
                    <iframe
                      title={buildResult.appTitle}
                      srcDoc={buildResult.previewHtml}
                      sandbox="allow-scripts allow-forms allow-modals"
                      className="h-full min-h-[380px] w-full border-0"
                    />
                  </div>
                ) : (
                  <div className="space-y-3 pb-2">
                    {buildResult.files.length > 0 && (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {buildResult.files.map((f, idx) => {
                            const active = idx === selectedFileIndex;
                            return (
                              <button
                                key={f.path}
                                type="button"
                                onClick={() => setSelectedFileIndex(idx)}
                                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                                  active
                                    ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                                    : 'border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] text-[var(--nawak-text-muted)] hover:text-[var(--nawak-text)]'
                                }`}
                              >
                                {f.path}
                              </button>
                            );
                          })}
                        </div>
                        {activeFile && (
                          <NawakCodeBlock
                            lang={activeFile.language}
                            title={activeFile.path}
                            code={activeFile.content}
                            onCopy={onCopyText}
                          />
                        )}
                      </>
                    )}

                    {buildResult.agentNotes.length > 0 && (
                      <div className="space-y-2">
                        {buildResult.agentNotes.map((n) => (
                          <div
                            key={n.id}
                            className="rounded-[20px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)] p-3.5"
                          >
                            <div className="text-xs font-bold text-[var(--nawak-primary)]">
                              {n.label}
                            </div>
                            <div className="mt-1 text-xs text-[var(--nawak-text-muted)]">
                              {n.summary}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom Floating Rounded Capsule Studio Composer */}
      <div className="shrink-0 px-4 pb-3 pt-1">
        <div className="relative mx-auto w-full max-w-[740px]">
          {popover === 'attach' && (
            <div className="absolute bottom-24 left-0 z-30 w-64 space-y-1.5 rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-2.5 shadow-2xl">
              <div className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--nawak-text-muted)]">
                Lampirkan Konteks Studio
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectAttachment('GoogleDrive-NawakAi-Spec.md');
                  setPopover('none');
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <HardDrive className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Drive</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <Upload className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Upload Files</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectAttachment('Camera_Capture_UI.png');
                  setPopover('none');
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-[var(--nawak-text)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
              >
                <Camera className="h-4 w-4 text-[var(--nawak-primary)]" />
                <span>Camera</span>
              </button>
            </div>
          )}

          {popover === 'mode' && (
            <div className="absolute bottom-24 left-10 z-30 w-full max-w-sm space-y-3 rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--nawak-text)]">
                  Mode Eksekusi Studio
                </span>
                <span className="rounded-full bg-[var(--nawak-primary-container)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--nawak-on-primary-container)]">
                  {currentModeObj.shortLabel}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={STUDIO_AGENT_MODES.length - 1}
                step={1}
                value={modeIdx >= 0 ? modeIdx : 0}
                onChange={(e) => {
                  const next = STUDIO_AGENT_MODES[Number(e.target.value)];
                  if (next) onChangeStudioMode(next.id);
                }}
                className="w-full accent-[var(--nawak-primary)] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-bold text-[var(--nawak-text-muted)]">
                {STUDIO_AGENT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeStudioMode(m.id)}
                    className={`cursor-pointer ${
                      m.id === studioMode ? 'text-[var(--nawak-primary)]' : ''
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-[var(--nawak-surface-container)] p-3">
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
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--nawak-primary)] hover:bg-[var(--nawak-surface)] cursor-pointer"
                  aria-label="Selesai"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {popover === 'options' && (
            <div className="absolute bottom-24 right-0 z-30 w-full max-w-sm space-y-3 rounded-[26px] border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-4 shadow-2xl">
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
            className="rounded-[28px] border border-[var(--nawak-border)] bg-[var(--nawak-surface-container)]/95 shadow-lg backdrop-blur-md transition focus-within:border-[var(--nawak-primary)]/70"
            style={{ padding: 'var(--nawak-composer-pad)' }}
          >
            {attachmentName && (
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--nawak-primary-container)] px-3 py-1 text-[11px] font-bold text-[var(--nawak-on-primary-container)]">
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
              className="w-full resize-none bg-transparent px-2 py-1 text-sm text-[var(--nawak-text)] placeholder:text-[var(--nawak-text-muted)] focus:outline-none"
            />

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPopover((p) => (p === 'attach' ? 'none' : 'attach'))}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                    popover === 'attach'
                      ? 'border-[var(--nawak-primary)] bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)]'
                      : 'border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)]'
                  }`}
                  aria-label="Lampirkan konteks"
                >
                  <span className="text-base leading-none font-bold">+</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPopover((p) => (p === 'mode' ? 'none' : 'mode'))}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--nawak-secondary-container)] px-3.5 text-xs font-bold text-[var(--nawak-on-secondary-container)] transition hover:brightness-95 cursor-pointer"
                >
                  <span>{currentModeObj.label}</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenVoiceLive}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] text-[var(--nawak-text)] hover:border-[var(--nawak-primary)] hover:text-[var(--nawak-primary)] cursor-pointer"
                  aria-label="NawakLive"
                >
                  <AudioWaveform className="h-4 w-4" />
                </button>
                <button
                  type="submit"
                  disabled={running || !prompt.trim()}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] shadow-sm transition hover:brightness-105 disabled:opacity-40 cursor-pointer"
                  aria-label="Jalankan NawakStudio"
                >
                  {running ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isBuildActive ? (
                    <ArrowUp className="h-4.5 w-4.5" />
                  ) : (
                    <Sparkles className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
