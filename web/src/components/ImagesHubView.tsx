import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Layers,
  Library,
  Menu,
  Mic,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  IMAGE_CATEGORIES,
  IMAGE_TEMPLATES,
  STYLE_PRESET_OPTIONS,
  buildOrderedImageCarousel,
  buildStructuredTemplatePrompt,
  DEFAULT_IMAGE_SUBJECT_OPTIONS,
  formatTemplateBadge,
  getImageCategoryProgress,
  type ImageCategory,
  type ImageTemplateItem,
} from '../data/creativeTemplates';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { useApp } from '../state/AppContext';
import type { AttachmentItem, ImagesHubDraftState } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { copyTextSafely, triggerHapticLight } from '../utils/nativeBridge';
import { autoResizeComposerTextarea, handleComposerTextareaKeyDown } from '../utils/composerKeyHandler';
import { CameraCaptureModal } from './CameraCaptureModal';
import { PhotoPickerModal, type PickedPhotoResult } from './PhotoPickerModal';

const ASPECT_RATIO_OPTIONS: Array<{
  id: ImagesHubDraftState['aspectRatio'];
  label: string;
  desc: string;
}> = [
  { id: '1:1', label: '1:1', desc: 'Persegi · Feed & Avatar' },
  { id: '9:16', label: '9:16', desc: 'Vertikal · Story & Wallpaper' },
  { id: '3:4', label: '3:4', desc: 'Potret · Poster & Kartu' },
  { id: '4:3', label: '4:3', desc: 'Klasik · Presentasi' },
  { id: '16:9', label: '16:9', desc: 'Lanskap · Sinematik' },
];

const FORMAT_OPTIONS: Array<{
  id: ImagesHubDraftState['outputFormat'];
  label: string;
  desc: string;
}> = [
  { id: 'image', label: 'Gambar (PNG/WebP)', desc: 'Upscale 2x + penajaman di perangkat setelah render (maks 2048px)' },
  {
    id: 'webp_anim',
    label: 'Efek Gerak (PNG)',
    desc: 'Hasil berupa gambar PNG statis berestetika gerak dinamis (encoder WebP animasi belum aktif)',
  },
];

function renderTemplateArtwork(kind: ImageTemplateItem['artworkKind'], accentHex: string) {
  switch (kind) {
    case 'starter':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="nwk-start-glow" cx="50%" cy="38%" r="55%">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.45" />
              <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="280" height="340" fill="url(#nwk-start-glow)" />
          <circle cx="140" cy="134" r="68" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" strokeDasharray="6 6" />
          <circle cx="140" cy="134" r="46" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
          <path d="M140 112v44M118 134h44" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="205" cy="84" r="6" fill={accentHex} opacity="0.85" />
          <circle cx="76" cy="176" r="4" fill="#A5B4FC" opacity="0.7" />
        </svg>
      );
    case 'batik_neon':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <path d="M-20 80 Q70 20 140 90 T300 70" fill="none" stroke="#22D3EE" strokeWidth="2.4" opacity="0.65" />
          <path d="M-20 140 Q70 80 140 150 T300 130" fill="none" stroke="#F59E0B" strokeWidth="2.2" opacity="0.6" />
          <path d="M-20 200 Q70 140 140 210 T300 190" fill="none" stroke="#22D3EE" strokeWidth="1.8" opacity="0.5" />
          <circle cx="140" cy="145" r="56" fill="rgba(34,211,238,0.16)" stroke="#22D3EE" strokeWidth="1.6" />
          <polygon points="140,104 176,145 140,186 104,145" fill="rgba(245,158,11,0.25)" stroke="#FBBF24" strokeWidth="1.5" />
          <circle cx="140" cy="145" r="12" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );
    case 'clay_3d':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="clay-sphere" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#FB7185" />
              <stop offset="100%" stopColor="#881337" />
            </radialGradient>
          </defs>
          <circle cx="145" cy="138" r="64" fill="url(#clay-sphere)" />
          <ellipse cx="96" cy="186" rx="28" ry="20" fill="#FDBA74" opacity="0.9" />
          <circle cx="192" cy="96" r="18" fill="#F9A8D4" opacity="0.85" />
          <circle cx="126" cy="126" r="7" fill="#1F2937" />
          <circle cx="162" cy="126" r="7" fill="#1F2937" />
          <path d="M134 146 Q144 156 156 146" fill="none" stroke="#1F2937" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'editorial_glass':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <rect x="46" y="64" width="132" height="164" rx="24" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <rect x="102" y="96" width="132" height="156" rx="24" fill="rgba(52,211,153,0.22)" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
          <circle cx="168" cy="154" r="32" fill="rgba(255,255,255,0.25)" />
          <line x1="124" y1="212" x2="210" y2="212" stroke="rgba(255,255,255,0.75)" strokeWidth="4" strokeLinecap="round" />
          <line x1="124" y1="228" x2="180" y2="228" stroke="rgba(255,255,255,0.45)" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'arch_blueprint':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <g stroke="rgba(255,255,255,0.15)" strokeWidth="1">
            <line x1="40" y1="60" x2="240" y2="60" />
            <line x1="40" y1="120" x2="240" y2="120" />
            <line x1="40" y1="180" x2="240" y2="180" />
            <line x1="80" y1="40" x2="80" y2="240" />
            <line x1="140" y1="40" x2="140" y2="240" />
            <line x1="200" y1="40" x2="200" y2="240" />
          </g>
          <polygon points="56,192 140,104 224,192" fill="rgba(250,204,21,0.18)" stroke="#FACC15" strokeWidth="2" />
          <rect x="82" y="156" width="116" height="58" rx="4" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.65)" strokeWidth="1.8" />
          <rect x="116" y="170" width="48" height="44" fill="rgba(250,204,21,0.35)" />
        </svg>
      );
    case 'studio_product':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <ellipse cx="140" cy="212" rx="82" ry="22" fill="rgba(255,255,255,0.18)" />
          <rect x="92" y="182" width="96" height="32" rx="10" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.4)" />
          <rect x="112" y="92" width="56" height="92" rx="18" fill="rgba(251,146,60,0.55)" stroke="#FDBA74" strokeWidth="2" />
          <rect x="124" y="72" width="32" height="20" rx="6" fill="#FFFFFF" opacity="0.85" />
        </svg>
      );
    case 'creator_thumb':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <polygon points="40,220 120,76 220,162" fill="rgba(192,132,252,0.28)" stroke="#E9D5FF" strokeWidth="1.6" />
          <circle cx="176" cy="118" r="46" fill="rgba(59,130,246,0.35)" stroke="#93C5FD" strokeWidth="1.6" />
          <polygon points="164,102 198,118 164,134" fill="#FFFFFF" opacity="0.92" />
        </svg>
      );
    case 'isometric_world':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <polygon points="140,86 220,132 140,178 60,132" fill="rgba(56,189,248,0.3)" stroke="#7DD3FC" strokeWidth="1.6" />
          <polygon points="60,132 140,178 140,234 60,188" fill="rgba(30,58,138,0.6)" stroke="#7DD3FC" strokeWidth="1.4" />
          <polygon points="220,132 140,178 140,234 220,188" fill="rgba(2,132,199,0.55)" stroke="#7DD3FC" strokeWidth="1.4" />
          <polygon points="140,104 176,125 140,146 104,125" fill="#FDE047" opacity="0.85" />
        </svg>
      );
    case 'kinetic_loop':
      return (
        <svg viewBox="0 0 280 340" className="w-full h-full" aria-hidden="true">
          <circle cx="140" cy="144" r="76" fill="none" stroke="rgba(45,212,191,0.35)" strokeWidth="12" />
          <circle cx="140" cy="144" r="52" fill="none" stroke="rgba(165,180,252,0.5)" strokeWidth="6" strokeDasharray="34 18" />
          <circle cx="140" cy="144" r="24" fill="#2DD4BF" opacity="0.75" />
          <circle cx="198" cy="108" r="8" fill="#FFFFFF" opacity="0.9" />
          <circle cx="88" cy="184" r="6" fill="#A5B4FC" opacity="0.85" />
        </svg>
      );
  }
}

