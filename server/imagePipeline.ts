import { GoogleGenAI, Modality } from '@google/genai';
import { hasCloudflareImageConfig, serverConfig } from './config.ts';
import { putObjectBuffer } from './storage.ts';
import { dataStore } from './store.ts';

export type MediaIntent = 'generate' | 'reframe_aspect_ratio' | 'edit_image' | 'generate_video';
export type ImageAspectRatio = '1:1' | '9:16' | '3:4' | '4:3' | '16:9';
export type ImageOutputFormat = 'image' | 'webp_anim';
export type ImageWorkflowMode = 'generate' | 'edit' | 'reframe_aspect_ratio';

export interface ImageDimensions {
  width: number;
  height: number;
  size: string;
}

export interface GeneratedImageArtifact {
  id: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  previewUrl: string;
  previewDataUrl?: string;
  routeSource: 'cloudflare-workers-ai' | 'omniroute' | 'gemini-image' | 'openai-image' | 'reframe-preserve';
  modeUsed: ImageWorkflowMode;
  targetDimensions: { width: number; height: number };
  notice?: string;
  animated?: boolean;
  prompt: string;
  aspectRatio?: ImageAspectRatio;
  format?: ImageOutputFormat;
}

const MAX_INLINE_PREVIEW_BYTES = 1.5 * 1024 * 1024;
const MAX_REMOTE_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_INPUT_IMAGE_BYTES = 10 * 1024 * 1024;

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
  const cleaned = cleanMediaPrompt(params.prompt || '');
  const lower = cleaned.toLowerCase();

  if (params.requestedMode === 'reframe_aspect_ratio' && params.hasReferenceImage) {
    return 'reframe_aspect_ratio';
  }
  if (!NON_MEDIA_GUARD_RE.test(lower) && VIDEO_INTENT_RE.test(lower)) {
    return 'generate_video';
  }
  if (params.hasReferenceImage) {
    if (REFRAME_CUE_RE.test(lower) && !SEMANTIC_EDIT_RE.test(lower)) {
      return 'reframe_aspect_ratio';
    }
    if (params.requestedMode === 'edit' || SEMANTIC_EDIT_RE.test(lower) || GENERAL_EDIT_VERB_RE.test(lower)) {
      return 'edit_image';
    }
    return 'edit_image';
  }
  if (params.requestedMode === 'edit') {
    return 'edit_image';
  }
  return 'generate';
}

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

function isAllowedExternalUrl(rawUrl: string, trustedBase?: string): boolean {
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

function decodeBase64Image(raw?: string): { buffer: Buffer; mimeType: string } | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
  const mimeType = match?.[1] || 'image/png';
  const b64 = match?.[2] || trimmed;
  try {
    const buf = Buffer.from(b64, 'base64');
    if (buf.length === 0 || buf.length > MAX_INPUT_IMAGE_BYTES) return null;
    return { buffer: buf, mimeType };
  } catch {
    return null;
  }
}

