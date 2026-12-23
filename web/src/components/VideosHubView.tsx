import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Film,
  Layers,
  Library,
  Menu,
  Mic,
  Play,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Sparkles,
  Square,
  Video,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  STYLE_PRESET_OPTIONS,
  VIDEO_CATEGORIES,
  VIDEO_TEMPLATES,
  buildStructuredTemplatePrompt,
  formatTemplateBadge,
  stepCategoryBySwipe,
  type VideoCategory,
  type VideoTemplateItem,
} from '../data/creativeTemplates';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { bffClient } from '../services/bffClient';
import { useApp } from '../state/AppContext';
import type { AttachmentItem, VideosHubDraftState } from '../types/nawakai';
import { COPY } from '../utils/i18n';
import { triggerHapticLight } from '../utils/nativeBridge';
import { autoResizeComposerTextarea, handleComposerTextareaKeyDown } from '../utils/composerKeyHandler';
import { CameraCaptureModal } from './CameraCaptureModal';
import { PhotoPickerModal, type PickedPhotoResult } from './PhotoPickerModal';

const VIDEO_ASPECT_OPTIONS: Array<{
  id: VideosHubDraftState['aspectRatio'];
  label: string;
  desc: string;
}> = [
  { id: '16:9', label: 'Lanskap (16:9)', desc: 'YouTube, presentasi & layar lebar' },
  { id: '9:16', label: 'Potret (9:16)', desc: 'Reels, Shorts & status vertikal' },
  { id: '1:1', label: 'Persegi (1:1)', desc: 'Umpan sosial & iklan ringkas' },
];

const VIDEO_FORMAT_OPTIONS: Array<{
  id: VideosHubDraftState['outputFormat'];
  label: string;
  desc: string;
}> = [
  { id: 'mp4', label: 'Video (MP4)', desc: 'Video H.264 60fps dengan audio visual penuh' },
  { id: 'webp_clip', label: 'Klip HD (WebP)', desc: 'Klip loop ringan berkualitas tinggi & tajam' },
];

function renderVideoArtwork(kind: VideoTemplateItem['artworkKind'], accentHex: string) {
  switch (kind) {
    case 'cinema_drone':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <path d="M0 140 Q80 95 160 130 T320 110 L320 200 L0 200 Z" fill="rgba(0,0,0,0.28)" />
          <path d="M0 165 Q100 128 210 154 T320 142 L320 200 L0 200 Z" fill="rgba(0,0,0,0.35)" />
          <circle cx="238" cy="58" r="28" fill={accentHex} opacity="0.72" />
          <circle cx="238" cy="58" r="46" fill={accentHex} opacity="0.18" />
        </svg>
      );
    case 'neon_cyber':
      return (
        <svg viewBox="0 0 240 300" className="w-full h-full" aria-hidden="true">
          <rect x="34" y="42" width="44" height="164" rx="6" fill="rgba(34,211,238,0.18)" stroke="#22D3EE" strokeWidth="1.4" />
          <rect x="96" y="76" width="52" height="130" rx="6" fill="rgba(232,121,249,0.22)" stroke="#E879F9" strokeWidth="1.4" />
          <rect x="162" y="54" width="42" height="152" rx="6" fill="rgba(56,189,248,0.2)" stroke="#38BDF8" strokeWidth="1.4" />
          <line x1="20" y1="226" x2="220" y2="226" stroke="#22D3EE" strokeWidth="2" opacity="0.6" />
        </svg>
      );
    case 'webp_pulse':
      return (
        <svg viewBox="0 0 240 300" className="w-full h-full" aria-hidden="true">
          <circle cx="120" cy="130" r="68" fill="none" stroke="rgba(56,189,248,0.35)" strokeWidth="10" />
          <circle cx="120" cy="130" r="42" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="5" strokeDasharray="24 14" />
          <circle cx="120" cy="130" r="18" fill={accentHex} opacity="0.85" />
        </svg>
      );
    case 'festive_lantern':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <ellipse cx="90" cy="86" rx="18" ry="24" fill="#FDBA74" opacity="0.85" />
          <ellipse cx="170" cy="58" rx="22" ry="30" fill="#FED7AA" opacity="0.9" />
          <ellipse cx="242" cy="96" rx="15" ry="20" fill="#FB923C" opacity="0.8" />
          <circle cx="52" cy="48" r="3" fill="#FFFFFF" opacity="0.7" />
          <circle cx="280" cy="44" r="3" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case 'creator_unbox':
      return (
        <svg viewBox="0 0 240 300" className="w-full h-full" aria-hidden="true">
          <rect x="64" y="64" width="112" height="148" rx="20" fill="rgba(147,197,253,0.18)" stroke="#93C5FD" strokeWidth="2" />
          <circle cx="120" cy="138" r="24" fill="rgba(255,255,255,0.22)" />
          <polygon points="114,126 134,138 114,150" fill="#FFFFFF" />
        </svg>
      );
    case 'rain_coffee':
      return (
        <svg viewBox="0 0 240 300" className="w-full h-full" aria-hidden="true">
          <path d="M98 92 Q86 72 98 54" fill="none" stroke="rgba(253,230,138,0.65)" strokeWidth="3" strokeLinecap="round" />
          <path d="M128 86 Q116 64 128 46" fill="none" stroke="rgba(253,230,138,0.65)" strokeWidth="3" strokeLinecap="round" />
          <rect x="78" y="114" width="84" height="72" rx="16" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
          <ellipse cx="120" cy="196" rx="56" ry="10" fill="rgba(0,0,0,0.28)" />
        </svg>
      );
  }
}

