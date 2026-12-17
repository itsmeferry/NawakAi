import crypto from 'node:crypto';
import { serverConfig } from './config.ts';
import { dataStore, type DbAttachment } from './store.ts';

export const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
  'text/markdown',
  'application/json',
  'text/javascript',
  'application/typescript',
  'text/html',
  'text/css',
  'application/xml',
]);

export function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/\.{2,}/g, '.')
    .slice(0, 120);
  return cleaned || 'lampiran.bin';
}

export function inferAttachmentKind(mimeType: string, fileName: string): DbAttachment['kind'] {
  const lower = fileName.toLowerCase();
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/') || /\.(mp4|webm|mov)$/.test(lower)) return 'video';
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (mimeType.includes('wordprocessingml') || lower.endsWith('.docx')) return 'docx';
  if (mimeType.includes('spreadsheetml') || lower.endsWith('.xlsx')) return 'xlsx';
  if (mimeType === 'text/csv' || lower.endsWith('.csv')) return 'csv';
  if (/\.(ts|tsx|js|jsx|kt|java|py|json|html|css|md|sql|sh)$/.test(lower)) return 'code';
  return 'upload';
}

export function validateUploadMeta(mimeType: string, sizeBytes: number): { ok: boolean; error?: string } {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      error: `Tipe file "${mimeType}" tidak diizinkan.`,
    };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: 'Ukuran file tidak valid.' };
  }
  if (sizeBytes > serverConfig.maxUploadBytes) {
    const mb = Math.round(serverConfig.maxUploadBytes / (1024 * 1024));
    return { ok: false, error: `Ukuran file melebihi batas maksimal ${mb} MB.` };
  }
  return { ok: true };
}

// Local signed blob store (hot cache + fallback when Supabase Storage / S3 is not configured or fails)
const MAX_LOCAL_BLOB_ITEMS = 80;
const localBlobStore = new Map<string, { buffer: Buffer; mimeType: string; fileName: string }>();

function setLocalBlob(storageKey: string, entry: { buffer: Buffer; mimeType: string; fileName: string }): void {
  if (localBlobStore.has(storageKey)) {
    localBlobStore.delete(storageKey);
  }
  while (localBlobStore.size >= MAX_LOCAL_BLOB_ITEMS) {
    const oldestKey = localBlobStore.keys().next().value;
    if (!oldestKey) break;
    localBlobStore.delete(oldestKey);
  }
  localBlobStore.set(storageKey, entry);
}