async function generateViaCloudflare(params: {
  prompt: string;
  mode: 'generate' | 'edit';
  dimensions: ImageDimensions;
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
        const safeSnippet = cfMessage
          .replace(apiToken ? new RegExp(apiToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : /$^/, '[redacted]')
          .replace(accountId ? new RegExp(accountId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : /$^/, '[redacted]')
          .slice(0, 180);
        console.warn(`[imagePipeline] Cloudflare ${modelId} HTTP ${res.status}: ${safeSnippet}`);
        throw new ImageGenerationError(
          'CLOUDFLARE_IMAGE_FAILED',
          safeSnippet,
          res.status >= 500
            ? 502
            : res.status === 401 || res.status === 403 || res.status === 404
              ? res.status
              : 400
        );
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
        const buffer = Buffer.from(b64, 'base64');
        return { buffer, mimeType: 'image/png', ext: 'png', model: modelId };
      }

      const ab = await res.arrayBuffer();
      const buffer = Buffer.from(ab);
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
    // STRICT NO-SILENT-FALLBACK: Never drop the user's reference image and regenerate via Flux text-to-image.
    try {
      return await runCfModel('@cf/runwayml/stable-diffusion-v1-5-img2img', {
        prompt: params.prompt.slice(0, 1200),
        image: Array.from(params.referenceImage.buffer),
        strength: 0.62,
        num_steps: 20,
        width: params.dimensions.width,
        height: params.dimensions.height,
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      console.warn(`[imagePipeline] Cloudflare img2img edit failed: ${reason.slice(0, 160)}`);
      throw new ImageGenerationError(
        'CLOUDFLARE_EDIT_FAILED',
        `Penyuntingan gambar pada Cloudflare gagal: ${reason.slice(0, 140)}`,
        err instanceof ImageGenerationError ? err.statusCode : 502
      );
    }
  }

  try {
    // flux-1-schnell schema only accepts prompt/steps/seed; width/height/num_steps -> HTTP 400.
    return await runCfModel(defaultModel, {
      prompt: params.prompt.slice(0, 1200),
      steps: 4,
    });
  } catch (err) {
    if (err instanceof ImageGenerationError && err.statusCode === 400) {
      console.warn(
        `[imagePipeline] Cloudflare ${defaultModel} HTTP 400 with width/height; retrying with prompt-only payload`
      );
      return await runCfModel(defaultModel, {
        prompt: params.prompt.slice(0, 1200),
      });
    }
    throw err;
  }
}

async function generateViaOmniRoute(params: {
  prompt: string;
  mode: 'generate' | 'edit';
  dimensions: ImageDimensions;
  referenceImage?: { buffer: Buffer; mimeType: string } | null;
}): Promise<{ buffer: Buffer; mimeType: string; ext: string; model: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 32000);
  const targetSize = params.dimensions.size;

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
      form.append('size', targetSize);
      form.append('width', String(params.dimensions.width));
      form.append('height', String(params.dimensions.height));
      const configuredImageModel = serverConfig.omniRouteImageModel;
      if (configuredImageModel) {
        form.append('model', configuredImageModel);
      }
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

      // STRICT NO-SILENT-FALLBACK: If /images/edits is unsupported or fails, NEVER call /images/generations without reference image.
      if (res.status === 404 || res.status === 405 || res.status === 501) {
        console.warn(`[imagePipeline] OmniRoute /images/edits unsupported (HTTP ${res.status})`);
        throw new ImageGenerationError(
          'OMNIROUTE_EDIT_UNSUPPORTED',
          'Endpoint edit gambar tidak didukung oleh provider aktif. Gambar asli tidak diganti.',
          501
        );
      }
    } else {
      const configuredImageModel = serverConfig.omniRouteImageModel;
      const genPayload: Record<string, unknown> = {
        prompt: params.prompt.slice(0, 1200),
        n: 1,
        size: targetSize,
        response_format: 'b64_json',
      };
      if (configuredImageModel) {
        genPayload.model = configuredImageModel;
      }
      res = await fetch(`${serverConfig.omniRouteBaseUrl}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverConfig.omniRouteApiKey}`,
          'X-Nawak-Agent': serverConfig.omniRouteAgentId,
        },
        signal: controller.signal,
        body: JSON.stringify(genPayload),
      });
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(`[imagePipeline] OmniRoute image HTTP ${res.status}: ${errText.slice(0, 120)}`);
      throw new ImageGenerationError(
        params.mode === 'edit' ? 'OMNIROUTE_EDIT_FAILED' : 'OMNIROUTE_IMAGE_FAILED',
        `Layanan gambar mengembalikan status ${res.status}${errText ? `: ${errText.slice(0, 140)}` : ''}`,
        res.status >= 500 ? 502 : 400
      );
    }

    const json = (await res.json()) as {
      data?: Array<{ b64_json?: string; url?: string }>;
    };
    const b64 = json.data?.[0]?.b64_json;
    const remoteUrl = json.data?.[0]?.url;

    const resolvedOmniModel = serverConfig.omniRouteImageModel || 'omniroute-image';
    if (b64) {
      return {
        buffer: Buffer.from(b64, 'base64'),
        mimeType: 'image/png',
        ext: 'png',
        model: resolvedOmniModel,
      };
    }

    if (remoteUrl) {
      if (!isAllowedExternalUrl(remoteUrl, serverConfig.omniRouteBaseUrl)) {
        throw new ImageGenerationError('INVALID_MEDIA_URL', 'URL gambar dari provider tidak valid.', 502);
      }
      const imgRes = await fetch(remoteUrl, { signal: controller.signal });
      if (!imgRes.ok) {
        throw new ImageGenerationError(
          'REMOTE_IMAGE_FETCH_FAILED',
          `Gagal mengunduh gambar (${imgRes.status}).`,
          502
        );
      }
      const ab = await imgRes.arrayBuffer();
      if (ab.byteLength === 0 || ab.byteLength > MAX_REMOTE_IMAGE_BYTES) {
        throw new ImageGenerationError('REMOTE_IMAGE_SIZE_INVALID', 'Ukuran file gambar di luar batas wajar.', 502);
      }
      const mimeType = (imgRes.headers.get('content-type') || 'image/png').split(';')[0];
      const ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      return {
        buffer: Buffer.from(ab),
        mimeType,
        ext,
        model: resolvedOmniModel,
      };
    }

    throw new ImageGenerationError('OMNIROUTE_IMAGE_EMPTY', 'Respons layanan gambar tidak berisi aset visual.', 502);
  } finally {
    clearTimeout(timer);
  }
}


