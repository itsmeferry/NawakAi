export type MediaIntent = 'generate' | 'reframe_aspect_ratio' | 'edit_image' | 'generate_video';
export type ImageAspectRatio = '1:1' | '9:16' | '3:4' | '4:3' | '16:9';
export type ImageWorkflowMode = 'generate' | 'edit' | 'reframe_aspect_ratio';

export interface ImageDimensions {
  width: number;
  height: number;
  size: string;
}

export interface ReframedImageResult {
  dataUrl: string;
  mimeType: 'image/png';
  width: number;
  height: number;
  sizeBytes: number;
  sizeLabel: string;
  aspectRatio: ImageAspectRatio;
  fitMode: 'pad_blur' | 'cover';
}

export const ASPECT_RATIO_DIMENSIONS: Record<ImageAspectRatio, ImageDimensions> = {
  '1:1': { width: 1024, height: 1024, size: '1024x1024' },
  '9:16': { width: 576, height: 1024, size: '576x1024' },
  '16:9': { width: 1024, height: 576, size: '1024x576' },
  '3:4': { width: 768, height: 1024, size: '768x1024' },
  '4:3': { width: 1024, height: 768, size: '1024x768' },
};

export function mapAspectRatioToDimensions(aspectRatio?: ImageAspectRatio): ImageDimensions {
  if (aspectRatio && aspectRatio in ASPECT_RATIO_DIMENSIONS) {
    return ASPECT_RATIO_DIMENSIONS[aspectRatio];
  }
  return ASPECT_RATIO_DIMENSIONS['1:1'];
}

export function extractRequestedAspectRatio(
  prompt: string,
  fallback?: ImageAspectRatio
): ImageAspectRatio | undefined {
  const lower = prompt.toLowerCase();
  const explicit = lower.match(/\b(9\s*[:/x]\s*16|16\s*[:/x]\s*9|3\s*[:/x]\s*4|4\s*[:/x]\s*3|1\s*[:/x]\s*1)\b/);
  if (explicit) {
    const normalized = explicit[1].replace(/\s+/g, '').replace(/[\/x]/g, ':');
    if (
      normalized === '9:16' ||
      normalized === '16:9' ||
      normalized === '3:4' ||
      normalized === '4:3' ||
      normalized === '1:1'
    ) {
      return normalized;
    }
  }
  if (/\b(story|stories|reel|reels|shorts|tiktok|vertikal|portrait|potret)\b/.test(lower)) {
    return '9:16';
  }
  if (/\b(landscape|horizontal|widescreen|youtube|thumbnail|banner|lebar)\b/.test(lower)) {
    return '16:9';
  }
  if (/\b(persegi|kotak|square|feed\s+1:1)\b/.test(lower)) {
    return '1:1';
  }
  return fallback;
}

const NON_MEDIA_GUARD_RE =
  /\b(website|web|html|aplikasi|app|player|android|react|kotlin|komponen|kode|script|apa itu|jelaskan|bagaimana cara|tutorial)\b/i;

const VIDEO_INTENT_RE =
  /\b(buat|buatkan|bikin|bikinkan|generate|create|render|jadikan|ubah\s+(?:jadi|menjadi))\s+(?:sebuah\s+|gambar\s+ini\s+(?:jadi|menjadi)\s+)?(video|klip|reel|reels|shorts|animasi\s+video|motion\s+video)\b/i;

const REFRAME_CUE_RE =
  /\b(rasio|aspect\s*ratio|ratio|reframe|resize|crop|potong|bingkai|frame|bingkainya|sesuaikan\s+(?:komposisi|bingkai|ukuran|rasio)|ubah\s+(?:ukuran|dimensi|rasio|bingkai|orientasi)|ganti\s+(?:ukuran|dimensi|rasio|orientasi)|jadikan\s+(?:ukuran|rasio|vertikal|portrait|landscape|horizontal|persegi|kotak|square|story|reel|reels|shorts|wallpaper)|9\s*[:/x]\s*16|16\s*[:/x]\s*9|3\s*[:/x]\s*4|4\s*[:/x]\s*3|1\s*[:/x]\s*1)\b/i;

const SEMANTIC_EDIT_RE =
  /\b(ganti\s+(?:warna|baju|pakaian|latar|background|rambut|wajah|langit|objek|teks|tulisan|gaya)|ubah\s+(?:warna|baju|pakaian|latar|background|rambut|wajah|langit|objek|teks|tulisan|gaya|style|pencahayaan|suasana)|hapus|hilangkan|remove|erase|delete|tambah|tambahkan|sisipkan|add|restyle|filter|kartun|anime|cyberpunk|realistis|cat\s+air|watercolor|hitam\s+putih|monokrom|senyum|perbaiki\s+(?:wajah|warna|cahaya|noise|blur)|upscale|inpaint)\b|(?:^|\s)@[a-z0-9][a-z0-9_-]*\b/i;

const GENERAL_EDIT_VERB_RE =
  /\b(edit|sunting|ubah|ganti|hapus|hilangkan|tambah|tambahkan|perbaiki|restyle|modifikasi|poles)\b/i;

