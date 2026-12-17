import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
  Camera,
  Check,
  Download,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Library,
  Loader2,
  Menu,
  Mic,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { BffApiError, bffClient, type BffImageArtifact } from '../services/bffClient';
import { useApp } from '../state/AppContext';
import type { ImagesHubDraftState } from '../types/nawakai';
import { downloadArtifactToDevice } from '../utils/downloadArtifact';
import { COPY } from '../utils/i18n';
import { copyTextSafely, triggerHapticLight } from '../utils/nativeBridge';
import { CameraCaptureModal } from './CameraCaptureModal';

type ImageCategory =
  | 'Unggulan'
  | 'Ubah Gaya'
  | 'Desain'
  | 'Visualisasikan'
  | 'Kreator'
  | 'Animasikan';

const IMAGE_CATEGORIES: ImageCategory[] = [
  'Unggulan',
  'Ubah Gaya',
  'Desain',
  'Visualisasikan',
  'Kreator',
  'Animasikan',
];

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
  { id: 'image', label: 'Gambar (PNG/WebP)', desc: 'Resolusi tinggi tajam tanpa kompresi berlebih' },
  { id: 'webp_anim', label: 'Animasi WebP', desc: 'Estetika gerak dinamis prioritas WebP HD' },
];

interface ImageTemplateItem {
  id: string;
  category: Exclude<ImageCategory, 'Unggulan'>;
  featured?: boolean;
  title: string;
  styleTag: string;
  needsPhoto?: boolean;
  promptTemplate: string;
  recommendedRatio: ImagesHubDraftState['aspectRatio'];
  recommendedFormat: ImagesHubDraftState['outputFormat'];
  ambientFrom: string;
  ambientTo: string;
  cardBg: string;
  accentHex: string;
  artworkKind:
    | 'starter'
    | 'batik_neon'
    | 'clay_3d'
    | 'editorial_glass'
    | 'arch_blueprint'
    | 'creator_thumb'
    | 'kinetic_loop'
    | 'studio_product'
    | 'isometric_world';
}

