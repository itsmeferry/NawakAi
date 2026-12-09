import React, { useEffect, useState } from 'react';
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
  Smartphone,
  Terminal,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { StudioProjectType } from '../types/nawakai';
import { COPY } from '../utils/i18n';

export const StudioView: React.FC = () => {
  const {
    activeLanguage,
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
    showToast,
  } = useApp();

  const t = COPY[activeLanguage];
  const [viewMode, setViewMode] = useState<'list' | 'workspace'>('list');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [newType, setNewType] = useState<StudioProjectType>('android');
  const [newName, setNewName] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [newTemplate, setNewTemplate] = useState('Material 3 Expressive Starter');

  const [selectedFilePath, setSelectedFilePath] = useState<string>('');
  const [centerTab, setCenterTab] = useState<'editor' | 'preview' | 'brief'>('editor');
  const [mobilePanel, setMobilePanel] = useState<'files' | 'editor' | 'preview' | 'activity'>('editor');
  const [rightTab, setRightTab] = useState<'activity' | 'build'>('activity');
  const [newFileModal, setNewFileModal] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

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
      icon: <Smartphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      templates: ['Material 3 Expressive Starter', 'Auth + Dashboard Compose', 'Blank Compose App'],
    },
    {
      id: 'web',
      label: 'Website / Web app',
      desc: 'Responsive React + Tailwind interface',
      icon: <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
      templates: ['Modern Storefront Web', 'Portfolio Editorial', 'SaaS Dashboard Starter'],
    },
    {
      id: 'game',
      label: 'Game',
      desc: '2D interactive loop & scene structure',
      icon: <Gamepad2 className="w-5 h-5 text-violet-600 dark:text-violet-400" />,
      templates: ['2D Platformer Starter', 'Turn-Based Card Prototype'],
    },
    {
      id: 'code',
      label: 'Code workspace',
      desc: 'Multi-file utility, API mock, or script sandbox',
      icon: <Code2 className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
      templates: ['TypeScript Module Kit', 'Algorithm & Router Sandbox'],
    },
    {
      id: 'import',
      label: 'Import existing project',
      desc: 'Simulasi impor struktur repo lokal untuk ditinjau',
      icon: <Upload className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />,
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
  const linkedTask = tasks.find((tk) => tk.id === activeProject?.linkedTaskId);

  if (viewMode === 'list' || !activeProject) {
    return (
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              NawakStudio · Workspace Pembangunan Produk
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
              Project & Workspace
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setWizardStep(0);
              setWizardOpen(true);
            }}
            className="min-h-[48px] px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            New project
          </button>
        </div>

        {/* Project Types */}
        <section className="space-y-3">
          <h2 className="font-display font-semibold text-base">Mulai dari tipe project</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-start gap-3.5"
              >
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                  {pt.icon}
                </div>
                <div>
                  <div className="font-semibold text-sm">{pt.label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{pt.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Projects */}
        <section className="space-y-3">
          <h2 className="font-display font-semibold text-base">Project terbaru (Demo lokal)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {proj.status} · {proj.type.toUpperCase()} · {proj.updatedAt}
                  </div>
                  <h3 className="font-display font-bold text-lg">{proj.name}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {proj.goal}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5">
                  <span className="text-xs text-slate-400 tabular-nums">
                    {proj.files.length} file demo
                  </span>
                  <button
                    type="button"
                    onClick={() => openProjectWorkspace(proj.id)}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium hover:opacity-90"
                  >
                    Buka Workspace
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Project Wizard Modal */}
        {wizardOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full sm:max-w-xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/10 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Wizard Project · Langkah {wizardStep + 1} dari 4
                  </p>
                  <h2 className="font-display font-bold text-lg">Buat Project Baru</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setWizardOpen(false)}
                  aria-label="Tutup wizard"
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {wizardStep === 0 && (
                <div className="space-y-2.5">
                  <p className="text-sm font-medium">Pilih tipe project</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {projectTypes.map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          setNewType(pt.id);
                          setNewTemplate(pt.templates[0]);
                        }}
                        className={`text-left p-3.5 rounded-2xl border flex items-center gap-3 ${
                          newType === pt.id
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-500/15'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {pt.icon}
                        <span className="text-sm font-medium">{pt.label}</span>
                      </button>
                    ))}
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
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                      className="w-full p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-3">
                  <p className="text-sm font-medium">Pilih template awal (opsional)</p>
                  <div className="space-y-2">
                    {(projectTypes.find((p) => p.id === newType)?.templates ?? []).map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => setNewTemplate(tpl)}
                        className={`w-full text-left p-3.5 rounded-xl border text-sm font-medium ${
                          newTemplate === tpl
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-500/15'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 space-y-2">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Ringkasan Rencana (Demo Lokal)
                    </div>
                    <div className="font-semibold text-sm">
                      {newName || 'Project Baru'} · {newType.toUpperCase()}
                    </div>
                    <ul className="space-y-1.5 pt-1">
                      {proposedPlan.map((step, i) => (
                        <li key={i} className="text-xs flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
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
                  onClick={() => (wizardStep > 0 ? setWizardStep(wizardStep - 1) : setWizardOpen(false))}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-medium"
                >
                  {wizardStep > 0 ? 'Kembali' : 'Batal'}
                </button>
                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep(wizardStep + 1)}
                    className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
                  >
                    Lanjut
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCreateProject}
                    className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
                  >
                    Masuk ke Workspace
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* Studio Multi-Panel Workspace */
  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Studio Workspace Top Bar */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#11151E] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="Kembali ke daftar project"
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="font-display font-semibold text-sm truncate">{activeProject.name}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeProject.status} · {activeProject.type.toUpperCase()} · Demo files only
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled
            title="Undo belum tersedia di preview lokal Phase 1"
            aria-label="Undo (tidak tersedia di mode preview)"
            className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-white/10 inline-flex items-center justify-center opacity-40 cursor-not-allowed"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled
            title="Redo belum tersedia di preview lokal Phase 1"
            aria-label="Redo (tidak tersedia di mode preview)"
            className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-white/10 inline-flex items-center justify-center opacity-40 cursor-not-allowed"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCenterTab('preview');
              setMobilePanel('preview');
            }}
            className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-white/5"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={handleExportProjectJson}
            className="min-h-[38px] px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export JSON</span>
          </button>
        </div>
      </div>

      {/* Mobile Panel Switcher */}
      <div className="lg:hidden px-4 py-2 border-b border-slate-200 dark:border-white/10 flex gap-1.5 overflow-x-auto bg-slate-50 dark:bg-slate-900">
        {(
          [
            { id: 'files', label: 'Files' },
            { id: 'editor', label: 'Code' },
            { id: 'preview', label: 'Preview' },
            { id: 'activity', label: 'Agents & Build' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobilePanel(tab.id)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              mobilePanel === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3-Pane Workspace Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left: File Explorer */}
        <section
          className={`${
            mobilePanel === 'files' ? 'block' : 'hidden'
          } lg:block lg:col-span-3 border-r border-slate-200 dark:border-white/10 p-3 space-y-3 overflow-y-auto`}
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5" />
              File Explorer
            </span>
            <button
              type="button"
              onClick={() => setNewFileModal(true)}
              aria-label="Tambah file demo"
              className="min-h-[32px] px-2 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              File
            </button>
          </div>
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
                  className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-mono flex items-center gap-2 transition-colors ${
                    selected
                      ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{f.path}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Center: Editor / Preview / Brief */}
        <section
          className={`${
            mobilePanel === 'editor' || mobilePanel === 'preview' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-5 flex-col border-r border-slate-200 dark:border-white/10 min-h-[420px]`}
        >
          <div className="hidden lg:flex items-center gap-1 px-3 py-2 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50">
            {(
              [
                { id: 'editor', label: 'Code Editor' },
                { id: 'preview', label: 'Live Preview (Sample)' },
                { id: 'brief', label: 'Brief & Plan' },
              ] as const
            ).map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setCenterTab(tb.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium ${
                  centerTab === tb.id
                    ? 'bg-white dark:bg-slate-800 shadow-sm text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          <div className="flex-1 p-4 overflow-y-auto">
            {(centerTab === 'editor' && mobilePanel !== 'preview') || mobilePanel === 'editor' ? (
              activeFile ? (
                <div className="h-full flex flex-col space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono truncate">{activeFile.path}</span>
                    <span>Edit lokal tersimpan</span>
                  </div>
                  <textarea
                    value={activeFile.content}
                    onChange={(e) =>
                      updateProjectFile(activeProject.id, activeFile.path, e.target.value)
                    }
                    aria-label="Editor file project demo"
                    className="flex-1 min-h-[320px] w-full p-4 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ) : null
            ) : centerTab === 'preview' || mobilePanel === 'preview' ? (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
                  Pratinjau komponen sampel lokal ({activeProject.type.toUpperCase()}). Bukan runtime Android/APK asli.
                </div>
                <div className="mx-auto max-w-[320px] rounded-[28px] border-4 border-slate-800 dark:border-slate-700 bg-white dark:bg-slate-950 p-5 space-y-4 shadow-lg">
                  <div className="text-xs text-slate-400 font-mono">
                    {activeProject.template}
                  </div>
                  <h3 className="font-display font-bold text-lg">{activeProject.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {activeProject.goal}
                  </p>
                  <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 text-xs font-medium text-blue-700 dark:text-blue-300">
                    Status: {activeProject.status}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label htmlFor="studio-brief-edit" className="text-xs font-semibold block mb-1.5">
                    Brief & Tujuan Project (Bisa diedit)
                  </label>
                  <textarea
                    id="studio-brief-edit"
                    rows={4}
                    value={activeProject.goal}
                    onChange={(e) => updateProjectGoal(activeProject.id, e.target.value)}
                    className="w-full p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Rencana Langkah
                  </h3>
                  {activeProject.planSteps.map((s, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Agent Activity & Simulated Build */}
        <section
          className={`${
            mobilePanel === 'activity' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-4 flex-col min-h-[380px]`}
        >
          <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50">
            <button
              type="button"
              onClick={() => setRightTab('activity')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                rightTab === 'activity'
                  ? 'bg-white dark:bg-slate-800 shadow-sm text-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Agent Activity
            </button>
            <button
              type="button"
              onClick={() => setRightTab('build')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                rightTab === 'build'
                  ? 'bg-white dark:bg-slate-800 shadow-sm text-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Build & Logs
            </button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {rightTab === 'activity' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aktivitas agent pada konteks tugas bersama (Simulasi Phase 1):
                </p>
                {(linkedTask?.agentTimeline ?? []).length > 0 ? (
                  linkedTask!.agentTimeline.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{entry.agent}</span>
                        <span className="text-slate-400 tabular-nums">{entry.timestamp}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{entry.action}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-500">
                    Planner & Studio Engineer siap meninjau perubahan file lokal Anda.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-xs font-medium text-amber-800 dark:text-amber-300">
                  {t.demoBuildBanner} · Simulasi lokal tanpa eksekusi shell atau signing.
                </div>

                <button
                  type="button"
                  onClick={() => runSimulatedBuild(activeProject.id)}
                  disabled={activeProject.buildState === 'building'}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <Hammer className="w-4 h-4" />
                  {activeProject.buildState === 'building'
                    ? 'Memverifikasi struktur...'
                    : 'Jalankan Simulasi Build'}
                </button>

                <div className="rounded-xl bg-slate-950 text-slate-200 p-3.5 font-mono text-xs space-y-1.5 max-h-60 overflow-y-auto">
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
      {newFileModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-5 space-y-4">
            <h3 className="font-display font-bold text-base">Tambah File Demo</h3>
            <input
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="Contoh: src/Notes.kt"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-mono focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewFileModal(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium"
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
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-medium"
              >
                Simpan File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