export function classifyMediaIntent(params: {
  prompt: string;
  hasReferenceImage: boolean;
  requestedMode?: ImageWorkflowMode;
}): MediaIntent {
  const cleaned = (params.prompt || '')
    .replace(/(?:^|\s)@(?:buatgambar|buatvideo)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lower = cleaned.toLowerCase();

  if (params.requestedMode === 'reframe_aspect_ratio' && params.hasReferenceImage) {
    return 'reframe_aspect_ratio';
  }

  if (!NON_MEDIA_GUARD_RE.test(lower) && VIDEO_INTENT_RE.test(lower)) {
    return 'generate_video';
  }

  if (params.hasReferenceImage) {
    const hasReframeCue = REFRAME_CUE_RE.test(lower);
    const hasSemanticEdit = SEMANTIC_EDIT_RE.test(lower);

    if (hasReframeCue && !hasSemanticEdit) {
      return 'reframe_aspect_ratio';
    }
    if (params.requestedMode === 'edit' || hasSemanticEdit || GENERAL_EDIT_VERB_RE.test(lower)) {
      return 'edit_image';
    }
    return 'edit_image';
  }

  if (params.requestedMode === 'edit') {
    return 'edit_image';
  }

  return 'generate';
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar sumber untuk penyesuaian rasio.'));
    img.src = src;
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Geometri crop-tengah (cover): rect sumber terbesar dengan rasio tujuan,
 * terpusat, sehingga hasil mengisi penuh frame tanpa bar blur.
 */
export function computeCoverCropRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): CoverCropRect {
  const targetRatio = dstW / dstH;
  const srcRatio = srcW / srcH;
  if (srcRatio > targetRatio) {
    const sw = Math.round(srcH * targetRatio);
    return { sx: Math.round((srcW - sw) / 2), sy: 0, sw, sh: srcH };
  }
  const sh = Math.round(srcW / targetRatio);
  return { sx: 0, sy: Math.round((srcH - sh) / 2), sw: srcW, sh };
}

/**
 * Mengubah rasio aspek gambar. Default 'cover': foto mengisi penuh frame
 * (crop tengah, tanpa bar blur). 'pad_blur' hanya bila pengguna eksplisit
 * memilih mempertahankan seluruh subjek dengan latar blur.
 */
export async function reframeImageDataUrlToAspectRatio(
  src: string,
  aspectRatio: ImageAspectRatio,
  fitMode: 'pad_blur' | 'cover' = 'cover'
): Promise<ReframedImageResult> {
  if (typeof document === 'undefined') {
    throw new Error('Penyesuaian rasio gambar hanya tersedia di lingkungan browser.');
  }
  const dims = mapAspectRatioToDimensions(aspectRatio);
  const img = await loadImageElement(src);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error('Dimensi gambar sumber tidak valid.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tidak dapat membuat kanvas untuk menyesuaikan rasio gambar.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (fitMode === 'cover') {
    const rect = computeCoverCropRect(srcW, srcH, dims.width, dims.height);
    ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, dims.width, dims.height);
  } else {
    // 1. Soft blurred cover background matching source palette
    ctx.fillStyle = '#0b0c0f';
    ctx.fillRect(0, 0, dims.width, dims.height);
    const bgScale = Math.max(dims.width / srcW, dims.height / srcH) * 1.12;
    const bgW = srcW * bgScale;
    const bgH = srcH * bgScale;
    ctx.save();
    ctx.filter = 'blur(28px) brightness(0.62) saturate(1.1)';
    ctx.drawImage(img, (dims.width - bgW) / 2, (dims.height - bgH) / 2, bgW, bgH);
    ctx.restore();

    // 2. Subtle dark vignette for crisp edge separation
    const vig = ctx.createRadialGradient(
      dims.width / 2,
      dims.height / 2,
      Math.min(dims.width, dims.height) * 0.25,
      dims.width / 2,
      dims.height / 2,
      Math.max(dims.width, dims.height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, dims.width, dims.height);

    // 3. Draw 100% intact original image centered (contain fit)
    const fgScale = Math.min(dims.width / srcW, dims.height / srcH);
    const fgW = srcW * fgScale;
    const fgH = srcH * fgScale;
    ctx.drawImage(img, (dims.width - fgW) / 2, (dims.height - fgH) / 2, fgW, fgH);
  }

  const dataUrl = canvas.toDataURL('image/png');
  const sizeBytes = estimateDataUrlBytes(dataUrl);
  const sizeLabel = `${(sizeBytes / 1024).toFixed(1)} KB`;
  return {
    dataUrl,
    mimeType: 'image/png',
    width: dims.width,
    height: dims.height,
    sizeBytes,
    sizeLabel,
    aspectRatio,
    fitMode,
  };
}

/** HD nyata di perangkat: upscale 2x (maks sisi 2048) + penajaman ringan. */
export async function enhanceImageDataUrlHd(src: string): Promise<ReframedImageResult> {
  if (typeof document === 'undefined') throw new Error('HD hanya tersedia di browser.');
  const img = await loadImageElement(src);
  const srcW = img.naturalWidth || img.width; const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) throw new Error('Dimensi gambar tidak valid.');
  const scale = Math.min(2, 2048 / Math.max(srcW, srcH));
  const width = Math.round(srcW * Math.max(1, scale)); const height = Math.round(srcH * Math.max(1, scale));
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Kanvas tidak tersedia.');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'contrast(1.04) saturate(1.05) brightness(1.01)';
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/png'); const sizeBytes = estimateDataUrlBytes(dataUrl);
  return { dataUrl, mimeType: 'image/png', width, height, sizeBytes, sizeLabel: `${(sizeBytes/1024).toFixed(1)} KB`, aspectRatio: '1:1', fitMode: 'cover' };
}
