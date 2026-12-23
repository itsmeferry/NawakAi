import { resolveBffMediaUrl } from '../services/bffClient';
import { copyTextSafely } from './nativeBridge';

/**
 * Converts a media URL (data:, blob:, relative /api/bff/..., or remote URL) into a base64 Data URL
 * suitable for iterative server-side image editing.
 */
export async function resolveImageUrlToDataUrl(url: string): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new Error('Gambar sumber tidak tersedia.');
  }
  if (trimmed.startsWith('data:')) {
    const match = trimmed.match(/^data:([^;]+);base64,/i);
    return {
      dataUrl: trimmed,
      mimeType: match?.[1] || 'image/png',
    };
  }

  const resolved = resolveBffMediaUrl(trimmed);
  try {
    const res = await fetch(resolved);
    if (res.ok) {
      const blob = await res.blob();
      const mimeType = blob.type || 'image/png';
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('Gagal membaca data gambar.'));
        };
        reader.onerror = () => reject(new Error('Gagal membaca blob gambar.'));
        reader.readAsDataURL(blob);
      });
      return { dataUrl, mimeType };
    }
  } catch {
    // Fall back to canvas conversion below if CORS blocks fetch
  }

  return await new Promise<{ dataUrl: string; mimeType: string }>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 768;
        canvas.height = img.naturalHeight || 768;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Kanvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        resolve({ dataUrl, mimeType: 'image/png' });
      } catch {
        reject(new Error('Tidak dapat mengonversi gambar sumber untuk diedit.'));
      }
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar sumber.'));
    img.src = resolved;
  });
}

/**
 * Samples the average dominant color of an image for ambient editor backdrop tinting.
 */
export async function extractDominantColorHex(url: string): Promise<string> {
  if (typeof document === 'undefined' || !url.trim()) return '#173A5E';
  const resolved = url.startsWith('data:') || url.startsWith('blob:') ? url : resolveBffMediaUrl(url);
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 8;
        canvas.height = 8;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('#173A5E');
          return;
        }
        ctx.drawImage(img, 0, 0, 8, 8);
        const data = ctx.getImageData(0, 0, 8, 8).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 40) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        if (count === 0) {
          resolve('#173A5E');
          return;
        }
        const toHex = (v: number) =>
          Math.max(12, Math.min(220, Math.round(v / count)))
            .toString(16)
            .padStart(2, '0');
        resolve(`#${toHex(r)}${toHex(g)}${toHex(b)}`);
      } catch {
        resolve('#173A5E');
      }
    };
    img.onerror = () => resolve('#173A5E');
    img.src = resolved;
  });
}

/**
 * Copies media image to system clipboard (PNG bitmap when supported, otherwise clean URL/label fallback).
 */
export async function copyMediaToClipboard(opts: {
  url: string;
  fallbackText?: string;
  isVideo?: boolean;
}): Promise<'image' | 'text' | 'failed'> {
  const resolved = opts.url.startsWith('data:') || opts.url.startsWith('blob:')
    ? opts.url
    : resolveBffMediaUrl(opts.url);

  if (
    !opts.isVideo &&
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const { dataUrl } = await resolveImageUrlToDataUrl(resolved);
      const res = await fetch(dataUrl);
      const rawBlob = await res.blob();
      const pngBlob =
        rawBlob.type === 'image/png'
          ? rawBlob
          : await new Promise<Blob>((resolve, reject) => {
              const img = new Image();
              img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || 512;
                canvas.height = img.naturalHeight || 512;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                  reject(new Error('No canvas context'));
                  return;
                }
                ctx.drawImage(img, 0, 0);
                canvas.toBlob((out) => {
                  if (out) resolve(out);
                  else reject(new Error('Blob conversion failed'));
                }, 'image/png');
              };
              img.onerror = () => reject(new Error('Image decode failed'));
              img.src = dataUrl;
            });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      return 'image';
    } catch {
      // Fall back to copying URL or label below
    }
  }

  const textTarget =
    opts.fallbackText?.trim() ||
    (!resolved.startsWith('data:') ? resolved : 'Media buatan NawakAi');
  const copied = await copyTextSafely(textTarget);
  return copied ? 'text' : 'failed';
}

/**
 * Shares media file via native Web Share API Level 2 (File share) or falls back to link/text share or clipboard.
 */
export async function shareMediaAsset(opts: {
  url: string;
  title: string;
  mimeType?: string;
}): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const resolved = opts.url.startsWith('data:') || opts.url.startsWith('blob:')
    ? opts.url
    : resolveBffMediaUrl(opts.url);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const res = await fetch(resolved);
      if (res.ok) {
        const blob = await res.blob();
        const mime = opts.mimeType || blob.type || 'image/png';
        const ext = mime.includes('mp4') ? 'mp4' : mime.includes('webp') ? 'webp' : 'png';
        const file = new File([blob], `${opts.title.replace(/[^a-z0-9-_]+/gi, '_') || 'nawak-media'}.${ext}`, {
          type: mime,
        });
        const navShare = navigator as Navigator & {
          canShare?: (data: ShareData) => boolean;
        };
        if (typeof navShare.canShare === 'function' && navShare.canShare({ files: [file] })) {
          await navigator.share({ title: opts.title, files: [file] });
          return 'shared';
        }
      }
      await navigator.share({
        title: opts.title,
        text: opts.title,
        url: resolved.startsWith('http') ? resolved : undefined,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  const copied = await copyTextSafely(resolved.startsWith('http') ? resolved : opts.title);
  return copied ? 'copied' : 'failed';
}

/**
 * Kecilkan data URL gambar untuk vision: sisi terpanjang maks 1568px,
 * JPEG kualitas 0.85 (PNG transparan dipertahankan bila sudah kecil).
 * Gagal / bukan browser: kembalikan data URL asli.
 */
export async function downscaleDataUrlForVision(
  dataUrl: string,
  maxDimension = 1568
): Promise<string> {
  if (typeof document === 'undefined' || !dataUrl.startsWith('data:image/')) return dataUrl;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('load failed'));
      el.src = dataUrl;
    });
    const w = img.naturalWidth || 0;
    const h = img.naturalHeight || 0;
    if (!w || !h) return dataUrl;
    const scale = Math.min(1, maxDimension / Math.max(w, h));
    // Sudah kecil: jangan encode ulang (hindari degradasi & kerja sia-sia).
    if (scale === 1 && dataUrl.length < 1_500_000) return dataUrl;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = canvas.toDataURL('image/jpeg', 0.85);
    return jpeg.length < dataUrl.length ? jpeg : dataUrl;
  } catch {
    return dataUrl;
  }
}
