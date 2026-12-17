import { hasVideoProviderConfig, serverConfig } from './config.ts';
import { putObjectBuffer } from './storage.ts';
import { dataStore } from './store.ts';
import { detectVideoMimeType, isStrictBase64, readResponseBufferBounded } from './mediaValidation.ts';

export type VideoAspectRatio = '16:9' | '9:16' | '1:1';

export interface GeneratedVideoArtifact {
  id: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  videoUrl: string;
  downloadUrl: string;
  posterUrl?: string;
  durationSec: number;
  aspectRatio: VideoAspectRatio;
  routeSource: 'video-api' | 'omniroute';
  prompt: string;
}

export class VideoGenerationError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(code: string, message: string, statusCode = 502) {
    super(message);
    this.name = 'VideoGenerationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const MAX_REMOTE_VIDEO_BYTES = 50 * 1024 * 1024;

export function isAnyVideoProviderConfigured(): boolean {
  return hasVideoProviderConfig();
}

function isAllowedExternalMediaUrl(rawUrl: string, trustedBase?: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (trustedBase) {
      try {
        if (new URL(trustedBase).origin === parsed.origin) {
          return parsed.protocol === 'https:' || parsed.protocol === 'http:';
        }
      } catch {
        // Ignore invalid trustedBase
      }
    }
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      /^10\./.test(host) ||
      /^127\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateVideoArtifact(params: {
  userId: string;
  prompt: string;
  durationSec?: number;
  aspectRatio?: VideoAspectRatio;
  imageBase64?: string;
  conversationId?: string | null;
  baseOrigin?: string;
  onProgress?: (progress: number) => Promise<void>;
  isCancelled?: () => boolean;
}): Promise<GeneratedVideoArtifact> {
  const start = Date.now();
  const cleanedPrompt =
    params.prompt
      .replace(/(?:^|\s)@(?:buatgambar|buatvideo)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim() || params.prompt.trim();
  const durationSec = Math.max(2, Math.min(15, Math.round(params.durationSec || 5)));
  const aspectRatio: VideoAspectRatio =
    params.aspectRatio === '9:16' || params.aspectRatio === '1:1' ? params.aspectRatio : '16:9';

  if (!hasVideoProviderConfig()) {
    throw new VideoGenerationError(
      'VIDEO_PROVIDER_UNCONFIGURED',
      'Layanan pembuatan video belum aktif di server saat ini. Silakan coba lagi nanti.',
      503
    );
  }

  const baseUrl = serverConfig.videoApiBaseUrl;
  const apiKey = serverConfig.videoApiKey;
  const submitUrl = /\/(videos|generations)$/i.test(baseUrl)
    ? baseUrl
    : `${baseUrl}/videos/generations`;

  await params.onProgress?.(20);

  const payload: Record<string, unknown> = {
    prompt: cleanedPrompt.slice(0, 1200),
    duration: durationSec,
    aspect_ratio: aspectRatio,
  };
  if (serverConfig.videoModel) {
    payload.model = serverConfig.videoModel;
  }
  if (params.imageBase64) {
    const match = params.imageBase64.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
    const encoded = match?.[2] || '';
    if (!match || !isStrictBase64(encoded) || encoded.length > Math.ceil(10 * 1024 * 1024 * 4 / 3) + 4) {
      throw new VideoGenerationError('INVALID_REFERENCE_IMAGE', 'Gambar referensi harus berupa PNG, JPEG, WebP, atau GIF valid dan maksimal 10 MB.', 400);
    }
    const referenceBuffer = Buffer.from(encoded, 'base64');
    const detected = detectImageMimeType(referenceBuffer);
    if (!detected || detected !== match[1].toLowerCase()) {
      throw new VideoGenerationError('IMAGE_MIME_MISMATCH', 'Tipe gambar referensi tidak sesuai dengan isi berkas.', 400);
    }
    payload.image = params.imageBase64;
  }

  const submitCtrl = new AbortController();
  const submitTimer = setTimeout(() => submitCtrl.abort(), 30000);
  let submitData: Record<string, unknown>;
  try {
    const res = await fetch(submitUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: submitCtrl.signal,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new VideoGenerationError(
        'VIDEO_SUBMIT_FAILED',
        `Provider video mengembalikan status ${res.status}${errText ? `: ${errText.slice(0, 160)}` : ''}`,
        res.status >= 500 ? 502 : 400
      );
    }
    submitData = (await res.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(submitTimer);
  }

  await params.onProgress?.(40);

  let videoRemoteUrl =
    (typeof submitData.video_url === 'string' && submitData.video_url) ||
    (typeof submitData.url === 'string' && submitData.url) ||
    (Array.isArray(submitData.data) &&
    submitData.data[0] &&
    typeof (submitData.data[0] as { url?: unknown }).url === 'string'
      ? String((submitData.data[0] as { url: string }).url)
      : '');
  let videoB64 =
    (typeof submitData.b64_json === 'string' && submitData.b64_json) ||
    (Array.isArray(submitData.data) &&
    submitData.data[0] &&
    typeof (submitData.data[0] as { b64_json?: unknown }).b64_json === 'string'
      ? String((submitData.data[0] as { b64_json: string }).b64_json)
      : '');
  let posterUrl = typeof submitData.poster_url === 'string' ? submitData.poster_url : undefined;

  const upstreamJobId = typeof submitData.id === 'string' ? submitData.id : '';
  const explicitStatusUrl = typeof submitData.status_url === 'string' ? submitData.status_url : '';

  if (!videoRemoteUrl && !videoB64 && (upstreamJobId || explicitStatusUrl)) {
    const statusUrl =
      explicitStatusUrl && isAllowedExternalMediaUrl(explicitStatusUrl, baseUrl)
        ? explicitStatusUrl
        : `${submitUrl.replace(/\/+$/, '')}/${encodeURIComponent(upstreamJobId)}`;

    for (let attempt = 0; attempt < 36; attempt++) {
      if (params.isCancelled?.()) {
        throw new VideoGenerationError('VIDEO_CANCELLED', 'Pembuatan video dibatalkan.', 499);
      }
      await sleep(2500);
      if (params.isCancelled?.()) {
        throw new VideoGenerationError('VIDEO_CANCELLED', 'Pembuatan video dibatalkan.', 499);
      }

      const pollCtrl = new AbortController();
      const pollTimer = setTimeout(() => pollCtrl.abort(), 15000);
      try {
        const pollRes = await fetch(statusUrl, {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: pollCtrl.signal,
        });
        if (!pollRes.ok) continue;

        const statusJson = (await pollRes.json()) as Record<string, unknown>;
        const state = String(statusJson.status || '').toLowerCase();
        await params.onProgress?.(Math.min(88, 42 + attempt * 2));

        if (state === 'failed' || state === 'error' || state === 'cancelled') {
          const msg =
            (typeof statusJson.error === 'string' && statusJson.error) ||
            'Pembuatan video gagal pada provider.';
          throw new VideoGenerationError('VIDEO_PROVIDER_FAILED', msg, 502);
        }

        const candidateUrl =
          (typeof statusJson.video_url === 'string' && statusJson.video_url) ||
          (typeof statusJson.url === 'string' && statusJson.url) ||
          (statusJson.output &&
          typeof (statusJson.output as { url?: unknown }).url === 'string'
            ? String((statusJson.output as { url: string }).url)
            : '');
        const candidateB64 =
          typeof statusJson.b64_json === 'string' ? statusJson.b64_json : '';

        if (typeof statusJson.poster_url === 'string') {
          posterUrl = statusJson.poster_url;
        }
        if (candidateUrl || candidateB64) {
          videoRemoteUrl = candidateUrl;
          videoB64 = candidateB64;
          break;
        }
      } finally {
        clearTimeout(pollTimer);
      }
    }
  }

  let videoBuffer: Buffer | null = null;
  let mimeType = 'video/mp4';
  let ext = 'mp4';

  if (videoB64) {
    if (!isStrictBase64(videoB64) || videoB64.length > Math.ceil(MAX_REMOTE_VIDEO_BYTES * 4 / 3) + 4) {
      throw new VideoGenerationError('VIDEO_SIZE_OR_ENCODING_INVALID', 'Data video dari provider tidak valid atau melebihi 50 MB.', 502);
    }
    videoBuffer = Buffer.from(videoB64, 'base64');
  } else if (videoRemoteUrl) {
    if (!isAllowedExternalMediaUrl(videoRemoteUrl, baseUrl)) {
      throw new VideoGenerationError('INVALID_MEDIA_URL', 'URL video dari provider tidak valid.', 502);
    }
    const dlCtrl = new AbortController();
    const dlTimer = setTimeout(() => dlCtrl.abort(), 35000);
    try {
      const dlRes = await fetch(videoRemoteUrl, { signal: dlCtrl.signal });
      if (!dlRes.ok) {
        throw new VideoGenerationError('VIDEO_DOWNLOAD_FAILED', `Gagal mengunduh berkas video (${dlRes.status}).`, 502);
      }
      try {
        videoBuffer = await readResponseBufferBounded(dlRes, MAX_REMOTE_VIDEO_BYTES);
      } catch {
        throw new VideoGenerationError('VIDEO_SIZE_INVALID', 'Ukuran video melebihi batas maksimum 50 MB.', 502);
      }
      if (videoBuffer.length === 0) {
        throw new VideoGenerationError('VIDEO_SIZE_INVALID', 'Provider mengembalikan video kosong.', 502);
      }
      const ct = (dlRes.headers.get('content-type') || 'video/mp4').split(';')[0].toLowerCase();
      mimeType = ct === 'video/webm' ? 'video/webm' : 'video/mp4';
      ext = mimeType === 'video/webm' ? 'webm' : 'mp4';
      // The response body has already been bounded while streaming.
    } finally {
      clearTimeout(dlTimer);
    }
  }

  if (!videoBuffer || videoBuffer.length === 0) {
    throw new VideoGenerationError(
      'VIDEO_TIMEOUT_OR_EMPTY',
      'Waktu render video habis atau provider tidak mengembalikan video.',
      504
    );
  }

  const detectedVideoMime = detectVideoMimeType(videoBuffer);
  if (!detectedVideoMime) {
    throw new VideoGenerationError('INVALID_VIDEO_OUTPUT', 'Provider tidak mengembalikan MP4 atau WebM yang valid.', 502);
  }
  mimeType = detectedVideoMime;
  ext = detectedVideoMime === 'video/webm' ? 'webm' : 'mp4';

  await params.onProgress?.(92);

  const fileName = `nawak-video-${Date.now()}.${ext}`;
  const { attachment, downloadUrl } = await putObjectBuffer({
    userId: params.userId,
    originalName: fileName,
    mimeType,
    buffer: videoBuffer,
    conversationId: params.conversationId ?? null,
    kind: 'video',
    metadata: {
      prompt: cleanedPrompt.slice(0, 400),
      durationSec,
      aspectRatio,
      routeSource: 'video-api',
    },
    baseOrigin: params.baseOrigin,
  });

  await dataStore.incrementQuota(params.userId, { video_count: 1 });
  await dataStore.addAuditLog({
    user_id: params.userId,
    job_id: null,
    operation: 'video.generate',
    route_source: 'video-api',
    model_name: serverConfig.videoModel || 'video-provider',
    latency_ms: Date.now() - start,
    status: 'ok',
    error_code: null,
  });

  const mb = (videoBuffer.length / (1024 * 1024)).toFixed(2);
  return {
    id: attachment.id,
    title: fileName,
    mimeType,
    sizeBytes: videoBuffer.length,
    sizeLabel: `${mb} MB`,
    videoUrl: downloadUrl,
    downloadUrl,
    posterUrl,
    durationSec,
    aspectRatio,
    routeSource: 'video-api',
    prompt: cleanedPrompt,
  };
}
