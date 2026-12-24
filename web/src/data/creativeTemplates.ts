import type {
  EditorPinPoint,
  ImagesHubDraftState,
  VideosHubDraftState,
} from '../types/nawakai';

export type ImageCategory =
  | 'Unggulan'
  | 'Ubah Gaya'
  | 'Desain'
  | 'Visualisasikan'
  | 'Kreator'
  | 'Animasikan';

export const IMAGE_CATEGORIES: ImageCategory[] = [
  'Unggulan',
  'Ubah Gaya',
  'Desain',
  'Visualisasikan',
  'Kreator',
  'Animasikan',
];

export type VideoCategory = 'Semua' | 'Gaya' | 'Klip WebP' | 'Perayaan' | 'Kreator';

export const VIDEO_CATEGORIES: VideoCategory[] = [
  'Semua',
  'Gaya',
  'Klip WebP',
  'Perayaan',
  'Kreator',
];

export interface StylePresetOption {
  tag: string;
  label: string;
  promptHint: string;
  accentHex: string;
  skillId: string;
}

export const STYLE_PRESET_OPTIONS: StylePresetOption[] = [
  {
    tag: 'wrappedup',
    label: 'WrappedUp · Kain & Kemasan Estetik',
    promptHint: 'tekstur pembungkus estetik hangat dengan pencahayaan studio lembut',
    accentHex: '#F59E0B',
    skillId: 'skill-image-concept',
  },
  {
    tag: 'evergreenfable',
    label: 'EvergreenFable · Dongeng Ilustratif',
    promptHint: 'ilustrasi dongeng elegan bernuansa zamrud & emas lembut',
    accentHex: '#34D399',
    skillId: 'skill-image-concept',
  },
  {
    tag: 'batik-neon',
    label: 'Batik Neon · Nusantara Futuristik',
    promptHint: 'motif batik parang modern dengan cahaya neon cyan-amber sinematik',
    accentHex: '#22D3EE',
    skillId: 'skill-bahasa-daerah-walikan',
  },
  {
    tag: 'clay-3d',
    label: 'Clay 3D · Karakter Taktil',
    promptHint: 'figur 3D claymation lembut dengan pencahayaan studio hangat',
    accentHex: '#F472B6',
    skillId: 'skill-image-concept',
  },
  {
    tag: 'editorial-glass',
    label: 'Editorial Kaca · Tipografi Bersih',
    promptHint: 'geometris kaca buram modern bergaya poster editorial Swiss',
    accentHex: '#60A5FA',
    skillId: 'skill-copywriter',
  },
  {
    tag: 'arsitektur-tropis',
    label: 'Arsitektur Tropis · Golden Hour',
    promptHint: 'render arsitektur modern tropis dengan kayu jati dan cahaya sore',
    accentHex: '#FACC15',
    skillId: 'skill-image-concept',
  },
  {
    tag: 'studio-produk',
    label: 'Studio Produk · Podium Minimalis',
    promptHint: 'podium batu travertine krem dan bayangan dedaunan komersial crisp',
    accentHex: '#FB923C',
    skillId: 'skill-copywriter',
  },
  {
    tag: 'anime-sinematik',
    label: 'Anime Sinematik · Pencahayaan Dramatis',
    promptHint: 'ilustrasi anime layar lebar dengan rim light tajam dan langit dramatis',
    accentHex: '#C084FC',
    skillId: 'skill-image-concept',
  },
];

