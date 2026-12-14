import { serverConfig } from './config.ts';
import { putObjectBuffer } from './storage.ts';
import { dataStore } from './store.ts';

export interface GeneratedImageArtifact {
  id: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  downloadUrl: string;
  previewUrl: string;
  routeSource: 'omniroute' | 'local-render';
  prompt: string;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildFallbackArtworkSvg(prompt: string): Buffer {
  const safePrompt = escapeXml(prompt.slice(0, 96));
  const hueA = Math.abs(prompt.split('').reduce((a, c) => a + c.charCodeAt(0) * 13, 0)) % 360;
  const hueB = (hueA + 52) % 360;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768" viewBox="0 0 1024 768">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(${hueA}, 72%, 24%)" />
      <stop offset="55%" stop-color="hsl(${hueB}, 68%, 36%)" />
      <stop offset="100%" stop-color="#0B1220" />
    </linearGradient>
    <radialGradient id="glow" cx="68%" cy="32%" r="55%">
      <stop offset="0%" stop-color="hsl(${hueB}, 90%, 72%)" stop-opacity="0.72" />
      <stop offset="100%" stop-color="hsl(${hueA}, 80%, 30%)" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1024" height="768" fill="url(#bg)" />
  <rect width="1024" height="768" fill="url(#glow)" />
  <circle cx="690" cy="260" r="165" fill="rgba(255,255,255,0.12)" />
  <circle cx="690" cy="260" r="112" fill="rgba(255,255,255,0.18)" />
  <rect x="64" y="544" width="896" height="156" rx="28" fill="rgba(9,13,22,0.52)" stroke="rgba(255,255,255,0.18)" />
  <text x="100" y="600" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="#E2E8F0">NawakAi Visual Studio</text>
  <text x="100" y="644" font-family="system-ui, -apple-system, sans-serif" font-size="24" fill="#FFFFFF">${safePrompt}</text>
</svg>`;
  return Buffer.from(svg, 'utf8');
}

export async function generateOrEditImage(params: {
  userId: string;
  prompt: string;
  conversationId?: string | null;
  mode?: 'generate' | 'edit';
}): Promise<GeneratedImageArtifact> {
  const start = Date.now();
  let imageBuffer: Buffer | null = null;
  let mimeType = 'image/svg+xml';
  let ext = 'svg';
  let routeSource: GeneratedImageArtifact['routeSource'] = 'local-render';

  // 1. Try OmniRoute image generation endpoint if configured
  if (serverConfig.omniRouteBaseUrl && serverConfig.omniRouteApiKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 18000);
      const res = await fetch(`${serverConfig.omniRouteBaseUrl}/images/generations`, {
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
      clearTimeout(timer);

      if (res.ok) {
        const json = (await res.json()) as {
          data?: Array<{ b64_json?: string; url?: string }>;
        };
        const b64 = json.data?.[0]?.b64_json;
        const remoteUrl = json.data?.[0]?.url;
        if (b64) {
          imageBuffer = Buffer.from(b64, 'base64');
          mimeType = 'image/png';
          ext = 'png';
          routeSource = 'omniroute';
        } else if (remoteUrl) {
          const imgRes = await fetch(remoteUrl);
          if (imgRes.ok) {
            const ab = await imgRes.arrayBuffer();
            imageBuffer = Buffer.from(ab);
            mimeType = imgRes.headers.get('content-type') || 'image/png';
            ext = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
            routeSource = 'omniroute';
          }
        }
      }
    } catch {
      // Fallback below
    }
  }

  if (!imageBuffer) {
    imageBuffer = buildFallbackArtworkSvg(params.prompt);
    mimeType = 'image/svg+xml';
    ext = 'svg';
    routeSource = 'local-render';
  }

  const fileName = `nawak-image-${Date.now()}.${ext}`;
  const { attachment, downloadUrl } = await putObjectBuffer({
    userId: params.userId,
    originalName: fileName,
    mimeType,
    buffer: imageBuffer,
    conversationId: params.conversationId ?? null,
    kind: 'image',
    metadata: { prompt: params.prompt.slice(0, 400), mode: params.mode || 'generate', routeSource },
  });

  await dataStore.incrementQuota(params.userId, { image_count: 1 });
  await dataStore.addAuditLog({
    user_id: params.userId,
    job_id: null,
    operation: params.mode === 'edit' ? 'image.edit' : 'image.generate',
    route_source: routeSource,
    model_name: routeSource === 'omniroute' ? 'omniroute-image' : 'studio-vector-fallback',
    latency_ms: Date.now() - start,
    status: routeSource === 'omniroute' ? 'ok' : 'fallback',
    error_code: null,
  });

  const kb = (imageBuffer.length / 1024).toFixed(1);
  return {
    id: attachment.id,
    title: fileName,
    mimeType,
    sizeBytes: imageBuffer.length,
    sizeLabel: `${kb} KB`,
    downloadUrl,
    previewUrl: downloadUrl,
    routeSource,
    prompt: params.prompt,
  };
}
