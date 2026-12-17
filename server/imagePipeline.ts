import { hasCloudflareImageConfig, serverConfig } from './config.ts';
import { putObjectBuffer } from './storage.ts';
import { dataStore } from './store.ts';
import { detectImageMimeType, isStrictBase64, readResponseBufferBounded } from './mediaValidation.ts';

export interface GeneratedImageArtifact {
  id: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  previewUrl: string;
  previewDataUrl?: string;
  routeSource: 'cloudflare-workers-ai' | 'omniroute';
  prompt: string;
}

const MAX_INLINE_PREVIEW_BYTES = 1.5 * 1024 * 1024;

export function cleanMediaPrompt(raw: string): string {
  return raw
    .replace(/(?:^|\s)@(?:buatgambar|buatvideo)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export class ImageGenerationError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(code: string, message: string, statusCode = 502) {
    super(message);
    this.name = 'ImageGenerationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const MAX_REMOTE_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_INPUT_IMAGE_BYTES = 10 * 1024 * 1024;

function isAllowedExternalUrl(rawUrl: string, trustedBase?: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (trustedBase) {
      try {
        if (new URL(trustedBase).origin === parsed.origin) return parsed.protocol === 'https:' || parsed.protocol === 'http:';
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

function decodeBase64Image(raw?: string): { buffer: Buffer; mimeType: string } | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
  const b64 = match?.[2] || trimmed;
  const declaredMime = match?.[1]?.toLowerCase();
  if (!isStrictBase64(b64) || b64.length > Math.ceil(MAX_INPUT_IMAGE_BYTES * 4 / 3) + 4) return null;
  const buffer = Buffer.from(b64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_INPUT_IMAGE_BYTES) return null;
  const detectedMime = detectImageMimeType(buffer);
  if (!detectedMime || (declaredMime && declaredMime !== detectedMime)) return null;
  return { buffer, mimeType: detectedMime };
}

async function generateViaCloudflare(params: {
  prompt: string;
  mode: 'generate' | 'edit';
  referenceImage?: { buffer: Buffer; mimeType: string } | null;
}): Promise<{ buffer: Buffer; mimeType: string; ext: string; model: string }> {
  const accountId = serverConfig.cloudflareAccountId;
  const apiToken = serverConfig.cloudflareApiToken;
  const defaultModel = serverConfig.cloudflareImageModel || '@cf/black-forest-labs/flux-1-schnell';

  const runCfModel = async (
    modelId: string,
    payload: Record<string, unknown>
  ): Promise<{ buffer: Buffer; mimeType: string; ext: string; model: string }> => {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${modelId}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 38000);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify(payload),
      });

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        let cfMessage = `Cloudflare Workers AI HTTP ${res.status}`;
        try {
          const parsed = JSON.parse(errBody) as { errors?: Array<{ message?: string }> };
          if (parsed.errors?.[0]?.message) {
            cfMessage = parsed.errors[0].message;
          }
        } catch {
          if (errBody) cfMessage = errBody.slice(0, 180);
        }
        throw new ImageGenerationError('CLOUDFLARE_IMAGE_FAILED', cfMessage, res.status >= 500 ? 502 : 400);
      }

      if (contentType.includes('application/json')) {
        const json = (await res.json()) as {
          success?: boolean;
          result?: { image?: string };
          errors?: Array<{ message?: string }>;
        };
        const b64 = json.result?.image;
        if (!b64) {
          const msg = json.errors?.[0]?.message || 'Cloudflare tidak mengembalikan data gambar.';
          throw new ImageGenerationError('CLOUDFLARE_IMAGE_EMPTY', msg, 502);
        }
        if (!isStrictBase64(b64) || b64.length > Math.ceil(MAX_REMOTE_IMAGE_BYTES * 4 / 3) + 4) {
          throw new ImageGenerationError('CLOUDFLARE_IMAGE_SIZE_INVALID', 'Data gambar dari provider tidak valid atau melebihi 15 MB.', 502);
        }
        const buffer = Buffer.from(b64, 'base64');
        return { buffer, mimeType: 'image/png', ext: 'png', model: modelId };
      }

      let buffer: Buffer;
      try {
        buffer = await readResponseBufferBounded(res, MAX_REMOTE_IMAGE_BYTES);
      } catch {
        throw new ImageGenerationError('CLOUDFLARE_IMAGE_SIZE_INVALID', 'Respons gambar melebihi batas 15 MB.', 502);
      }
      if (buffer.length === 0) {
        throw new ImageGenerationError('CLOUDFLARE_IMAGE_EMPTY', 'Respons biner gambar kosong.', 502);
      }
      const mimeType = contentType.startsWith('image/') ? contentType.split(';')[0] : 'image/png';
      const ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      return { buffer, mimeType, ext, model: modelId };
    } finally {
      clearTimeout(timer);
    }
  };

  if (params.mode === 'edit' && params.referenceImage) {
    try {
      return await runCfModel('@cf/runwayml/stable-diffusion-v1-5-img2img', {
        prompt: params.prompt.slice(0, 1200),
        image: Array.from(params.referenceImage.buffer),
        strength: 0.72,
        num_steps: 20,
      });
    } catch {
      // Fallback to primary Flux text-to-image if img2img is unavailable on account
    }
  }

  return await runCfModel(defaultModel, {
    prompt: params.prompt.slice(0, 1200),
    steps: 6,
  });
}

