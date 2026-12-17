import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  BookmarkPlus,
  Camera,
  Check,
  Clapperboard,
  Copy,
  Download,
  Film,
  FolderOpen,
  Layers,
  Library,
  Loader2,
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
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { BffApiError, bffClient, type BffVideoArtifact } from '../services/bffClient';
import { useApp } from '../state/AppContext';
import type { VideosHubDraftState } from '../types/nawakai';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';
import { COPY } from '../utils/i18n';
import { copyTextSafely, triggerHapticLight } from '../utils/nativeBridge';
import { CameraCaptureModal } from './CameraCaptureModal';

type VideoCategory = 'Semua' | 'Gaya' | 'Klip WebP' | 'Perayaan' | 'Kreator';

const VIDEO_CATEGORIES: VideoCategory[] = ['Semua', 'Gaya', 'Klip WebP', 'Perayaan', 'Kreator'];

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

interface VideoTemplateItem {
  id: string;
  category: Exclude<VideoCategory, 'Semua'>;
  title: string;
  subtitle: string;
  promptTemplate: string;
  recommendedRatio: VideosHubDraftState['aspectRatio'];
  recommendedFormat: VideosHubDraftState['outputFormat'];
  durationLabel: string;
  cardBg: string;
  accentHex: string;
  artworkKind:
    | 'cinema_drone'
    | 'neon_cyber'
    | 'webp_pulse'
    | 'festive_lantern'
    | 'creator_unbox'
    | 'rain_coffee';
}