const IMAGE_TEMPLATES: ImageTemplateItem[] = [
  {
    id: 'img-starter-idea',
    category: 'Desain',
    featured: true,
    title: 'Mulai dengan sebuah ide atau foto',
    styleTag: 'bebas',
    needsPhoto: false,
    promptTemplate: '',
    recommendedRatio: '1:1',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(59, 130, 246, 0.28)',
    ambientTo: 'rgba(139, 92, 246, 0.16)',
    cardBg: 'linear-gradient(155deg, #0F172A 0%, #1E293B 45%, #312E81 100%)',
    accentHex: '#60A5FA',
    artworkKind: 'starter',
  },
  {
    id: 'img-style-cyberbatik',
    category: 'Ubah Gaya',
    featured: true,
    title: 'Batik Futuristik & Cahaya Neon',
    styleTag: 'batik-neon-editorial',
    needsPhoto: true,
    promptTemplate:
      'Ubah gaya foto ini dengan sentuhan motif batik parang modern, pencahayaan neon cyan-amber sinematik, detail tekstur kain ultra-tajam',
    recommendedRatio: '3:4',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(6, 182, 212, 0.30)',
    ambientTo: 'rgba(245, 158, 11, 0.18)',
    cardBg: 'linear-gradient(160deg, #0B192C 0%, #114B5F 52%, #9A3412 100%)',
    accentHex: '#22D3EE',
    artworkKind: 'batik_neon',
  },
  {
    id: 'img-style-clay3d',
    category: 'Ubah Gaya',
    featured: true,
    title: 'Figur Claymation 3D Taktil',
    styleTag: 'clay-3d-taktil',
    needsPhoto: true,
    promptTemplate:
      'Transformasikan subjek foto menjadi karakter 3D claymation lembut, pencahayaan studio hangat, depth of field dangkal, tekstur matte premium',
    recommendedRatio: '1:1',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(244, 114, 182, 0.28)',
    ambientTo: 'rgba(251, 146, 60, 0.18)',
    cardBg: 'linear-gradient(155deg, #4C1D95 0%, #9D174D 55%, #EA580C 100%)',
    accentHex: '#F472B6',
    artworkKind: 'clay_3d',
  },
  {
    id: 'img-design-poster',
    category: 'Desain',
    featured: true,
    title: 'Poster Tipografi Kaca Modern',
    styleTag: 'editorial-glass-poster',
    promptTemplate:
      'Desain poster pameran teknologi minimalis dengan bentuk geometris kaca buram, gradien biru kobalt ke zamrud, komposisi tipografi Swiss yang bersih',
    recommendedRatio: '9:16',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(16, 185, 129, 0.28)',
    ambientTo: 'rgba(37, 99, 235, 0.20)',
    cardBg: 'linear-gradient(165deg, #064E3B 0%, #0F766E 48%, #1D4ED8 100%)',
    accentHex: '#34D399',
    artworkKind: 'editorial_glass',
  },
  {
    id: 'img-vis-arch',
    category: 'Visualisasikan',
    featured: true,
    title: 'Visualisasi Arsitektur Tropis',
    styleTag: 'arsitektur-tropis',
    promptTemplate:
      'Render arsitektur rumah modern tropis dengan kayu jati, kolam pantul air tenang, pencahayaan golden hour sore, kaca penuh tanpa bingkai',
    recommendedRatio: '16:9',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(234, 179, 8, 0.26)',
    ambientTo: 'rgba(22, 163, 74, 0.18)',
    cardBg: 'linear-gradient(160deg, #1C1917 0%, #3F3D2A 50%, #14532D 100%)',
    accentHex: '#FACC15',
    artworkKind: 'arch_blueprint',
  },
  {
    id: 'img-creator-pack',
    category: 'Kreator',
    featured: true,
    title: 'Foto Produk Studio Minimalis',
    styleTag: 'studio-produk-bersih',
    needsPhoto: true,
    promptTemplate:
      'Tempatkan produk ini di atas podium batu travertine krem dengan bayangan dedaunan tropis lembut dan pencahayaan komersial crisp',
    recommendedRatio: '3:4',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(249, 115, 22, 0.26)',
    ambientTo: 'rgba(217, 119, 6, 0.16)',
    cardBg: 'linear-gradient(155deg, #292524 0%, #78350F 55%, #B45309 100%)',
    accentHex: '#FB923C',
    artworkKind: 'studio_product',
  },
  {
    id: 'img-creator-thumb',
    category: 'Kreator',
    title: 'Sampul Konten Kontras Tinggi',
    styleTag: 'thumbnail-ekspresif',
    promptTemplate:
      'Ilustrasi sampul kreator digital bergaya editorial berani, rim light ungu elektrik, kedalaman ruang dramatis, ruang negatif rapi untuk judul',
    recommendedRatio: '16:9',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(168, 85, 247, 0.30)',
    ambientTo: 'rgba(59, 130, 246, 0.18)',
    cardBg: 'linear-gradient(160deg, #1E1B4B 0%, #6D28D9 52%, #2563EB 100%)',
    accentHex: '#C084FC',
    artworkKind: 'creator_thumb',
  },
  {
    id: 'img-vis-iso',
    category: 'Visualisasikan',
    title: 'Diorama Kota Isometrik Malam',
    styleTag: 'isometrik-diorama',
    promptTemplate:
      'Diorama isometrik 3D stasiun kereta modern di tengah taman hijau malam hari, lampu hangat jendela menyala, detail miniatur presisi',
    recommendedRatio: '1:1',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(56, 189, 248, 0.28)',
    ambientTo: 'rgba(79, 70, 229, 0.20)',
    cardBg: 'linear-gradient(155deg, #090D16 0%, #1E3A8A 52%, #0284C7 100%)',
    accentHex: '#38BDF8',
    artworkKind: 'isometric_world',
  },
  {
    id: 'img-anim-webp',
    category: 'Animasikan',
    featured: true,
    title: 'Klip Loop Kinetik WebP HD',
    styleTag: 'gerak-webp-hd',
    promptTemplate:
      'Karya seni cair iridescent bergerak halus dalam loop futuristik, partikel cahaya melayang lembut, warna indigo dan turquoise bercahaya',
    recommendedRatio: '9:16',
    recommendedFormat: 'webp_anim',
    ambientFrom: 'rgba(45, 212, 191, 0.30)',
    ambientTo: 'rgba(99, 102, 241, 0.22)',
    cardBg: 'linear-gradient(160deg, #042F2E 0%, #0F766E 45%, #4338CA 100%)',
    accentHex: '#2DD4BF',
    artworkKind: 'kinetic_loop',
  },
];