export interface ImageProviderFailure {
  provider: string;
  reason: string;
}

function shortProviderReason(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'gagal');
  return raw
    .replace(/(?:sk|ghp|AIza)[-_A-Za-z0-9]{8,}/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140) || 'gagal tanpa keterangan';
}

export function buildAggregatedImageErrorMessage(
  failures: ImageProviderFailure[],
  mode: 'generate' | 'edit'
): string {
  const detail = failures.map((f) => `${f.provider} (${f.reason})`).join('; ');
  const base = `Semua layanan gambar gagal: ${detail}. Silakan coba lagi beberapa saat lagi.`;
  return mode === 'edit'
    ? `${base} Gambar asli tidak diganti dengan gambar baru.`
    : base;
}

export function extractGeminiInlineImage(
  response: unknown
): { buffer: Buffer; mimeType: string; ext: string } | null {
  const candidates = (response as { candidates?: Array<{ content?: { parts?: unknown[] } }> })
    ?.candidates;
  for (const candidate of candidates ?? []) {
    for (const part of candidate.content?.parts ?? []) {
      const inline = (part as { inlineData?: { data?: string; mimeType?: string } })?.inlineData;
      if (inline?.data) {
        const buffer = Buffer.from(inline.data, 'base64');
        if (buffer.length === 0 || buffer.length > MAX_REMOTE_IMAGE_BYTES) return null;
        const mimeType = (inline.mimeType || 'image/png').split(';')[0];
        const ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
        return { buffer, mimeType, ext };
      }
    }
  }
  return null;
}

export function extractOpenAiImageData(
  json: unknown
): { b64?: string; url?: string } | null {
  const first = (json as { data?: Array<{ b64_json?: string; url?: string }> })?.data?.[0];
  if (!first?.b64_json && !first?.url) return null;
  return { b64: first.b64_json, url: first.url };
}