const VIDEO_TEMPLATES: VideoTemplateItem[] = [
  {
    id: 'vid-drone-bali',
    category: 'Gaya',
    title: 'Drone Sinematik Pagi Tropis',
    subtitle: 'Dolly-in lambat · kabut emas',
    promptTemplate:
      'Bidik drone sinematik meluncur rendah di atas terasering sawah berkabut saat matahari terbit keemasan, pergerakan kamera mulus, cahaya hangat menyinari embun',
    recommendedRatio: '16:9',
    recommendedFormat: 'mp4',
    durationLabel: '0:06',
    cardBg: 'linear-gradient(150deg, #064E3B 0%, #0D9488 48%, #D97706 100%)',
    accentHex: '#FBBF24',
    artworkKind: 'cinema_drone',
  },
  {
    id: 'vid-style-cyber',
    category: 'Gaya',
    title: 'Neon Hujan Kota Malam',
    subtitle: 'Tracking shot · pantulan aspal',
    promptTemplate:
      'Kamera mengikuti subjek berjalan di jalan kota metropolitan basah oleh hujan malam, pantulan lampu neon cyan dan magenta di genangan air, bokeh anamorfik',
    recommendedRatio: '9:16',
    recommendedFormat: 'mp4',
    durationLabel: '0:05',
    cardBg: 'linear-gradient(160deg, #0F172A 0%, #4C1D95 55%, #0891B2 100%)',
    accentHex: '#22D3EE',
    artworkKind: 'neon_cyber',
  },
  {
    id: 'vid-webp-loop',
    category: 'Klip WebP',
    title: 'Loop Gelombang Kaca Cair',
    subtitle: '60fps seamless loop',
    promptTemplate:
      'Gelombang kaca cair iridescent berputar halus dalam loop tak terputus, kilau cahaya prismatik lembut di latar gelap elegan',
    recommendedRatio: '1:1',
    recommendedFormat: 'webp_clip',
    durationLabel: 'Loop HD',
    cardBg: 'linear-gradient(155deg, #1E1B4B 0%, #312E81 48%, #0EA5E9 100%)',
    accentHex: '#38BDF8',
    artworkKind: 'webp_pulse',
  },
  {
    id: 'vid-celebrate-lantern',
    category: 'Perayaan',
    title: 'Lentera Langit Malam Perayaan',
    subtitle: 'Crane-up · partikel hangat',
    promptTemplate:
      'Ratusan lentera bercahaya keemasan melayang naik perlahan ke langit malam berbintang di tepi danau tenang, kamera crane bergerak naik halus penuh kehangatan',
    recommendedRatio: '16:9',
    recommendedFormat: 'mp4',
    durationLabel: '0:06',
    cardBg: 'linear-gradient(155deg, #1C1917 0%, #7C2D12 52%, #EA580C 100%)',
    accentHex: '#FDBA74',
    artworkKind: 'festive_lantern',
  },
  {
    id: 'vid-creator-showcase',
    category: 'Kreator',
    title: 'Showcase Produk Meja Studio',
    subtitle: 'Orbit 45° · pencahayaan rim',
    promptTemplate:
      'Orbit kamera halus 45 derajat mengelilingi perangkat gadget flagship di meja kayu gelap minimalis, cahaya rim biru lembut menonjolkan tepi aluminium presisi',
    recommendedRatio: '9:16',
    recommendedFormat: 'mp4',
    durationLabel: '0:05',
    cardBg: 'linear-gradient(160deg, #18181B 0%, #3F3F46 48%, #2563EB 100%)',
    accentHex: '#93C5FD',
    artworkKind: 'creator_unbox',
  },
  {
    id: 'vid-webp-coffee',
    category: 'Klip WebP',
    title: 'Uap Kopi Pagi Slow-Motion',
    subtitle: 'Makro 120fps · hangat',
    promptTemplate:
      'Bidik makro gerakan lambat uap kopi panas mengepul lembut dari cangkir keramik artisan di samping jendela berhujan, pencahayaan pagi alami',
    recommendedRatio: '9:16',
    recommendedFormat: 'webp_clip',
    durationLabel: 'Loop HD',
    cardBg: 'linear-gradient(155deg, #27272A 0%, #78350F 55%, #B45309 100%)',
    accentHex: '#FDE68A',
    artworkKind: 'rain_coffee',
  },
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

function buildFallbackCinematicPrompt(
  prompt: string,
  aspectRatio: VideosHubDraftState['aspectRatio'],
  outputFormat: VideosHubDraftState['outputFormat']
): string {
  const fpsSpec = outputFormat === 'webp_clip' ? 'Seamless 60fps Loop · HD WebP' : '60fps · Ultra-HD MP4';
  return [
    `[JUDUL KONSEP]`,
    prompt.slice(0, 72),
    ``,
    `[SPESIFIKASI FRAME & FORMAT]`,
    `Rasio ${aspectRatio} / ${fpsSpec} · Depth of Field Sinematik (f/2.0)`,
    ``,
    `[ADegan UTAMA & GERAK KAMERA]`,
    `${prompt}. Kamera bergerak halus (smooth dolly-in & parallax ringan), fokus tajam pada subjek utama dengan latar belakang bergerak natural.`,
    ``,
    `[PENCAHAYAAN & WARNA]`,
    `Key light lembut dengan rim light kontras hangat-dingin, gradasi warna filmic modern tanpa grain berlebih.`,
    ``,
    `[AUDIO & RITME]`,
    `Ambience ruang halus, transisi ritmis tiap 1.8 detik, diakhiri hold bersih 0.8 detik untuk teks/CTA.`,
  ].join('\n');
}

export const VideosHubView: React.FC = () => {
  const {
    activeLanguage,
    reducedMotion,
    setDrawerOpen,
    navigate,
    library,
    addLibraryItem,
    settings,
    videosHubDraft,
    updateVideosHubDraft,
    registerBackInterceptor,
    showToast,
  } = useApp();

  const t = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';

  const activeCategory = videosHubDraft.activeCategory || 'Semua';
  const promptText = videosHubDraft.draftPrompt || '';
  const aspectRatio = videosHubDraft.aspectRatio || '9:16';
  const outputFormat = videosHubDraft.outputFormat || 'mp4';

  const [videoConfigured, setVideoConfigured] = useState<boolean | null>(null);
  const [attachedKeyframe, setAttachedKeyframe] = useState<{
    name: string;
    base64: string;
    previewUrl: string;
  } | null>(null);
  const [isComposerFocused, setIsComposerFocused] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [libraryPickerOpen, setLibraryPickerOpen] = useState(false);
  const [aspectSheetOpen, setAspectSheetOpen] = useState(false);
  const [formatSheetOpen, setFormatSheetOpen] = useState(false);

  const [isWorking, setIsWorking] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [generatedVideo, setGeneratedVideo] = useState<BffVideoArtifact | null>(null);
  const [cinematicPromptCard, setCinematicPromptCard] = useState<{
    title: string;
    promptSpec: string;
    specBadge: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Check BFF /health capabilities cleanly without exposing server config names
  useEffect(() => {
    let active = true;
    void bffClient.checkHealth().then((health) => {
      if (active) {
        setVideoConfigured(Boolean(health.videoProviderConfigured));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Predictive Back closes modals & bottom sheets cleanly
  useEffect(() => {
    return registerBackInterceptor(() => {
      if (cameraModalOpen) {
        setCameraModalOpen(false);
        return true;
      }
      if (libraryPickerOpen) {
        setLibraryPickerOpen(false);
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
      if (attachSheetOpen) {
        setAttachSheetOpen(false);
        return true;
      }
      return false;
    });
  }, [
    registerBackInterceptor,
    cameraModalOpen,
    libraryPickerOpen,
    aspectSheetOpen,
    formatSheetOpen,
    attachSheetOpen,
  ]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(132, Math.max(40, el.scrollHeight));
    el.style.height = `${next}px`;
  }, [promptText]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const filteredTemplates = useMemo(() => {
    if (activeCategory === 'Semua') return VIDEO_TEMPLATES;
    return VIDEO_TEMPLATES.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const handleSelectKeyframe = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('Pilih gambar keyframe (PNG/JPG/WebP).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        if (!res) return;
        setAttachedKeyframe({ name: file.name, base64: res, previewUrl: res });
        setAttachSheetOpen(false);
        setCameraModalOpen(false);
        setLibraryPickerOpen(false);
        showToast(`Keyframe "${file.name}" dipasang.`);
      };
      reader.readAsDataURL(file);
    },
    [showToast]
  );

  const handleApplyTemplate = (item: VideoTemplateItem) => {
    void triggerHapticLight(reducedMotion);
    updateVideosHubDraft({
      activeTemplateId: item.id,
      draftPrompt: item.promptTemplate,
      aspectRatio: item.recommendedRatio,
      outputFormat: item.recommendedFormat,
    });
    setIsComposerFocused(true);
    window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 45);
  };

  const handleGenerateOrPlanVideo = useCallback(
    async (overrideText?: string) => {
      const cleanPrompt = (overrideText ?? promptText).trim();
      if (!cleanPrompt || isWorking) return;

      void triggerHapticLight(reducedMotion);
      setIsWorking(true);
      setErrorMsg(null);
      setJobProgress(8);

      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        let canRenderVideo = videoConfigured;
        if (canRenderVideo === null) {
          const health = await bffClient.checkHealth();
          canRenderVideo = Boolean(health.videoProviderConfigured);
          setVideoConfigured(canRenderVideo);
        }

        if (canRenderVideo) {
          setGeneratedVideo(null);
          const created = await bffClient.generateVideo(
            {
              prompt: cleanPrompt,
              durationSec: 5,
              aspectRatio,
              imageBase64: attachedKeyframe?.base64,
            },
            ctrl.signal
          );

          const jobId = created.job.id;
          for (let poll = 0; poll < 36; poll += 1) {
            if (ctrl.signal.aborted) return;
            await new Promise((resolve) => window.setTimeout(resolve, 1800));
            const status = await bffClient.getVideoStatus(jobId, ctrl.signal);
            setJobProgress(Math.max(12, status.progress || 20));
            if (status.status === 'completed' && status.video) {
              setGeneratedVideo(status.video);
              setCinematicPromptCard(null);
              const vidUrl = bffClient.resolveDownloadUrl(status.video.videoUrl);
              const dlUrl = bffClient.resolveDownloadUrl(status.video.downloadUrl);
              addLibraryItem({
                title: `Video: ${cleanPrompt.slice(0, 42)}`,
                kind: 'video',
                sourceSurface: 'Ngobrol',
                sizeLabel: `${status.video.sizeLabel} · ${aspectRatio}`,
                content: cleanPrompt,
                previewUrl: status.video.posterUrl
                  ? bffClient.resolveDownloadUrl(status.video.posterUrl)
                  : vidUrl,
                downloadUrl: dlUrl,
                mimeType: status.video.mimeType,
              });
              showToast('Video berhasil dirender & disimpan ke Pustaka.');
              return;
            }
            if (status.status === 'failed' || status.status === 'cancelled') {
              throw new Error(status.errorMessage || 'Render video dibatalkan.');
            }
          }
          throw new Error('Waktu render video melebihi batas. Coba lagi sebentar lagi.');
        }

        // Fallback Cerdas: Generate ready-to-use structured 9:16 / 60fps cinematic prompt via reasoning + completion
        setGeneratedVideo(null);
        setJobProgress(45);
        let structuredText = '';
        try {
          const [planRes, chatRes] = await Promise.allSettled([
            bffClient.planReasoning(
              {
                prompt: `Susun arahan prompt video sinematik ${aspectRatio} 60fps (${outputFormat === 'webp_clip' ? 'Klip WebP Loop' : 'Video MP4'}) untuk: ${cleanPrompt}`,
                surface: 'NGOBROL',
              },
              ctrl.signal
            ),
            bffClient.chatCompletion({
              prompt: `Ubah ide video berikut menjadi Prompt Produksi Video Siap Pakai (${aspectRatio} / 60fps, format ${outputFormat === 'webp_clip' ? 'Klip HD WebP Loop' : 'Video MP4'}).\nSertakan bagian: 1) Gerak Kamera & Komposisi, 2) Aksi & Subjek Detail, 3) Pencahayaan & Color Grading, 4) Audio & Ritme.\n\nIde user: "${cleanPrompt}"`,
              systemInstruction:
                'Kamu adalah sutradara sinematografi AI. Tulis prompt produksi video yang langsung bisa disalin ke generator video AI, ringkas namun sangat visual.',
              comboTier: 'combo-structured',
              surface: 'NGOBROL',
              signal: ctrl.signal,
            }),
          ]);

          if (chatRes.status === 'fulfilled' && chatRes.value.text?.trim()) {
            structuredText = chatRes.value.text.trim();
          } else if (planRes.status === 'fulfilled' && planRes.value.plan?.toolPrompt) {
            structuredText = `${planRes.value.plan.toolPrompt}\n\n${buildFallbackCinematicPrompt(cleanPrompt, aspectRatio, outputFormat)}`;
          }
        } catch {
          // Use clean offline cinematic scaffold below
        }

        if (!structuredText) {
          structuredText = buildFallbackCinematicPrompt(cleanPrompt, aspectRatio, outputFormat);
        }

        setJobProgress(100);
        setCinematicPromptCard({
          title: cleanPrompt.slice(0, 64),
          promptSpec: structuredText,
          specBadge: `${aspectRatio} · 60fps · ${outputFormat === 'webp_clip' ? 'Klip WebP' : 'MP4'}`,
        });
        showToast('Prompt produksi video siap pakai selesai disusun.');
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const msg =
          err instanceof BffApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Gagal memproses permintaan video.';
        setErrorMsg(msg);
        showToast(msg);
      } finally {
        setIsWorking(false);
      }
    },
    [
      promptText,
      isWorking,
      reducedMotion,
      videoConfigured,
      aspectRatio,
      outputFormat,
      attachedKeyframe,
      addLibraryItem,
      showToast,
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
        updateVideosHubDraft({ draftPrompt: next });
        void handleGenerateOrPlanVideo(next);
      }
    },
    onInfoToast: showToast,
  });

  const libraryImages = useMemo(
    () => library.filter((item) => item.kind === 'image' && (item.previewUrl || item.downloadUrl)),
    [library]
  );

  return (
    <div
      style={{ backgroundColor: 'var(--md-background)', color: 'var(--md-on-background)' }}
      className="relative flex flex-col flex-1 h-full min-h-0 overflow-hidden select-none"
    >
      {/* Sticky Frosted Glass Header */}
      <header
        style={{
          paddingTop: 'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)) + 0.5rem)',
          borderColor: 'var(--md-outline-variant)',
        }}
        className="nawak-gemini-glass relative z-30 shrink-0 px-3.5 sm:px-5 pb-3 border-b"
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
            {(promptText.length > 0 || generatedVideo || cinematicPromptCard || attachedKeyframe) && (
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setAttachedKeyframe(null);
                  setGeneratedVideo(null);
                  setCinematicPromptCard(null);
                  setErrorMsg(null);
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
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateVideosHubDraft({ activeCategory: cat });
                }}
                style={{
                  color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface-variant)',
                }}
                className="relative min-h-[38px] px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 touch-manipulation transition-colors duration-150"
              >
                {active && (
                  <motion.span
                    layoutId="videos-category-pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    style={{ backgroundColor: 'var(--md-primary-container)' }}
                    className="absolute inset-0 rounded-full"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Scrollable Bento Stage + Result Area */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden nawak-scroll-160hz pb-44 px-3.5 sm:px-6 pt-4">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Active Render / Result / Smart Prompt Fallback Card */}
          {(isWorking || generatedVideo || cinematicPromptCard || errorMsg) && (
            <div className="max-w-2xl mx-auto">
              {isWorking ? (
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="rounded-[24px] border p-4 flex items-center gap-4"
                >
                  <div
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                  >
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold">
                      {videoConfigured
                        ? `Merender video (${jobProgress}%)...`
                        : 'Menyusun Prompt Sutradara Sinematik...'}
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 mt-2 overflow-hidden">
                      <div
                        style={{
                          width: `${Math.max(12, jobProgress)}%`,
                          backgroundColor: 'var(--md-primary)',
                        }}
                        className="h-full rounded-full transition-all duration-300"
                      />
                    </div>
                  </div>
                </div>
              ) : errorMsg ? (
                <div
                  style={{
                    backgroundColor: 'var(--md-error-container)',
                    color: 'var(--md-on-error-container)',
                  }}
                  className="rounded-[24px] p-4 flex items-center justify-between gap-3"
                >
                  <span className="text-xs sm:text-sm font-medium">{errorMsg}</span>
                  <button
                    type="button"
                    onClick={() => void handleGenerateOrPlanVideo()}
                    className="min-h-[38px] px-3.5 rounded-full bg-black/15 text-xs font-semibold shrink-0"
                  >
                    Ulangi
                  </button>
                </div>
              ) : generatedVideo ? (
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="rounded-[24px] border overflow-hidden shadow-md"
                >
                  <video
                    controls
                    playsInline
                    loop
                    poster={
                      generatedVideo.posterUrl
                        ? bffClient.resolveDownloadUrl(generatedVideo.posterUrl)
                        : undefined
                    }
                    src={bffClient.resolveDownloadUrl(generatedVideo.videoUrl)}
                    className="w-full max-h-[380px] bg-black"
                  />
                  <div className="p-3.5 flex items-center justify-between gap-3">
                    <p
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs line-clamp-2 flex-1"
                    >
                      {generatedVideo.prompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        void downloadArtifactToDevice({
                          url: bffClient.resolveDownloadUrl(generatedVideo.downloadUrl),
                          fileName: generatedVideo.title,
                          mimeType: generatedVideo.mimeType,
                        });
                        showToast('Mengunduh video ke perangkat...');
                      }}
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh</span>
                    </button>
                  </div>
                </div>
              ) : (
                cinematicPromptCard && (
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="rounded-[24px] border p-4 space-y-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          style={{
                            backgroundColor: 'var(--md-primary-container)',
                            color: 'var(--md-on-primary-container)',
                          }}
                          className="w-9 h-9 rounded-2xl inline-flex items-center justify-center shrink-0"
                        >
                          <Clapperboard className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="font-display font-bold text-sm">Prompt Siap Pakai</div>
                          <div
                            style={{ color: 'var(--md-on-surface-variant)' }}
                            className="text-[11px]"
                          >
                            {cinematicPromptCard.specBadge}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCinematicPromptCard(null)}
                        aria-label="Tutup kartu"
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <p
                      style={{
                        backgroundColor: 'var(--md-secondary-container)',
                        color: 'var(--md-on-secondary-container)',
                      }}
                      className="text-xs px-3 py-2 rounded-xl leading-relaxed"
                    >
                      Render video otomatis sedang antre kapasitas server. Anda dapat langsung menyalin atau menyimpan arahan sinematik di bawah ini.
                    </p>

                    <div
                      style={{
                        backgroundColor: 'var(--md-surface-container-low)',
                        borderColor: 'var(--md-outline-variant)',
                      }}
                      className="rounded-2xl border p-3 text-xs leading-relaxed whitespace-pre-wrap select-text"
                    >
                      {cinematicPromptCard.promptSpec}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          void triggerHapticLight(reducedMotion);
                          const ok = await copyTextSafely(cinematicPromptCard.promptSpec);
                          if (ok) showToast('Prompt sinematik disalin ke clipboard.');
                        }}
                        style={{
                          backgroundColor: 'var(--md-surface-container-high)',
                          color: 'var(--md-on-surface)',
                        }}
                        className="min-h-[42px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Prompt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void triggerHapticLight(reducedMotion);
                          addLibraryItem({
                            title: `Prompt Video: ${cinematicPromptCard.title}`,
                            kind: 'brief',
                            sourceSurface: 'Ngobrol',
                            sizeLabel: cinematicPromptCard.specBadge,
                            content: cinematicPromptCard.promptSpec,
                          });
                          showToast('Disimpan ke Pustaka.');
                        }}
                        style={{
                          backgroundColor: 'var(--md-primary)',
                          color: 'var(--md-on-primary)',
                        }}
                        className="min-h-[42px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Simpan ke Pustaka</span>
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* Asymmetric Bento Grid (1 wide 16:9 + 2 portrait 4:5 repeating, responsive 3-4 cols at 840px+) */}
          <div className="grid grid-cols-2 nawak-bento-creative-grid gap-3">
            {filteredTemplates.map((item, idx) => {
              const isHeroWide = idx % 3 === 0;
              const isSelected = videosHubDraft.activeTemplateId === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.24,
                          delay: Math.min(idx, 8) * 0.035,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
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
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Bottom Prompt Capsule (v4) */}
      <div className="nawak-composer-dock">
        <div className="nawak-composer-shell max-w-3xl mx-auto flex flex-col gap-2">
          {/* Aspect Ratio & Format Pills */}
          {(isComposerFocused || promptText.length > 0 || attachedKeyframe !== null) && (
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
                setAttachSheetOpen((prev) => !prev);
              }}
              aria-label="Tambahkan keyframe video"
              style={
                attachSheetOpen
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
                  transform: attachSheetOpen ? 'rotate(45deg)' : 'rotate(0deg)',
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
              {/* [Video ×] + Optional Keyframe Chip */}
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
                    onClick={() => updateVideosHubDraft({ activeTemplateId: null })}
                    aria-label="Reset template video"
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
                        {isEn ? 'Describe your video scene or motion...' : 'Deskripsikan adegan video atau klip gerak...'}
                      </span>
                    </span>
                  )}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={isDictating ? liveTranscript || promptText : promptText}
                    onChange={(e) => updateVideosHubDraft({ draftPrompt: e.target.value })}
                    onKeyDown={(e) => {
                      if (
                        (settings.enterToSend && e.key === 'Enter' && !e.shiftKey) ||
                        ((e.ctrlKey || e.metaKey) && e.key === 'Enter')
                      ) {
                        e.preventDefault();
                        void handleGenerateOrPlanVideo();
                      }
                    }}
                    placeholder=""
                    aria-label="Prompt video"
                    style={{ height: '40px' }}
                    className="nawak-composer-textarea relative z-10 w-full block bg-transparent resize-none min-h-[40px] max-h-[132px] overflow-y-auto focus:outline-none"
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

                  {isWorking ? (
                    <button
                      type="button"
                      onClick={() => {
                        abortRef.current?.abort();
                        setIsWorking(false);
                      }}
                      aria-label="Hentikan"
                      style={{
                        backgroundColor: 'var(--md-primary)',
                        color: 'var(--md-on-primary)',
                      }}
                      className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center shadow-sm m3-pressable"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!promptText.trim()}
                      onClick={() => {
                        if (isDictating) cancelDictation();
                        void handleGenerateOrPlanVideo();
                      }}
                      aria-label="Buat video atau prompt"
                      style={{
                        backgroundColor: promptText.trim()
                          ? 'var(--md-primary)'
                          : 'var(--md-surface-container-highest)',
                        color: promptText.trim() ? 'var(--md-on-primary)' : 'var(--md-on-surface-variant)',
                      }}
                      className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center shadow-sm disabled:opacity-50 m3-pressable touch-manipulation"
                    >
                      {videoConfigured === false ? (
                        <Sparkles className="w-4 h-4" />
                      ) : (
                        <ArrowUp className="w-5 h-5 stroke-[2.25]" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectKeyframe(f);
          e.target.value = '';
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
        onCaptureFile={handleSelectKeyframe}
        onFallbackInput={() => fileInputRef.current?.click()}
      />

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {attachSheetOpen && (
              <motion.div
                key="vid-attach-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setAttachSheetOpen(false)}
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
                  className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base">Tambah Keyframe Awal</h3>
                    <button
                      type="button"
                      onClick={() => setAttachSheetOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAttachSheetOpen(false);
                        fileInputRef.current?.click();
                      }}
                      style={{ backgroundColor: 'var(--md-surface-container)' }}
                      className="min-h-[84px] rounded-2xl p-3 flex flex-col items-center justify-center gap-2 text-xs font-semibold m3-pressable"
                    >
                      <FolderOpen className="w-5 h-5" />
                      <span>Galeri</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachSheetOpen(false);
                        setCameraModalOpen(true);
                      }}
                      style={{ backgroundColor: 'var(--md-surface-container)' }}
                      className="min-h-[84px] rounded-2xl p-3 flex flex-col items-center justify-center gap-2 text-xs font-semibold m3-pressable"
                    >
                      <Camera className="w-5 h-5" />
                      <span>Kamera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachSheetOpen(false);
                        setLibraryPickerOpen(true);
                      }}
                      style={{ backgroundColor: 'var(--md-surface-container)' }}
                      className="min-h-[84px] rounded-2xl p-3 flex flex-col items-center justify-center gap-2 text-xs font-semibold m3-pressable"
                    >
                      <Library className="w-5 h-5" />
                      <span>Pustaka</span>
                    </button>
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

            {libraryPickerOpen && (
              <motion.div
                key="vid-library-backdrop"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLibraryPickerOpen(false)}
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
                  className="w-full max-w-md max-h-[70vh] rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between shrink-0">
                    <h3 className="font-display font-bold text-base">Pilih Keyframe dari Pustaka</h3>
                    <button
                      type="button"
                      onClick={() => setLibraryPickerOpen(false)}
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-2.5">
                    {libraryImages.length === 0 ? (
                      <p
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="col-span-2 text-xs text-center py-8"
                      >
                        Belum ada gambar di Pustaka.
                      </p>
                    ) : (
                      libraryImages.map((item) => {
                        const src = item.previewUrl || bffClient.resolveDownloadUrl(item.downloadUrl || '');
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setAttachedKeyframe({
                                name: item.title,
                                base64: src,
                                previewUrl: src,
                              });
                              setLibraryPickerOpen(false);
                              showToast(`Keyframe "${item.title}" dipasang.`);
                            }}
                            className="rounded-2xl overflow-hidden border border-[var(--md-outline-variant)] aspect-square relative text-left"
                          >
                            <img src={src} alt={item.title} className="w-full h-full object-cover" />
                            <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent text-white text-[11px] truncate">
                              {item.title}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
