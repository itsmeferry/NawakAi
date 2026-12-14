import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Columns2,
  Download,
  Eye,
  FileCode2,
  FolderOpen,
  FolderSearch,
  Gamepad2,
  Globe,
  Hammer,
  Home,
  Image as ImageIcon,
  Layers,
  Menu,
  MoreHorizontal,
  Paperclip,
  Plus,
  Redo2,
  Share2,
  Smartphone,
  Sparkles,
  Terminal,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SAMPLE_ATTACHMENTS } from '../data/demoData';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { DynamicSuggestionPills } from './DynamicSuggestionPills';
import { useApp } from '../state/AppContext';
import { StudioRemoteBuildPanel } from './StudioRemoteBuildPanel';
import type { AttachmentItem, StudioProjectStatus, StudioProjectType } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import {
  ensureCameraPermission,
  handoffSessionToDevice,
  isNativeApp,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { AttachmentPill } from './AttachmentPill';
import { CameraCaptureModal } from './CameraCaptureModal';
import { DictationWaveformBar } from './DictationWaveformBar';

export const StudioView: React.FC = () => {
  const {
    activeLanguage,
    reducedMotion,
    setDrawerOpen,
    projects,
    activeProjectId,
    setActiveProjectId,
    createStudioProject,
    updateProjectFile,
    addProjectFile,
    updateProjectGoal,
    runSimulatedBuild,
    tasks,
    library,
    settings,
    updateSettings,
    draftComposerText,
    setDraftComposerText,
    studioViewMode: viewMode,
    setStudioViewMode: setViewMode,
    route,
    navigate,
    showToast,
  } = useApp();

  const t = COPY[activeLanguage];
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [openStudioMenu, setOpenStudioMenu] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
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
  const [studioPrompt, setStudioPrompt] = useState('');
  const [activeStudioSuggestionId, setActiveStudioSuggestionId] = useState<string | null>(null);
  const [isStudioFocused, setIsStudioFocused] = useState(false);
  const [studioMultiline, setStudioMultiline] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [studioSheetOpen, setStudioSheetOpen] = useState(false);
  const [studioSheetSubPanel, setStudioSheetSubPanel] = useState<'none' | 'library'>('none');
  const [studioAttachments, setStudioAttachments] = useState<AttachmentItem[]>([]);
  const [pendingMode, setPendingMode] = useState<'ngobrol' | 'studio' | null>(null);
  const pillMode: 'ngobrol' | 'studio' = pendingMode ?? (route === 'studio' ? 'studio' : 'ngobrol');
  const [selectedCapabilityId, setSelectedCapabilityId] = useState<StudioProjectType | null>(null);
  const studioTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const studioLastFocusAtRef = useRef<number>(0);
  const studioMirrorRef = useRef<HTMLSpanElement | null>(null);
  const studioBoxRef = useRef<HTMLDivElement | null>(null);
  const capabilityScrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const ngobrolNavTimerRef = useRef<number | null>(null);
  const isStudioDocked = isStudioFocused || keyboardInset > 0;
  const showStudioModePill =
    !isStudioDocked && studioPrompt.length === 0 && selectedCapabilityId === null && studioAttachments.length === 0;
  const isStudioExpanded =
    studioMultiline || selectedCapabilityId !== null || studioAttachments.length > 0;
  const showStudioCapabilityBar =
    isStudioDocked || studioPrompt.length > 0 || selectedCapabilityId !== null || studioAttachments.length > 0;

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const fileVirtualizer = useVirtualizer({
    count: activeProject?.files.length ?? 0,
    getScrollElement: () => fileExplorerScrollRef.current,
    estimateSize: () => 38,
    overscan: 8,
  });

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const updateInset = () => {
      const diff = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardInset(diff > 40 ? diff : 0);
    };
    vv.addEventListener('resize', updateInset);
    vv.addEventListener('scroll', updateInset);
    return () => {
      vv.removeEventListener('resize', updateInset);
      vv.removeEventListener('scroll', updateInset);
    };
  }, []);

  useEffect(() => {
    if (!wizardOpen && !newFileModal && !studioSheetOpen && !openStudioMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openStudioMenu) setOpenStudioMenu(false);
        else if (newFileModal) setNewFileModal(false);
        else if (studioSheetOpen) {
          setStudioSheetOpen(false);
          setStudioSheetSubPanel('none');
        } else if (wizardOpen) setWizardOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wizardOpen, newFileModal, studioSheetOpen, openStudioMenu]);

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

  useEffect(() => {
    setPendingMode(null);
  }, [route]);

  useEffect(() => {
    return () => {
      if (ngobrolNavTimerRef.current !== null) {
        window.clearTimeout(ngobrolNavTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const el = studioTextareaRef.current;
    const box = studioBoxRef.current;
    const mirror = studioMirrorRef.current;
    if (!el) return;

    el.style.height = '0px';
    const measuredScroll = el.scrollHeight;
    const nextHeight = Math.min(Math.max(measuredScroll, 26), 148);
    el.style.height = `${nextHeight}px`;

    if (studioPrompt.length === 0) {
      if (studioMultiline) setStudioMultiline(false);
      return;
    }

    const hasNewline = studioPrompt.includes('\n');
    const boxWidth = box?.clientWidth ?? el.clientWidth;
    const compactAvailableWidth = Math.max(110, boxWidth - 134);
    const mirrorWidth = mirror?.offsetWidth ?? 0;

    if (!studioMultiline) {
      if (hasNewline || measuredScroll > 36 || (mirrorWidth > 0 && mirrorWidth > compactAvailableWidth - 8)) {
        setStudioMultiline(true);
      }
    } else if (!hasNewline && mirrorWidth > 0 && mirrorWidth < compactAvailableWidth - 28) {
      setStudioMultiline(false);
    }
  }, [studioPrompt, studioMultiline]);

  const handleSelectStudioPillMode = (mode: 'ngobrol' | 'studio') => {
    if (mode === 'studio') {
      setPendingMode(null);
      return;
    }
    if (route === 'ngobrol' || pendingMode === 'ngobrol') return;
    void triggerHapticLight(reducedMotion);
    setPendingMode('ngobrol');
    if (ngobrolNavTimerRef.current !== null) {
      window.clearTimeout(ngobrolNavTimerRef.current);
      ngobrolNavTimerRef.current = null;
    }
    navigate('ngobrol');
  };

  const handleStudioPillPanEnd = (_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const absX = Math.abs(info.offset.x);
    const absY = Math.abs(info.offset.y);
    if (absX < 28 || absX < absY) return;
    if (info.offset.x < -28) {
      handleSelectStudioPillMode('ngobrol');
    } else if (info.offset.x > 28) {
      handleSelectStudioPillMode('studio');
    }
  };

  const handleStudioComposerSend = (overrideText?: string) => {
    const rawText = (overrideText ?? studioPrompt).trim();
    const attachmentSummary =
      studioAttachments.length > 0
        ? ` [Lampiran: ${studioAttachments.map((a) => a.name).join(', ')}]`
        : '';
    const trimmed = rawText || (studioAttachments.length > 0 ? `Buat project dari ${studioAttachments.map((a) => a.name).join(', ')}` : '');
    if (!trimmed) return;
    void triggerHapticLight(reducedMotion);
    const lower = lowerText(trimmed);
    const detectedType: StudioProjectType =
      selectedCapabilityId ??
      (lower.includes('android') || lower.includes('kotlin') || lower.includes('compose')
        ? 'android'
        : lower.includes('game') || lower.includes('2d')
          ? 'game'
          : lower.includes('code') || lower.includes('api') || lower.includes('script')
            ? 'code'
            : lower.includes('import') || lower.includes('repo') || lower.includes('github')
              ? 'import'
              : 'web');
    const matchedType = projectTypes.find((pt) => pt.id === detectedType) ?? projectTypes[0];
    setNewType(matchedType.id);
    setNewTemplate(matchedType.templates[0]);
    setNewName(trimmed.slice(0, 32));
    setNewGoal(`${trimmed}${attachmentSummary}`);
    setStudioPrompt('');
    setSelectedCapabilityId(null);
    setStudioAttachments([]);
    setStudioSheetOpen(false);
    setStudioSheetSubPanel('none');
    setWizardStep(1);
    setWizardOpen(true);
  };

  const {
    isDictating: isStudioDictating,
    liveTranscript: studioLiveTranscript,
    statusHint: studioDictationHint,
    barLevels: studioDictationBars,
    startDictation: startStudioDictation,
    stopToEdit: stopStudioDictationToEdit,
    stopAndSend: stopStudioDictationAndSend,
    cancelDictation: cancelStudioDictation,
  } = useSpeechDictation({
    language: activeLanguage,
    reducedMotion,
    onStopCommit: (spoken) => {
      setStudioPrompt((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
      window.setTimeout(() => {
        studioLastFocusAtRef.current = Date.now();
        studioTextareaRef.current?.focus({ preventScroll: true });
      }, 40);
    },
    onSendCommit: (spoken) => {
      const combined = studioPrompt.trim() ? `${studioPrompt.trim()} ${spoken}` : spoken;
      handleStudioComposerSend(combined);
    },
    onInfoToast: showToast,
  });

  const isStudioPackageActive =
    isStudioFocused ||
    studioPrompt.length > 0 ||
    studioAttachments.length > 0 ||
    selectedCapabilityId !== null ||
    studioSheetOpen ||
    isStudioDictating;

  const processStudioFiles = (files: File[], forcedType?: AttachmentItem['type']) => {
    if (files.length === 0) return;

    files.forEach((file, idx) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const isImage =
        forcedType === 'image' ||
        file.type.startsWith('image/') ||
        ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic'].includes(ext);
      const type: AttachmentItem['type'] =
        forcedType ??
        (isImage
          ? 'image'
          : ext === 'pdf'
            ? 'pdf'
            : ['kt', 'ts', 'tsx', 'js', 'jsx', 'json', 'py', 'html', 'css'].includes(ext)
              ? 'code'
              : 'doc');

      const baseItem: AttachmentItem = {
        id: `studio-att-${Date.now()}-${idx}`,
        name: file.name || `Lampiran-${idx + 1}`,
        type,
        mimeType: file.type || undefined,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        previewSummary: `${file.type || ext || 'dokumen'}`,
      };

      if (isImage) {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          setStudioAttachments((prev) => [...prev, { ...baseItem, previewDataUrl: dataUrl }]);
        };
        reader.readAsDataURL(file);
      } else {
        setStudioAttachments((prev) => [...prev, baseItem]);
      }
    });

    setStudioSheetOpen(false);
    setStudioSheetSubPanel('none');
    window.setTimeout(() => {
      studioLastFocusAtRef.current = Date.now();
      studioTextareaRef.current?.focus({ preventScroll: true });
    }, 80);
  };

  const handleStudioFilePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    forcedType?: AttachmentItem['type']
  ) => {
    const files = Array.from(e.target.files ?? []);
    processStudioFiles(files, forcedType);
    e.target.value = '';
  };

  const handleOpenStudioCamera = async () => {
    setStudioSheetOpen(false);
    setStudioSheetSubPanel('none');
    if (isNativeApp()) {
      const granted = await ensureCameraPermission();
      if (!granted) {
        showToast(t.cameraPermissionDenied);
        return;
      }
    }
    setCameraModalOpen(true);
  };

  const handleStudioSheetDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 80 || info.velocity.y > 420) {
      setStudioSheetOpen(false);
      setStudioSheetSubPanel('none');
    }
  };

  const lowerText = (val: string) => val.toLowerCase();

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

  const localizeStatusLabel = (status: StudioProjectStatus) => {
    switch (status) {
      case 'Draft':
        return t.studioStatusDraft;
      case 'In progress':
        return t.studioStatusInProgress;
      case 'Needs review':
        return t.studioStatusNeedsReview;
      case 'Build ready':
        return t.studioStatusBuildReady;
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
      label: t.studioTypeAndroid,
      desc: 'Kotlin + Jetpack Compose Material 3 Expressive',
      icon: <Smartphone style={{ color: 'var(--md-success)' }} className="w-5 h-5" />,
      templates: ['Material 3 Expressive Starter', 'Auth + Dashboard Compose', 'Blank Compose App'],
    },
    {
      id: 'web',
      label: t.studioTypeWeb,
      desc: 'Responsive React + Tailwind interface',
      icon: <Globe style={{ color: 'var(--md-primary)' }} className="w-5 h-5" />,
      templates: ['Modern Storefront Web', 'Portfolio Editorial', 'SaaS Dashboard Starter'],
    },
    {
      id: 'game',
      label: t.studioTypeGame,
      desc: '2D interactive loop & scene structure',
      icon: <Gamepad2 style={{ color: 'var(--md-tertiary)' }} className="w-5 h-5" />,
      templates: ['2D Platformer Starter', 'Turn-Based Card Prototype'],
    },
    {
      id: 'code',
      label: t.studioTypeCode,
      desc: 'Multi-file utility, API mock, or script sandbox',
      icon: <Code2 style={{ color: 'var(--md-warning)' }} className="w-5 h-5" />,
      templates: ['TypeScript Module Kit', 'Algorithm & Router Sandbox'],
    },
    {
      id: 'import',
      label: t.studioTypeImport,
      desc: t.studioFullWizardSub,
      icon: <Upload style={{ color: 'var(--md-secondary)' }} className="w-5 h-5" />,
      templates: ['GitHub Snapshot', 'Local Folder Manifest'],
    },
  ];

  const proposedPlan = [
    `Siapkan struktur folder untuk ${newType.toUpperCase()} (${newTemplate})`,
    `Terjemahkan tujuan: "${newGoal || 'Project NawakStudio'}" menjadi layar & file awal`,
    'Buka editor file terintegrasi & pratinjau komponen',
    'Jalankan verifikasi build & pengecekan integritas struktur project',
  ];

  const handleCreateProject = () => {
    createStudioProject({
      name: newName || 'Project NawakStudio',
      type: newType,
      goal: newGoal || 'Workspace terstruktur untuk perancangan & pembangunan produk.',
      template: newTemplate,
      planSteps: proposedPlan,
    });
    setWizardOpen(false);
    setWizardStep(0);
    setNewName('');
    setNewGoal('');
    setViewMode('workspace');
    showToast('Project dibuat di NawakStudio.');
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
    a.download = `${activeProject.name.toLowerCase().replace(/\s+/g, '-')}-project.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Ekspor metadata project selesai.');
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

  const openBlankStudioWizard = () => {
    setNewType('android');
    setNewTemplate(projectTypes[0].templates[0]);
    setNewName('');
    setNewGoal('');
    setStudioPrompt('');
    setSelectedCapabilityId(null);
    setStudioAttachments([]);
    setStudioSheetOpen(false);
    setStudioSheetSubPanel('none');
    setViewMode('list');
    setWizardStep(0);
    setWizardOpen(true);
  };

  const renderStudioHeader = () => (
    <header className="relative z-40 shrink-0 px-3 sm:px-5 pt-safe pt-2.5 pb-1.5 grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
      <div className="flex items-center justify-start">
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            setDrawerOpen(true);
          }}
          aria-label={t.openNavMenu}
          style={{ color: 'var(--md-on-surface)' }}
          className="lg:hidden w-11 h-11 rounded-full inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive touch-manipulation"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => setOpenStudioMenu((o) => !o)}
        style={{ color: 'var(--md-on-surface)' }}
        className="justify-self-center min-h-[38px] max-w-full px-3.5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 truncate nawak-row-interactive m3-transition"
      >
        <span className="truncate">{t.navStudio}</span>
      </button>

      <div className="relative justify-self-end flex items-center">
        <button
          type="button"
          onClick={() => setOpenStudioMenu((o) => !o)}
          aria-label={t.moreOptions}
          style={{ color: 'var(--md-on-surface)' }}
          className="w-11 h-11 rounded-full inline-flex items-center justify-center m3-transition m3-pressable nawak-row-interactive touch-manipulation"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>

        <AnimatePresence>
          {openStudioMenu && (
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
              className="absolute right-0 top-12 w-64 rounded-2xl border shadow-xl p-2 space-y-1 z-40 origin-top-right nawak-card-surface"
            >
              <button
                type="button"
                onClick={() => {
                  setOpenStudioMenu(false);
                  navigate('home');
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
              >
                <Home style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.backToHome}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenStudioMenu(false);
                  openBlankStudioWizard();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
              >
                <Plus style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.newWorkspace}</span>
              </button>
              {viewMode === 'workspace' && (
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('list');
                    setOpenStudioMenu(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                >
                  <FolderOpen style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.studioAllProjects}</span>
                </button>
              )}
              {activeProject && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await handoffSessionToDevice({
                      surface: 'studio',
                      title: activeProject.name,
                      data: {
                        projectId: activeProject.id,
                        filesCount: activeProject.files.length,
                      },
                    });
                    setOpenStudioMenu(false);
                    showToast(
                      res.ok
                        ? 'Sesi Studio siap dilanjutkan di perangkat lain (Handoff).'
                        : 'Tautan sesi disalin untuk dilanjutkan.'
                    );
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive flex items-center gap-2 m3-transition"
                >
                  <Share2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.handoffDevice}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const next = !settings.companionSplitEnabled;
                  updateSettings({ companionSplitEnabled: next });
                  setOpenStudioMenu(false);
                  showToast(
                    next
                      ? 'Mode Companion Split diaktifkan (layar lebar).'
                      : 'Mode Companion Split dimatikan.'
                  );
                }}
                className="hidden lg:flex w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium nawak-row-interactive items-center justify-between m3-transition"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Columns2 style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.companionSplit}</span>
                </span>
                <span
                  style={{ color: 'var(--md-primary)' }}
                  className="text-[11px] font-mono font-semibold shrink-0"
                >
                  {settings.companionSplitEnabled ? 'ON' : 'OFF'}
                </span>
              </button>
              <div style={{ borderColor: 'var(--md-outline-variant)' }} className="pt-1 border-t">
                <div
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="px-3 py-1 text-[11px]"
                >
                  {t.switchProject}
                </div>
                <div className="max-h-40 overflow-y-auto space-y-0.5">
                  {projects.map((p) => {
                    const isActive = activeProject?.id === p.id && viewMode === 'workspace';
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          openProjectWorkspace(p.id);
                          setOpenStudioMenu(false);
                        }}
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--md-primary-container)',
                                color: 'var(--md-on-primary-container)',
                              }
                            : undefined
                        }
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs truncate m3-transition ${
                          isActive ? 'font-semibold' : 'nawak-row-interactive'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );

  if (viewMode === 'list' || !activeProject) {
    const studioCapabilities: {
      id: StudioProjectType;
      label: string;
      desc: string;
      prompt: string;
      iconColor: string;
      icon: React.ReactNode;
    }[] = [
      {
        id: 'android',
        label: t.studioCapAndroid,
        desc: 'Kotlin & Jetpack Compose Material 3 Expressive',
        prompt: 'Buatkan aplikasi Android Jetpack Compose Material 3 dengan ',
        iconColor: '#3DDC84',
        icon: <Smartphone className="w-4 h-4" style={{ color: '#3DDC84' }} />,
      },
      {
        id: 'web',
        label: t.studioCapWeb,
        desc: 'React + Tailwind CSS v4',
        prompt: 'Buatkan Web App React + Tailwind responsif untuk ',
        iconColor: '#60A5FA',
        icon: <Globe className="w-4 h-4" style={{ color: '#60A5FA' }} />,
      },
      {
        id: 'game',
        label: t.studioCapGame,
        desc: 'Scene & Interactive Loop 2D',
        prompt: 'Buatkan prototype game 2D interaktif dengan ',
        iconColor: '#C084FC',
        icon: <Gamepad2 className="w-4 h-4" style={{ color: '#C084FC' }} />,
      },
      {
        id: 'code',
        label: t.studioCapCode,
        desc: 'TypeScript, utility & sandbox API',
        prompt: 'Buatkan code workspace TypeScript / API sandbox untuk ',
        iconColor: '#FBBF24',
        icon: <Code2 className="w-4 h-4" style={{ color: '#FBBF24' }} />,
      },
      {
        id: 'import',
        label: t.studioCapImport,
        desc: t.studioFullWizardSub,
        prompt: 'Impor dan analisis struktur repo GitHub untuk ',
        iconColor: '#38BDF8',
        icon: <Upload className="w-4 h-4" style={{ color: '#38BDF8' }} />,
      },
    ];
    const selectedCapability = studioCapabilities.find((c) => c.id === selectedCapabilityId) ?? null;

    const bentoProjectTones = [
      { bg: 'var(--md-bento-voice-bg)', fg: 'var(--md-bento-voice-fg)' },
      { bg: 'var(--md-secondary-container)', fg: 'var(--md-on-secondary-container)' },
      { bg: 'var(--md-tertiary-container)', fg: 'var(--md-on-tertiary-container)' },
    ];

    const typeIcon = (type: StudioProjectType) => {
      switch (type) {
        case 'android':
          return <Smartphone className="w-5 h-5" />;
        case 'web':
          return <Globe className="w-5 h-5" />;
        case 'game':
          return <Gamepad2 className="w-5 h-5" />;
        case 'code':
          return <Code2 className="w-5 h-5" />;
        case 'import':
          return <Upload className="w-5 h-5" />;
      }
    };

    return (
      <div
        style={{
          backgroundColor: 'var(--md-background)',
          color: 'var(--md-on-background)',
        }}
        className="relative flex-1 min-h-0 h-full overflow-hidden flex flex-col"
      >
        {/* Subtle top ambient tint matching NgobrolView */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 80% 45% at 50% 0%, var(--md-primary-container) 0%, transparent 72%)',
          }}
          className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-35"
        />

        {renderStudioHeader()}

        <div
          onClick={() => {
            if (openStudioMenu) setOpenStudioMenu(false);
          }}
          className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz nawak-scroll-region"
        >
          <div className="nawak-chat-column px-4 sm:px-6 pt-4 sm:pt-8 pb-[240px] space-y-6">
            {/* Clean Greeting Subtitle */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="text-center space-y-1.5 px-2 select-none"
            >
              <h1 className="font-display text-[clamp(1.5rem,5.4vw,2rem)] font-bold tracking-tight leading-[1.2]">
                {t.studioPlaceholder}
              </h1>
              <p
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs sm:text-sm nawak-hide-in-pip"
              >
                {t.studioSubtitle}
              </p>
            </motion.div>

            {/* 2x2 Bento Grid: Recent Projects + '+ Project Baru' */}
            <section>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 nawak-bento-grid">
                {projects.slice(0, 3).map((proj, idx) => {
                  const tone = bentoProjectTones[idx % bentoProjectTones.length];
                  return (
                    <motion.button
                      key={proj.id}
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        openProjectWorkspace(proj.id);
                      }}
                      style={{
                        backgroundColor: tone.bg,
                        color: tone.fg,
                      }}
                      className="text-left p-3.5 sm:p-4 rounded-[26px] min-h-[128px] sm:min-h-[138px] flex flex-col justify-between shadow-sm hover:opacity-95 m3-transition touch-manipulation"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          style={{
                            backgroundColor: 'rgba(12, 16, 24, 0.86)',
                            color: '#FFFFFF',
                          }}
                          className="w-10 h-10 rounded-full inline-flex items-center justify-center shadow-xs shrink-0"
                        >
                          {typeIcon(proj.type)}
                        </div>
                        <span
                          style={{
                            backgroundColor: 'rgba(12, 16, 24, 0.12)',
                            color: tone.fg,
                          }}
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold truncate max-w-[92px]"
                        >
                          {localizeStatusLabel(proj.status)}
                        </span>
                      </div>
                      <div className="flex items-end justify-between gap-2 pt-3">
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[clamp(0.95rem,3.6vw,1.0625rem)] leading-tight truncate">
                            {proj.name}
                          </div>
                          <div className="text-[11.5px] opacity-80 mt-0.5 truncate">
                            {proj.type.toUpperCase()} · {proj.files.length} {t.studioFilesCountUnit}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 opacity-70 shrink-0 mb-0.5" />
                      </div>
                    </motion.button>
                  );
                })}

                <motion.button
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    openBlankStudioWizard();
                  }}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="p-4 rounded-[26px] min-h-[128px] sm:min-h-[138px] border flex flex-col items-center justify-center gap-2.5 nawak-card-surface hover:border-[var(--md-primary)] m3-transition touch-manipulation"
                >
                  <span
                    style={{
                      backgroundColor: 'var(--md-surface-container-highest)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="w-11 h-11 rounded-full inline-flex items-center justify-center"
                  >
                    <Plus className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-semibold opacity-85 text-center">
                    {t.newProject}
                  </span>
                </motion.button>
              </div>
            </section>
          </div>
        </div>

        {/* Bottom Floating Gemini-Style Chatbox (Sejajar persis dengan posisi bawah NgobrolView) */}
        <div
          data-docked={isStudioDocked ? 'true' : 'false'}
          className="pointer-events-none absolute inset-x-0 bottom-0 pt-6 nawak-composer-dock nawak-bottom-fade"
        >
          <div className="nawak-chat-column relative pointer-events-auto">
            {/* Hidden Local Pickers for Studio '+' Sheet */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.json,.kt,.ts,.tsx,.js,.jsx,.py,.zip,application/*,text/*"
              multiple
              className="hidden"
              onChange={(e) => handleStudioFilePick(e)}
            />
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleStudioFilePick(e, 'image')}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleStudioFilePick(e, 'image')}
            />

            <CameraCaptureModal
              open={cameraModalOpen}
              reducedMotion={reducedMotion}
              labels={{
                title: t.cameraTitle,
                capture: t.cameraCapture,
                switchCamera: t.cameraSwitch,
                chooseGallery: t.attachPhoto,
                unavailable: t.cameraUnavailable,
                close: t.closeLabel,
              }}
              onClose={() => setCameraModalOpen(false)}
              onCaptureFile={(file) => {
                setCameraModalOpen(false);
                processStudioFiles([file], 'image');
              }}
              onFallbackInput={() => cameraInputRef.current?.click()}
            />

            {/* Off-screen mirror for flicker-free auto-grow */}
            <span
              ref={studioMirrorRef}
              aria-hidden="true"
              className="invisible fixed -z-10 whitespace-pre pointer-events-none text-[15.5px] font-sans"
            >
              {studioPrompt}
            </span>

            {/* Dynamic Idle-vs-Active Package Wrapper (Ngobrol|Studio Pill + '+' + Chatbox + Capability Pills) */}
            <div
              style={{
                transform: reducedMotion
                  ? 'scale(1) translate3d(0,0,0)'
                  : isStudioPackageActive
                    ? 'scale(1) translate3d(0,0,0)'
                    : 'scale(0.93) translate3d(0,0,0)',
                transformOrigin: 'bottom center',
                transition: reducedMotion
                  ? 'none'
                  : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
              }}
              className="nawak-gpu-layer"
            >
            {/* Floating Mode Switcher Pill: Ngobrol | Studio */}
            <AnimatePresence initial={false}>
              {showStudioModePill && (
                <motion.div
                  key="studio-ngobrol-mode-pill"
                  initial={reducedMotion ? false : { opacity: 0, y: 6, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 10 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 6, height: 0, marginBottom: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="flex justify-center overflow-hidden"
                >
                  <motion.div
                    role="tablist"
                    aria-label="Ngobrol / Studio"
                    data-no-drawer-swipe="true"
                    data-hidden={!showStudioModePill ? 'true' : 'false'}
                    onPanEnd={handleStudioPillPanEnd}
                    className="nawak-gemini-pill-track nawak-pill-switcher inline-flex items-center gap-0.5 p-0.5 rounded-full select-none touch-pan-y cursor-grab active:cursor-grabbing"
                  >
                    {(
                      [
                        { id: 'ngobrol', label: t.navNgobrol },
                        { id: 'studio', label: t.navStudio },
                      ] as const
                    ).map((tab) => {
                      const isActive = pillMode === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => handleSelectStudioPillMode(tab.id)}
                          style={{ color: 'var(--md-on-surface)' }}
                          className={`relative px-3.5 py-1 rounded-full text-[12.5px] font-medium tracking-[0.01em] transition-opacity duration-150 touch-manipulation ${
                            isActive ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="studio-view-pill-indicator"
                              transition={
                                reducedMotion
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 560, damping: 36, mass: 0.65 }
                              }
                              className="nawak-gemini-pill-active absolute inset-0 rounded-full border"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Dictation Waveform Composer (Screenshot 6) OR '+' Button + Chatbox + Rounded Capability Capsule */}
            {isStudioDictating ? (
              <DictationWaveformBar
                barLevels={studioDictationBars}
                liveTranscript={studioLiveTranscript}
                statusHint={studioDictationHint}
                reducedMotion={reducedMotion}
                onPlusClick={() => {
                  void triggerHapticLight(reducedMotion);
                  cancelStudioDictation();
                  setStudioSheetOpen(true);
                }}
                onStop={() => {
                  void triggerHapticLight(reducedMotion);
                  stopStudioDictationToEdit();
                }}
                onSend={() => {
                  void triggerHapticLight(reducedMotion);
                  stopStudioDictationAndSend();
                }}
              />
            ) : (
            <>
            {!studioPrompt.trim() && (
              <DynamicSuggestionPills
                surface="STUDIO"
                selectedId={activeStudioSuggestionId}
                className="mb-2 px-0.5"
                onSelect={(pill) => {
                  setActiveStudioSuggestionId(pill.id);
                  setStudioPrompt(pill.starterText);
                  window.setTimeout(() => {
                    studioTextareaRef.current?.focus({ preventScroll: true });
                  }, 0);
                }}
              />
            )}
            <div className="grid grid-cols-[56px_minmax(0,1fr)] gap-x-2.5 items-end">
              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setStudioSheetOpen((prev) => {
                    const next = !prev;
                    if (!next) setStudioSheetSubPanel('none');
                    return next;
                  });
                }}
                aria-label={studioSheetOpen ? 'Tutup menu Studio' : 'Buka menu lampiran & mode Studio'}
                aria-expanded={studioSheetOpen}
                style={
                  studioSheetOpen
                    ? {
                        backgroundColor: 'var(--md-primary-container)',
                        color: 'var(--md-on-primary-container)',
                        borderColor: 'var(--md-primary)',
                      }
                    : { color: 'var(--md-on-surface)' }
                }
                className={`col-start-1 row-start-1 self-end nawak-plus-fab border shadow-[0_4px_20px_-4px_rgba(0,0,0,0.2)] transition-colors duration-150 touch-manipulation ${
                  studioSheetOpen ? '' : 'nawak-gemini-glass'
                }`}
              >
                <motion.span
                  animate={{ rotate: studioSheetOpen ? 45 : 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 540, damping: 28, mass: 0.65 }
                  }
                  className="inline-flex items-center justify-center"
                >
                  <Plus className="w-[22px] h-[22px] stroke-[1.9]" />
                </motion.span>
              </motion.button>

              <div
                ref={studioBoxRef}
                data-no-drawer-swipe="true"
                onClick={(e) => {
                  if (!(e.target instanceof HTMLElement && e.target.closest('button, a, input, textarea'))) {
                    studioLastFocusAtRef.current = Date.now();
                    studioTextareaRef.current?.focus({ preventScroll: true });
                  }
                }}
                onFocus={() => {
                  studioLastFocusAtRef.current = Date.now();
                  setIsStudioFocused(true);
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setIsStudioFocused(false);
                  }
                }}
                style={{
                  color: 'var(--md-on-surface)',
                  boxShadow: isStudioFocused
                    ? '0 8px 28px -6px rgba(0, 0, 0, 0.28)'
                    : '0 4px 20px -4px rgba(0, 0, 0, 0.18)',
                }}
                className={`col-start-2 row-start-1 min-w-0 border transition-colors duration-150 ${
                  isStudioDocked ? 'nawak-composer-active' : 'nawak-gemini-glass'
                } ${
                  isStudioExpanded
                    ? 'rounded-[26px] pt-3 pb-2.5 px-4 flex flex-col gap-2'
                    : 'rounded-[30px] min-h-[56px] pl-5 pr-2 py-1.5 flex flex-col justify-center'
                }`}
              >
                {/* Selected Task Capability & File Attachments Inside Chatbox */}
                <AnimatePresence initial={false}>
                  {(selectedCapability || studioAttachments.length > 0) && (
                    <motion.div
                      key="studio-att-strip"
                      initial={reducedMotion ? false : { opacity: 0, y: 4, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { duration: 0.12, ease: [0.16, 1, 0.3, 1] }
                      }
                      data-no-drawer-swipe="true"
                      className="flex items-center gap-2 overflow-x-auto pt-0.5 pb-1"
                    >
                      {selectedCapability && (
                        <div
                          style={{
                            backgroundColor: 'var(--md-surface-container)',
                            borderColor: 'var(--md-outline-variant)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="relative shrink-0 rounded-full border pl-1.5 pr-1.5 py-1 flex items-center gap-2 max-w-[228px] shadow-xs"
                        >
                          <div
                            style={{ backgroundColor: 'var(--md-primary-container)' }}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0"
                          >
                            {selectedCapability.icon}
                          </div>
                          <span className="text-xs font-medium truncate max-w-[132px]">
                            {selectedCapability.label}
                          </span>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void triggerHapticLight(reducedMotion);
                              setSelectedCapabilityId(null);
                              if (studioPrompt === selectedCapability.prompt) {
                                setStudioPrompt('');
                              }
                            }}
                            aria-label={`${t.removeAttachment} ${selectedCapability.label}`}
                            style={{
                              backgroundColor: 'var(--md-surface-container-highest)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="relative z-20 pointer-events-auto w-7 h-7 min-w-[28px] min-h-[28px] rounded-full inline-flex items-center justify-center shrink-0 hover:opacity-85 active:scale-90 m3-transition touch-manipulation"
                          >
                            <X className="w-3.5 h-3.5 stroke-[2.2]" />
                          </button>
                        </div>
                      )}

                      {studioAttachments.map((att) => (
                        <AttachmentPill
                          key={att.id}
                          attachment={att}
                          removeLabel={`${t.removeAttachment} ${att.name}`}
                          onRemove={() =>
                            setStudioAttachments((prev) => prev.filter((a) => a.id !== att.id))
                          }
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div
                  className={
                    isStudioExpanded
                      ? 'flex flex-col gap-2.5 w-full min-w-0'
                      : 'flex items-center gap-1.5 w-full min-w-0'
                  }
                >
                  <div className={`relative min-w-0 ${isStudioExpanded ? 'w-full flex-none' : 'flex-1'}`}>
                    {studioPrompt.length === 0 && (
                      <span
                        aria-hidden="true"
                        style={{ color: 'var(--md-on-surface)' }}
                        className="pointer-events-none absolute inset-0 flex items-center text-[15.5px] leading-[24px] opacity-60 overflow-hidden"
                      >
                        <span className="block w-full truncate">{t.studioPlaceholder}</span>
                      </span>
                    )}
                    <textarea
                      ref={studioTextareaRef}
                      rows={1}
                      enterKeyHint="send"
                      value={studioPrompt}
                      onChange={(e) => setStudioPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleStudioComposerSend();
                        }
                      }}
                      placeholder=""
                      aria-label={t.studioPlaceholder}
                      style={{ minHeight: '26px' }}
                      className="relative z-10 w-full block bg-transparent text-[15.5px] leading-[24px] resize-none max-h-[148px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none py-0.5"
                    />
                  </div>

                  <div
                    className={`flex items-center gap-1.5 shrink-0 ${
                      isStudioExpanded ? 'w-full justify-end' : ''
                    }`}
                  >
                    <motion.button
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                      onClick={() => {
                        void triggerHapticLight(reducedMotion);
                        void startStudioDictation();
                      }}
                      aria-label={t.navVoice}
                      style={{ color: 'var(--md-on-surface)' }}
                      className="w-10 h-10 rounded-full nawak-row-interactive inline-flex items-center justify-center shrink-0 opacity-85 hover:opacity-100 transition-all touch-manipulation"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-[21px] h-[21px]"
                        aria-hidden="true"
                      >
                        <rect x="9" y="3" width="6" height="10" rx="3" />
                        <path d="M5 10a7 7 0 0 0 14 0" />
                        <line x1="12" y1="17" x2="12" y2="21" />
                      </svg>
                    </motion.button>

                    <AnimatePresence mode="popLayout" initial={false}>
                      {studioPrompt.trim().length > 0 || studioAttachments.length > 0 ? (
                        <motion.button
                          key="studio-send-btn"
                          type="button"
                          initial={reducedMotion ? false : { scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={reducedMotion ? undefined : { scale: 0.8, opacity: 0 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 560, damping: 32 }
                          }
                          onClick={() => handleStudioComposerSend()}
                          aria-label="Buat project dari ide"
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 shadow-sm hover:opacity-95 touch-manipulation"
                        >
                          <ArrowUp className="w-[20px] h-[20px] stroke-[2.4]" />
                        </motion.button>
                      ) : (
                        <motion.button
                          key="studio-voice-btn"
                          type="button"
                          initial={reducedMotion ? false : { scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={reducedMotion ? undefined : { scale: 0.8, opacity: 0 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 560, damping: 32 }
                          }
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            navigate('voice');
                          }}
                          aria-label="Buka NawakVoice"
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 shadow-sm hover:opacity-95 touch-manipulation"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="w-[21px] h-[21px]"
                            aria-hidden="true"
                          >
                            <rect x="4.5" y="9" width="2.2" height="6" rx="1.1" />
                            <rect x="9.1" y="4.5" width="2.2" height="15" rx="1.1" />
                            <rect x="13.7" y="7.5" width="2.2" height="9" rx="1.1" />
                            <rect x="18.3" y="10.5" width="2.2" height="3" rx="1.1" />
                          </svg>
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Capability Pills: Tersembunyi saat idle (sejajar Ngobrol), muncul smooth saat fokus/keyboard/input */}
              <AnimatePresence initial={false}>
              {showStudioCapabilityBar && (
              <motion.div
                key="studio-capability-bar"
                initial={reducedMotion ? false : { opacity: 0, y: 6, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 46 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 4, height: 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
                }
                data-no-drawer-swipe="true"
                className="col-span-2 row-start-2 min-w-0 pt-2 flex items-center justify-center overflow-hidden"
              >
                <div className="w-full min-w-0 px-0.5 flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      capabilityScrollRef.current?.scrollBy({ left: -170, behavior: 'smooth' })
                    }
                    aria-label="Geser kemampuan ke kiri"
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 nawak-row-interactive opacity-75 hover:opacity-100 touch-manipulation"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div
                    ref={capabilityScrollRef}
                    style={{
                      WebkitMaskImage:
                        'linear-gradient(to right, transparent 0%, #000 14px, #000 calc(100% - 14px), transparent 100%)',
                      maskImage:
                        'linear-gradient(to right, transparent 0%, #000 14px, #000 calc(100% - 14px), transparent 100%)',
                    }}
                    className="flex-1 min-w-0 rounded-full flex items-center gap-1.5 overflow-x-auto scroll-smooth px-1"
                  >
                    {studioCapabilities.map((cap) => {
                      const isCapActive = selectedCapabilityId === cap.id;
                      return (
                        <motion.button
                          key={cap.id}
                          type="button"
                          whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            if (isCapActive) {
                              setSelectedCapabilityId(null);
                              if (studioPrompt === cap.prompt) {
                                setStudioPrompt('');
                              }
                              return;
                            }
                            setSelectedCapabilityId(cap.id);
                            setNewType(cap.id);
                            const pt = projectTypes.find((p) => p.id === cap.id);
                            if (pt) setNewTemplate(pt.templates[0]);
                            setStudioPrompt(cap.prompt);
                            window.setTimeout(() => {
                              studioLastFocusAtRef.current = Date.now();
                              studioTextareaRef.current?.focus({ preventScroll: true });
                            }, 30);
                          }}
                          style={{
                            backgroundColor: isCapActive
                              ? 'var(--md-primary-container)'
                              : 'color-mix(in srgb, var(--md-surface-container-high) 72%, transparent)',
                            color: isCapActive
                              ? 'var(--md-on-primary-container)'
                              : 'var(--md-on-surface)',
                            borderColor: isCapActive
                              ? 'var(--md-primary)'
                              : 'color-mix(in srgb, var(--md-on-surface) 10%, transparent)',
                          }}
                          className="border rounded-full px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-95 transition-all touch-manipulation"
                        >
                          {isCapActive ? (
                            <Check style={{ color: 'var(--md-primary)' }} className="w-3.5 h-3.5 stroke-[2.5]" />
                          ) : (
                            cap.icon
                          )}
                          <span>{cap.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      capabilityScrollRef.current?.scrollBy({ left: 170, behavior: 'smooth' })
                    }
                    aria-label="Geser kemampuan ke kanan"
                    style={{ color: 'var(--md-on-surface-variant)' }}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 nawak-row-interactive opacity-75 hover:opacity-100 touch-manipulation"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
              )}
              </AnimatePresence>
            </div>
            </>
            )}
            </div>
          </div>
        </div>

        {/* Draggable Screenshot-4 Style Gemini '+' Bottom Sheet for NawakStudio */}
        <AnimatePresence>
          {studioSheetOpen && (
            <>
              <motion.div
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                onClick={() => {
                  setStudioSheetOpen(false);
                  setStudioSheetSubPanel('none');
                }}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-40 backdrop-blur-[2px]"
              />
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 48, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 48, scale: 0.98 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 }
                }
                drag={reducedMotion ? false : 'y'}
                dragConstraints={{ top: 0 }}
                dragElastic={{ top: 0, bottom: 0.35 }}
                onDragEnd={handleStudioSheetDragEnd}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="fixed inset-x-0 bottom-0 sm:bottom-5 sm:inset-x-4 z-50 w-full sm:max-w-[460px] mx-auto rounded-t-[28px] sm:rounded-[28px] border-t sm:border shadow-2xl px-4 pt-2.5 pb-safe pb-5 overflow-hidden touch-pan-x"
              >
                <div className="flex justify-center pb-3 cursor-grab active:cursor-grabbing">
                  <div
                    style={{ backgroundColor: 'var(--md-outline)' }}
                    className="w-10 h-1 rounded-full opacity-45"
                  />
                </div>

                <AnimatePresence initial={false}>
                  {studioSheetSubPanel === 'library' ? (
                    <motion.div
                      key="studio-sheet-library"
                      initial={reducedMotion ? false : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: reducedMotion ? 0 : 0.12, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-semibold text-sm">
                          {t.chooseFromLibrary}
                        </span>
                        <button
                          type="button"
                          onClick={() => setStudioSheetSubPanel('none')}
                          aria-label={t.closeLabel}
                          className="w-8 h-8 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-pressable"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-1.5">
                        {library.map((lib) => (
                          <button
                            key={lib.id}
                            type="button"
                            onClick={() => {
                              const item: AttachmentItem = {
                                id: `studio-lib-${lib.id}`,
                                name: lib.title,
                                type:
                                  lib.kind === 'image'
                                    ? 'image'
                                    : lib.kind === 'code'
                                      ? 'code'
                                      : 'doc',
                                sizeLabel: lib.sizeLabel,
                                previewSummary: lib.content.slice(0, 80),
                              };
                              if (!studioAttachments.some((a) => a.id === item.id)) {
                                setStudioAttachments((prev) => [...prev, item]);
                              }
                              setStudioSheetOpen(false);
                              setStudioSheetSubPanel('none');
                            }}
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive m3-transition m3-pressable"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{lib.title}</div>
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-[11px] truncate"
                              >
                                {lib.kind} · {lib.sizeLabel}
                              </div>
                            </div>
                            <Plus style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                          </button>
                        ))}
                        {SAMPLE_ATTACHMENTS.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() => {
                              if (!studioAttachments.some((a) => a.id === att.id)) {
                                setStudioAttachments((prev) => [...prev, att]);
                              }
                              setStudioSheetOpen(false);
                              setStudioSheetSubPanel('none');
                            }}
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive m3-transition m3-pressable"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{att.name}</div>
                              <div
                                style={{ color: 'var(--md-on-surface-variant)' }}
                                className="text-[11px] truncate"
                              >
                                {t.sampleLabel} · {att.sizeLabel}
                              </div>
                            </div>
                            <Plus style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="studio-sheet-main"
                      initial={reducedMotion ? false : { opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: reducedMotion ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-4"
                    >
                      {/* Top 4 Quick Media & Input Tiles */}
                      <div className="grid grid-cols-4 gap-2.5">
                        {[
                          {
                            label: t.attachPhoto,
                            icon: <ImageIcon className="w-5 h-5" />,
                            onClick: () => photoInputRef.current?.click(),
                          },
                          {
                            label: t.attachCamera,
                            icon: <Camera className="w-5 h-5" />,
                            onClick: () => {
                              void handleOpenStudioCamera();
                            },
                          },
                          {
                            label: t.attachFile,
                            icon: <Paperclip className="w-5 h-5" />,
                            onClick: () => fileInputRef.current?.click(),
                          },
                          {
                            label: t.attachLibrary,
                            icon: <FolderSearch className="w-5 h-5" />,
                            onClick: () => setStudioSheetSubPanel('library'),
                          },
                        ].map((tile) => (
                          <motion.button
                            key={tile.label}
                            type="button"
                            whileTap={reducedMotion ? undefined : { scale: 0.93 }}
                            onClick={() => {
                              void triggerHapticLight(reducedMotion);
                              tile.onClick();
                            }}
                            style={{
                              backgroundColor: 'var(--md-surface-container)',
                              color: 'var(--md-on-surface)',
                            }}
                            className="rounded-[22px] min-h-[76px] py-3 px-2 flex flex-col items-center justify-center gap-1.5 nawak-row-interactive m3-transition touch-manipulation"
                          >
                            <span style={{ color: 'var(--md-on-surface)' }}>{tile.icon}</span>
                            <span className="text-xs font-medium truncate max-w-full">{tile.label}</span>
                          </motion.button>
                        ))}
                      </div>

                      {/* Studio Action Rows */}
                      <div className="space-y-1">
                        {[
                          {
                            id: 'android' as StudioProjectType,
                            title: t.studioCapAndroid,
                            subtitle: 'Kotlin & Jetpack Compose Material 3',
                            icon: <Smartphone className="w-[18px] h-[18px]" />,
                          },
                          {
                            id: 'web' as StudioProjectType,
                            title: t.studioCapWeb,
                            subtitle: 'React + Tailwind CSS v4',
                            icon: <Globe className="w-[18px] h-[18px]" />,
                          },
                          {
                            id: 'import' as StudioProjectType,
                            title: t.studioCapImport,
                            subtitle: t.studioFullWizardSub,
                            icon: <Upload className="w-[18px] h-[18px]" />,
                          },
                        ].map((item) => {
                          const isSelected = selectedCapabilityId === item.id;
                          return (
                            <motion.button
                              key={item.id}
                              type="button"
                              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                              onClick={() => {
                                void triggerHapticLight(reducedMotion);
                                const cap = studioCapabilities.find((c) => c.id === item.id);
                                setSelectedCapabilityId(isSelected ? null : item.id);
                                if (!isSelected && cap) {
                                  setNewType(cap.id);
                                  const pt = projectTypes.find((p) => p.id === cap.id);
                                  if (pt) setNewTemplate(pt.templates[0]);
                                  if (!studioPrompt.trim()) setStudioPrompt(cap.prompt);
                                }
                                setStudioSheetOpen(false);
                                window.setTimeout(() => {
                                  studioLastFocusAtRef.current = Date.now();
                                  studioTextareaRef.current?.focus({ preventScroll: true });
                                }, 60);
                              }}
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: 'var(--md-primary-container)',
                                      color: 'var(--md-on-primary-container)',
                                    }
                                  : { color: 'var(--md-on-surface)' }
                              }
                              className="w-full px-3 py-2.5 rounded-2xl flex items-center gap-3.5 text-left nawak-row-interactive m3-transition touch-manipulation"
                            >
                              <span
                                style={{
                                  color: isSelected
                                    ? 'var(--md-primary)'
                                    : 'var(--md-on-surface-variant)',
                                }}
                                className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                              >
                                {item.icon}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium leading-tight">{item.title}</div>
                                <div
                                  style={{ color: 'var(--md-on-surface-variant)' }}
                                  className="text-xs truncate mt-0.5"
                                >
                                  {item.subtitle}
                                </div>
                              </div>
                              {isSelected && (
                                <Check style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                              )}
                            </motion.button>
                          );
                        })}

                        <motion.button
                          type="button"
                          whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            openBlankStudioWizard();
                          }}
                          style={{ color: 'var(--md-on-surface)' }}
                          className="w-full px-3 py-2.5 rounded-2xl flex items-center gap-3.5 text-left nawak-row-interactive m3-transition touch-manipulation"
                        >
                          <span
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                          >
                            <Layers className="w-[18px] h-[18px]" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium leading-tight">
                              {t.studioFullWizard}
                            </div>
                            <div
                              style={{ color: 'var(--md-on-surface-variant)' }}
                              className="text-xs truncate mt-0.5"
                            >
                              {t.studioFullWizardSub}
                            </div>
                          </div>
                        </motion.button>

                        {/* Smart Nawak Agent + Labs Switch */}
                        <div
                          style={{ borderColor: 'var(--md-divider)' }}
                          className="pt-2 mt-1 border-t px-3 py-2 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span
                              style={{ color: 'var(--md-primary)' }}
                              className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                            >
                              <Sparkles className="w-[18px] h-[18px]" />
                            </span>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-medium truncate">
                                Smart Nawak Agent
                              </span>
                              <span
                                style={{ color: 'var(--md-primary)' }}
                                className="text-[11px] font-semibold shrink-0"
                              >
                                · Labs
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={settings.personalIntelligence}
                            onClick={() =>
                              updateSettings({
                                personalIntelligence: !settings.personalIntelligence,
                              })
                            }
                            style={{
                              backgroundColor: settings.personalIntelligence
                                ? 'var(--md-primary)'
                                : 'var(--md-surface-container-highest)',
                            }}
                            className="w-11 h-6 rounded-full p-0.5 m3-transition shrink-0 touch-manipulation"
                          >
                            <div
                              style={{
                                backgroundColor: settings.personalIntelligence
                                  ? 'var(--md-on-primary)'
                                  : 'var(--md-on-surface-variant)',
                              }}
                              className={`w-5 h-5 rounded-full m3-transition ${
                                settings.personalIntelligence ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </>
          )}
        </AnimatePresence>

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
                  <h2 className="font-display font-bold text-lg">{t.studioCreateTitle}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setWizardOpen(false)}
                  aria-label={t.closeLabel}
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center nawak-row-interactive m3-transition"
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
                      Ringkasan Rencana Project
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
                  className="min-h-[44px] px-4 rounded-xl border text-sm font-medium m3-transition m3-pressable nawak-row-interactive"
                >
                  {wizardStep > 0 ? t.studioBack : t.cancel}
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
                    {t.studioNext}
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
                    {t.studioEnterWorkspace}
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
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="flex-1 flex flex-col min-h-0 h-full overflow-hidden"
    >
      {renderStudioHeader()}

      {/* Studio Workspace Sub-Bar */}
      <div
        onClick={() => {
          if (openStudioMenu) setOpenStudioMenu(false);
        }}
        style={{
          backgroundColor: 'var(--md-surface)',
          borderColor: 'var(--md-outline-variant)',
          color: 'var(--md-on-surface)',
        }}
        className="px-4 sm:px-6 py-2.5 border-y flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label={t.studioAllProjects}
            style={{
              backgroundColor: 'var(--md-surface-container-high)',
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[36px] px-3 rounded-full border inline-flex items-center gap-1.5 text-xs font-medium shrink-0 m3-transition m3-pressable nawak-row-interactive"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{t.studioAllProjects}</span>
          </button>
          <div className="min-w-0">
            <div className="font-display font-semibold text-sm truncate">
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
                {localizeStatusLabel(activeProject.status)}
              </span>
              <span>
                · {activeProject.type.toUpperCase()} · {activeProject.files.length}{' '}
                {t.studioFilesCountUnit}
              </span>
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
                ? 'nawak-row-interactive m3-pressable'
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
                ? 'nawak-row-interactive m3-pressable'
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
            className="min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition m3-pressable"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t.studioPreview}</span>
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
            aria-label={t.handoffDevice}
            style={{
              borderColor: 'var(--md-outline-variant)',
              color: 'var(--md-on-surface)',
            }}
            className="min-h-[38px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 nawak-row-interactive m3-transition m3-pressable"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.studioHandoff}</span>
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
            <span className="hidden sm:inline">{t.studioExportJson}</span>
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
            { id: 'files', label: t.studioFilesTab },
            { id: 'editor', label: t.studioCodeTab },
            { id: 'preview', label: t.studioPreview },
            { id: 'brief', label: t.studioBriefTab },
            { id: 'activity', label: t.studioAgentsBuildTab },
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
          } lg:block lg:col-span-3 border-r p-3 space-y-3 min-h-0 overflow-y-auto nawak-scroll-160hz`}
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
              aria-label="Tambah file project"
              style={{ color: 'var(--md-primary)' }}
              className="min-h-[32px] px-2 rounded-lg text-xs font-medium nawak-row-interactive inline-flex items-center gap-1 m3-transition"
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
                      selected ? 'font-semibold' : 'nawak-row-interactive'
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
                      selected ? 'font-semibold' : 'nawak-row-interactive'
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
                    active ? 'shadow-sm' : 'nawak-row-interactive'
                  }`}
                >
                  {tb.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-0 p-4 overflow-y-auto nawak-scroll-160hz">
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
                    aria-label="Editor file project"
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
                rightTab === 'activity' ? 'shadow-sm' : 'nawak-row-interactive'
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
                rightTab === 'build' ? 'shadow-sm' : 'nawak-row-interactive'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              {t.studioBuildLogsTab}
            </button>
          </div>

          <div className="flex-1 min-h-0 p-4 overflow-y-auto nawak-scroll-160hz space-y-4">
            {rightTab === 'activity' ? (
              <div className="space-y-3">
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs">
                  Aktivitas agent pada konteks tugas bersama NawakStudio:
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
                    Planner &amp; Studio Engineer siap meninjau perubahan file project Anda.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    borderColor: 'var(--md-outline-variant)',
                    color: 'var(--md-on-surface-variant)',
                  }}
                  className="p-3.5 rounded-xl border text-xs font-medium"
                >
                  Pipeline Verifikasi Struktur &amp; Build Studio · Memeriksa file &amp; dependensi project.
                </div>

                <StudioRemoteBuildPanel
                  project={activeProject}
                  onRestoreFiles={(restoredFiles) => {
                    restoredFiles.forEach((rf) => {
                      updateProjectFile(activeProject.id, rf.path, rf.content);
                    });
                  }}
                />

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
                    : 'Jalankan Verifikasi Build'}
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
              <h3 className="font-display font-bold text-base">Tambah File Baru</h3>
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
                  className="min-h-[40px] px-4 rounded-xl border text-xs font-medium nawak-row-interactive"
                >
                  {t.cancel}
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
                      `// File baru: ${clean}\n`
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