async function generateViaGeminiImage(params: {
  prompt: string;
  mode: 'generate' | 'edit';
  dimensions: ImageDimensions;
  referenceImage?: { buffer: Buffer; mimeType: string } | null;
}): Promise<{ buffer: Buffer; mimeType: string; ext: string; model: string }> {
  const apiKey = serverConfig.geminiApiKey;
  if (!apiKey) {
    throw new ImageGenerationError('GEMINI_IMAGE_UNCONFIGURED', 'GEMINI_API_KEY belum diatur', 503);
  }
  if (params.mode === 'edit' && !params.referenceImage) {
    throw new ImageGenerationError(
      'REFERENCE_IMAGE_REQUIRED',
      'Gambar referensi wajib dilampirkan untuk menyunting gambar.',
      400
    );
  }
  const model = serverConfig.geminiImageModel;
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const parts: Array<Record<string, unknown>> = [];
    if (params.mode === 'edit' && params.referenceImage) {
      parts.push({
        inlineData: {
          data: params.referenceImage.buffer.toString('base64'),
          mimeType: params.referenceImage.mimeType,
        },
      });
    }
    parts.push({ text: params.prompt.slice(0, 1200) });
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
        abortSignal: controller.signal,
      },
    });
    const image = extractGeminiInlineImage(response);
    if (!image) {
      throw new ImageGenerationError(
        'GEMINI_IMAGE_EMPTY',
        'Gemini tidak mengembalikan data gambar',
        502
      );
    }
    return { ...image, model };
  } catch (err) {
    if (err instanceof ImageGenerationError) throw err;
    const reason = controller.signal.aborted
      ? 'timeout 45 detik'
      : shortProviderReason(err);
    throw new ImageGenerationError('GEMINI_IMAGE_FAILED', reason, 502);
  } finally {
    clearTimeout(timer);
  }
}

