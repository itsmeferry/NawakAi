import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SMART_AGENT_SUBTEXT } from '../services/smartAgent';
import {
  Archive,
  ArrowUp,
  AudioLines,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  FolderSearch,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Layers,
  Menu,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Plus,
  Share2,
  Smartphone,
  Sparkles,
  SquarePen,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SAMPLE_ATTACHMENTS } from '../data/appData';
import {
  buildAttachmentPromptContext,
  capExtractedText,
  extractAttachmentContent,
  MAX_ATTACHMENT_BYTES,
} from '../services/attachmentText';
import { useKeyboardOpen } from '../hooks/useAndroid17System';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { DynamicSuggestionPills } from './DynamicSuggestionPills';
import { deriveSmartTitle, useApp } from '../state/AppContext';
import { StudioRemoteBuildPanel } from './StudioRemoteBuildPanel';
import { StudioWorkspaceView, type StudioWorkspaceActions } from './StudioWorkspaceView';
import { isClientSensitiveFilePath, ShareLinkSheet } from './ShareLinkSheet';
import type { AttachmentItem, StudioProjectStatus, StudioProjectType } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import {
  ensureCameraPermission,
  isNativeApp,
  triggerHapticLight,
} from '../utils/nativeBridge';
import { AttachmentPill } from './AttachmentPill';
import { CameraCaptureModal } from './CameraCaptureModal';
import { DictationWaveformBar } from './DictationWaveformBar';
import { autoResizeComposerTextarea, handleComposerTextareaKeyDown } from '../utils/composerKeyHandler';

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
    renameStudioProject,
    deleteStudioProject,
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
    registerBackInterceptor,
  } = useApp();
  const [inlineStatus, setInlineStatus] = useState<string | null>(null);
  const inlineStatusTimerRef = useRef<number | null>(null);
  const flashInlineStatus = useCallback((msg: string) => {
    setInlineStatus(msg);
    if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    inlineStatusTimerRef.current = window.setTimeout(() => setInlineStatus(null), 2600);
  }, []);
  useEffect(() => {
    return () => {
      if (inlineStatusTimerRef.current) window.clearTimeout(inlineStatusTimerRef.current);
    };
  }, []);

  const t = COPY[activeLanguage];
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [openStudioMenu, setOpenStudioMenu] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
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
  const [isStudioMultiline, setIsStudioMultiline] = useState(false);
  const [studioSheetOpen, setStudioSheetOpen] = useState(false);
  const [studioSheetSubPanel, setStudioSheetSubPanel] = useState<'none' | 'library'>('none');
  const [studioAttachments, setStudioAttachments] = useState<AttachmentItem[]>([]);
  const [pendingMode, setPendingMode] = useState<'ngobrol' | 'studio' | null>(null);
  const pillMode: 'ngobrol' | 'studio' = pendingMode ?? (route === 'studio' ? 'studio' : 'ngobrol');
  const [selectedCapabilityId, setSelectedCapabilityId] = useState<StudioProjectType | null>(null);
  const studioTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const studioPillsContainerRef = useRef<HTMLDivElement | null>(null);
  const studioLastFocusAtRef = useRef<number>(0);
  const studioManualKeyboardDismissedRef = useRef<boolean>(false);
  const isKeyboardOpen = useKeyboardOpen();
  const studioBoxRef = useRef<HTMLDivElement | null>(null);
  const capabilityScrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const ngobrolNavTimerRef = useRef<number | null>(null);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const fileVirtualizer = useVirtualizer({
    count: activeProject?.files.length ?? 0,
    getScrollElement: () => fileExplorerScrollRef.current,
    estimateSize: () => 38,
    overscan: 8,
  });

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
    if (
      !openStudioMenu &&
      !newFileModal &&
      !studioSheetOpen &&
      !wizardOpen &&
      !archiveModalOpen &&
      !cameraModalOpen
    ) {
      return;
    }
    return registerBackInterceptor(() => {
      if (cameraModalOpen) {
        setCameraModalOpen(false);
        return true;
      }
      if (archiveModalOpen) {
        setArchiveModalOpen(false);
        return true;
      }
      if (openStudioMenu) {
        setOpenStudioMenu(false);
        return true;
      }
      if (newFileModal) {
        setNewFileModal(false);
        return true;
      }
      if (studioSheetOpen) {
        setStudioSheetOpen(false);
        setStudioSheetSubPanel('none');
        return true;
      }
      if (wizardOpen) {
        setWizardOpen(false);
        return true;
      }
      return false;
    });
  }, [
    openStudioMenu,
    newFileModal,
    studioSheetOpen,
    wizardOpen,
    archiveModalOpen,
    cameraModalOpen,
    registerBackInterceptor,
  ]);

  useEffect(() => {
    if (draftComposerText) {
      setStudioPrompt(draftComposerText);
      setDraftComposerText('');
      window.setTimeout(() => {
        studioTextareaRef.current?.focus({ preventScroll: true });
      }, 40);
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

  useEffect(() => {
    const vv = window.visualViewport;
    let maxSeenHeight = vv?.height ?? window.innerHeight;
    let hadShrunkWhileFocused = false;
    const onViewportResize = () => {
      const nextHeight = vv?.height ?? window.innerHeight;
      if (nextHeight > maxSeenHeight) maxSeenHeight = nextHeight;
      const focusedTextarea = document.activeElement === studioTextareaRef.current;
      if (focusedTextarea && nextHeight <= maxSeenHeight - 100) {
        hadShrunkWhileFocused = true;
      } else if (!focusedTextarea) {
        hadShrunkWhileFocused = false;
      }
      if (hadShrunkWhileFocused && nextHeight >= maxSeenHeight - 40 && focusedTextarea) {
        hadShrunkWhileFocused = false;
        studioManualKeyboardDismissedRef.current = true;
        studioTextareaRef.current?.blur();
      }
    };
    vv?.addEventListener('resize', onViewportResize);
    window.addEventListener('resize', onViewportResize);
    return () => {
      vv?.removeEventListener('resize', onViewportResize);
      window.removeEventListener('resize', onViewportResize);
    };
  }, []);

  const isStudioExpanded =
    isStudioMultiline ||
    studioAttachments.length > 0 ||
    selectedCapabilityId !== null;

  useLayoutEffect(() => {
    const el = studioTextareaRef.current;
    if (!el) return;
    const scrollH = autoResizeComposerTextarea(el);
    const nextMultiline = studioPrompt.includes('\n') || scrollH > 48;
    setIsStudioMultiline((prev) => (prev === nextMultiline ? prev : nextMultiline));
  }, [studioPrompt, selectedCapabilityId, studioAttachments.length]);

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
    const attachmentSummary = buildAttachmentPromptContext(studioAttachments);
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
    const cleanTitle = deriveSmartTitle(trimmed, 'Workspace Studio', 36);
    const createdId = createStudioProject({
      name: cleanTitle,
      type: matchedType.id,
      goal: `${trimmed}${attachmentSummary}`,
      template: matchedType.templates[0],
      planSteps: [
        'Menyiapkan konsep & struktur',
        'Merakit tampilan interaktif',
        'Memeriksa kerapian & responsivitas',
      ],
      originSurface: 'Studio',
    });
    setActiveProjectId(createdId);
    setViewMode('workspace');
    setStudioPrompt('');
    setActiveStudioSuggestionId(null);
    setSelectedCapabilityId(null);
    setStudioAttachments([]);
    setStudioSheetOpen(false);
    setStudioSheetSubPanel('none');
    setWizardOpen(false);
    flashInlineStatus(
      activeLanguage === 'en'
        ? `Project "${cleanTitle}" ready.`
        : `Proyek "${cleanTitle}" siap dikerjakan.`
    );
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
    onInfoToast: flashInlineStatus,
  });

  // Auto-expanded state uses isStudioFocused directly

  const processStudioFiles = (files: File[], forcedType?: AttachmentItem['type']) => {
    if (files.length === 0) return;

    files.forEach((file, idx) => {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        flashInlineStatus(`${file.name} melebihi batas 10 MB dan tidak dilampirkan.`);
        return;
      }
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
          setStudioAttachments((prev) => [
            ...prev,
            { ...baseItem, previewDataUrl: dataUrl, extractionStatus: 'not_applicable' as const },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        const pending: AttachmentItem = { ...baseItem, extractionStatus: 'pending' };
        setStudioAttachments((prev) => [...prev, pending]);
        void extractAttachmentContent(file).then((result) => {
          setStudioAttachments((prev) =>
            prev.map((a) => (a.id === pending.id ? { ...a, ...result } : a))
          );
          if (result.extractionStatus === 'unavailable') {
            flashInlineStatus(`Isi ${file.name} tidak terbaca; Nawak akan menyampaikannya dengan jujur.`);
          }
        });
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
        flashInlineStatus(t.cameraPermissionDenied);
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
    flashInlineStatus('Project dibuat di NawakStudio.');
  };

  const openProjectWorkspace = (projId: string) => {
    setActiveProjectId(projId);
    setViewMode('workspace');
  };

  const buildProjectZipBlob = (entries: Array<{ path: string; content: string }>): Blob => {
    const encoder = new TextEncoder();
    const crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let k = 0; k < 8; k += 1) {
        c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      crcTable[i] = c >>> 0;
    }
    const crc32 = (bytes: Uint8Array) => {
      let crc = 0xffffffff;
      for (let i = 0; i < bytes.length; i += 1) {
        crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
      }
      return (crc ^ 0xffffffff) >>> 0;
    };

    const localChunks: Uint8Array[] = [];
    const centralChunks: Uint8Array[] = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.path.replace(/^\/+/, ''));
      const dataBytes = encoder.encode(entry.content);
      const crc = crc32(dataBytes);

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const ldv = new DataView(localHeader.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint16(6, 0x0800, true);
      ldv.setUint16(8, 0, true);
      ldv.setUint16(10, 0, true);
      ldv.setUint16(12, 0, true);
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, dataBytes.length, true);
      ldv.setUint32(22, dataBytes.length, true);
      ldv.setUint16(26, nameBytes.length, true);
      ldv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localChunks.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cdv = new DataView(centralHeader.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, 0, true);
      cdv.setUint16(12, 0, true);
      cdv.setUint16(14, 0, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, dataBytes.length, true);
      cdv.setUint32(24, dataBytes.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralChunks.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }

    const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, entries.length, true);
    edv.setUint16(10, entries.length, true);
    edv.setUint32(12, centralSize, true);
    edv.setUint32(16, offset, true);
    edv.setUint16(20, 0, true);

    const parts: BlobPart[] = [...localChunks, ...centralChunks, eocd].map(
      (u8) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer
    );
    return new Blob(parts, { type: 'application/zip' });
  };

  const handleExportProjectZip = () => {
    if (!activeProject) return;
    const filesToZip = [
      ...activeProject.files.map((f) => ({ path: f.path, content: f.content })),
      {
        path: 'nawakai-project.json',
        content: JSON.stringify(
          {
            id: activeProject.id,
            name: activeProject.name,
            type: activeProject.type,
            goal: activeProject.goal,
            updatedAt: activeProject.updatedAt,
          },
          null,
          2
        ),
      },
    ];
    const blob = buildProjectZipBlob(filesToZip);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = activeProject.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'nawakai-studio';
    a.download = `${slug}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    flashInlineStatus(`Proyek diekspor ke ${slug}.zip`);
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
    setWizardOpen(false);
    setWizardStep(0);
    window.setTimeout(() => {
      studioLastFocusAtRef.current = Date.now();
      studioTextareaRef.current?.focus({ preventScroll: true });
    }, 30);
  };

  const renderStudioHeader = (_workspaceActions?: StudioWorkspaceActions) => (
    <header
      style={{
        paddingTop:
          'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.625rem)',
      }}
      className="nawak-header-scrim pointer-events-none absolute inset-x-0 top-0 z-40 px-3.5 sm:px-5 pb-6 flex flex-col gap-1.5"
    >
      <div className="w-full flex items-center justify-between gap-2">
      <div className="flex items-center justify-start">
        <button
          type="button"
          onClick={() => {
            void triggerHapticLight(reducedMotion);
            setDrawerOpen(true);
          }}
          aria-label={t.openNavMenu}
          style={{
            backgroundColor:
              'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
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
              'color-mix(in srgb, var(--md-surface-container-high) 84%, transparent)',
            color: 'var(--md-on-surface)',
            backdropFilter: 'blur(20px) saturate(155%)',
            WebkitBackdropFilter: 'blur(20px) saturate(155%)',
            boxShadow: '0 4px 16px -4px rgba(0, 0, 0, 0.28)',
          }}
          className="pointer-events-auto h-10 px-1 rounded-full inline-flex items-center gap-0.5"
        >
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              navigate('voice');
            }}
            aria-label={t.navVoice}
            className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
          >
            <AudioLines className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => {
              void triggerHapticLight(reducedMotion);
              setOpenStudioMenu((o) => !o);
            }}
            aria-label={t.moreOptions}
            aria-expanded={openStudioMenu}
            className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 active:scale-95 touch-manipulation"
          >
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>
        </div>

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
              className="pointer-events-auto absolute right-0 top-12 w-64 rounded-[22px] border shadow-xl p-1.5 space-y-0.5 z-50 origin-top-right nawak-card-surface"
            >
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setOpenStudioMenu(false);
                  openBlankStudioWizard();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
              >
                <SquarePen style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {activeLanguage === 'en' ? 'New project' : 'Project baru'}
                </span>
              </button>

              <div
                style={{ borderColor: 'var(--md-divider)' }}
                className="my-1 border-t"
              />

              <div className="text-xs font-medium opacity-65 px-3 py-1.5 truncate">
                {activeProject?.name || t.navStudio}
              </div>

              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setOpenStudioMenu(false);
                  navigate('ngobrol');
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
              >
                <MessageSquare className="w-4 h-4 shrink-0 opacity-80" />
                <span className="truncate">
                  {activeLanguage === 'en' ? 'Continue in Ngobrol' : 'Lanjutkan di Ngobrol'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setOpenStudioMenu(false);
                  if (_workspaceActions?.openShare) {
                    _workspaceActions.openShare();
                  } else if (activeProject) {
                    setShareSheetOpen(true);
                  } else {
                    flashInlineStatus('Pilih proyek Studio terlebih dahulu untuk membagikan tautan.');
                  }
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
                  void triggerHapticLight(reducedMotion);
                  setOpenStudioMenu(false);
                  setArchiveModalOpen(true);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-medium nawak-row-interactive flex items-center gap-2.5 m3-transition"
              >
                <Archive className="w-4 h-4 shrink-0 opacity-80" />
                <span className="truncate">
                  {activeLanguage === 'en'
                    ? 'Project Archive / History'
                    : 'Arsip / Riwayat Project'}
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </div>
      {inlineStatus && (
        <div
          role="status"
          style={{
            backgroundColor: 'var(--md-surface-container-high)',
            borderColor: 'var(--md-outline-variant)',
            color: 'var(--md-on-surface)',
          }}
          className="pointer-events-none mx-auto px-3 py-1 rounded-full border text-[11.5px] font-medium text-center"
        >
          {inlineStatus}
        </div>
      )}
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
        className="nawak-inchat-oled relative flex-1 min-h-0 h-full overflow-hidden flex flex-col"
      >
        {renderStudioHeader()}

        <div
          onClick={() => {
            if (openStudioMenu) setOpenStudioMenu(false);
          }}
          style={{
            scrollPaddingBottom:
              'calc(152px + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px), var(--kb-inset, 0px)))',
          }}
          className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz nawak-scroll-region"
        >
          <div className="nawak-chat-column px-4 sm:px-6 pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+60px)] sm:pt-[calc(max(env(safe-area-inset-top,0px),var(--native-nav-top,0px))+72px)] pb-[calc(10.5rem+max(env(safe-area-inset-bottom,0px),var(--native-nav-bottom,0px),var(--kb-inset,0px)))] space-y-6">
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

            {/* Single Unified Studio Pills Row (Capabilities + Dynamic Pills, Follows Active Theme) */}
            <div ref={studioPillsContainerRef} data-no-drawer-swipe="true" className="pt-1 nawak-hide-in-pip">
              <DynamicSuggestionPills
                surface="STUDIO"
                selectedId={activeStudioSuggestionId}
                className="justify-start sm:justify-center"
                leadingItems={studioCapabilities.map((cap) => ({
                  id: cap.id,
                  label: cap.label,
                  icon: cap.icon,
                  active: selectedCapabilityId === cap.id,
                  onClick: () => {
                    void triggerHapticLight(reducedMotion);
                    if (selectedCapabilityId === cap.id) {
                      setSelectedCapabilityId(null);
                      if (studioPrompt === cap.prompt) {
                        setStudioPrompt('');
                      }
                      return;
                    }
                    setActiveStudioSuggestionId(null);
                    setSelectedCapabilityId(cap.id);
                    setNewType(cap.id);
                    const pt = projectTypes.find((p) => p.id === cap.id);
                    if (pt) setNewTemplate(pt.templates[0]);
                    setStudioPrompt(cap.prompt);
                    window.requestAnimationFrame(() => {
                      const el = studioTextareaRef.current;
                      if (!el) return;
                      if (!studioManualKeyboardDismissedRef.current && document.activeElement !== el) {
                        studioLastFocusAtRef.current = Date.now();
                        el.focus({ preventScroll: true });
                      }
                      if (document.activeElement === el) {
                        el.setSelectionRange(cap.prompt.length, cap.prompt.length);
                      }
                    });
                    window.setTimeout(() => {
                      studioPillsContainerRef.current?.scrollIntoView({
                        block: 'nearest',
                        behavior: reducedMotion ? 'auto' : 'smooth',
                      });
                    }, 150);
                  },
                }))}
                onSelect={(pill) => {
                  void triggerHapticLight(reducedMotion);
                  setActiveStudioSuggestionId(pill.id);
                  setStudioPrompt(pill.starterText);
                  window.requestAnimationFrame(() => {
                    const el = studioTextareaRef.current;
                    if (!el) return;
                    if (!studioManualKeyboardDismissedRef.current && document.activeElement !== el) {
                      studioLastFocusAtRef.current = Date.now();
                      el.focus({ preventScroll: true });
                    }
                    if (document.activeElement === el) {
                      el.setSelectionRange(pill.starterText.length, pill.starterText.length);
                    }
                  });
                  window.setTimeout(() => {
                    studioPillsContainerRef.current?.scrollIntoView({
                      block: 'nearest',
                      behavior: reducedMotion ? 'auto' : 'smooth',
                    });
                  }, 150);
                }}
              />
            </div>
          </div>
        </div>

        {/* Transparent Bottom Gemini-Style Chatbox (Sejajar persis dengan NgobrolView, tanpa fade penghalang) */}
        <div className="nawak-composer-dock nawak-composer-dock-scrim">
          <div
            data-expanded={isStudioExpanded ? 'true' : 'false'}
            className="nawak-composer-shell nawak-chat-column relative"
          >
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

            <div className="nawak-gpu-layer">
              {/* Stable Mode Switcher Pill: Ngobrol | Studio (Menyingkir mulus saat keyboard aktif agar pill saran tidak tertindih) */}
              <div
                aria-hidden={isStudioFocused || isKeyboardOpen}
                className={`flex justify-center transition-[max-height,opacity,margin] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isStudioFocused || isKeyboardOpen
                    ? 'max-h-0 opacity-0 mb-0 overflow-hidden pointer-events-none'
                    : 'max-h-12 opacity-100 mb-2.5'
                }`}
              >
                <motion.div
                  role="tablist"
                  aria-label="Ngobrol / Studio"
                  data-no-drawer-swipe="true"
                  onPanEnd={handleStudioPillPanEnd}
                  className="pointer-events-auto nawak-gemini-pill-track relative grid grid-cols-2 items-center p-0.5 rounded-full select-none touch-pan-y cursor-grab active:cursor-grabbing"
                >
                  <span
                    aria-hidden="true"
                    style={{
                      transform:
                        pillMode === 'studio'
                          ? 'translate3d(100%, 0, 0)'
                          : 'translate3d(0%, 0, 0)',
                      transition: reducedMotion
                        ? 'none'
                        : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="nawak-gemini-pill-active pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full border"
                  />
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
                        tabIndex={isStudioFocused || isKeyboardOpen ? -1 : 0}
                        onClick={() => handleSelectStudioPillMode(tab.id)}
                        style={{ color: 'var(--md-on-surface)' }}
                        className={`relative z-10 px-3.5 py-1 rounded-full text-[12.5px] font-medium tracking-[0.01em] text-center transition-opacity duration-150 touch-manipulation ${
                          isActive ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </motion.div>
              </div>

              {/* Dictation Waveform Composer OR Detached '+' Circle + Expandable Gemini Capsule */}
              {isStudioDictating ? (
                <div className="pointer-events-auto">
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
                </div>
              ) : (
                <div className="flex items-end gap-2.5 w-full min-w-0">
                  <button
                    type="button"
                    data-focused={isStudioFocused ? 'true' : 'false'}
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
                          }
                        : {
                            color: 'var(--md-on-surface)',
                          }
                    }
                    className="pointer-events-auto self-end nawak-plus-detached inline-flex items-center justify-center shrink-0 touch-manipulation"
                  >
                    <Plus
                      style={{
                        transform: studioSheetOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                        transition: reducedMotion
                          ? 'none'
                          : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className="w-6 h-6 stroke-[1.9]"
                    />
                  </button>

                  <div
                    ref={studioBoxRef}
                    data-no-drawer-swipe="true"
                    data-focused={isStudioFocused ? 'true' : 'false'}
                    data-expanded={isStudioExpanded ? 'true' : 'false'}
                    onClick={(e) => {
                      if (!(e.target instanceof HTMLElement && e.target.closest('button, a, input, textarea'))) {
                        studioManualKeyboardDismissedRef.current = false;
                        studioLastFocusAtRef.current = Date.now();
                        studioTextareaRef.current?.focus({ preventScroll: true });
                      }
                    }}
                    onFocus={() => {
                      studioManualKeyboardDismissedRef.current = false;
                      studioLastFocusAtRef.current = Date.now();
                      setIsStudioFocused(true);
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        setIsStudioFocused(false);
                        studioManualKeyboardDismissedRef.current = true;
                      }
                    }}
                    style={{ color: 'var(--md-on-surface)' }}
                    className="pointer-events-auto nawak-composer-capsule flex-1 min-w-0 flex flex-col justify-center overflow-hidden"
                  >
                    {(selectedCapability || studioAttachments.length > 0) && (
                      <div
                        data-no-drawer-swipe="true"
                        className="flex items-center gap-2 overflow-x-auto pb-1.5"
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
                              className="w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0"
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
                              className="relative z-20 pointer-events-auto w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 hover:opacity-85 active:scale-90 m3-transition touch-manipulation"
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
                      </div>
                    )}

                    <div className="flex items-end gap-1.5 w-full min-w-0">
                      <div className="relative flex-1 min-w-0">
                        {studioPrompt.length === 0 && (
                          <span
                            aria-hidden="true"
                            className="nawak-composer-placeholder pointer-events-none absolute overflow-hidden"
                          >
                            <span className="block w-full truncate">{t.studioPlaceholder}</span>
                          </span>
                        )}
                        <textarea
                          ref={studioTextareaRef}
                          rows={1}
                          enterKeyHint="enter"
                          value={studioPrompt}
                          onPointerDown={() => {
                            studioManualKeyboardDismissedRef.current = false;
                          }}
                          onChange={(e) => setStudioPrompt(e.target.value)}
                          onKeyDown={(e) =>
                            handleComposerTextareaKeyDown(
                              e,
                              handleStudioComposerSend,
                              settings.enterToSend
                            )
                          }
                          placeholder=""
                          aria-label={t.studioPlaceholder}
                          style={{ height: '42px' }}
                          className="nawak-composer-textarea relative z-10 w-full block bg-transparent resize-none min-h-[42px] max-h-[148px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center shrink-0">
                        {studioPrompt.trim().length > 0 || studioAttachments.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => handleStudioComposerSend()}
                            aria-label="Buat project dari ide"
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
                            onClick={() => {
                              void triggerHapticLight(reducedMotion);
                              void startStudioDictation();
                            }}
                            aria-label="Dikte suara"
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="w-[42px] h-[42px] rounded-full nawak-row-interactive inline-flex items-center justify-center shrink-0 hover:opacity-100 transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 touch-manipulation"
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
                              extractedText: capExtractedText(lib.content).text,
                              extractionStatus: capExtractedText(lib.content).truncated
                                ? ('partial' as const)
                                : ('ready' as const),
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
                            <div className="flex flex-col min-w-0">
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
                              <p className="text-[11px] leading-snug opacity-70 mt-0.5">
                                {SMART_AGENT_SUBTEXT}
                              </p>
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

        <AnimatePresence>
          {archiveModalOpen && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
              <motion.div
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                onClick={() => setArchiveModalOpen(false)}
                className="absolute inset-0 bg-black/45"
              />
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: 24 }}
                transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  backgroundColor: 'var(--md-surface-container-low)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="relative z-10 w-full max-w-md rounded-t-[28px] sm:rounded-[28px] border shadow-2xl p-4 sm:p-5 pb-[calc(max(env(safe-area-inset-bottom,0px),var(--native-nav-bottom,0px))+1.25rem)]"
              >
                <div className="flex items-center justify-between gap-2 pb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Archive style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                    <h2 className="font-display text-base font-bold truncate">
                      {activeLanguage === 'en'
                        ? 'Project Archive / History'
                        : 'Arsip / Riwayat Project'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArchiveModalOpen(false)}
                    aria-label={t.closeLabel}
                    className="w-8 h-8 rounded-full nawak-row-interactive inline-flex items-center justify-center m3-pressable"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-[55dvh] overflow-y-auto space-y-1.5 pr-0.5">
                  {projects.length === 0 ? (
                    <div
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs py-6 text-center"
                    >
                      {activeLanguage === 'en'
                        ? 'No saved Studio projects yet.'
                        : 'Belum ada proyek Studio tersimpan.'}
                    </div>
                  ) : (
                    projects.map((p) => {
                      const isActive = activeProject?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            setArchiveModalOpen(false);
                            openProjectWorkspace(p.id);
                          }}
                          style={
                            isActive
                              ? {
                                  backgroundColor: 'var(--md-primary-container)',
                                  color: 'var(--md-on-primary-container)',
                                }
                              : {
                                  backgroundColor: 'var(--md-surface-container)',
                                  color: 'var(--md-on-surface)',
                                }
                          }
                          className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left nawak-row-interactive m3-transition touch-manipulation"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 inline-flex items-center justify-center shrink-0">
                              {typeIcon(p.type)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{p.name}</div>
                              <div className="text-[11px] opacity-75 truncate">
                                {p.type.toUpperCase()} · {p.files.length} {t.studioFilesCountUnit}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-70 shrink-0" />
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  /* Studio Workspace (Chat | Preview) */
  return (
    <>
      <StudioWorkspaceView
        key={activeProject.id}
        project={activeProject}
        activeLanguage={activeLanguage}
        reducedMotion={reducedMotion}
        onBack={() => setViewMode('list')}
        onUpdateFile={updateProjectFile}
        onAddFile={addProjectFile}
        onRenameProject={renameStudioProject}
        onDeleteProject={deleteStudioProject}
        onRunBuild={runSimulatedBuild}
        onOpenVoice={() => navigate('voice')}
        onToast={flashInlineStatus}
        onRenderHeader={(actions) => renderStudioHeader(actions)}
      />
      <ShareLinkSheet
        open={shareSheetOpen}
        onClose={() => setShareSheetOpen(false)}
        surface="studio"
        conversationId={activeProject.id}
        title={activeProject.name}
        messages={[]}
        files={activeProject.files
          .filter((f) => !isClientSensitiveFilePath(f.path))
          .map((f) => ({
            path: f.path,
            language: f.language,
            content: f.content,
          }))}
        reducedMotion={reducedMotion}
      />
    </>
  );
};
