import { hasVideoProviderConfig, serverConfig } from './config.ts';
import { putObjectBuffer } from './storage.ts';
import { dataStore } from './store.ts';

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


export type VideoProviderKind = 'generic' | 'fal' | 'replicate';

export function resolveVideoProviderKind(raw?: string): VideoProviderKind {
  const kind = (raw ?? serverConfig.videoProvider).toLowerCase();
  return kind === 'fal' || kind === 'replicate' ? kind : 'generic';
}

export interface VideoSubmitRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

/** Bangun request submit per provider. Murni (tanpa jaringan) agar mudah dites. */
export function buildVideoSubmitRequest(params: {
  kind: VideoProviderKind;
  baseUrl: string;
  apiKey: string;
  model: string;
  prompt: string;
  durationSec: number;
  aspectRatio: VideoAspectRatio;
  format?: 'mp4' | 'webp_clip';
  imageBase64?: string;
}): VideoSubmitRequest {
  const image =
    params.imageBase64 && /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(params.imageBase64)
      ? params.imageBase64
      : undefined;
  if (params.kind === 'fal') {
    const base = (params.baseUrl || 'https://queue.fal.run').replace(/\/+$/, '');
    return {
      url: `${base}/${params.model.replace(/^\/+/, '')}`,
      headers: { 'Content-Type': 'application/json', Authorization: `Key ${params.apiKey}` },
      body: {
        prompt: params.prompt,
        duration: params.durationSec,
        aspect_ratio: params.aspectRatio,
        ...(image ? { image_url: image } : {}),
      },
    };
  }
  if (params.kind === 'replicate') {
    const base = (params.baseUrl || 'https://api.replicate.com/v1').replace(/\/+$/, '');
    return {
      url: `${base}/models/${params.model.replace(/^\/+/, '')}/predictions`,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${params.apiKey}` },
      body: {
        input: {
          prompt: params.prompt,
          duration: params.durationSec,
          aspect_ratio: params.aspectRatio,
          ...(image ? { image } : {}),
        },
      },
    };
  }
  const url = /\/(videos|generations)$/i.test(params.baseUrl)
    ? params.baseUrl
    : `${params.baseUrl}/videos/generations`;
  return {
    url,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${params.apiKey}` },
    body: {
      prompt: params.prompt,
      duration: params.durationSec,
      aspect_ratio: params.aspectRatio,
      ...(params.format ? { output_format: params.format } : {}),
      ...(params.model ? { model: params.model } : {}),
      ...(image ? { image } : {}),
    },
  };
}

export interface VideoResultExtract {
  url: string;
  b64: string;
  posterUrl?: string;
  statusUrl: string;
  responseUrl: string;
  jobId: string;
  state: string;
  error: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}