async function generateViaOmniRoute(params: {
  prompt: string;
  mode: 'generate' | 'edit';
  referenceImage?: { buffer: Buffer; mimeType: string } | null;
}): Promise<{ buffer: Buffer; mimeType: string; ext: string; model: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 32000);

  try {
    let res: Response;
    if (params.mode === 'edit' && params.referenceImage) {
      const form = new FormData();
      const imgBytes = new Uint8Array(params.referenceImage.buffer);
      const blob = new Blob([imgBytes], { type: params.referenceImage.mimeType });
      const inExt = params.referenceImage.mimeType.includes('jpeg') ? 'jpg' : 'png';
      form.append('image', blob, `source.${inExt}`);
      form.append('prompt', params.prompt.slice(0, 1200));
      form.append('n', '1');
      form.append('size', '1024x1024');
      form.append('response_format', 'b64_json');

      res = await fetch(`${serverConfig.omniRouteBaseUrl}/images/edits`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
          'X-Nawak-Agent': serverConfig.omniRouteAgentId,
        },
        signal: controller.signal,
        body: form,
      });

      if (res.status === 404 || res.status === 405 || res.status === 501) {
        res = await fetch(`${serverConfig.omniRouteBaseUrl}/images/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
            'X-Nawak-Agent': serverConfig.omniRouteAgentId,
          },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: params.prompt.slice(0, 1200),
            n: 1,
            size: '1024x1024',
            response_format: 'b64_json',
          }),
        });
      }
    } else {
      res = await fetch(`${serverConfig.omniRouteBaseUrl}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
          'X-Nawak-Agent': serverConfig.omniRouteAgentId,
        },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: params.prompt.slice(0, 1200),
          n: 1,
          size: '1024x1024',
          response_format: 'b64_json',
        }),
      });
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new ImageGenerationError(
        'OMNIROUTE_IMAGE_FAILED',
        `Layanan gambar mengembalikan status ${res.status}${errText ? `: ${errText.slice(0, 140)}` : ''}`,
        res.status >= 500 ? 502 : 400
      );
    }

    const json = (await res.json()) as {
      data?: Array<{ b64_json?: string; url?: string }>;
    };
    const b64 = json.data?.[0]?.b64_json;
    const remoteUrl = json.data?.[0]?.url;

    if (b64) {
      if (!isStrictBase64(b64) || b64.length > Math.ceil(MAX_REMOTE_IMAGE_BYTES * 4 / 3) + 4) {
        throw new ImageGenerationError('OMNIROUTE_IMAGE_SIZE_INVALID', 'Data gambar dari provider tidak valid atau melebihi 15 MB.', 502);
      }
      return {
        buffer: Buffer.from(b64, 'base64'),
        mimeType: 'image/png',
        ext: 'png',
        model: 'omniroute-image',
      };
    }

    if (remoteUrl) {
      if (!isAllowedExternalUrl(remoteUrl, serverConfig.omniRouteBaseUrl)) {
        throw new ImageGenerationError('INVALID_MEDIA_URL', 'URL gambar dari provider tidak valid.', 502);
      }
      const imgRes = await fetch(remoteUrl, { signal: controller.signal });
      if (!imgRes.ok) {
        throw new ImageGenerationError('REMOTE_IMAGE_FETCH_FAILED', `Gagal mengunduh gambar (${imgRes.status}).`, 502);
      }
      let remoteBuffer: Buffer;
      try {
        remoteBuffer = await readResponseBufferBounded(imgRes, MAX_REMOTE_IMAGE_BYTES);
      } catch {
        throw new ImageGenerationError('REMOTE_IMAGE_SIZE_INVALID', 'Ukuran file gambar di luar batas 15 MB.', 502);
      }
      if (remoteBuffer.length === 0) {
        throw new ImageGenerationError('REMOTE_IMAGE_SIZE_INVALID', 'Provider mengembalikan gambar kosong.', 502);
      }
      const mimeType = (imgRes.headers.get('content-type') || 'image/png').split(';')[0];
      const ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      return {
        buffer: remoteBuffer,
        mimeType,
        ext,
        model: 'omniroute-image',
      };
    }

    throw new ImageGenerationError('OMNIROUTE_IMAGE_EMPTY', 'Respons layanan gambar tidak berisi aset visual.', 502);
  } finally {
    clearTimeout(timer);
  }
}