function encodeStorageKey(storageKey: string): string {
  return storageKey
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function signDownloadUrl(
  attachmentId: string,
  userId: string,
  ttlSeconds = 3600,
  baseOrigin = ''
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = crypto
    .createHmac('sha256', serverConfig.signedUrlSecret)
    .update(`${attachmentId}:${userId}:${exp}`)
    .digest('hex')
    .slice(0, 32);
  const relPath = `/api/bff/v1/attachments/${encodeURIComponent(attachmentId)}/download?uid=${encodeURIComponent(userId)}&exp=${exp}&sig=${sig}`;
  const normalizedOrigin = baseOrigin.trim().replace(/\/+$/, '');
  return normalizedOrigin ? `${normalizedOrigin}${relPath}` : relPath;
}

export function verifySignedDownloadParams(
  attachmentId: string,
  userId: string,
  expStr: string,
  sig: string
): boolean {
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = crypto
    .createHmac('sha256', serverConfig.signedUrlSecret)
    .update(`${attachmentId}:${userId}:${exp}`)
    .digest('hex')
    .slice(0, 32);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signUploadToken(storageKey: string, userId: string, mimeType: string, ttlSeconds = 600): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = crypto
    .createHmac('sha256', serverConfig.signedUrlSecret)
    .update(`up:${storageKey}:${userId}:${mimeType}:${exp}`)
    .digest('hex')
    .slice(0, 32);
  return `${exp}.${sig}`;
}

export async function putObjectBuffer(params: {
  userId: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
  conversationId?: string | null;
  kind?: DbAttachment['kind'];
  metadata?: Record<string, unknown>;
  baseOrigin?: string;
}): Promise<{ attachment: DbAttachment; downloadUrl: string }> {
  const safeName = sanitizeFileName(params.originalName);
  const uniqueId = crypto.randomUUID();
  const storageKey = `${params.userId}/${uniqueId}-${safeName}`;
  const encodedKey = encodeStorageKey(storageKey);
  const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');

  let provider: DbAttachment['storage_provider'] = 'local';

  // Always keep a bounded local blob copy in sync so immediate APK/web downloads never 404
  setLocalBlob(storageKey, {
    buffer: params.buffer,
    mimeType: params.mimeType,
    fileName: safeName,
  });

  if (serverConfig.supabaseEnabled) {
    try {
      const uploadRes = await fetch(
        `${serverConfig.supabaseUrl}/storage/v1/object/${encodeURIComponent(serverConfig.supabaseStorageBucket)}/${encodedKey}`,
        {
          method: 'POST',
          headers: {
            apikey: serverConfig.supabaseServiceRoleKey,
            Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
            'Content-Type': params.mimeType,
            'x-upsert': 'true',
          },
          body: new Uint8Array(params.buffer),
        }
      );
      if (uploadRes.ok) {
        provider = 'supabase';
      } else {
        console.warn('[storage] Supabase upload status:', uploadRes.status, 'keeping local blob store sync');
      }
    } catch (err) {
      console.warn('[storage] Supabase upload error:', (err as Error).message);
    }
  }

  const attachment = await dataStore.createAttachment({
    user_id: params.userId,
    conversation_id: params.conversationId ?? null,
    storage_provider: provider,
    storage_key: storageKey,
    original_name: safeName,
    mime_type: params.mimeType,
    size_bytes: params.buffer.length,
    kind: params.kind || inferAttachmentKind(params.mimeType, safeName),
    sha256_hash: sha256,
    metadata: params.metadata || {},
  });

  await dataStore.incrementQuota(params.userId, { upload_bytes: params.buffer.length });

  return {
    attachment,
    downloadUrl: signDownloadUrl(attachment.id, params.userId, 3600, params.baseOrigin || ''),
  };
}

export async function getObjectBuffer(attachment: DbAttachment): Promise<Buffer | null> {
  const cachedLocal = localBlobStore.get(attachment.storage_key);
  if (cachedLocal) {
    return cachedLocal.buffer;
  }

  if (attachment.storage_provider === 'supabase' && serverConfig.supabaseEnabled) {
    const encodedKey = encodeStorageKey(attachment.storage_key);
    const bucket = encodeURIComponent(serverConfig.supabaseStorageBucket);
    const candidates = [
      `${serverConfig.supabaseUrl}/storage/v1/object/authenticated/${bucket}/${encodedKey}`,
      `${serverConfig.supabaseUrl}/storage/v1/object/${bucket}/${encodedKey}`,
    ];
    for (const url of candidates) {
      try {
        const res = await fetch(url, {
          headers: {
            apikey: serverConfig.supabaseServiceRoleKey,
            Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
          },
        });
        if (res.ok) {
          const ab = await res.arrayBuffer();
          const buf = Buffer.from(ab);
          if (buf.length > 0) {
            setLocalBlob(attachment.storage_key, {
              buffer: buf,
              mimeType: attachment.mime_type,
              fileName: attachment.original_name,
            });
            return buf;
          }
        }
      } catch (err) {
        console.warn('[storage] Supabase download error:', (err as Error).message);
      }
    }
  }

  return null;
}

export function createPresignedUploadInfo(params: {
  userId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): {
  ok: boolean;
  error?: string;
  storageKey?: string;
  uploadUrl?: string;
  uploadToken?: string;
  expiresInSeconds?: number;
  provider?: string;
} {
  const validation = validateUploadMeta(params.mimeType, params.sizeBytes);
  if (!validation.ok) return { ok: false, error: validation.error };

  const safeName = sanitizeFileName(params.fileName);
  const storageKey = `${params.userId}/${crypto.randomUUID()}-${safeName}`;
  const uploadToken = signUploadToken(storageKey, params.userId, params.mimeType, 600);

  return {
    ok: true,
    storageKey,
    uploadUrl: `/api/bff/v1/attachments/upload`,
    uploadToken,
    expiresInSeconds: 600,
    provider: serverConfig.supabaseEnabled ? 'supabase' : 'local',
  };
}
