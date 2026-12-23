import { resolveBffMediaUrl } from '../services/bffClient';
import { isNativeApp, saveArtifactToDeviceNative } from './nativeBridge';

export interface DownloadArtifactOptions {
  url?: string;
  contentText?: string;
  fileName: string;
  mimeType?: string;
  onToast?: (message: string) => void;
}

const MIME_EXT_MAP: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'text/csv': 'csv',
  'text/markdown': 'md',
  'text/plain': 'txt',
};

function sanitizeDownloadFileName(rawName: string, mimeType?: string): string {
  const cleaned = rawName
    .trim()
    .replace(/[\\/:*?"<>|\x00-\x1F]+/g, '_')
    .replace(/\s+/g, ' ')
    .slice(0, 96);
  const base = cleaned || `NawakAi-${Date.now()}`;
  if (/\.[a-z0-9]{2,5}$/i.test(base)) {
    return base;
  }
  const inferredExt = mimeType ? MIME_EXT_MAP[mimeType.toLowerCase()] : undefined;
  return inferredExt ? `${base}.${inferredExt}` : base;
}

function triggerBrowserAnchorDownload(href: string, fileName: string) {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export async function downloadArtifactToDevice(
  options: DownloadArtifactOptions
): Promise<boolean> {
  const mimeType = options.mimeType || 'application/octet-stream';
  const safeName = sanitizeDownloadFileName(options.fileName, mimeType);
  const rawUrl = options.url?.trim() || '';
  const resolvedUrl = rawUrl
    ? rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')
      ? rawUrl
      : resolveBffMediaUrl(rawUrl)
    : '';

  if (isNativeApp()) {
    try {
      const res = await saveArtifactToDeviceNative({
        url: resolvedUrl || undefined,
        contentText: !resolvedUrl ? options.contentText : undefined,
        fileName: safeName,
        mimeType,
      });
      if (res.saved) {
        options.onToast?.(`File tersimpan ke HP: ${res.fileName}`);
        return true;
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal menyimpan file ke penyimpanan perangkat.';
      options.onToast?.(msg);
      return false;
    }
  }

  if (typeof document === 'undefined') return false;

  try {
    if (resolvedUrl.startsWith('data:') || resolvedUrl.startsWith('blob:')) {
      triggerBrowserAnchorDownload(resolvedUrl, safeName);
      options.onToast?.(`File diunduh: ${safeName}`);
      return true;
    }

    if (resolvedUrl) {
      try {
        const res = await fetch(resolvedUrl);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        triggerBrowserAnchorDownload(blobUrl, safeName);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
        options.onToast?.(`File diunduh: ${safeName}`);
        return true;
      } catch {
        triggerBrowserAnchorDownload(resolvedUrl, safeName);
        options.onToast?.(`Mengunduh ${safeName}...`);
        return true;
      }
    }

    if (typeof options.contentText === 'string') {
      const blob = new Blob([options.contentText], {
        type: mimeType === 'application/octet-stream' ? 'text/plain;charset=utf-8' : mimeType,
      });
      const blobUrl = URL.createObjectURL(blob);
      triggerBrowserAnchorDownload(blobUrl, safeName);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      options.onToast?.(`File diunduh: ${safeName}`);
      return true;
    }
  } catch {
    options.onToast?.('Gagal mengunduh file saat ini.');
    return false;
  }

  return false;
}