const STYLE_CYCLE = [
  'batik-neon-editorial',
  'clay-3d-taktil',
  'editorial-glass-poster',
  'arsitektur-tropis',
  'cat-air-lembut',
  'anime-sinematik',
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
    library,
    addLibraryItem,
    settings,
    imagesHubDraft,
    updateImagesHubDraft,
    registerBackInterceptor,
    showToast,
  } = useApp();

  const t = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';

  const activeCategory = imagesHubDraft.activeCategory || 'Unggulan';
  const promptText = imagesHubDraft.draftPrompt || '';
  const aspectRatio = imagesHubDraft.aspectRatio || '1:1';
  const outputFormat = imagesHubDraft.outputFormat || 'image';

  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [attachedImage, setAttachedImage] = useState<{
    name: string;
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [isComposerFocused, setIsComposerFocused] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [libraryPickerOpen, setLibraryPickerOpen] = useState(false);
  const [aspectSheetOpen, setAspectSheetOpen] = useState(false);
  const [formatSheetOpen, setFormatSheetOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedArtifact, setGeneratedArtifact] = useState<BffImageArtifact | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const visibleTemplates = useMemo(() => {
    if (activeCategory === 'Unggulan') {
      return IMAGE_TEMPLATES.filter((item) => item.featured || item.id === 'img-starter-idea');
    }
    const starter = IMAGE_TEMPLATES[0];
    const matching = IMAGE_TEMPLATES.filter(
      (item) => item.id !== starter.id && item.category === activeCategory
    );
    return [starter, ...matching];
  }, [activeCategory]);

  const activeTemplate = useMemo(() => {
    if (imagesHubDraft.activeTemplateId) {
      return IMAGE_TEMPLATES.find((item) => item.id === imagesHubDraft.activeTemplateId) ?? null;
    }
    return visibleTemplates[activeCardIndex] ?? visibleTemplates[0] ?? null;
  }, [imagesHubDraft.activeTemplateId, visibleTemplates, activeCardIndex]);

  const activeCarouselCard = visibleTemplates[activeCardIndex] ?? visibleTemplates[0] ?? IMAGE_TEMPLATES[0];

  // Predictive Back closes top overlays in strict stack priority
  useEffect(() => {
    return registerBackInterceptor(() => {
      if (lightboxOpen) {
        setLightboxOpen(false);
        return true;
      }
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
    lightboxOpen,
    cameraModalOpen,
    libraryPickerOpen,
    aspectSheetOpen,
    formatSheetOpen,
    attachSheetOpen,
  ]);

  // Auto-grow textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(132, Math.max(40, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
  }, [promptText]);

  const scrollToCard = useCallback((idx: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(visibleTemplates.length - 1, idx));
    const card = el.children[clamped] as HTMLElement | undefined;
    if (card) {
      card.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    setActiveCardIndex(clamped);
  }, [visibleTemplates.length, reducedMotion]);

  const handleCarouselScroll = () => {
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
    if (bestIdx !== activeCardIndex) {
      setActiveCardIndex(bestIdx);
    }
  };

  useEffect(() => {
    setActiveCardIndex(0);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [activeCategory]);

  const handleSelectFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Pilih berkas gambar (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setAttachedImage({
        name: file.name,
        base64: result,
        mimeType: file.type || 'image/png',
        previewUrl: result,
      });
      setAttachSheetOpen(false);
      setCameraModalOpen(false);
      setLibraryPickerOpen(false);
      showToast(`Foto "${file.name}" terpasang.`);
    };
    reader.readAsDataURL(file);
  }, [showToast]);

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
    updateImagesHubDraft({
      activeTemplateId: item.id,
      draftPrompt: item.promptTemplate,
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
    const shareText = item.promptTemplate || item.title;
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
      showToast('Prompt template disalin untuk dibagikan.');
    }
  };

  const handleGenerate = useCallback(async (overrideText?: string) => {
    const cleanPrompt = (overrideText ?? promptText).trim();
    if (!cleanPrompt || isGenerating) return;
    void triggerHapticLight(reducedMotion);
    setErrorMsg(null);
    setIsGenerating(true);

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const result = attachedImage
        ? await bffClient.editImage(
            {
              prompt: cleanPrompt,
              imageBase64: attachedImage.base64,
              mimeType: attachedImage.mimeType,
              aspectRatio,
              format: outputFormat,
            },
            ctrl.signal
          )
        : await bffClient.generateImage(
            {
              prompt: cleanPrompt,
              aspectRatio,
              format: outputFormat,
            },
            ctrl.signal
          );

      const img = result.image;
      setGeneratedArtifact(img);
      const previewSrc = img.previewDataUrl || bffClient.resolveDownloadUrl(img.previewUrl);
      const downloadSrc = bffClient.resolveDownloadUrl(img.downloadUrl);

      addLibraryItem({
        title: `Gambar: ${cleanPrompt.slice(0, 42)}`,
        kind: 'image',
        sourceSurface: 'Ngobrol',
        sizeLabel: `${img.sizeLabel} · ${aspectRatio}`,
        content: cleanPrompt,
        previewUrl: previewSrc,
        downloadUrl: downloadSrc,
        mimeType: img.mimeType,
      });

      showToast(
        isEn ? 'Image generated & saved to Library.' : 'Gambar selesai dibuat & tersimpan di Pustaka.'
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      const msg =
        err instanceof BffApiError
          ? err.message
          : 'Koneksi layanan gambar bermasalah. Silakan coba lagi.';
      setErrorMsg(msg);
      showToast(msg);
    } finally {
      setIsGenerating(false);
    }
  }, [promptText, isGenerating, reducedMotion, attachedImage, aspectRatio, outputFormat, addLibraryItem, showToast, isEn]);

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
        updateImagesHubDraft({ draftPrompt: next });
        void handleGenerate(next);
      }
    },
    onInfoToast: showToast,
  });

  const libraryImages = useMemo(
    () => library.filter((item) => item.kind === 'image' && (item.previewUrl || item.downloadUrl)),
    [library]
  );

  const activeImageSrc = generatedArtifact
    ? generatedArtifact.previewDataUrl || bffClient.resolveDownloadUrl(generatedArtifact.previewUrl)
    : null;

  return (
    <div
      style={{ backgroundColor: 'var(--md-background)', color: 'var(--md-on-background)' }}
      className="relative flex flex-col flex-1 h-full min-h-0 overflow-hidden select-none"
    >
      {/* Dual-Layer GPU Ambient Color Backdrop (0px blur overhead, opacity-only 420ms crossfade) */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at 50% 28%, ${activeCarouselCard.ambientFrom}, ${activeCarouselCard.ambientTo} 48%, transparent 78%)`,
          opacity: 1,
        }}
        className="nawak-ambient-layer"
      />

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
            {(promptText.length > 0 || generatedArtifact || attachedImage) && (
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  setAttachedImage(null);
                  setGeneratedArtifact(null);
                  setErrorMsg(null);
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

        {/* Category Pill Tabs with Expressive Sliding Indicator */}
        <div
          data-no-drawer-swipe="true"
          className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-6xl mx-auto pb-0.5"
        >
          {IMAGE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  updateImagesHubDraft({ activeCategory: cat });
                }}
                style={{
                  color: active ? 'var(--md-on-primary-container)' : 'var(--md-on-surface-variant)',
                }}
                className="relative min-h-[38px] px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 touch-manipulation transition-colors duration-150"
              >
                {active && (
                  <motion.span
                    layoutId="images-category-pill"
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

      {/* Main Scrollable Stage */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden nawak-scroll-160hz pb-44">
        <div className="max-w-6xl mx-auto pt-4 space-y-5">
          {/* Generated Image Showcase OR Active Loading State */}
          {(isGenerating || generatedArtifact || errorMsg) && (
            <div className="px-4 sm:px-6">
              {isGenerating ? (
                <div
                  style={{
                    backgroundColor: 'var(--md-surface-container)',
                    borderColor: 'var(--md-outline-variant)',
                  }}
                  className="max-w-xl mx-auto rounded-[28px] border p-5 flex items-center gap-4 shadow-sm"
                >
                  <div
                    style={{
                      backgroundColor: 'var(--md-primary-container)',
                      color: 'var(--md-on-primary-container)',
                    }}
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  >
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-sm">
                      {attachedImage ? 'Menyunting & mengubah gaya foto...' : 'Merender visual HD...'}
                    </div>
                    <p
                      style={{ color: 'var(--md-on-surface-variant)' }}
                      className="text-xs mt-0.5 truncate"
                    >
                      Rasio {aspectRatio} · {outputFormat === 'webp_anim' ? 'Animasi WebP' : 'Gambar HD'}
                    </p>
                  </div>
                </div>
              ) : errorMsg ? (
                <div
                  style={{
                    backgroundColor: 'var(--md-error-container)',
                    color: 'var(--md-on-error-container)',
                  }}
                  className="max-w-xl mx-auto rounded-[24px] p-4 flex items-center justify-between gap-3"
                >
                  <span className="text-xs sm:text-sm font-medium">{errorMsg}</span>
                  <button
                    type="button"
                    onClick={() => void handleGenerate()}
                    className="min-h-[38px] px-3.5 rounded-full bg-black/15 text-xs font-semibold shrink-0"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : (
                generatedArtifact &&
                activeImageSrc && (
                  <div
                    style={{
                      backgroundColor: 'var(--md-surface-container)',
                      borderColor: 'var(--md-outline-variant)',
                    }}
                    className="max-w-xl mx-auto rounded-[28px] border overflow-hidden shadow-md"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="relative block w-full bg-black/20 overflow-hidden group"
                    >
                      <img
                        src={activeImageSrc}
                        alt={generatedArtifact.prompt}
                        className="w-full max-h-[360px] object-contain mx-auto"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/55 text-white text-[11px] font-medium">
                        {generatedArtifact.aspectRatio || aspectRatio} · {generatedArtifact.sizeLabel}
                      </span>
                    </button>
                    <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                      <p
                        style={{ color: 'var(--md-on-surface-variant)' }}
                        className="text-xs line-clamp-2 flex-1 min-w-[180px]"
                      >
                        {generatedArtifact.prompt}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (!activeImageSrc) return;
                            setAttachedImage({
                              name: generatedArtifact.title,
                              base64: activeImageSrc,
                              mimeType: generatedArtifact.mimeType,
                              previewUrl: activeImageSrc,
                            });
                            showToast('Dipasang sebagai foto referensi untuk disunting.');
                          }}
                          style={{
                            backgroundColor: 'var(--md-surface-container-high)',
                            color: 'var(--md-on-surface)',
                          }}
                          className="min-h-[40px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void downloadArtifactToDevice({
                              url:
                                generatedArtifact.previewDataUrl ||
                                bffClient.resolveDownloadUrl(generatedArtifact.downloadUrl),
                              fileName: generatedArtifact.title,
                              mimeType: generatedArtifact.mimeType,
                              onToast: showToast,
                            });
                          }}
                          style={{
                            backgroundColor: 'var(--md-primary)',
                            color: 'var(--md-on-primary)',
                          }}
                          className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* Horizontal Snap Carousel with ~12% Side Peek */}
          <div className="space-y-2.5">
            <div className="px-4 sm:px-6 flex items-center justify-between">
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-xs font-semibold tracking-wide"
              >
                {activeCategory === 'Unggulan' ? 'Inspirasi & Template Pilihan' : `Koleksi ${activeCategory}`}
              </span>
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="text-[11px] font-mono tabular-nums"
              >
                {activeCardIndex + 1} / {visibleTemplates.length}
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
                    }}
                    className="nawak-snap-card relative shrink-0 w-[76vw] max-w-[304px] sm:w-[292px] aspect-[3/4] rounded-[28px] overflow-hidden shadow-xl cursor-pointer text-white text-left flex flex-col justify-between p-4"
                  >
                    {/* Crisp SVG Vector Artwork Layer (No External Stock Images, Zero Blur Overhead) */}
                    <div className="pointer-events-none absolute inset-0">
                      {renderTemplateArtwork(item.artworkKind, item.accentHex)}
                    </div>

                    {/* Top-Left Category Pill */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/15 text-[11px] font-semibold tracking-wide">
                        {item.id === 'img-starter-idea' ? 'Bebas' : item.category}
                      </span>
                      {item.recommendedFormat === 'webp_anim' && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-400/25 border border-teal-200/30 text-[10px] font-semibold">
                          WebP
                        </span>
                      )}
                    </div>

                    {/* Bottom-Left Title & Bottom-Right Share CTA */}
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
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Bagikan</span>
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

      {/* Floating Bottom Prompt Capsule (v4) + Interactive Tappable Chips & Aspect/Format Pills */}
      <div className="nawak-composer-dock">
        <div className="nawak-composer-shell max-w-3xl mx-auto flex flex-col gap-2">
          {/* Interactive Template Chips Bar */}
          {activeTemplate && activeTemplate.id !== 'img-starter-idea' && (
            <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar px-1">
              {activeTemplate.needsPhoto && !attachedImage && (
                <button
                  type="button"
                  onClick={() => {
                    void triggerHapticLight(reducedMotion);
                    setAttachSheetOpen(true);
                  }}
                  style={{
                    backgroundColor: 'var(--md-secondary-container)',
                    color: 'var(--md-on-secondary-container)',
                  }}
                  className="min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 shadow-xs m3-pressable touch-manipulation"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>tambahkan foto</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  void triggerHapticLight(reducedMotion);
                  const currentIdx = STYLE_CYCLE.indexOf(activeTemplate.styleTag);
                  const nextStyle = STYLE_CYCLE[(currentIdx + 1) % STYLE_CYCLE.length];
                  const nextPrompt = promptText.includes('@')
                    ? promptText.replace(/@[a-z0-9-]+/i, `@${nextStyle}`)
                    : `${promptText.trim()} @${nextStyle}`.trim();
                  updateImagesHubDraft({ draftPrompt: nextPrompt });
                  showToast(`Gaya diatur ke @${nextStyle}`);
                }}
                style={{
                  backgroundColor: 'var(--md-primary-container)',
                  color: 'var(--md-on-primary-container)',
                }}
                className="min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 shrink-0 shadow-xs m3-pressable touch-manipulation"
              >
                <Sparkles className="w-3 h-3" />
                <span>@{activeTemplate.styleTag}</span>
              </button>
            </div>
          )}

          {/* 2 Settings Dropdown Pills (Aspect Ratio & Format) — Visible on Focus/Edit or Active Draft */}
          {(isComposerFocused || promptText.length > 0 || attachedImage !== null) && (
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
                <span>{outputFormat === 'webp_anim' ? 'Animasi WebP' : 'Gambar HD'}</span>
              </button>
            </div>
          )}

          {/* Composer Row: Detached '+' Outside Left + Solid Capsule */}
          <div className="flex items-end gap-2.5 w-full min-w-0">
            <button
              type="button"
              onClick={() => {
                void triggerHapticLight(reducedMotion);
                setAttachSheetOpen((prev) => !prev);
              }}
              aria-label="Lampirkan gambar"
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
              {/* Removable Chips inside Capsule */}
              {(attachedImage || (activeTemplate && activeTemplate.id !== 'img-starter-idea')) && (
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
                      onClick={() => updateImagesHubDraft({ activeTemplateId: null })}
                      aria-label="Hapus mode gambar"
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
              )}

              <div className="flex items-end gap-1.5 w-full min-w-0">
                <div className="relative flex-1 min-w-0">
                  {promptText.length === 0 && !isDictating && (
                    <span
                      aria-hidden="true"
                      className="nawak-composer-placeholder pointer-events-none absolute overflow-hidden"
                    >
                      <span className="block w-full truncate">
                        {isEn ? 'Describe the image to create or edit...' : 'Deskripsikan gambar yang ingin dibuat...'}
                      </span>
                    </span>
                  )}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={isDictating ? liveTranscript || promptText : promptText}
                    onChange={(e) => updateImagesHubDraft({ draftPrompt: e.target.value })}
                    onKeyDown={(e) => {
                      if ((settings.enterToSend && e.key === 'Enter' && !e.shiftKey) || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
                        e.preventDefault();
                        void handleGenerate();
                      }
                    }}
                    placeholder=""
                    aria-label="Prompt pembuatan gambar"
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

                  {isGenerating ? (
                    <button
                      type="button"
                      onClick={() => {
                        abortRef.current?.abort();
                        setIsGenerating(false);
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
                        void handleGenerate();
                      }}
                      aria-label="Buat gambar"
                      style={{
                        backgroundColor: promptText.trim()
                          ? 'var(--md-primary)'
                          : 'var(--md-surface-container-highest)',
                        color: promptText.trim() ? 'var(--md-on-primary)' : 'var(--md-on-surface-variant)',
                      }}
                      className="w-[42px] h-[42px] rounded-full inline-flex items-center justify-center shadow-sm disabled:opacity-50 m3-pressable touch-manipulation"
                    >
                      <ArrowUp className="w-5 h-5 stroke-[2.25]" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden File Input for Gallery */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectFile(f);
          e.target.value = '';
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
        onCaptureFile={handleSelectFile}
        onFallbackInput={() => galleryInputRef.current?.click()}
      />

      {/* Portaled Bottom Sheets (Attach / Aspect Ratio / Format / Library / Lightbox) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {attachSheetOpen && (
              <motion.div
                key="img-attach-backdrop"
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
                    paddingBottom: 'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
                  }}
                  className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base">Pilih Sumber Foto</h3>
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
                        galleryInputRef.current?.click();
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
                    paddingBottom: 'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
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
                    paddingBottom: 'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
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

            {libraryPickerOpen && (
              <motion.div
                key="img-library-backdrop"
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
                    paddingBottom: 'calc(1.25rem + max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)))',
                  }}
                  className="w-full max-w-md max-h-[70vh] rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between shrink-0">
                    <h3 className="font-display font-bold text-base">Pilih dari Pustaka</h3>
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
                        Belum ada gambar tersimpan di Pustaka.
                      </p>
                    ) : (
                      libraryImages.map((item) => {
                        const src = item.previewUrl || bffClient.resolveDownloadUrl(item.downloadUrl || '');
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setAttachedImage({
                                name: item.title,
                                base64: src,
                                mimeType: item.mimeType || 'image/png',
                                previewUrl: src,
                              });
                              setLibraryPickerOpen(false);
                              showToast(`"${item.title}" dipasang.`);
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

            {lightboxOpen && generatedArtifact && activeImageSrc && (
              <motion.div
                key="img-lightbox"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxOpen(false)}
                className="fixed inset-0 z-[130] bg-black/95 flex flex-col justify-between p-4"
              >
                <div
                  style={{
                    paddingTop: 'calc(max(env(safe-area-inset-top, 0px), var(--native-nav-top, 0px)))',
                  }}
                  className="flex items-center justify-between gap-2 text-white"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    className="w-11 h-11 rounded-full bg-white/15 inline-flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void downloadArtifactToDevice({
                        url:
                          generatedArtifact.previewDataUrl ||
                          bffClient.resolveDownloadUrl(generatedArtifact.downloadUrl),
                        fileName: generatedArtifact.title,
                        mimeType: generatedArtifact.mimeType,
                        onToast: showToast,
                      });
                    }}
                    className="min-h-[44px] px-4 rounded-full bg-white text-black text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh HD</span>
                  </button>
                </div>
                <div className="flex-1 min-h-0 flex items-center justify-center py-4">
                  <img
                    src={activeImageSrc}
                    alt={generatedArtifact.prompt}
                    onClick={(e) => e.stopPropagation()}
                    className="max-w-full max-h-full object-contain rounded-2xl"
                  />
                </div>
                <p className="text-center text-white/80 text-xs max-w-xl mx-auto line-clamp-2 pb-safe">
                  {generatedArtifact.prompt}
                </p>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