export interface ImageTemplateItem {
  id: string;
  category: ImageCategory;
  featured?: boolean;
  title: string;
  styleTag: string;
  skillId: string;
  actionVerb: string;
  subjectOptions: string[];
  defaultSubject: string;
  detailPlaceholder: string;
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

export const IMAGE_TEMPLATES: ImageTemplateItem[] = [
  {
    id: 'img-starter-idea',
    category: 'Unggulan',
    featured: true,
    title: 'Mulai dengan sebuah ide atau foto',
    styleTag: 'bebas',
    skillId: 'skill-image-concept',
    actionVerb: 'Buat',
    subjectOptions: ['gambar', 'poster', 'ilustrasi', 'potret', 'kartu'],
    defaultSubject: 'gambar',
    detailPlaceholder: 'tambahkan detail Anda',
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
    styleTag: 'batik-neon',
    skillId: 'skill-bahasa-daerah-walikan',
    actionVerb: 'Ubah gaya foto',
    subjectOptions: ['potret', 'busana', 'kartu', 'poster', 'sampul'],
    defaultSubject: 'potret',
    detailPlaceholder: 'tambahkan suasana atau warna',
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
    id: 'img-style-wrappedup',
    category: 'Ubah Gaya',
    featured: true,
    title: 'Ubah Gaya Foto @wrappedup',
    styleTag: 'wrappedup',
    skillId: 'skill-image-concept',
    actionVerb: 'Ubah gaya foto',
    subjectOptions: ['foto', 'potret', 'kartu ucapan', 'ilustrasi', 'kado'],
    defaultSubject: 'foto',
    detailPlaceholder: 'tambahkan detail Anda',
    needsPhoto: true,
    promptTemplate:
      'Ubah gaya foto dengan tekstur pembungkus artistik yang hangat, cahaya studio lembut, dan aksen emas elegan',
    recommendedRatio: '3:4',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(245, 158, 11, 0.30)',
    ambientTo: 'rgba(217, 119, 6, 0.18)',
    cardBg: 'linear-gradient(155deg, #271508 0%, #78350F 52%, #D97706 100%)',
    accentHex: '#FBBF24',
    artworkKind: 'studio_product',
  },
  {
    id: 'img-style-clay3d',
    category: 'Ubah Gaya',
    featured: true,
    title: 'Figur Claymation 3D Taktil',
    styleTag: 'clay-3d',
    skillId: 'skill-image-concept',
    actionVerb: 'Transformasikan',
    subjectOptions: ['karakter 3D', 'avatar', 'maskot', 'potret', 'adegan'],
    defaultSubject: 'karakter 3D',
    detailPlaceholder: 'tambahkan ekspresi atau latar',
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
    id: 'img-design-evergreen',
    category: 'Desain',
    featured: true,
    title: 'Kartu Ilustrasi @evergreenfable',
    styleTag: 'evergreenfable',
    skillId: 'skill-image-concept',
    actionVerb: 'Buat',
    subjectOptions: ['kartu', 'undangan', 'poster', 'sampul buku', 'ilustrasi'],
    defaultSubject: 'kartu',
    detailPlaceholder: 'tambahkan detail Anda',
    needsPhoto: false,
    promptTemplate:
      'Buat kartu bergaya dongeng ilustratif @evergreenfable dengan ornamen dedaunan zamrud, cahaya lentera keemasan, dan tipografi elegan',
    recommendedRatio: '3:4',
    recommendedFormat: 'image',
    ambientFrom: 'rgba(16, 185, 129, 0.30)',
    ambientTo: 'rgba(234, 179, 8, 0.18)',
    cardBg: 'linear-gradient(160deg, #064E3B 0%, #065F46 48%, #B45309 100%)',
    accentHex: '#34D399',
    artworkKind: 'editorial_glass',
  },
  {
    id: 'img-design-poster',
    category: 'Desain',
    featured: true,
    title: 'Poster Tipografi Kaca Modern',
    styleTag: 'editorial-glass',
    skillId: 'skill-copywriter',
    actionVerb: 'Desain',
    subjectOptions: ['poster', 'flyer', 'banner', 'kartu', 'sampul'],
    defaultSubject: 'poster',
    detailPlaceholder: 'tambahkan judul atau tema acara',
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
    skillId: 'skill-image-concept',
    actionVerb: 'Visualisasikan',
    subjectOptions: ['rumah tropis', 'kafe taman', 'interior', 'paviliun'],
    defaultSubject: 'rumah tropis',
    detailPlaceholder: 'tambahkan material atau waktu hari',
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
    styleTag: 'studio-produk',
    skillId: 'skill-copywriter',
    actionVerb: 'Tata foto',
    subjectOptions: ['produk', 'botol minuman', 'kemasan kopi', 'gadget'],
    defaultSubject: 'produk',
    detailPlaceholder: 'tambahkan properti atau latar podium',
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
    styleTag: 'anime-sinematik',
    skillId: 'skill-copywriter',
    actionVerb: 'Buat',
    subjectOptions: ['thumbnail', 'sampul video', 'poster kreator', 'banner'],
    defaultSubject: 'thumbnail',
    detailPlaceholder: 'tambahkan subjek & nuansa emosi',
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
    styleTag: 'editorial-glass',
    skillId: 'skill-image-concept',
    actionVerb: 'Visualisasikan',
    subjectOptions: ['diorama kota', 'stasiun kereta', 'kafe mini', 'taman'],
    defaultSubject: 'diorama kota',
    detailPlaceholder: 'tambahkan elemen arsitektur',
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
    styleTag: 'anime-sinematik',
    skillId: 'skill-image-concept',
    actionVerb: 'Animasikan',
    subjectOptions: ['klip loop WebP', 'potret hidup', 'poster gerak', 'karya cair'],
    defaultSubject: 'klip loop WebP',
    detailPlaceholder: 'tambahkan arah gerak',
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

export interface VideoTemplateItem {
  id: string;
  category: Exclude<VideoCategory, 'Semua'>;
  title: string;
  subtitle: string;
  styleTag: string;
  skillId: string;
  actionVerb: string;
  subjectOptions: string[];
  defaultSubject: string;
  detailPlaceholder: string;
  needsPhoto?: boolean;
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

export const VIDEO_TEMPLATES: VideoTemplateItem[] = [
  {
    id: 'vid-drone-bali',
    category: 'Gaya',
    title: 'Drone Sinematik Pagi Tropis',
    subtitle: 'Dolly-in lambat · kabut emas',
    styleTag: 'arsitektur-tropis',
    skillId: 'skill-image-concept',
    actionVerb: 'Buat klip video',
    subjectOptions: ['rekaman drone', 'teaser wisata', 'pembuka film', 'klip WebP'],
    defaultSubject: 'rekaman drone',
    detailPlaceholder: 'tambahkan lokasi atau suasana',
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
    styleTag: 'batik-neon',
    skillId: 'skill-image-concept',
    actionVerb: 'Animasikan adegan',
    subjectOptions: ['reel vertikal', 'potret berjalan', 'klip musik', 'adegan malam'],
    defaultSubject: 'reel vertikal',
    detailPlaceholder: 'tambahkan aksi subjek',
    needsPhoto: true,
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
    styleTag: 'editorial-glass',
    skillId: 'skill-image-concept',
    actionVerb: 'Buat',
    subjectOptions: ['loop WebP HD', 'latar gerak', 'ikon hidup', 'intro singkat'],
    defaultSubject: 'loop WebP HD',
    detailPlaceholder: 'tambahkan palet warna',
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
    styleTag: 'evergreenfable',
    skillId: 'skill-copywriter',
    actionVerb: 'Buat klip perayaan',
    subjectOptions: ['video ucapan', 'rekaman lentera', 'reel hangat', 'loop WebP'],
    defaultSubject: 'video ucapan',
    detailPlaceholder: 'tambahkan pesan atau momen',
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
    styleTag: 'studio-produk',
    skillId: 'skill-copywriter',
    actionVerb: 'Animasikan produk',
    subjectOptions: ['iklan produk', 'reel unboxing', 'klip 360', 'showcase'],
    defaultSubject: 'iklan produk',
    detailPlaceholder: 'tambahkan detail produk',
    needsPhoto: true,
    promptTemplate:
      'Orbit kamera halus 45 derajat mengelilingi perangkat flagship di meja kayu gelap minimalis, cahaya rim biru lembut menonjolkan tepi aluminium presisi',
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
    styleTag: 'wrappedup',
    skillId: 'skill-copywriter',
    actionVerb: 'Buat klip makro',
    subjectOptions: ['klip WebP HD', 'story kopi', 'reel kuliner', 'adegan pagi'],
    defaultSubject: 'klip WebP HD',
    detailPlaceholder: 'tambahkan aroma atau latar',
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

export const DEFAULT_IMAGE_SUBJECT_OPTIONS = ['kartu','undangan','poster','sampul buku','ilustrasi','gambar','potret'];

export function formatTemplateBadge(actionVerb: string, styleTag: string): string {
  const cleanVerb = actionVerb.trim() || 'Buat';
  const cleanTag = styleTag.trim().replace(/^@+/, '') || 'bebas';
  if (cleanTag === 'bebas') return cleanVerb;
  return `${cleanVerb} dengan @${cleanTag}`;
}

export function buildStructuredTemplatePrompt(params: {
  actionVerb?: string;
  subjectType: string;
  styleTag: string;
  detailText: string;
  basePromptTemplate?: string;
}): string {
  const verb = (params.actionVerb || 'Buat').trim();
  const subject = params.subjectType.trim() || 'gambar';
  const tag = params.styleTag.trim().replace(/^@+/, '');
  const detail = params.detailText.trim();
  const stylePreset = STYLE_PRESET_OPTIONS.find((s) => s.tag === tag);

  const stylePart = tag && tag !== 'bebas' ? ` bergaya @${tag}${stylePreset ? ` (${stylePreset.promptHint})` : ''}` : '';
  if (detail) {
    return `${verb} ${subject}${stylePart} dengan detail: ${detail}`;
  }
  if (params.basePromptTemplate?.trim()) {
    return `${params.basePromptTemplate.trim()} Subjek: ${subject}.${stylePart ? ` Gaya:${stylePart}.` : ''}`;
  }
  if (tag && tag !== 'bebas') {
    const hint = stylePreset ? ` — ${stylePreset.promptHint}` : '';
    return `${verb} ${subject} menggunakan gaya @${tag}${hint}`;
  }
  return `${verb} ${subject}`;
}

export function formatPinCoordinateInstruction(prompt: string, pins: EditorPinPoint[]): string {
  const clean = prompt.trim();
  if (!pins || pins.length === 0) return clean;
  const coords = pins
    .map((pin, idx) => {
      const x = Math.round(Math.max(0, Math.min(100, pin.xPct)));
      const y = Math.round(Math.max(0, Math.min(100, pin.yPct)));
      return `Titik #${idx + 1} (X:${x}%, Y:${y}%)`;
    })
    .join('; ');
  const base = clean || 'Perbaiki atau sempurnakan elemen pada area yang ditandai secara natural';
  return `${base}. Fokus penyuntingan tepat pada koordinat gambar berikut: ${coords}.`;
}

export function buildFallbackCinematicPrompt(
  prompt: string,
  aspectRatio: VideosHubDraftState['aspectRatio'],
  outputFormat: VideosHubDraftState['outputFormat']
): string {
  const fpsSpec =
    outputFormat === 'webp_clip' ? 'Seamless 60fps Loop · HD WebP' : '60fps · Ultra-HD MP4';
  return [
    `[JUDUL KONSEP]`,
    prompt.slice(0, 72),
    ``,
    `[SPESIFIKASI FRAME & FORMAT]`,
    `Rasio ${aspectRatio} / ${fpsSpec} · Depth of Field Sinematik (f/2.0)`,
    ``,
    `[ADEGAN UTAMA & GERAK KAMERA]`,
    `${prompt}. Kamera bergerak halus (smooth dolly-in & parallax ringan), fokus tajam pada subjek utama dengan latar belakang bergerak natural.`,
    ``,
    `[PENCAHAYAAN & WARNA]`,
    `Key light lembut dengan rim light kontras hangat-dingin, gradasi warna filmic modern tanpa grain berlebih.`,
    ``,
    `[AUDIO & RITME]`,
    `Ambience ruang halus, transisi ritmis tiap 1.8 detik, diakhiri hold bersih 0.8 detik untuk teks/CTA.`,
  ].join('\n');
}

export interface OrderedImageCarousel {
  items: ImageTemplateItem[];
  categoryStartIndices: Record<ImageCategory, number>;
  categoryCounts: Record<ImageCategory, number>;
}

export function buildOrderedImageCarousel(
  templates: readonly ImageTemplateItem[] = IMAGE_TEMPLATES,
  categories: readonly ImageCategory[] = IMAGE_CATEGORIES
): OrderedImageCarousel {
  const items: ImageTemplateItem[] = [];
  const categoryStartIndices = {} as Record<ImageCategory, number>;
  const categoryCounts = {} as Record<ImageCategory, number>;

  for (const cat of categories) {
    const matching = templates.filter((item) => item.category === cat);
    categoryStartIndices[cat] = items.length;
    categoryCounts[cat] = matching.length;
    items.push(...matching);
  }

  for (const item of templates) {
    if (!items.some((existing) => existing.id === item.id)) {
      items.push(item);
    }
  }

  return { items, categoryStartIndices, categoryCounts };
}

export function getImageCategoryProgress(
  carousel: OrderedImageCarousel,
  cardIndex: number
): { category: ImageCategory; indexInCategory: number; categoryTotal: number } {
  const clampedIdx = Math.max(0, Math.min(carousel.items.length - 1, cardIndex));
  const card = carousel.items[clampedIdx];
  if (!card) {
    return { category: 'Unggulan', indexInCategory: 0, categoryTotal: 1 };
  }
  const category = card.category;
  const start = carousel.categoryStartIndices[category] ?? 0;
  const total = Math.max(1, carousel.categoryCounts[category] ?? 1);
  return {
    category,
    indexInCategory: Math.max(0, clampedIdx - start),
    categoryTotal: total,
  };
}

export function stepCategoryBySwipe<T extends string>(
  categories: readonly T[],
  current: T,
  direction: 'prev' | 'next'
): T {
  const idx = categories.indexOf(current);
  if (idx === -1) return categories[0];
  const nextIdx =
    direction === 'next'
      ? Math.min(categories.length - 1, idx + 1)
      : Math.max(0, idx - 1);
  return categories[nextIdx];
}