export const ImagesHubView: React.FC = () => {
  const {
    activeLanguage,
    reducedMotion,
    setDrawerOpen,
    navigate,
    createNewChat,
    sendMessageToConversation,
    setActiveToolMode,
    settings,
    imagesHubDraft,
    updateImagesHubDraft,
    registerBackInterceptor,
  } = useApp();

  const t = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';

  const activeCategory: ImageCategory = IMAGE_CATEGORIES.includes(
    imagesHubDraft.activeCategory as ImageCategory
  )
    ? (imagesHubDraft.activeCategory as ImageCategory)
    : 'Unggulan';
  const promptText = imagesHubDraft.draftPrompt || '';
  const aspectRatio = imagesHubDraft.aspectRatio || '1:1';
  const outputFormat = imagesHubDraft.outputFormat || 'image';

  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const attachedImage = imagesHubDraft.attachedImage ?? null;
  const setAttachedImage = useCallback(
    (next: typeof attachedImage) => {
      updateImagesHubDraft({ attachedImage: next });
    },
    [updateImagesHubDraft]
  );
  const [subjectChip, setSubjectChip] = useState<string>('gambar');
  const [styleChipTag, setStyleChipTag] = useState<string>('bebas');
  const [isComposerFocused, setIsComposerFocused] = useState(false);

  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [subjectSheetOpen, setSubjectSheetOpen] = useState(false);
  const [styleSheetOpen, setStyleSheetOpen] = useState(false);
  const [aspectSheetOpen, setAspectSheetOpen] = useState(false);
  const [formatSheetOpen, setFormatSheetOpen] = useState(false);
  const [inlineFeedback, setInlineFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [sharedTemplateId, setSharedTemplateId] = useState<string | null>(null);

  const flashInlineFeedback = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setInlineFeedback({ text, tone });
    window.setTimeout(() => {
      setInlineFeedback((prev) => (prev?.text === text ? null : prev));
    }, 2200);
  }, []);

  const orderedCarousel = useMemo(() => buildOrderedImageCarousel(), []);
  const visibleTemplates = orderedCarousel.items;

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const categoryTabRefs = useRef<Partial<Record<ImageCategory, HTMLButtonElement | null>>>({});
  const activeCategoryRef = useRef<ImageCategory>(activeCategory);
  activeCategoryRef.current = activeCategory;
  const activeCardIndexRef = useRef<number>(activeCardIndex);
  activeCardIndexRef.current = activeCardIndex;
  const programmaticScrollLockUntilRef = useRef<number>(0);
  const scrollSyncRafRef = useRef<number | null>(null);
  const initialSyncedRef = useRef<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);

  const activeTemplate = useMemo(() => {
    if (imagesHubDraft.activeTemplateId) {
      return IMAGE_TEMPLATES.find((item) => item.id === imagesHubDraft.activeTemplateId) ?? null;
    }
    return null;
  }, [imagesHubDraft.activeTemplateId]);

  const activeCarouselCard = visibleTemplates[activeCardIndex] ?? visibleTemplates[0] ?? IMAGE_TEMPLATES[0];
  const categoryProgress = useMemo(
    () => getImageCategoryProgress(orderedCarousel, activeCardIndex),
    [orderedCarousel, activeCardIndex]
  );

  // Sync structured chips when active template changes
  useEffect(() => {
    if (activeTemplate && activeTemplate.id !== 'img-starter-idea') {
      setSubjectChip(activeTemplate.defaultSubject);
      setStyleChipTag(activeTemplate.styleTag);
    }
  }, [activeTemplate]);

  // Predictive Back closes open sub-sheets in LIFO order
  useEffect(() => {
    return registerBackInterceptor(() => {
      if (cameraModalOpen) {
        setCameraModalOpen(false);
        return true;
      }
      if (subjectSheetOpen) {
        setSubjectSheetOpen(false);
        return true;
      }
      if (styleSheetOpen) {
        setStyleSheetOpen(false);
        return true;
      }
      if (aspectSheetOpen) {
        setAspectSheetOpen(false);
        return true;
      }
      if (formatSheetOpen) {
        setFormatSheetOpen(false);
        return true;
      }
      return false;
    });
  }, [
    registerBackInterceptor,
    cameraModalOpen,
    subjectSheetOpen,
    styleSheetOpen,
    aspectSheetOpen,
    formatSheetOpen,
  ]);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    autoResizeComposerTextarea(el);
  }, [promptText]);

  const scrollToCard = useCallback((idx: number, instant = false) => {
    const el = carouselRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(visibleTemplates.length - 1, idx));
    const card = el.children[clamped] as HTMLElement | undefined;
    if (card) {
      card.scrollIntoView({
        behavior: instant || reducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    setActiveCardIndex(clamped);
  }, [visibleTemplates.length, reducedMotion]);

  const handleSelectCategoryTab = useCallback((cat: ImageCategory) => {
    void triggerHapticLight(reducedMotion);
    programmaticScrollLockUntilRef.current = Date.now() + (reducedMotion ? 80 : 520);
    updateImagesHubDraft({ activeCategory: cat });
    const targetIdx = orderedCarousel.categoryStartIndices[cat] ?? 0;
    scrollToCard(targetIdx, false);
  }, [orderedCarousel, reducedMotion, scrollToCard, updateImagesHubDraft]);

  const handleCarouselScroll = () => {
    if (scrollSyncRafRef.current !== null) return;
    scrollSyncRafRef.current = window.requestAnimationFrame(() => {
      scrollSyncRafRef.current = null;
      const el = carouselRef.current;
      if (!el || visibleTemplates.length === 0) return;
      const center = el.scrollLeft + el.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i < el.children.length; i += 1) {
        const child = el.children[i] as HTMLElement;
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const dist = Math.abs(childCenter - center);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      if (bestIdx !== activeCardIndexRef.current) {
        setActiveCardIndex(bestIdx);
      }
      if (Date.now() >= programmaticScrollLockUntilRef.current) {
        const nextCat = getImageCategoryProgress(orderedCarousel, bestIdx).category;
        if (nextCat !== activeCategoryRef.current) {
          updateImagesHubDraft({ activeCategory: nextCat });
        }
      }
    });
  };

  useEffect(() => {
    return () => {
      if (scrollSyncRafRef.current !== null) {
        window.cancelAnimationFrame(scrollSyncRafRef.current);
      }
    };
  }, []);

  // Align carousel on first mount if draft restored a non-default category
  useEffect(() => {
    if (initialSyncedRef.current) return;
    initialSyncedRef.current = true;
    const startIdx = orderedCarousel.categoryStartIndices[activeCategory] ?? 0;
    if (startIdx > 0) {
      window.requestAnimationFrame(() => scrollToCard(startIdx, true));
    }
  }, [activeCategory, orderedCarousel, scrollToCard]);

  // Smoothly scroll top category pill bar to follow the active category
  useEffect(() => {
    const btn = categoryTabRefs.current[activeCategory];
    if (!btn) return;
    btn.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeCategory, reducedMotion]);

  const handleConfirmPickedPhoto = useCallback((photo: PickedPhotoResult) => {
    setAttachedImage({
      name: photo.name,
      base64: photo.dataUrl,
      mimeType: photo.mimeType || 'image/png',
      previewUrl: photo.dataUrl,
    });
    setPhotoPickerOpen(false);
    setCameraModalOpen(false);
    flashInlineFeedback(`Foto "${photo.name}" terpasang.`, 'ok');
  }, [setAttachedImage, flashInlineFeedback]);

  const handleSelectCameraFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      flashInlineFeedback('Pilih berkas gambar (PNG, JPG, WebP).', 'err');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      handleConfirmPickedPhoto({
        name: file.name || `kamera-${Date.now()}.jpg`,
        dataUrl: result,
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.readAsDataURL(file);
  }, [handleConfirmPickedPhoto, flashInlineFeedback]);

  const handleApplyTemplate = (item: ImageTemplateItem, idx: number) => {
    void triggerHapticLight(reducedMotion);
    scrollToCard(idx);
    if (item.id === 'img-starter-idea') {
      updateImagesHubDraft({
        activeTemplateId: item.id,
      });
      setIsComposerFocused(true);
      window.setTimeout(() => {
        textareaRef.current?.focus({ preventScroll: true });
      }, 40);
      return;
    }
    setSubjectChip(item.defaultSubject);
    setStyleChipTag(item.styleTag);
    updateImagesHubDraft({
      activeTemplateId: item.id,
      draftPrompt: '',
      aspectRatio: item.recommendedRatio,
      outputFormat: item.recommendedFormat,
    });
    setIsComposerFocused(true);
    window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 50);
  };

  const handleShareTemplate = async (item: ImageTemplateItem, e: React.MouseEvent) => {
    e.stopPropagation();
    void triggerHapticLight(reducedMotion);
    const shareText = `${item.promptTemplate || item.title} (Rasio ${item.recommendedRatio} · @${item.styleTag})`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `NawakAi · ${item.title}`,
          text: shareText,
        });
        return;
      } catch {
        // Fall through to copy
      }
    }
    const copied = await copyTextSafely(shareText);
    if (copied) {
      setSharedTemplateId(item.id);
      window.setTimeout(() => setSharedTemplateId((prev) => (prev === item.id ? null : prev)), 1600);
      flashInlineFeedback('Prompt template disalin untuk dibagikan.', 'ok');
    } else {
      flashInlineFeedback('Tidak dapat menyalin prompt otomatis.', 'err');
    }
  };

  const hasReadyTemplate = Boolean(activeTemplate && activeTemplate.id !== 'img-starter-idea');
  const canSubmit = Boolean(promptText.trim() || hasReadyTemplate || attachedImage);

  // Seamless hub -> NgobrolView thread submit
  const handleSubmitToThread = useCallback(
    (overrideText?: string) => {
      const typed = (overrideText ?? promptText).trim();
      const tpl = activeTemplate && activeTemplate.id !== 'img-starter-idea' ? activeTemplate : null;
      const hasExplicitStyle = Boolean(styleChipTag && styleChipTag !== 'bebas');
      const effectiveActionVerb = tpl
        ? tpl.actionVerb
        : attachedImage
          ? 'Ubah gaya foto'
          : 'Buat';
      const finalPrompt = typed
        ? tpl || hasExplicitStyle
          ? buildStructuredTemplatePrompt({
              actionVerb: effectiveActionVerb,
              subjectType: subjectChip,
              styleTag: styleChipTag,
              detailText: typed,
              basePromptTemplate: tpl?.promptTemplate,
            })
          : typed
        : tpl
          ? buildStructuredTemplatePrompt({
              actionVerb: effectiveActionVerb,
              subjectType: subjectChip,
              styleTag: styleChipTag,
              detailText: '',
              basePromptTemplate: tpl.promptTemplate,
            })
          : attachedImage
            ? hasExplicitStyle
              ? buildStructuredTemplatePrompt({
                  actionVerb: effectiveActionVerb,
                  subjectType: subjectChip,
                  styleTag: styleChipTag,
                  detailText: `sempurnakan foto ${attachedImage.name}`,
                })
              : `Buat ulang & sempurnakan foto ${attachedImage.name}`
            : '';

      if (!finalPrompt) return;

      void triggerHapticLight(reducedMotion);
      const threadAttachments: AttachmentItem[] = attachedImage
        ? [
            {
              id: `img-ref-${Date.now()}`,
              name: attachedImage.name,
              type: 'image',
              mimeType: attachedImage.mimeType,
              sizeLabel: 'Referensi',
              previewSummary: 'Foto referensi visual',
              previewDataUrl: attachedImage.base64,
            },
          ]
        : [];

      const templateBadge =
        tpl || hasExplicitStyle ? formatTemplateBadge(effectiveActionVerb, styleChipTag) : undefined;
      const targetConvId = createNewChat();
      sendMessageToConversation(
        targetConvId,
        finalPrompt,
        threadAttachments,
        false,
        'image',
        undefined,
        {
          templateBadge,
          referenceThumbnailUrl: attachedImage?.previewUrl,
          aspectRatio,
          outputFormat,
        }
      );
      setAttachedImage(null);
      updateImagesHubDraft({ draftPrompt: '' });
      navigate('ngobrol');
    },
    [
      promptText,
      activeTemplate,
      subjectChip,
      styleChipTag,
      attachedImage,
      reducedMotion,
      createNewChat,
      sendMessageToConversation,
      aspectRatio,
      outputFormat,
      updateImagesHubDraft,
      navigate,
    ]
  );

  const {
    isDictating,
    liveTranscript,
    startDictation,
    stopToEdit,
    cancelDictation,
  } = useSpeechDictation({
    language: activeLanguage,
    reducedMotion,
    onStopCommit: (captured) => {
      if (captured.trim()) {
        updateImagesHubDraft({
          draftPrompt: promptText ? `${promptText.trim()} ${captured.trim()}` : captured.trim(),
        });
      }
    },
    onSendCommit: (captured) => {
      if (captured.trim()) {
        const next = promptText ? `${promptText.trim()} ${captured.trim()}` : captured.trim();
        handleSubmitToThread(next);
      }
    },
    onInfoToast: (msg) => flashInlineFeedback(msg, 'ok'),
  });

  const activeSubjectOptions =
    activeTemplate?.subjectOptions && activeTemplate.subjectOptions.length > 0
      ? activeTemplate.subjectOptions
      : DEFAULT_IMAGE_SUBJECT_OPTIONS;

  return (
    <div
      style={{ backgroundColor: 'var(--md-background)', color: 'var(--md-on-background)' }}
      className="nawak-inchat-oled relative flex flex-col flex-1 h-full min-h-0 overflow-hidden select-none"
    >
      {/* Sticky Frosted Glass Header */}
      <header
        style={{
          paddingTop: 'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.5rem)',
          borderColor: 'var(--md-outline-variant)',
        }}
        className="nawak-header-scrim relative z-30 shrink-0 px-3.5 sm:px-5 pb-3"
      >
        <div className="flex items-center justify-between gap-2 max-w-6xl mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setDrawerOpen(true);
              }}
              aria-label={t.openNavMenu}
              style={{
                backgroundColor: 'var(--md-surface-container-high)',
                color: 'var(--md-on-surface)',
              }}
              className="min-[840px]:hidden w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 m3-pressable touch-manipulation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <ImageIcon style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <h1 className="font-display font-bold text-[17px] tracking-tight truncate">
                  {t.navImages}
                </h1>
              </div>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px] truncate">
                {isEn ? 'Create, restyle & animate HD artwork' : 'Buat, ubah gaya & animasikan visual HD'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(promptText.length > 0 || attachedImage || imagesHubDraft.activeTemplateId) && (
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setAttachedImage(null);
                  setSubjectChip('gambar');
                  setStyleChipTag('bebas');
                  updateImagesHubDraft({ draftPrompt: '', activeTemplateId: null });
                }}
                aria-label="Reset draf gambar"
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  color: 'var(--md-on-surface)',
                }}
                className="w-11 h-11 rounded-full inline-flex items-center justify-center m3-pressable touch-manipulation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                navigate('library');
              }}
              style={{
                backgroundColor: 'var(--md-primary-container)',
                color: 'var(--md-on-primary-container)',
              }}
              className="min-h-[44px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable touch-manipulation"
            >
              <Library className="w-3.5 h-3.5" />
              <span>{t.navLibrary}</span>
            </button>
          </div>
        </div>

        {/* Category Pill Tabs */}
        <div
          data-no-drawer-swipe="true"
          className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-6xl mx-auto pb-0.5"
        >
          {IMAGE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                ref={(node) => {
                  categoryTabRefs.current[cat] = node;
                }}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectCategoryTab(cat)}
                style={{
                  backgroundColor: active ? 'var(--md-primary-container)' : 'transparent',
                  color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface-variant)',
                }}
                className="relative min-h-[38px] px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 touch-manipulation transition-[background-color,color,transform] duration-150 active:scale-95"
              >
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Scrollable Stage */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz pb-[calc(10.5rem+max(env(safe-area-inset-bottom,0px),var(--native-nav-bottom,0px),var(--kb-inset,0px)))]">
        <div className="max-w-6xl mx-auto pt-4 space-y-5">
          {/* Horizontal Snap Carousel with ~12% Side Peek */}
          <div className="space-y-2.5">
            <div className="px-4 sm:px-6 flex items-center justify-between">
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-semibold tracking-wide"
              >
                {activeCategory === 'Unggulan' ? 'Template contoh pilihan' : `Template contoh ${activeCategory}`}
              </span>
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-[11px] font-mono tabular-nums"
              >
                {categoryProgress.indexInCategory + 1} / {categoryProgress.categoryTotal}
              </span>
            </div>

            <div
              ref={carouselRef}
              tabIndex={0}
              aria-label="Karusel template gambar"
              data-no-drawer-swipe="true"
              onScroll={handleCarouselScroll}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  scrollToCard(activeCardIndex + 1);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  scrollToCard(activeCardIndex - 1);
                }
              }}
              className="nawak-snap-carousel gap-3.5 px-[12vw] sm:px-8 py-2 focus:outline-none"
            >
              {visibleTemplates.map((item, idx) => {
                const isActive = idx === activeCardIndex;
                const isSelectedTemplate = activeTemplate?.id === item.id;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleApplyTemplate(item, idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleApplyTemplate(item, idx);
                      }
                    }}
                    style={{
                      background: item.cardBg,
                      transform: isActive ? 'scale(1) translateZ(0)' : 'scale(0.93) translateZ(0)',
                      opacity: isActive ? 1 : 0.78,
                      boxShadow: isSelectedTemplate ? '0 0 0 2.5px var(--md-primary)' : undefined,
                    }}
                    className="nawak-snap-card relative shrink-0 w-[76vw] max-w-[304px] sm:w-[292px] aspect-[3/4] rounded-[28px] overflow-hidden shadow-xl cursor-pointer text-white text-left flex flex-col justify-between p-4"
                  >
                    <div className="pointer-events-none absolute inset-0">
                      {renderTemplateArtwork(item.artworkKind, item.accentHex)}
                    </div>

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/15 text-[11px] font-semibold tracking-wide">
                        {item.id === 'img-starter-idea' ? 'Bebas' : item.category}
                      </span>
                      {item.recommendedFormat === 'webp_anim' && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-400/25 border border-teal-200/30 text-[10px] font-semibold">
                          Efek Gerak
                        </span>
                      )}
                    </div>

                    <div className="relative z-10 pt-8 bg-gradient-to-t from-black/75 via-black/35 to-transparent -mx-4 -mb-4 px-4 pb-4 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display font-bold text-[17px] leading-snug line-clamp-2">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-white/75 mt-1">
                          {item.id === 'img-starter-idea'
                            ? 'Ketuk untuk mulai tulis atau unggah foto'
                            : `Rasio ${item.recommendedRatio} · @${item.styleTag}`}
                        </div>
                      </div>

                      {item.id !== 'img-starter-idea' && (
                        <button
                          type="button"
                          onClick={(e) => void handleShareTemplate(item, e)}
                          aria-label={`Bagikan ${item.title}`}
                          className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-white/18 hover:bg-white/28 border border-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 touch-manipulation"
                        >
                          {sharedTemplateId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                          <span>{sharedTemplateId === item.id ? 'Tersalin' : 'Bagikan'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Bottom Prompt Capsule (v4) + Structured Inline Prompt Chips */}
      <div className="nawak-composer-dock nawak-composer-dock-scrim">
        <div className="nawak-composer-shell max-w-3xl mx-auto flex flex-col gap-2">
          {inlineFeedback && (
            <div
              role="status"
              style={{
                backgroundColor:
                  inlineFeedback.tone === 'err'
                    ? 'var(--md-error-container)'
                    : 'var(--md-surface-container-high)',
                color:
                  inlineFeedback.tone === 'err'
                    ? 'var(--md-on-error-container)'
                    : 'var(--md-on-surface)',
              }}
              className="pointer-events-auto self-start rounded-full px-3 py-1 text-[11.5px] font-medium inline-flex items-center gap-1.5 shadow-sm"
            >
              {inlineFeedback.tone === 'ok' && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{inlineFeedback.text}</span>
            </div>
          )}
          {/* Structured Inline Prompt Chips Bar when template is selected */}
          {activeTemplate && activeTemplate.id !== 'img-starter-idea' && (
            <div
              data-no-drawer-swipe="true"
              style={{
                backgroundColor: 'var(--md-surface-container)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="pointer-events-auto rounded-2xl border px-3 py-2 flex flex-wrap items-center gap-1.5 text-xs shadow-sm"
            >
              <span className="font-medium opacity-80">{activeTemplate.actionVerb}</span>

              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setSubjectSheetOpen(true);
                }}
                style={{
                  backgroundColor: 'var(--md-primary-container)',
                  color: 'var(--md-on-primary-container)',
                }}
                className="min-h-[30px] px-2.5 rounded-full font-semibold inline-flex items-center gap-1 m3-pressable touch-manipulation"
              >
                <span>{subjectChip}</span>
                <ChevronDown className="w-3 h-3" />
              </button>

              <span className="opacity-80">menggunakan gaya</span>

              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setStyleSheetOpen(true);
                }}
                style={{
                  backgroundColor: 'var(--md-secondary-container)',
                  color: 'var(--md-on-secondary-container)',
                }}
                className="min-h-[30px] px-2.5 rounded-full font-semibold inline-flex items-center gap-1 m3-pressable touch-manipulation"
              >
                <Sparkles className="w-3 h-3" />
                <span>@{styleChipTag}</span>
                <ChevronDown className="w-3 h-3" />
              </button>

              {!attachedImage && (
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setPhotoPickerOpen(true);
                  }}
                  style={{
                    backgroundColor: 'var(--md-surface-container-highest)',
                    color: 'var(--md-on-surface)',
                  }}
                  className="min-h-[30px] px-2.5 rounded-full font-semibold inline-flex items-center gap-1 m3-pressable touch-manipulation"
                >
                  <Plus className="w-3 h-3" />
                  <span>tambahkan foto</span>
                </button>
              )}
            </div>
          )}

          {/* Aspect Ratio & Format Settings Pills */}
          {(isComposerFocused || promptText.length > 0 || attachedImage !== null || hasReadyTemplate) && (
            <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto no-scrollbar px-1">
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setAspectSheetOpen(true);
                }}
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[36px] px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 shadow-xs m3-pressable touch-manipulation"
              >
                {aspectRatio === '9:16' || aspectRatio === '3:4' ? (
                  <RectangleVertical className="w-3.5 h-3.5" />
                ) : aspectRatio === '1:1' ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <RectangleHorizontal className="w-3.5 h-3.5" />
                )}
                <span>Rasio {aspectRatio}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setFormatSheetOpen(true);
                }}
                style={{
                  backgroundColor: 'var(--md-surface-container-high)',
                  borderColor: 'var(--md-outline-variant)',
                  color: 'var(--md-on-surface)',
                }}
                className="min-h-[36px] px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 shadow-xs m3-pressable touch-manipulation"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{outputFormat === 'webp_anim' ? 'Efek Gerak (PNG)' : 'Gambar HD'}</span>
              </button>
            </div>
          )}

          {/* Composer Row: Detached '+' Outside Left + Borderless Frosted Capsule */}
          <div className="flex items-end gap-2.5 w-full min-w-0">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setPhotoPickerOpen(true);
              }}
              aria-label="Pilih foto referensi"
              style={
                photoPickerOpen
                  ? {
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }
                  : { color: 'var(--md-on-surface)' }
              }
              className="pointer-events-auto self-end nawak-plus-detached inline-flex items-center justify-center shrink-0 touch-manipulation"
            >
              <Plus
                style={{
                  transform: photoPickerOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                  transition: reducedMotion ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="w-6 h-6 stroke-[1.9]"
              />
            </button>

            <div
              data-no-drawer-swipe="true"
              data-focused={isComposerFocused ? 'true' : 'false'}
              data-expanded={promptText.includes('\n') || promptText.length > 48 ? 'true' : 'false'}
              onFocus={() => setIsComposerFocused(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setIsComposerFocused(false);
                }
              }}
              style={{ color: 'var(--md-on-surface)' }}
              className="pointer-events-auto nawak-composer-capsule flex-1 min-w-0 flex flex-col justify-center overflow-hidden"
            >
              {/* Removable [Gambar ×] Mode Pill & Attached Reference Photo Chip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1.5">
                <span
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Gambar</span>
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      updateImagesHubDraft({ activeTemplateId: null });
                      setActiveToolMode(null);
                      navigate('ngobrol');
                    }}
                    aria-label="Kembali ke mode chat biasa"
                    className="w-4 h-4 rounded-full hover:bg-black/10 inline-flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>

                {attachedImage && (
                  <span
                    style={{
                      backgroundColor: 'var(--md-surface-container-highest)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="shrink-0 inline-flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 rounded-full text-xs font-medium"
                  >
                    <img
                      src={attachedImage.previewUrl}
                      alt={attachedImage.name}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span className="max-w-[110px] truncate">{attachedImage.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      aria-label="Hapus gambar"
                      className="w-4 h-4 rounded-full hover:bg-black/10 inline-flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </div>

              <div className="flex items-end gap-1.5 w-full min-w-0">
                <div className="relative flex-1 min-w-0">
                  {promptText.length === 0 && !isDictating && (
                    <span
                      aria-hidden="true"
                      className="nawak-composer-placeholder pointer-events-none absolute overflow-hidden"
                    >
                      <span className="block w-full truncate">
                        {activeTemplate && activeTemplate.id !== 'img-starter-idea'
                          ? `dengan ${activeTemplate.detailPlaceholder}...`
                          : isEn
                            ? 'Describe the image to create or edit...'
                            : 'Deskripsikan gambar yang ingin dibuat...'}
                      </span>
                    </span>
                  )}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    enterKeyHint="enter"
                    value={isDictating ? liveTranscript || promptText : promptText}
                    onChange={(e) => updateImagesHubDraft({ draftPrompt: e.target.value })}
                    onKeyDown={(e) =>
                      handleComposerTextareaKeyDown(e, handleSubmitToThread, settings.enterToSend)
                    }
                    placeholder=""
                    aria-label="Prompt pembuatan gambar"
                    style={{ height: '42px' }}
                    className="nawak-composer-textarea relative z-10 w-full block bg-transparent resize-none min-h-[42px] max-h-[148px] overflow-y-auto overscroll-contain break-words [overflow-wrap:anywhere] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0 pb-[1px]">
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      if (isDictating) stopToEdit();
                      else void startDictation();
                    }}
                    aria-label="Dikte suara"
                    style={{
                      backgroundColor: isDictating ? 'var(--md-error-container)' : 'transparent',
                      color: isDictating ? 'var(--md-on-error-container)' : 'var(--md-on-surface-variant)',
                    }}
                    className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center m3-pressable touch-manipulation"
                  >
                    <Mic className="w-[19px] h-[19px]" />
                  </button>

                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={() => {
                      if (isDictating) cancelDictation();
                      handleSubmitToThread();
                    }}
                    aria-label="Buat gambar di obrolan"
                    style={{
                      backgroundColor: canSubmit
                        ? 'var(--md-primary)'
                        : 'var(--md-surface-container-highest)',
                      color: canSubmit ? 'var(--md-on-primary)' : 'var(--md-on-surface-variant)',
                    }}
                    className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center shadow-sm disabled:opacity-50 m3-pressable touch-manipulation"
                  >
                    <ArrowUp className="w-5 h-5 stroke-[2.25]" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Camera fallback input */}
      <input
        ref={cameraFallbackInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectCameraFile(f);
          e.target.value = '';
        }}
      />

      {/* Unified 2-Tab Photo Picker (Foto & Koleksi with Pratinjau & Selesai) */}
      <PhotoPickerModal
        open={photoPickerOpen}
        title="Pilih Foto Referensi"
        onClose={() => setPhotoPickerOpen(false)}
        onConfirm={handleConfirmPickedPhoto}
        onOpenCamera={() => {
          setPhotoPickerOpen(false);
          setCameraModalOpen(true);
        }}
      />

      {/* Camera Capture Modal */}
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
        onCaptureFile={handleSelectCameraFile}
        onFallbackInput={() => cameraFallbackInputRef.current?.click()}
      />

      {/* Portaled Subject / Style / Aspect / Format Quick-Select Sheets */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {subjectSheetOpen && (
              <motion.div
                key="img-subject-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSubjectSheetOpen(false)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[115] flex items-end justify-center p-0 sm:p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { y: 36 }}
                  animate={{ y: 0 }}
                  exit={{ y: 36 }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    color: 'var(--md-on-surface)',
                    paddingBottom:
                      'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
                  }}
                  className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="font-display font-bold text-base">Pilih Subjek Visual</h3>
                    <button
                      type="button"
                      onClick={() => setSubjectSheetOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeSubjectOptions.map((sub) => {
                      const selected = subjectChip === sub;
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            setSubjectChip(sub);
                            setSubjectSheetOpen(false);
                          }}
                          style={{
                            backgroundColor: selected
                              ? 'var(--md-primary-container)'
                              : 'var(--md-surface-container)',
                            color: selected
                              ? 'var(--md-on-primary-container)'
                              : 'var(--md-on-surface)',
                          }}
                          className="min-h-[42px] px-4 rounded-full text-xs font-semibold m3-pressable"
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </motion.div>
            )}

            {styleSheetOpen && (
              <motion.div
                key="img-style-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setStyleSheetOpen(false)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[115] flex items-end justify-center p-0 sm:p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { y: 36 }}
                  animate={{ y: 0 }}
                  exit={{ y: 36 }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    color: 'var(--md-on-surface)',
                    paddingBottom:
                      'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
                  }}
                  className="w-full max-w-md max-h-[72vh] rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between pb-1 shrink-0">
                    <h3 className="font-display font-bold text-base">Pilih Gaya @Style</h3>
                    <button
                      type="button"
                      onClick={() => setStyleSheetOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2">
                    {STYLE_PRESET_OPTIONS.map((preset) => {
                      const selected = styleChipTag === preset.tag;
                      return (
                        <button
                          key={preset.tag}
                          type="button"
                          onClick={() => {
                            void triggerHapticLight(reducedMotion);
                            setStyleChipTag(preset.tag);
                            setStyleSheetOpen(false);
                          }}
                          style={{
                            backgroundColor: selected
                              ? 'var(--md-primary-container)'
                              : 'var(--md-surface-container)',
                            color: selected
                              ? 'var(--md-on-primary-container)'
                              : 'var(--md-on-surface)',
                          }}
                          className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left m3-pressable"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              style={{ backgroundColor: preset.accentHex }}
                              className="w-3.5 h-3.5 rounded-full shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">@{preset.tag}</div>
                              <div className="text-[11px] opacity-75 truncate">{preset.label}</div>
                            </div>
                          </div>
                          {selected && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </motion.div>
            )}

            {aspectSheetOpen && (
              <motion.div
                key="img-aspect-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setAspectSheetOpen(false)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[115] flex items-end justify-center p-0 sm:p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { y: 36 }}
                  animate={{ y: 0 }}
                  exit={{ y: 36 }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    color: 'var(--md-on-surface)',
                    paddingBottom:
                      'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
                  }}
                  className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="font-display font-bold text-base">Rasio Aspek</h3>
                    <button
                      type="button"
                      onClick={() => setAspectSheetOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {ASPECT_RATIO_OPTIONS.map((opt) => {
                    const selected = aspectRatio === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          void triggerHapticLight(reducedMotion);
                          updateImagesHubDraft({ aspectRatio: opt.id });
                          setAspectSheetOpen(false);
                        }}
                        style={{
                          backgroundColor: selected
                            ? 'var(--md-primary-container)'
                            : 'var(--md-surface-container)',
                          color: selected
                            ? 'var(--md-on-primary-container)'
                            : 'var(--md-on-surface)',
                        }}
                        className="w-full min-h-[52px] px-4 rounded-2xl flex items-center justify-between gap-3 text-left m3-pressable"
                      >
                        <div>
                          <div className="text-sm font-semibold">{opt.label}</div>
                          <div className="text-xs opacity-75">{opt.desc}</div>
                        </div>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              </motion.div>
            )}

            {formatSheetOpen && (
              <motion.div
                key="img-format-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setFormatSheetOpen(false)}
                style={{ backgroundColor: 'var(--md-scrim)' }}
                className="fixed inset-0 z-[115] flex items-end justify-center p-0 sm:p-4"
              >
                <motion.div
                  initial={reducedMotion ? false : { y: 36 }}
                  animate={{ y: 0 }}
                  exit={{ y: 36 }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    backgroundColor: 'var(--md-surface-container-low)',
                    color: 'var(--md-on-surface)',
                    paddingBottom:
                      'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
                  }}
                  className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="font-display font-bold text-base">Format Keluaran</h3>
                    <button
                      type="button"
                      onClick={() => setFormatSheetOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {FORMAT_OPTIONS.map((opt) => {
                    const selected = outputFormat === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          void triggerHapticLight(reducedMotion);
                          updateImagesHubDraft({ outputFormat: opt.id });
                          setFormatSheetOpen(false);
                        }}
                        style={{
                          backgroundColor: selected
                            ? 'var(--md-primary-container)'
                            : 'var(--md-surface-container)',
                          color: selected
                            ? 'var(--md-on-primary-container)'
                            : 'var(--md-on-surface)',
                        }}
                        className="w-full min-h-[56px] px-4 rounded-2xl flex items-center justify-between gap-3 text-left m3-pressable"
                      >
                        <div>
                          <div className="text-sm font-semibold">{opt.label}</div>
                          <div className="text-xs opacity-75">{opt.desc}</div>
                        </div>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