export const VideosHubView: React.FC = () => {
  const {
    activeLanguage,
    reducedMotion,
    setDrawerOpen,
    navigate,
    createNewChat,
    sendMessageToConversation,
    setActiveToolMode,
    settings,
    videosHubDraft,
    updateVideosHubDraft,
    registerBackInterceptor,
  } = useApp();

  const t = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';

  const activeCategory: VideoCategory = VIDEO_CATEGORIES.includes(
    videosHubDraft.activeCategory as VideoCategory
  )
    ? (videosHubDraft.activeCategory as VideoCategory)
    : 'Semua';
  const promptText = videosHubDraft.draftPrompt || '';
  const aspectRatio = videosHubDraft.aspectRatio || '9:16';
  const outputFormat = videosHubDraft.outputFormat || 'mp4';

  const attachedKeyframe = videosHubDraft.attachedKeyframe ?? null;
  const setAttachedKeyframe = useCallback(
    (next: typeof attachedKeyframe) => {
      updateVideosHubDraft({ attachedKeyframe: next });
    },
    [updateVideosHubDraft]
  );
  const [subjectChip, setSubjectChip] = useState<string>('klip sinematik');
  const [styleChipTag, setStyleChipTag] = useState<string>('anime-sinematik');
  const [isComposerFocused, setIsComposerFocused] = useState(false);

  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [subjectSheetOpen, setSubjectSheetOpen] = useState(false);
  const [styleSheetOpen, setStyleSheetOpen] = useState(false);
  const [aspectSheetOpen, setAspectSheetOpen] = useState(false);
  const [formatSheetOpen, setFormatSheetOpen] = useState(false);
  const [videoServiceActive, setVideoServiceActive] = useState<boolean | null>(null);
  const [inlineFeedback, setInlineFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const flashInlineFeedback = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setInlineFeedback({ text, tone });
    window.setTimeout(() => {
      setInlineFeedback((prev) => (prev?.text === text ? null : prev));
    }, 2200);
  }, []);

  useEffect(() => {
    let active = true;
    void bffClient.checkHealth().then((h) => {
      if (!active) return;
      setVideoServiceActive(h.ok ? Boolean(h.videoProviderConfigured) : false);
    });
    return () => {
      active = false;
    };
  }, []);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);

  const activeTemplate = useMemo(
    () =>
      videosHubDraft.activeTemplateId
        ? VIDEO_TEMPLATES.find((item) => item.id === videosHubDraft.activeTemplateId) ?? null
        : null,
    [videosHubDraft.activeTemplateId]
  );

  // Sync structured chips when template changes
  useEffect(() => {
    if (activeTemplate) {
      setSubjectChip(activeTemplate.defaultSubject);
      setStyleChipTag(activeTemplate.styleTag);
    }
  }, [activeTemplate]);

  // Predictive Back closes sub-sheets in LIFO order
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

  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const categoryTabRefs = useRef<Partial<Record<VideoCategory, HTMLButtonElement | null>>>({});
  const stageSwipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const btn = categoryTabRefs.current[activeCategory];
    if (btn) {
      btn.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    stageScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeCategory, reducedMotion]);

  const filteredTemplates = useMemo(() => {
    if (activeCategory === 'Semua') return VIDEO_TEMPLATES;
    return VIDEO_TEMPLATES.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const handleConfirmPickedPhoto = useCallback(
    (photo: PickedPhotoResult) => {
      setAttachedKeyframe({
        name: photo.name,
        base64: photo.dataUrl,
        mimeType: photo.mimeType || 'image/png',
        previewUrl: photo.dataUrl,
      });
      setPhotoPickerOpen(false);
      setCameraModalOpen(false);
      flashInlineFeedback(`Keyframe "${photo.name}" dipasang.`, 'ok');
    },
    [setAttachedKeyframe, flashInlineFeedback]
  );

  const handleSelectCameraFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        flashInlineFeedback('Pilih gambar keyframe (PNG/JPG/WebP).', 'err');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        if (!res) return;
        handleConfirmPickedPhoto({
          name: file.name || `keyframe-${Date.now()}.jpg`,
          dataUrl: res,
          mimeType: file.type || 'image/jpeg',
        });
      };
      reader.readAsDataURL(file);
    },
    [handleConfirmPickedPhoto, flashInlineFeedback]
  );

  const handleApplyTemplate = (item: VideoTemplateItem) => {
    void triggerHapticLight(reducedMotion);
    setSubjectChip(item.defaultSubject);
    setStyleChipTag(item.styleTag);
    updateVideosHubDraft({
      activeTemplateId: item.id,
      draftPrompt: '',
      aspectRatio: item.recommendedRatio,
      outputFormat: item.recommendedFormat,
    });
    setIsComposerFocused(true);
    window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 45);
  };

  const canSubmit = Boolean(promptText.trim() || activeTemplate || attachedKeyframe);

  // Seamless hub -> NgobrolView thread submit
  const handleSubmitToThread = useCallback(
    (overrideText?: string) => {
      const typed = (overrideText ?? promptText).trim();
      const tpl = activeTemplate;
      const finalPrompt = typed
        ? tpl
          ? buildStructuredTemplatePrompt({
              actionVerb: tpl.actionVerb,
              subjectType: subjectChip,
              styleTag: styleChipTag,
              detailText: typed,
              basePromptTemplate: tpl.promptTemplate,
            })
          : typed
        : tpl
          ? buildStructuredTemplatePrompt({
              actionVerb: tpl.actionVerb,
              subjectType: subjectChip,
              styleTag: styleChipTag,
              detailText: '',
              basePromptTemplate: tpl.promptTemplate,
            })
          : attachedKeyframe
            ? `Animasikan foto keyframe "${attachedKeyframe.name}" menjadi ${subjectChip} berdurasi 5 detik`
            : '';

      if (!finalPrompt) return;

      void triggerHapticLight(reducedMotion);
      const threadAttachments: AttachmentItem[] = attachedKeyframe
        ? [
            {
              id: `vid-kf-${Date.now()}`,
              name: attachedKeyframe.name,
              type: 'image',
              mimeType: attachedKeyframe.mimeType,
              sizeLabel: 'Keyframe',
              previewSummary: 'Keyframe gambar awal video',
              previewDataUrl: attachedKeyframe.base64,
            },
          ]
        : [];

      const templateBadge = tpl ? formatTemplateBadge(tpl.actionVerb, styleChipTag) : undefined;
      const targetConvId = createNewChat();
      sendMessageToConversation(
        targetConvId,
        finalPrompt,
        threadAttachments,
        false,
        'video',
        undefined,
        {
          templateBadge,
          referenceThumbnailUrl: attachedKeyframe?.previewUrl,
          aspectRatio,
          outputFormat,
        }
      );
      setAttachedKeyframe(null);
      updateVideosHubDraft({ draftPrompt: '' });
      navigate('ngobrol');
    },
    [
      promptText,
      activeTemplate,
      subjectChip,
      styleChipTag,
      attachedKeyframe,
      reducedMotion,
      createNewChat,
      sendMessageToConversation,
      aspectRatio,
      outputFormat,
      updateVideosHubDraft,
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
        updateVideosHubDraft({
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
      : ['klip sinematik', 'klip WebP', 'aerial shot', 'slow-motion'];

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
                <Film style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0" />
                <h1 className="font-display font-bold text-[17px] tracking-tight truncate">
                  {t.navVideos}
                </h1>
              </div>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-[11px] truncate">
                {isEn
                  ? 'Motion templates, WebP clips & director prompts'
                  : 'Template gerak, klip WebP & prompt sutradara'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(promptText.length > 0 || attachedKeyframe || videosHubDraft.activeTemplateId) && (
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setAttachedKeyframe(null);
                  updateVideosHubDraft({ draftPrompt: '', activeTemplateId: null });
                }}
                aria-label="Reset draf video"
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
          {VIDEO_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                ref={(node) => {
                  categoryTabRefs.current[cat] = node;
                }}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateVideosHubDraft({ activeCategory: cat });
                }}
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

      {/* Scrollable Bento Stage (Supports horizontal swipe across categories) */}
      <div
        ref={stageScrollRef}
        data-no-drawer-swipe={activeCategory !== VIDEO_CATEGORIES[0] ? 'true' : undefined}
        onTouchStart={(e) => {
          if (e.touches.length !== 1) return;
          const t0 = e.touches[0];
          if (t0.clientX <= 28) {
            stageSwipeStartRef.current = null;
            return;
          }
          stageSwipeStartRef.current = { x: t0.clientX, y: t0.clientY };
        }}
        onTouchEnd={(e) => {
          const start = stageSwipeStartRef.current;
          stageSwipeStartRef.current = null;
          if (!start || e.changedTouches.length !== 1) return;
          const t1 = e.changedTouches[0];
          const dx = t1.clientX - start.x;
          const dy = t1.clientY - start.y;
          if (Math.abs(dx) < 54 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
          const nextCat = stepCategoryBySwipe(
            VIDEO_CATEGORIES,
            activeCategory,
            dx < 0 ? 'next' : 'prev'
          );
          if (nextCat !== activeCategory) {
            void triggerHapticLight(reducedMotion);
            updateVideosHubDraft({ activeCategory: nextCat });
          }
        }}
        onTouchCancel={() => {
          stageSwipeStartRef.current = null;
        }}
        className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-clip nawak-scroll-160hz pb-[calc(10.5rem+max(env(safe-area-inset-bottom,0px),var(--native-nav-bottom,0px),var(--kb-inset,0px)))] px-3.5 sm:px-6 pt-4"
      >
        <div className="max-w-6xl mx-auto space-y-4">
          {videoServiceActive === false && (
            <div
              role="status"
              style={{
                backgroundColor: 'var(--md-surface-container-low)',
                borderColor: 'var(--md-outline-variant)',
                color: 'var(--md-on-surface)',
              }}
              className="rounded-2xl border px-3.5 py-2.5 flex items-start gap-2.5 text-xs leading-relaxed"
            >
              <Film style={{ color: 'var(--md-primary)' }} className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-semibold">
                  {isEn ? 'AI Video Renderer Status: Storyboard Mode' : 'Status Video AI: Mode Storyboard & Prompt'}
                </div>
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-0.5">
                  {isEn
                    ? 'Direct MP4 video rendering is not active on the server yet. Sending a prompt creates a complete Director Prompt & Storyboard ready to copy or save.'
                    : 'Render video MP4 langsung belum aktif di server saat ini. Saat Anda mengirim permintaan, NawakAi akan menyusun Prompt Sutradara & Storyboard siap salin agar tidak menunggu gagal HTTP 503.'}
                </p>
              </div>
            </div>
          )}

          {/* Asymmetric Bento Grid (1 wide 16:9 + 2 portrait 4:5 repeating, 3-4 cols at >=840px) */}
          <div className="grid grid-cols-2 nawak-bento-creative-grid gap-3">
            {filteredTemplates.map((item, idx) => {
              const isHeroWide = idx % 3 === 0;
              const isSelected = videosHubDraft.activeTemplateId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleApplyTemplate(item)}
                  style={{
                    background: item.cardBg,
                    boxShadow: isSelected ? '0 0 0 2.5px var(--md-primary)' : undefined,
                  }}
                  className={`nawak-bento-card relative rounded-[24px] overflow-hidden text-left text-white flex flex-col justify-between p-3.5 shadow-lg touch-manipulation ${
                    isHeroWide
                      ? 'col-span-2 aspect-video'
                      : 'col-span-1 aspect-[4/5]'
                  }`}
                >
                  <div className="pointer-events-none absolute inset-0">
                    {renderVideoArtwork(item.artworkKind, item.accentHex)}
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-black/45 border border-white/15 text-[10.5px] font-semibold">
                      {item.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-black/45 text-[10.5px] font-mono tabular-nums inline-flex items-center gap-1">
                      <Play className="w-2.5 h-2.5 fill-current" />
                      {item.durationLabel}
                    </span>
                  </div>

                  <div className="relative z-10 pt-6 bg-gradient-to-t from-black/75 via-black/30 to-transparent -mx-3.5 -mb-3.5 px-3.5 pb-3.5">
                    <div className="font-display font-bold text-[15px] leading-snug line-clamp-2">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-white/75 mt-0.5 truncate">
                      {item.subtitle} · {item.recommendedRatio}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Bottom Prompt Capsule (v4) + Structured Video Chips */}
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
          {activeTemplate && (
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

              <span className="opacity-80">gaya</span>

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

              {!attachedKeyframe && (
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
                  <span>tambahkan keyframe</span>
                </button>
              )}
            </div>
          )}

          {/* Aspect Ratio & Format Pills */}
          {(isComposerFocused || promptText.length > 0 || attachedKeyframe !== null || activeTemplate !== null) && (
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
                {aspectRatio === '9:16' ? (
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
                <span>{outputFormat === 'webp_clip' ? 'Klip HD (WebP)' : 'Video (MP4)'}</span>
              </button>
            </div>
          )}

          <div className="flex items-end gap-2.5 w-full min-w-0">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setPhotoPickerOpen(true);
              }}
              aria-label="Tambahkan keyframe video"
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
              {/* Removable [Video ×] Mode Pill & Keyframe Chip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1.5">
                <span
                  style={{
                    backgroundColor: 'var(--md-primary-container)',
                    color: 'var(--md-on-primary-container)',
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-medium"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Video</span>
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHapticLight(reducedMotion);
                      updateVideosHubDraft({ activeTemplateId: null });
                      setActiveToolMode(null);
                      navigate('ngobrol');
                    }}
                    aria-label="Kembali ke mode chat biasa"
                    className="w-4 h-4 rounded-full hover:bg-black/10 inline-flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>

                {attachedKeyframe && (
                  <span
                    style={{
                      backgroundColor: 'var(--md-surface-container-highest)',
                      color: 'var(--md-on-surface)',
                    }}
                    className="shrink-0 inline-flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 rounded-full text-xs font-medium"
                  >
                    <img
                      src={attachedKeyframe.previewUrl}
                      alt={attachedKeyframe.name}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span className="max-w-[100px] truncate">{attachedKeyframe.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedKeyframe(null)}
                      aria-label="Hapus keyframe"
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
                        {activeTemplate
                          ? `dengan ${activeTemplate.detailPlaceholder}...`
                          : isEn
                            ? 'Describe your video scene or motion...'
                            : 'Deskripsikan adegan video atau klip gerak...'}
                      </span>
                    </span>
                  )}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    enterKeyHint="enter"
                    value={isDictating ? liveTranscript || promptText : promptText}
                    onChange={(e) => updateVideosHubDraft({ draftPrompt: e.target.value })}
                    onKeyDown={(e) =>
                      handleComposerTextareaKeyDown(e, handleSubmitToThread, settings.enterToSend)
                    }
                    placeholder=""
                    aria-label="Prompt video"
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
                    aria-label="Buat video atau konsep di obrolan"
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

      {/* Hidden camera fallback input */}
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
        title="Pilih Keyframe Video"
        onClose={() => setPhotoPickerOpen(false)}
        onConfirm={handleConfirmPickedPhoto}
        onOpenCamera={() => {
          setPhotoPickerOpen(false);
          setCameraModalOpen(true);
        }}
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
        onCaptureFile={handleSelectCameraFile}
        onFallbackInput={() => cameraFallbackInputRef.current?.click()}
      />

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {subjectSheetOpen && (
              <motion.div
                key="vid-subject-backdrop"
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
                    <h3 className="font-display font-bold text-base">Pilih Format Adegan</h3>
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
                key="vid-style-backdrop"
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
                    <h3 className="font-display font-bold text-base">Pilih Gaya Sinematik</h3>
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
                key="vid-aspect-backdrop"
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
                    <h3 className="font-display font-bold text-base">Rasio Aspek Video</h3>
                    <button
                      type="button"
                      onClick={() => setAspectSheetOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {VIDEO_ASPECT_OPTIONS.map((opt) => {
                    const selected = aspectRatio === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          void triggerHapticLight(reducedMotion);
                          updateVideosHubDraft({ aspectRatio: opt.id });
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
                key="vid-format-backdrop"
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
                    <h3 className="font-display font-bold text-base">Format Video</h3>
                    <button
                      type="button"
                      onClick={() => setFormatSheetOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {VIDEO_FORMAT_OPTIONS.map((opt) => {
                    const selected = outputFormat === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          void triggerHapticLight(reducedMotion);
                          updateVideosHubDraft({ outputFormat: opt.id });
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
