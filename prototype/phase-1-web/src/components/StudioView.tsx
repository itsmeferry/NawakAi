import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Download,
  Eye,
  FileCode2,
  FolderOpen,
  Gamepad2,
  Globe,
  Hammer,
  Layers,
  Plus,
  Redo2,
  Share2,
  Smartphone,
  Terminal,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useApp } from '../state/AppContext';
import type { StudioProjectStatus, StudioProjectType } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { handoffSessionToDevice } from '../utils/nativeBridge';

export const StudioView: React.FC = () => {
  const {
    activeLanguage,
    reducedMotion,
    projects,
    activeProjectId,
    setActiveProjectId,
    createStudioProject,
    updateProjectFile,
    addProjectFile,
    updateProjectGoal,
    runSimulatedBuild,
    tasks,
    draftComposerText,
    setDraftComposerText,
    studioViewMode: viewMode,
    setStudioViewMode: setViewMode,
    showToast,
  } = useApp();

  const t = COPY[activeLanguage];
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [newType, setNewType] = useState<StudioProjectType>('android');
  const [newName, setNewName] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [newTemplate, setNewTemplate] = useState('Material 3 Expressive Starter');

  const [selectedFilePath, setSelectedFilePath] = useState<string>('');
  const [centerTab, setCenterTab] = useState<'editor' | 'preview' | 'brief'>('editor');
  const [mobilePanel, setMobilePanel] = useState<'files' | 'editor' | 'preview' | 'brief' | 'activity'>('editor');
  const [rightTab, setRightTab] = useState<'activity' | 'build'>('activity');
  const [newFileModal, setNewFileModal] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [undoStacks, setUndoStacks] = useState<Record<string, string[]>>({});
  const [redoStacks, setRedoStacks] = useState<Record<string, string[]>>({});
  const fileExplorerScrollRef = useRef<HTMLDivElement | null>(null);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const fileVirtualizer = useVirtualizer({
    count: activeProject?.files.length ?? 0,
    getScrollElement: () => fileExplorerScrollRef.current,
    estimateSize: () => 38,
    overscan: 8,
  });

  useEffect(() => {
    if (!wizardOpen && !newFileModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (newFileModal) setNewFileModal(false);
        else if (wizardOpen) setWizardOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wizardOpen, newFileModal]);

  useEffect(() => {
    if (draftComposerText) {
      setNewGoal(draftComposerText);
      setNewName(draftComposerText.slice(0, 28));
      setWizardOpen(true);
      setWizardStep(1);
      setDraftComposerText('');
    }
  }, [draftComposerText, setDraftComposerText]);

  useEffect(() => {
    if (activeProject && activeProject.files.length > 0) {
      if (!activeProject.files.some((f) => f.path === selectedFilePath)) {
        setSelectedFilePath(activeProject.files[0].path);
      }
    }
  }, [activeProject, selectedFilePath]);

  const statusColorToken = (status: StudioProjectStatus) => {
    switch (status) {
      case 'Draft':
        return 'var(--md-studio-status-draft)';
      case 'In progress':
        return 'var(--md-studio-status-progress)';
      case 'Needs review':
        return 'var(--md-studio-status-review)';
      case 'Build ready':
        return 'var(--md-studio-status-ready)';
    }
  };

  const projectTypes: {
    id: StudioProjectType;
    label: string;
    desc: string;
    icon: React.ReactNode;
    templates: string[];
  }[] = [
    {
      id: 'android',
      label: 'Android app',
      desc: 'Kotlin + Jetpack Compose Material 3 Expressive',
      icon: <Smartphone style={{ color: 'var(--md-success)' }} className="w-5 h-5" />,
      templates: ['Material 3 Expressive Starter', 'Auth + Dashboard Compose', 'Blank Compose App'],
    },
    {
      id: 'web',
      label: 'Website / Web app',
      desc: 'Responsive React + Tailwind interface',
      icon: <Globe style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />,
      templates: ['Modern Storefront Web', 'Portfolio Editorial', 'SaaS Dashboard Starter'],
    },
    {
      id: 'game',
      label: 'Game',
      desc: '2D interactive loop & scene structure',
      icon: <Gamepad2 style={{ color: 'var(--md-tertiary)' }} className="w-5 h-5" />,
      templates: ['2D Platformer Starter', 'Turn-Based Card Prototype'],
    },
    {
      id: 'code',
      label: 'Code workspace',
      desc: 'Multi-file utility, API mock, or script sandbox',
      icon: <Code2 style={{ color: 'var(--md-warning)' }} className="w-5 h-5" />,
      templates: ['TypeScript Module Kit', 'Algorithm & Router Sandbox'],
    },
    {
      id: 'import',
      label: 'Import existing project',
      desc: 'Simulasi impor struktur repo lokal untuk ditinjau',
      icon: <Upload style={{ color: 'var(--md-secondary)' }} className="w-5 h-5" />,
      templates: ['GitHub Snapshot (Demo Import)', 'Local Folder Manifest'],
    },
  ];

  const proposedPlan = [
    `Siapkan struktur folder untuk ${newType.toUpperCase()} (${newTemplate})`,
    `Terjemahkan tujuan: "${newGoal || 'Project demo lokal'}" menjadi layar & file awal`,
    'Tampilkan editor file lokal & pratinjau komponen',
    'Jalankan verifikasi simulasi (Demo build — bukan APK asli)',
  ];

  const handleCreateProject = () => {
    createStudioProject({
      name: newName || 'Project NawakStudio',
      type: newType,
      goal: newGoal || 'Workspace demo lokal untuk perancangan produk.',
      template: newTemplate,
      planSteps: proposedPlan,
    });
    setWizardOpen(false);
    setWizardStep(0);
    setNewName('');
    setNewGoal('');
    setViewMode('workspace');
    showToast('Project demo dibuat di NawakStudio.');
  };

  const openProjectWorkspace = (projId: string) => {
    setActiveProjectId(projId);
    setViewMode('workspace');
  };

  const handleExportProjectJson = () => {
    if (!activeProject) return;
    const blob = new Blob([JSON.stringify(activeProject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.toLowerCase().replace(/\s+/g, '-')}-demo.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Ekspor metadata project demo selesai.');
  };

  const activeFile = activeProject?.files.find((f) => f.path === selectedFilePath) ?? activeProject?.files[0];
  const fileKey = activeProject && activeFile ? `${activeProject.id}::${activeFile.path}` : '';
  const canUndo = Boolean(fileKey && (undoStacks[fileKey]?.length ?? 0) > 0);
  const canRedo = Boolean(fileKey && (redoStacks[fileKey]?.length ?? 0) > 0);
  const linkedTask = tasks.find((tk) => tk.id === activeProject?.linkedTaskId);

  const handleEditActiveFile = (nextContent: string) => {
    if (!activeProject || !activeFile) return;
    const key = `${activeProject.id}::${activeFile.path}`;
    const prevContent = activeFile.content;
    if (nextContent === prevContent) return;
    setUndoStacks((prev) => ({
      ...prev,
      [key]: [...(prev[key] ?? []).slice(-39), prevContent],
    }));
    setRedoStacks((prev) => ({
      ...prev,
      [key]: [],
    }));
    updateProjectFile(activeProject.id, activeFile.path, nextContent);
  };

  const handleUndo = () => {
    if (!activeProject || !activeFile) return;
    const key = `${activeProject.id}::${activeFile.path}`;
    const stack = undoStacks[key] ?? [];
    if (stack.length === 0) return;
    const previous = stack[stack.length - 1];
    setUndoStacks((prev) => ({
      ...prev,
      [key]: stack.slice(0, -1),
    }));
    setRedoStacks((prev) => ({
      ...prev,
      [key]: [...(prev[key] ?? []).slice(-39), activeFile.content],
    }));
    updateProjectFile(activeProject.id, activeFile.path, previous);
  };

  const handleRedo = () => {
    if (!activeProject || !activeFile) return;
    const key = `${activeProject.id}::${activeFile.path}`;
    const stack = redoStacks[key] ?? [];
    if (stack.length === 0) return;
    const next = stack[stack.length - 1];
    setRedoStacks((prev) => ({
      ...prev,
      [key]: stack.slice(0, -1),
    }));
    setUndoStacks((prev) => ({
      ...prev,
      [key]: [...(prev[key] ?? []).slice(-39), activeFile.content],
    }));
    updateProjectFile(activeProject.id, activeFile.path, next);
  };

  if (viewMode === 'list' || !activeProject) {
    return (
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs font-medium">
              Workspace Pembangunan Produk · Demo Lokal
            </p>
            <h1 className="hidden lg:block font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
              Project & Workspace
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setWizardStep(0);
              setWizardOpen(true);
            }}
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="min-h-[48px] px-5 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0 m3-transition m3-pressable hover:opacity-95 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New project
          </button>
        </div>

        {/* Project Types */}
        <section className="space-y-2.5">
          <h2 className="font-display font-semibold text-base">Mulai dari tipe project</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {projectTypes.map((pt) => (
              <button
                key={pt.id}
                type="button"
                onClick={() => {
                  setNewType(pt.id);
                  setNewTemplate(pt.templates[0]);
                  setWizardStep(1);
                  setWizardOpen(true);
                }}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="text-left p-3.5 rounded-2xl border hover:border-[var(--md-primary)] m3-transition m3-pressable flex items-start gap-3 nawak-card-surface"
              >
                <div
                  style={{ backgroundColor: 'var(--md-surface-container)' }}
                  className="p-2.5 rounded-xl shrink-0"
                >
                  {pt.icon}
                </div>
                <div>
                  <div className="font-semibold text-sm">{pt.label}</div>
                  <div style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-1">
                    {pt.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Projects */}
        <section className="space-y-2.5">
          <h2 className="font-display font-semibold text-base">Project terbaru (Demo lokal)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {projects.map((proj) => (
              <div
                key={proj.id}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="p-4 rounded-2xl border flex flex-col justify-between gap-3 nawak-card-surface nawak-cv-auto"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <span
                      style={{ color: statusColorToken(proj.status) }}
                      className="inline-flex items-center gap-1.5 font-semibold"
                    >
                      <span
                        style={{ backgroundColor: statusColorToken(proj.status) }}
                        className="w-2 h-2 rounded-full"
                      />
                      {proj.status}
                    </span>
                    <span style={{ color: 'var(--md-on-surface-variant)' }}>
                      · {proj.type.toUpperCase()} · {proj.updatedAt}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg">{proj.name}</h3>
                  <p
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-sm line-clamp-2"
                  >
                    {proj.goal}
                  </p>
                </div>
                <div
                  style={{ borderColor: 'var(--md-divider)' }}
                  className="flex items-center justify-between pt-3 border-t"
                >
                  <span
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs tabular-nums"
                  >
                    {proj.files.length} file demo
                  </span>
                  <button
                    type="button"
                    onClick={() => openProjectWorkspace(proj.id)}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[40px] px-4 rounded-xl text-xs font-medium m3-transition m3-pressable hover:opacity-95"
                  >
                    Buka Workspace
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Project Wizard Modal */}
        <AnimatePresence>
          {wizardOpen && (
            <motion.div
              key="studio-wizard-backdrop"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
              onClick={(e) => {
                if (e.target === e.currentTarget) setWizardOpen(false);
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
                className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl border p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl"
              >
              <div className="flex items-center justify-between">
                <div>
                  <p
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="text-xs tabular-nums"
                  >
                    Wizard Project · Langkah {wizardStep + 1} dari 4
                  </p>
                  <h2 className="font-display font-bold text-lg">Buat Project Baru</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setWizardOpen(false)}
                  aria-label="Tutup wizard"
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-[var(--md-selected)] m3-transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {wizardStep === 0 && (
                <div className="space-y-2.5">
                  <p className="text-sm font-medium">Pilih tipe project</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {projectTypes.map((pt) => {
                      const selected = newType === pt.id;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => {
                            setNewType(pt.id);
                            setNewTemplate(pt.templates[0]);
                          }}
                          style={{
                            backgroundColor: selected
                              ? 'var(--md-primary-container)'
                              : 'var(--md-surface-container)',
                            borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                            color: selected ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                          }}
                          className="text-left p-3.5 rounded-2xl border flex items-center gap-3 m3-transition m3-pressable"
                        >
                          {pt.icon}
                          <span className="text-sm font-medium">{pt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {wizardStep === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="studio-proj-name" className="text-sm font-medium block">
                      Nama project
                    </label>
                    <input
                      id="studio-proj-name"
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Misalnya: NawakNote Android"
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="studio-proj-goal" className="text-sm font-medium block">
                      Jelaskan tujuan & fitur utama
                    </label>
                    <textarea
                      id="studio-proj-goal"
                      rows={3}
                      value={newGoal}
                      onChange={(e) => setNewGoal(e.target.value)}
                      placeholder="Contoh: Aplikasi catatan harian dengan login dan daftar tugas."
                      style={{
                        backgroundColor: 'var(--md-surface-container)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="w-full p-3.5 rounded-xl border text-sm focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-3">
                  <p className="text-sm font-medium">Pilih template awal (opsional)</p>
                  <div className="space-y-2">
                    {(projectTypes.find((p) => p.id === newType)?.templates ?? []).map((tpl) => {
                      const selected = newTemplate === tpl;
                      return (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => setNewTemplate(tpl)}
                          style={{
                            backgroundColor: selected
                              ? 'var(--md-primary-container)'
                              : 'var(--md-surface-container)',
                            borderColor: selected ? 'var(--md-primary)' : 'var(--md-outline-variant)',
                            color: selected ? 'var(--md-on-primary-container)' : 'var(--md-on-surface)',
                          }}
                          className="w-full text-left p-3.5 rounded-xl border text-sm font-medium m3-transition m3-pressable"
                        >
                          {tpl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-4">
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="p-4 rounded-2xl border space-y-2"
                  >
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs font-medium"
                    >
                      Ringkasan Rencana (Demo Lokal)
                    </div>
                    <div className="font-semibold text-sm">
                      {newName || 'Project Baru'} · {newType.toUpperCase()}
                    </div>
                    <ul className="space-y-1.5 pt-1">
                      {proposedPlan.map((step, i) => (
                        <li key={i} className="text-xs flex items-center gap-2">
                          <CheckCircle2
                            style={{ color: 'var(--md-primary)' }}
                            className="w-3.5 h-3.5 shrink-0"
                          />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    wizardStep > 0 ? setWizardStep(wizardStep - 1) : setWizardOpen(false)
                  }
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[44px] px-4 rounded-xl border text-sm font-medium m3-transition m3-pressable hover:bg-[var(--md-selected)]"
                >
                  {wizardStep > 0 ? 'Kembali' : 'Batal'}
                </button>
                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep(wizardStep + 1)}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[44px] px-5 rounded-xl text-sm font-medium m3-transition m3-pressable hover:opacity-95"
                  >
                    Lanjut
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCreateProject}
                    style={{
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }}
                    className="min-h-[44px] px-5 rounded-xl text-sm font-medium m3-transition m3-pressable hover:opacity-95"
                  >
                    Masuk ke Workspace
                  </button>
                )}
              </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  /* Studio Multi-Panel Workspace */
  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Studio Workspace Top Bar (Mobile uses AppShell single-back header) */}
      <div
        style={{
          backgroundColor: 'var(--md-surface)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="px-4 sm:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="Kembali ke daftar project"
            className="hidden lg:inline-flex min-h-[40px] min-w-[40px] rounded-xl hover:bg-[var(--md-selected)] items-center justify-center shrink-0 m3-transition m3-pressable"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="hidden lg:block font-display font-semibold text-sm truncate">
              {activeProject.name}
            </div>
            <div
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs truncate flex items-center gap-1.5"
            >
              <span
                style={{ color: statusColorToken(activeProject.status) }}
                className="font-semibold"
              >
                {activeProject.status}
              </span>
              <span>· {activeProject.type.toUpperCase()} · Demo files only</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            title={canUndo ? 'Urungkan perubahan terakhir' : 'Belum ada riwayat perubahan'}
            aria-label="Undo perubahan file"
            style={{ borderColor: 'var(--md-outline-variant)' }}
            className={`min-h-[38px] min-w-[38px] rounded-lg border inline-flex items-center justify-center m3-transition ${
              canUndo
                ? 'hover:bg-[var(--md-selected)] m3-pressable'
                : 'opacity-40 cursor-not-allowed'
            }`}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={handleRedo}
            title={canRedo ? 'Ulangi perubahan' : 'Belum ada redo'}
            aria-label="Redo perubahan file"
            style={{ borderColor: 'var(--md-outline-variant)' }}
            className={`min-h-[38px] min-w-[38px] rounded-lg border inline-flex items-center justify-center m3-transition ${
              canRedo
                ? 'hover:bg-[var(--md-selected)] m3-pressable'
                : 'opacity-40 cursor-not-allowed'
            }`}
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCenterTab('preview');
              setMobilePanel('preview');
            }}
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--md-selected)] m3-transition m3-pressable"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              const res = await handoffSessionToDevice({
                surface: 'studio',
                title: activeProject.name,
                data: { projectId: activeProject.id, filesCount: activeProject.files.length },
              });
              showToast(
                res.ok
                  ? 'Sesi Studio siap dilanjutkan di perangkat lain (Handoff).'
                  : 'Tautan sesi disalin untuk dilanjutkan.'
              );
            }}
            aria-label="Lanjutkan di perangkat lain (Handoff)"
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[38px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--md-selected)] m3-transition m3-pressable"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Handoff</span>
          </button>
          <button
            type="button"
            onClick={handleExportProjectJson}
            style={{
              backgroundColor: 'var(--md-primary)',
              color: 'var(--md-on-primary)',
            }}
            className="min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 m3-transition m3-pressable hover:opacity-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export JSON</span>
          </button>
        </div>
      </div>

      {/* Mobile Panel Switcher (Includes Brief & Plan cleanly!) */}
      <div
        data-no-drawer-swipe="true"
        style={{
          backgroundColor: 'var(--md-surface-container-low)',
          borderColor: 'var(--md-outline-variant)',
        }}
        className="lg:hidden px-4 py-2 border-b flex gap-1.5 overflow-x-auto touch-pan-x"
      >
        {(
          [
            { id: 'files', label: 'Files' },
            { id: 'editor', label: 'Code' },
            { id: 'preview', label: 'Preview' },
            { id: 'brief', label: 'Brief' },
            { id: 'activity', label: 'Agents & Build' },
          ] as const
        ).map((tab) => {
          const active = mobilePanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMobilePanel(tab.id);
                if (tab.id === 'editor' || tab.id === 'preview' || tab.id === 'brief') {
                  setCenterTab(tab.id);
                }
              }}
              style={
                active
                  ? {
                      backgroundColor: 'var(--md-primary)',
                      color: 'var(--md-on-primary)',
                    }
                  : {
                      backgroundColor: 'var(--md-surface-container)',
                      color: 'var(--md-on-surface-variant)',
                    }
              }
              className="min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap m3-transition"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3-Pane Workspace Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left: File Explorer (Virtualized for smooth 120fps scrolling) */}
        <section
          ref={fileExplorerScrollRef}
          style={{
            backgroundColor: 'var(--md-surface)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className={`${
            mobilePanel === 'files' ? 'block' : 'hidden'
          } lg:block lg:col-span-3 border-r p-3 space-y-3 overflow-y-auto`}
        >
          <div className="flex items-center justify-between px-1">
            <span
              style={{ color: 'var(--md-on-surface-variant)' }}
              className="text-xs font-semibold flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              File Explorer
            </span>
            <button
              type="button"
              onClick={() => setNewFileModal(true)}
              aria-label="Tambah file demo"
              style={{ color: 'var(--md-primary)' }}
              className="min-h-[32px] px-2 rounded-lg text-xs font-medium hover:bg-[var(--md-selected)] inline-flex items-center gap-1 m3-transition"
            >
              <Plus className="w-3.5 h-3.5" />
              File
            </button>
          </div>
          {activeProject.files.length >= 12 ? (
            <div
              style={{ height: `${fileVirtualizer.getTotalSize()}px` }}
              className="relative w-full"
            >
              {fileVirtualizer.getVirtualItems().map((vRow) => {
                const f = activeProject.files[vRow.index];
                if (!f) return null;
                const selected = activeFile?.path === f.path;
                return (
                  <button
                    key={f.path}
                    ref={fileVirtualizer.measureElement}
                    data-index={vRow.index}
                    type="button"
                    onClick={() => {
                      setSelectedFilePath(f.path);
                      setCenterTab('editor');
                      setMobilePanel('editor');
                    }}
                    style={{
                      transform: `translateY(${vRow.start}px)`,
                      ...(selected
                        ? {
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }
                        : { color: 'var(--md-on-surface-variant)' }),
                    }}
                    className={`absolute top-0 left-0 w-full text-left px-2.5 py-2 rounded-xl text-xs font-mono flex items-center gap-2 m3-transition ${
                      selected ? 'font-semibold' : 'hover:bg-[var(--md-selected)]'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{f.path}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {activeProject.files.map((f) => {
                const selected = activeFile?.path === f.path;
                return (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => {
                      setSelectedFilePath(f.path);
                      setCenterTab('editor');
                      setMobilePanel('editor');
                    }}
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }
                        : { color: 'var(--md-on-surface-variant)' }
                    }
                    className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-mono flex items-center gap-2 m3-transition ${
                      selected ? 'font-semibold' : 'hover:bg-[var(--md-selected)]'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{f.path}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Center: Editor / Preview / Brief (Bugfixed desktop + mobile tab visibility) */}
        <section
          style={{
            backgroundColor: 'var(--md-background)',
            borderColor: 'var(--md-outline-variant)',
          }}
          className={`${
            mobilePanel === 'editor' || mobilePanel === 'preview' || mobilePanel === 'brief'
              ? 'flex'
              : 'hidden'
          } lg:flex lg:col-span-5 flex-col border-r min-h-[420px]`}
        >
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="hidden lg:flex items-center gap-1 px-3 py-2 border-b"
          >
            {(
              [
                { id: 'editor', label: 'Code Editor' },
                { id: 'preview', label: 'Live Preview (Sample)' },
                { id: 'brief', label: 'Brief & Plan' },
              ] as const
            ).map((tb) => {
              const active = centerTab === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => {
                    setCenterTab(tb.id);
                    setMobilePanel(tb.id);
                  }}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--md-surface-container-lowest)',
                          color: 'var(--md-on-surface)',
                        }
                      : { color: 'var(--md-on-surface-variant)' }
                  }
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium m3-transition ${
                    active ? 'shadow-sm' : 'hover:bg-[var(--md-selected)]'
                  }`}
                >
                  {tb.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 p-4 overflow-y-auto">
            {/* Code Editor Pane */}
            <div
              className={`${mobilePanel === 'editor' ? 'flex' : 'hidden'} ${
                centerTab === 'editor' ? 'lg:flex' : 'lg:hidden'
              } h-full flex-col space-y-2`}
            >
              {activeFile && (
                <>
                  <div
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-mono truncate">{activeFile.path}</span>
                    <span>Edit lokal tersimpan</span>
                  </div>
                  <textarea
                    data-no-drawer-swipe="true"
                    value={activeFile.content}
                    onChange={(e) => handleEditActiveFile(e.target.value)}
                    aria-label="Editor file project demo"
                    style={{
                      backgroundColor: 'var(--md-surface-container-lowest)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="flex-1 min-h-[320px] w-full p-4 rounded-2xl border font-mono text-xs leading-relaxed focus:outline-none"
                  />
                </>
              )}
            </div>

            {/* Live Preview Pane */}
            <div
              className={`${mobilePanel === 'preview' ? 'block' : 'hidden'} ${
                centerTab === 'preview' ? 'lg:block' : 'lg:hidden'
              } space-y-4`}
            >
              <div
                style={{
                  backgroundColor: 'var(--md-warning-container)',
                  color: 'var(--md-on-warning-container)',
                }}
                className="p-3 rounded-xl text-xs"
              >
                Pratinjau komponen sampel lokal ({activeProject.type.toUpperCase()}). Bukan runtime
                Android/APK asli.
              </div>
              <div
                style={{
                  backgroundColor: 'var(--md-surface-container-lowest)',
                  borderColor: 'var(--md-outline)',
                  color: 'var(--md-on-surface)',
                }}
                className="mx-auto max-w-[320px] rounded-[28px] border-4 p-5 space-y-4 shadow-lg"
              >
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs font-mono"
                >
                  {activeProject.template}
                </div>
                <h3 className="font-display font-bold text-lg">{activeProject.name}</h3>
                <p
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs leading-relaxed"
                >
                  {activeProject.goal}
                </p>
                <div
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="p-3 rounded-2xl text-xs font-semibold"
                >
                  Status: {activeProject.status}
                </div>
              </div>
            </div>

            {/* Brief & Plan Pane (Works reliably on Desktop & Mobile) */}
            <div
              className={`${mobilePanel === 'brief' ? 'block' : 'hidden'} ${
                centerTab === 'brief' ? 'lg:block' : 'lg:hidden'
              } space-y-4`}
            >
              <div>
                <label htmlFor="studio-brief-edit" className="text-xs font-semibold block mb-1.5">
                  Brief & Tujuan Project (Bisa diedit)
                </label>
                <textarea
                  id="studio-brief-edit"
                  rows={4}
                  value={activeProject.goal}
                  onChange={(e) => updateProjectGoal(activeProject.id, e.target.value)}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="w-full p-3 rounded-xl border text-sm focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <h3
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="text-xs font-semibold"
                >
                  Rencana Langkah
                </h3>
                {activeProject.planSteps.map((s, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="p-3 rounded-xl border text-xs flex items-center gap-2"
                  >
                    <CheckCircle2
                      style={{ color: 'var(--md-primary)' }}
                      className="w-4 h-4 shrink-0"
                    />
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right: Agent Activity & Simulated Build */}
        <section
          style={{ backgroundColor: 'var(--md-surface)' }}
          className={`${
            mobilePanel === 'activity' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-4 flex-col min-h-[380px]`}
        >
          <div
            style={{
              backgroundColor: 'var(--md-surface-container-low)',
              borderColor: 'var(--md-outline-variant)',
            }}
            className="flex items-center gap-1 px-3 py-2 border-b"
          >
            <button
              type="button"
              onClick={() => setRightTab('activity')}
              style={
                rightTab === 'activity'
                  ? {
                      backgroundColor: 'var(--md-surface-container-lowest)',
                      color: 'var(--md-on-surface)',
                    }
                  : { color: 'var(--md-on-surface-variant)' }
              }
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 m3-transition ${
                rightTab === 'activity' ? 'shadow-sm' : 'hover:bg-[var(--md-selected)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Agent Activity
            </button>
            <button
              type="button"
              onClick={() => setRightTab('build')}
              style={
                rightTab === 'build'
                  ? {
                      backgroundColor: 'var(--md-surface-container-lowest)',
                      color: 'var(--md-on-surface)',
                    }
                  : { color: 'var(--md-on-surface-variant)' }
              }
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 m3-transition ${
                rightTab === 'build' ? 'shadow-sm' : 'hover:bg-[var(--md-selected)]'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Build & Logs
            </button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {rightTab === 'activity' ? (
              <div className="space-y-3">
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                  Aktivitas agent pada konteks tugas bersama (Simulasi Phase 1):
                </p>
                {(linkedTask?.agentTimeline ?? []).length > 0 ? (
                  linkedTask!.agentTimeline.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        backgroundColor: 'var(--md-surface-container-low)',
                        borderColor: 'var(--md-outline-variant)',
                        color: 'var(--md-on-surface)',
                      }}
                      className="p-3 rounded-xl border space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{entry.agent}</span>
                        <span
                          style={{ color: 'var(--md-on-surface-variant)' }}
                          className="tabular-nums"
                        >
                          {entry.timestamp}
                        </span>
                      </div>
                      <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                        {entry.action}
                      </p>
                    </div>
                  ))
                ) : (
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container-low)',
                      borderColor: 'var(--md-outline-variant)',
                      color: 'var(--md-on-surface-variant)',
                    }}
                    className="p-3 rounded-xl border text-xs"
                  >
                    Planner & Studio Engineer siap meninjau perubahan file lokal Anda.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  style={{
                    backgroundColor: 'var(--md-warning-container)',
                    color: 'var(--md-on-warning-container)',
                  }}
                  className="p-3.5 rounded-xl text-xs font-medium"
                >
                  {t.demoBuildBanner} · Simulasi lokal tanpa eksekusi shell atau signing.
                </div>

                <button
                  type="button"
                  onClick={() => runSimulatedBuild(activeProject.id)}
                  disabled={activeProject.buildState === 'building'}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl disabled:opacity-50 text-sm font-medium inline-flex items-center justify-center gap-2 m3-transition m3-pressable hover:opacity-95"
                >
                  <Hammer className="w-4 h-4" />
                  {activeProject.buildState === 'building'
                    ? 'Memverifikasi struktur...'
                    : 'Jalankan Simulasi Build'}
                </button>

                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container-lowest)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="rounded-xl border p-3.5 font-mono text-xs space-y-1.5 max-h-60 overflow-y-auto"
                >
                  {activeProject.logs.map((log, i) => (
                    <div key={i} className="leading-relaxed">
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Add File Modal */}
      <AnimatePresence>
        {newFileModal && (
          <motion.div
            key="new-file-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setNewFileModal(false);
            }}
            style={{ backgroundColor: 'var(--md-scrim)' }}
            className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="w-full max-w-sm rounded-2xl border p-5 space-y-4 shadow-2xl"
            >
              <h3 className="font-display font-bold text-base">Tambah File Demo</h3>
              <input
                type="text"
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="Contoh: src/Notes.kt"
                style={{
                  backgroundColor: 'var(--md-surface-container)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewFileModal(false)}
                  style={{
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[40px] px-4 rounded-xl border text-xs font-medium hover:bg-[var(--md-selected)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const clean = newFileName.trim();
                    if (!clean) return;
                    addProjectFile(
                      activeProject.id,
                      clean,
                      clean.endsWith('.kt') ? 'kotlin' : 'typescript',
                      `// File demo baru: ${clean}\n`
                    );
                    setSelectedFilePath(clean);
                    setNewFileName('');
                    setNewFileModal(false);
                  }}
                  style={{
                    backgroundColor: 'var(--md-primary)',
                    color: 'var(--md-on-primary)',
                  }}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-medium"
                >
                  Simpan File
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