export async function generateOrEditImage(params: {
  userId: string;
  prompt: string;
  conversationId?: string | null;
  mode?: 'generate' | 'edit';
  imageBase64?: string;
  imageMimeType?: string;
  baseOrigin?: string;
}): Promise<GeneratedImageArtifact> {
  const start = Date.now();
  const mode = params.mode === 'edit' ? 'edit' : 'generate';
  const cleanedPrompt = cleanMediaPrompt(params.prompt) || params.prompt.trim();
  const referenceImage = decodeBase64Image(params.imageBase64);
  if (mode === 'edit' && !params.imageBase64) {
    throw new ImageGenerationError('MISSING_REFERENCE_IMAGE', 'Gambar referensi wajib disertakan untuk proses edit.', 400);
  }
  if (mode === 'edit' && params.imageBase64 && !referenceImage) {
    throw new ImageGenerationError('INVALID_REFERENCE_IMAGE', 'Berkas referensi harus berupa PNG, JPEG, WebP, atau GIF yang valid dan maksimal 10 MB.', 400);
  }
  if (referenceImage && params.imageMimeType && params.imageMimeType !== referenceImage.mimeType) {
    throw new ImageGenerationError('IMAGE_MIME_MISMATCH', 'Tipe gambar tidak sesuai dengan isi berkas.', 400);
  }

  const cfConfigured = hasCloudflareImageConfig();
  const omniConfigured = Boolean(serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey);

  if (!cfConfigured && !omniConfigured) {
    throw new ImageGenerationError(
      'IMAGE_PROVIDER_UNCONFIGURED',
      'Layanan pembuatan gambar belum aktif di server saat ini. Silakan coba beberapa saat lagi.',
      503
    );
  }

  let output: { buffer: Buffer; mimeType: string; ext: string; model: string } | null = null;
  let routeSource: GeneratedImageArtifact['routeSource'] = 'cloudflare-workers-ai';
  let lastError: Error | null = null;

  // 1. Primary free tier: Cloudflare Workers AI (@cf/black-forest-labs/flux-1-schnell)
  if (cfConfigured) {
    try {
      output = await generateViaCloudflare({ prompt: cleanedPrompt, mode, referenceImage });
      routeSource = 'cloudflare-workers-ai';
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  // 2. Secondary provider: OmniRoute image endpoint
  if (!output && omniConfigured) {
    try {
      output = await generateViaOmniRoute({ prompt: cleanedPrompt, mode, referenceImage });
      routeSource = 'omniroute';
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  if (!output) {
    await dataStore.addAuditLog({
      user_id: params.userId,
      job_id: null,
      operation: mode === 'edit' ? 'image.edit' : 'image.generate',
      route_source: cfConfigured ? 'cloudflare-workers-ai' : 'omniroute',
      model_name: serverConfig.cloudflareImageModel,
      latency_ms: Date.now() - start,
      status: 'error',
      error_code: lastError instanceof ImageGenerationError ? lastError.code : 'IMAGE_PROVIDER_FAILED',
    });

    if (lastError instanceof ImageGenerationError) {
      throw lastError;
    }
    throw new ImageGenerationError(
      'IMAGE_PROVIDER_FAILED',
      lastError?.message || 'Gagal menghasilkan gambar dari layanan AI saat ini. Coba beberapa saat lagi.',
      502
    );
  }

  const detectedImageMime = detectImageMimeType(output.buffer);
  if (!detectedImageMime) {
    throw new ImageGenerationError('INVALID_IMAGE_OUTPUT', 'Provider tidak mengembalikan berkas gambar dengan signature yang didukung.', 502);
  }
  output.mimeType = detectedImageMime;
  output.ext = detectedImageMime === 'image/jpeg' ? 'jpg' : detectedImageMime === 'image/webp' ? 'webp' : detectedImageMime === 'image/gif' ? 'gif' : 'png';

  const fileName = `nawak-image-${Date.now()}.${output.ext}`;
  const { attachment, downloadUrl } = await putObjectBuffer({
    userId: params.userId,
    originalName: fileName,
    mimeType: output.mimeType,
    buffer: output.buffer,
    conversationId: params.conversationId ?? null,
    kind: 'image',
    metadata: { prompt: cleanedPrompt.slice(0, 400), mode, routeSource, model: output.model },
    baseOrigin: params.baseOrigin,
  });

  await dataStore.incrementQuota(params.userId, { image_count: 1 });
  await dataStore.addAuditLog({
    user_id: params.userId,
    job_id: null,
    operation: mode === 'edit' ? 'image.edit' : 'image.generate',
    route_source: routeSource,
    model_name: output.model,
    latency_ms: Date.now() - start,
    status: 'ok',
    error_code: null,
  });

  const kb = (output.buffer.length / 1024).toFixed(1);
  const previewDataUrl =
    output.buffer.length <= MAX_INLINE_PREVIEW_BYTES
      ? `data:${output.mimeType};base64,${output.buffer.toString('base64')}`
      : undefined;

  return {
    id: attachment.id,
    title: fileName,
    mimeType: output.mimeType,
    sizeBytes: output.buffer.length,
    sizeLabel: `${kb} KB`,
    downloadUrl,
    previewUrl: downloadUrl,
    previewDataUrl,
    routeSource,
    prompt: cleanedPrompt,
  };
}