async function generateViaOpenAiImage(params: {
  prompt: string;
  mode: 'generate' | 'edit';
  dimensions: ImageDimensions;
  referenceImage?: { buffer: Buffer; mimeType: string } | null;
}): Promise<{ buffer: Buffer; mimeType: string; ext: string; model: string }> {
  const apiKey = serverConfig.openaiApiKey;
  if (!apiKey) {
    throw new ImageGenerationError('OPENAI_IMAGE_UNCONFIGURED', 'OPENAI_API_KEY belum diatur', 503);
  }
  if (params.mode === 'edit' && !params.referenceImage) {
    throw new ImageGenerationError(
      'REFERENCE_IMAGE_REQUIRED',
      'Gambar referensi wajib dilampirkan untuk menyunting gambar.',
      400
    );
  }
  const model = serverConfig.openaiImageModel;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    let res: Response;
    if (params.mode === 'edit' && params.referenceImage) {
      const form = new FormData();
      const blob = new Blob([new Uint8Array(params.referenceImage.buffer)], {
        type: params.referenceImage.mimeType,
      });
      const inExt = params.referenceImage.mimeType.includes('jpeg') ? 'jpg' : 'png';
      form.append('image', blob, `source.${inExt}`);
      form.append('prompt', params.prompt.slice(0, 1200));
      form.append('model', model);
      form.append('n', '1');
      form.append('size', params.dimensions.size);
      res = await fetch(`${serverConfig.openaiBaseUrl}/images/edits`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: controller.signal,
        body: form,
      });
    } else {
      res = await fetch(`${serverConfig.openaiBaseUrl}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          prompt: params.prompt.slice(0, 1200),
          n: 1,
          size: params.dimensions.size,
        }),
      });
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      let message = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(errText) as { error?: { message?: string } };
        if (parsed.error?.message) message = `HTTP ${res.status}: ${parsed.error.message}`;
      } catch {
        if (errText) message = `HTTP ${res.status}: ${errText}`;
      }
      throw new ImageGenerationError('OPENAI_IMAGE_FAILED', shortProviderReason(new Error(message)), 502);
    }
    const json = (await res.json()) as unknown;
    const data = extractOpenAiImageData(json);
    if (data?.b64) {
      const buffer = Buffer.from(data.b64, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_REMOTE_IMAGE_BYTES) {
        throw new ImageGenerationError('OPENAI_IMAGE_SIZE_INVALID', 'Ukuran gambar di luar batas wajar', 502);
      }
      return { buffer, mimeType: 'image/png', ext: 'png', model };
    }
    if (data?.url) {
      if (!isAllowedExternalUrl(data.url, serverConfig.openaiBaseUrl)) {
        throw new ImageGenerationError('INVALID_MEDIA_URL', 'URL gambar dari provider tidak valid', 502);
      }
      const imgRes = await fetch(data.url, { signal: controller.signal });
      if (!imgRes.ok) {
        throw new ImageGenerationError('REMOTE_IMAGE_FETCH_FAILED', `Gagal mengunduh gambar (${imgRes.status})`, 502);
      }
      const buffer = Buffer.from(await imgRes.arrayBuffer());
      if (buffer.length === 0 || buffer.length > MAX_REMOTE_IMAGE_BYTES) {
        throw new ImageGenerationError('OPENAI_IMAGE_SIZE_INVALID', 'Ukuran gambar di luar batas wajar', 502);
      }
      const mimeType = (imgRes.headers.get('content-type') || 'image/png').split(';')[0];
      const ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      return { buffer, mimeType, ext, model };
    }
    throw new ImageGenerationError('OPENAI_IMAGE_EMPTY', 'OpenAI tidak mengembalikan data gambar', 502);
  } catch (err) {
    if (err instanceof ImageGenerationError) throw err;
    const reason = controller.signal.aborted ? 'timeout 45 detik' : shortProviderReason(err);
    throw new ImageGenerationError('OPENAI_IMAGE_FAILED', reason, 502);
  } finally {
    clearTimeout(timer);
  }
}

const STYLE_TAG_HINTS: Record<string,string> = {
  wrappedup:'aesthetic wrapped fabric and packaging texture, soft studio light',
  evergreenfable:'elegant fairytale illustration, emerald and soft gold palette',
  'batik-neon':'modern parang batik motif, cinematic cyan-amber neon light',
  'clay-3d':'soft claymation 3D figure, warm studio light, tactile matte clay',
  'editorial-glass':'frosted glass geometry, clean Swiss editorial poster typography',
  'arsitektur-tropis':'modern tropical architecture render, teak wood, golden hour',
  'studio-produk':'cream travertine podium, crisp commercial leaf shadows',
  'anime-sinematik':'widescreen anime illustration, sharp rim light, dramatic sky',
};
export function expandStyleTags(prompt: string): string {
  return prompt.replace(/@([a-z0-9][a-z0-9_-]*)/gi, (m, tag) => {
    const hint = STYLE_TAG_HINTS[String(tag).toLowerCase()];
    return hint ? `${m} (${hint})` : m;
  });
}
function buildEffectiveImagePrompt(
  prompt: string,
  aspectRatio?: ImageAspectRatio,
  format?: ImageOutputFormat
): string {
  const cues: string[] = [];
  if (aspectRatio) {
    cues.push(`aspect ratio ${aspectRatio} framing`);
  }
  if (format === 'webp_anim') {
    cues.push('dynamic lively motion aesthetic, crisp high-detail keyframes');
  }
  if (format === 'image') cues.push('high detail, sharp focus');
  const expanded = expandStyleTags(prompt);
  return `${expanded} (${cues.join(', ')})`.slice(0, 1200);
}

export async function generateOrEditImage(params: {
  userId: string;
  prompt: string;
  conversationId?: string | null;
  mode?: ImageWorkflowMode;
  aspectRatio?: ImageAspectRatio;
  format?: ImageOutputFormat;
  imageBase64?: string;
  imageMimeType?: string;
  baseOrigin?: string;
}): Promise<GeneratedImageArtifact> {
  const start = Date.now();
  const cleanedPrompt = cleanMediaPrompt(params.prompt) || params.prompt.trim();
  const referenceImage = decodeBase64Image(params.imageBase64);
  if (referenceImage && params.imageMimeType?.startsWith('image/')) {
    referenceImage.mimeType = params.imageMimeType;
  }

  const classifiedIntent = classifyMediaIntent({
    prompt: cleanedPrompt,
    hasReferenceImage: Boolean(referenceImage),
    requestedMode: params.mode,
  });

  const aspectRatio: ImageAspectRatio =
    params.aspectRatio || extractRequestedAspectRatio(cleanedPrompt) || '1:1';
  const targetDimensions = mapAspectRatioToDimensions(aspectRatio);
  const format: ImageOutputFormat = params.format || 'image';

  // Reframe aspect-ratio requests preserve the original subject without calling sd-v1-5-img2img or flux text-to-image.
  if (classifiedIntent === 'reframe_aspect_ratio' && referenceImage) {
    const ext = referenceImage.mimeType.includes('jpeg')
      ? 'jpg'
      : referenceImage.mimeType.includes('webp')
        ? 'webp'
        : 'png';
    const fileName = `nawak-reframe-${Date.now()}.${ext}`;
    const { attachment, downloadUrl } = await putObjectBuffer({
      userId: params.userId,
      originalName: fileName,
      mimeType: referenceImage.mimeType,
      buffer: referenceImage.buffer,
      conversationId: params.conversationId ?? null,
      kind: 'image',
      metadata: {
        prompt: cleanedPrompt.slice(0, 400),
        mode: 'reframe_aspect_ratio',
        aspectRatio,
        targetDimensions,
        routeSource: 'reframe-preserve',
      },
      baseOrigin: params.baseOrigin,
    });

    await dataStore.addAuditLog({
      user_id: params.userId,
      job_id: null,
      operation: 'image.reframe_preserve',
      route_source: 'reframe-preserve',
      model_name: 'subject-preserve',
      latency_ms: Date.now() - start,
      status: 'ok',
      error_code: null,
    });

    const kb = (referenceImage.buffer.length / 1024).toFixed(1);
    const previewDataUrl =
      referenceImage.buffer.length <= MAX_INLINE_PREVIEW_BYTES
        ? `data:${referenceImage.mimeType};base64,${referenceImage.buffer.toString('base64')}`
        : undefined;

    return {
      id: attachment.id,
      title: fileName,
      mimeType: referenceImage.mimeType,
      sizeBytes: referenceImage.buffer.length,
      sizeLabel: `${kb} KB`,
      downloadUrl,
      previewUrl: downloadUrl,
      previewDataUrl,
      routeSource: 'reframe-preserve',
      modeUsed: 'reframe_aspect_ratio',
      targetDimensions: { width: targetDimensions.width, height: targetDimensions.height },
      notice: `Gambar asli dipertahankan utuh untuk target rasio ${aspectRatio} (${targetDimensions.size}) tanpa regenerasi AI yang mengubah subjek.`,
      prompt: cleanedPrompt,
      aspectRatio,
      format,
    };
  }

  const mode: 'generate' | 'edit' =
    classifiedIntent === 'edit_image' && referenceImage ? 'edit' : 'generate';

  if (params.mode === 'edit' && !referenceImage) {
    throw new ImageGenerationError(
      'REFERENCE_IMAGE_REQUIRED',
      'Gambar referensi wajib dilampirkan untuk menyunting gambar.',
      400
    );
  }

  const effectivePrompt = buildEffectiveImagePrompt(cleanedPrompt, aspectRatio, format);
  const cfConfigured = hasCloudflareImageConfig();
  const omniConfigured = Boolean(
    serverConfig.omniRouteEnabled && serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey
  );
  const geminiConfigured = Boolean(serverConfig.geminiApiKey);
  const openAiConfigured = Boolean(serverConfig.openaiApiKey);

  if (!cfConfigured && !omniConfigured && !geminiConfigured && !openAiConfigured) {
    throw new ImageGenerationError(
      'IMAGE_PROVIDER_UNCONFIGURED',
      'Layanan pembuatan gambar belum aktif di server saat ini. Silakan coba beberapa saat lagi.',
      503
    );
  }

  type ImageRouteSource = 'cloudflare-workers-ai' | 'omniroute' | 'gemini-image' | 'openai-image';
  let output: { buffer: Buffer; mimeType: string; ext: string; model: string } | null = null;
  let routeSource: ImageRouteSource = 'cloudflare-workers-ai';
  const failures: ImageProviderFailure[] = [];

  const providers: Array<{
    name: string;
    route: ImageRouteSource;
    configured: boolean;
    run: () => Promise<{ buffer: Buffer; mimeType: string; ext: string; model: string }>;
  }> = [
    {
      name: 'Cloudflare',
      route: 'cloudflare-workers-ai',
      configured: cfConfigured,
      run: () =>
        generateViaCloudflare({
          prompt: effectivePrompt,
          mode,
          dimensions: targetDimensions,
          referenceImage,
        }),
    },
    {
      name: 'OmniRoute',
      route: 'omniroute',
      configured: omniConfigured,
      run: () =>
        generateViaOmniRoute({
          prompt: effectivePrompt,
          mode,
          dimensions: targetDimensions,
          referenceImage,
        }),
    },
    {
      name: 'Gemini',
      route: 'gemini-image',
      configured: geminiConfigured,
      run: () =>
        generateViaGeminiImage({
          prompt: effectivePrompt,
          mode,
          dimensions: targetDimensions,
          referenceImage,
        }),
    },
    {
      name: 'OpenAI',
      route: 'openai-image',
      configured: openAiConfigured,
      run: () =>
        generateViaOpenAiImage({
          prompt: effectivePrompt,
          mode,
          dimensions: targetDimensions,
          referenceImage,
        }),
    },
  ];

  // Berurutan: Cloudflare -> OmniRoute -> Gemini -> OpenAI. Untuk edit,
  // gambar referensi selalu diteruskan ke provider mana pun yang dicoba.
  for (const provider of providers) {
    if (output) break;
    if (!provider.configured) {
      failures.push({ provider: provider.name, reason: 'belum terkonfigurasi di server' });
      continue;
    }
    try {
      output = await provider.run();
      routeSource = provider.route;
    } catch (err) {
      const reason = shortProviderReason(err);
      failures.push({ provider: provider.name, reason });
      console.warn(`[imagePipeline] ${provider.name} ${mode} failed: ${reason.slice(0, 140)}`);
    }
  }

  if (!output) {
    const errorCode = mode === 'edit' ? 'IMAGE_EDIT_PROVIDER_FAILED' : 'IMAGE_PROVIDER_FAILED';
    await dataStore.addAuditLog({
      user_id: params.userId,
      job_id: null,
      operation: mode === 'edit' ? 'image.edit' : 'image.generate',
      route_source: 'image-fallback-chain',
      model_name: failures.map((f) => f.provider).join('+'),
      latency_ms: Date.now() - start,
      status: 'error',
      error_code: errorCode,
    });
    throw new ImageGenerationError(
      errorCode,
      buildAggregatedImageErrorMessage(failures, mode),
      502
    );
  }

  const isStaticWhenAnimRequested =
    format === 'webp_anim' &&
    (!output.mimeType.includes('webp') || !output.buffer.includes(Buffer.from('ANIM')));
  const animNotice = isStaticWhenAnimRequested
    ? 'Provider saat ini mengembalikan gambar statis (animasi WebP asli belum didukung oleh provider aktif).'
    : undefined;

  const fileName = `nawak-image-${Date.now()}.${output.ext}`;
  const { attachment, downloadUrl } = await putObjectBuffer({
    userId: params.userId,
    originalName: fileName,
    mimeType: output.mimeType,
    buffer: output.buffer,
    conversationId: params.conversationId ?? null,
    kind: 'image',
    metadata: {
      prompt: cleanedPrompt.slice(0, 400),
      mode,
      aspectRatio,
      targetDimensions,
      format,
      routeSource,
      model: output.model,
      ...(format === 'webp_anim' ? { animated: !isStaticWhenAnimRequested } : {}),
    },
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
    modeUsed: mode,
    targetDimensions: { width: targetDimensions.width, height: targetDimensions.height },
    ...(animNotice ? { notice: animNotice, animated: false } : format === 'webp_anim' ? { animated: true } : {}),
    prompt: cleanedPrompt,
    aspectRatio,
    format,
  };
}