function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Normalisasi respons submit/poll generik, fal, dan replicate. */
export function extractVideoResult(data: Record<string, unknown>): VideoResultExtract {
  const first = Array.isArray(data.data) ? asRecord(data.data[0]) : {};
  const video = asRecord(data.video);
  const output = data.output;
  const outputUrl =
    typeof output === 'string'
      ? output
      : Array.isArray(output) && typeof output[0] === 'string'
        ? output[0]
        : asString(asRecord(output).url);
  const urls = asRecord(data.urls);
  return {
    url: asString(data.video_url) || asString(data.url) || asString(video.url) || asString(first.url) || outputUrl,
    b64: asString(data.b64_json) || asString(first.b64_json),
    posterUrl: asString(data.poster_url) || undefined,
    statusUrl: asString(data.status_url) || asString(urls.get),
    responseUrl: asString(data.response_url),
    jobId: asString(data.request_id) || asString(data.id),
    state: asString(data.status).toLowerCase(),
    error: asString(data.error) || asString(asRecord(data.error).message),
  };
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
  format?: 'mp4' | 'webp_clip';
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

  const kind = resolveVideoProviderKind();
  const baseUrl = serverConfig.videoApiBaseUrl;
  const apiKey = serverConfig.videoApiKey;
  const submit = buildVideoSubmitRequest({
    kind,
    baseUrl,
    apiKey,
    model: serverConfig.videoModel,
    prompt: cleanedPrompt.slice(0, 1200),
    durationSec,
    aspectRatio,
    format: params.format,
    imageBase64: params.imageBase64,
  });
  const submitUrl = submit.url;
  const authHeaders = submit.headers;

  await params.onProgress?.(20);

  const submitCtrl = new AbortController();
  const submitTimer = setTimeout(() => submitCtrl.abort(), 30000);
  let submitData: Record<string, unknown>;
  try {
    const res = await fetch(submitUrl, {
      method: 'POST',
      headers: authHeaders,
      signal: submitCtrl.signal,
      body: JSON.stringify(submit.body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(`[videoPipeline] submit failed HTTP ${res.status}`);
      throw new VideoGenerationError(
        'VIDEO_SUBMIT_FAILED',
        `Provider video mengembalikan status ${res.status}.`,
        res.status >= 500 ? 502 : 400
      );
    }
    submitData = (await res.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(submitTimer);
  }

  await params.onProgress?.(40);

  const initial = extractVideoResult(submitData);
  let videoRemoteUrl = initial.url;
  let videoB64 = initial.b64;
  let posterUrl = initial.posterUrl;

  if (!videoRemoteUrl && !videoB64 && (initial.jobId || initial.statusUrl || initial.responseUrl)) {
    const trustedBase = baseUrl || submitUrl;
    const statusUrl =
      initial.statusUrl && isAllowedExternalMediaUrl(initial.statusUrl, trustedBase)
        ? initial.statusUrl
        : `${submitUrl.replace(/\/+$/, '')}/${encodeURIComponent(initial.jobId)}`;
    const responseUrl =
      initial.responseUrl && isAllowedExternalMediaUrl(initial.responseUrl, trustedBase)
        ? initial.responseUrl
        : '';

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
          headers: { Authorization: authHeaders.Authorization },
          signal: pollCtrl.signal,
        });
        if (!pollRes.ok) continue;

        const statusJson = (await pollRes.json()) as Record<string, unknown>;
        const extracted = extractVideoResult(statusJson);
        await params.onProgress?.(Math.min(88, 42 + attempt * 2));

        if (['failed', 'error', 'cancelled', 'canceled'].includes(extracted.state)) {
          throw new VideoGenerationError(
            'VIDEO_PROVIDER_FAILED',
            extracted.error || 'Pembuatan video gagal pada provider.',
            502
          );
        }
        if (extracted.posterUrl) posterUrl = extracted.posterUrl;
        if (extracted.url || extracted.b64) {
          videoRemoteUrl = extracted.url;
          videoB64 = extracted.b64;
          break;
        }
        // fal: status COMPLETED, hasil diambil dari response_url terpisah.
        if (extracted.state === 'completed' && responseUrl) {
          const resultRes = await fetch(responseUrl, {
            headers: { Authorization: authHeaders.Authorization },
            signal: pollCtrl.signal,
          });
          if (resultRes.ok) {
            const result = extractVideoResult((await resultRes.json()) as Record<string, unknown>);
            if (result.posterUrl) posterUrl = result.posterUrl;
            videoRemoteUrl = result.url;
            videoB64 = result.b64;
          }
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
    videoBuffer = Buffer.from(videoB64, 'base64');
  } else if (videoRemoteUrl) {
    if (!isAllowedExternalMediaUrl(videoRemoteUrl, baseUrl || submitUrl)) {
      throw new VideoGenerationError('INVALID_MEDIA_URL', 'URL video dari provider tidak valid.', 502);
    }
    const dlCtrl = new AbortController();
    const dlTimer = setTimeout(() => dlCtrl.abort(), 35000);
    try {
      const dlRes = await fetch(videoRemoteUrl, { signal: dlCtrl.signal });
      if (!dlRes.ok) {
        throw new VideoGenerationError('VIDEO_DOWNLOAD_FAILED', `Gagal mengunduh berkas video (${dlRes.status}).`, 502);
      }
      const ab = await dlRes.arrayBuffer();
      if (ab.byteLength === 0 || ab.byteLength > MAX_REMOTE_VIDEO_BYTES) {
        throw new VideoGenerationError('VIDEO_SIZE_INVALID', 'Ukuran video melebihi batas maksimum 50 MB.', 502);
      }
      const ct = (dlRes.headers.get('content-type') || 'video/mp4').split(';')[0].toLowerCase();
      mimeType = ct === 'video/webm' ? 'video/webm' : 'video/mp4';
      ext = mimeType === 'video/webm' ? 'webm' : 'mp4';
      videoBuffer = Buffer.from(ab);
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
