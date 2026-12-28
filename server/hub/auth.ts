// Auth Hub: kredensial per aplikasi+tenant dari environment server,
// request ditandatangani HMAC-SHA256 (timestamp + nonce + hash body)
// untuk anti-replay. Secret tidak pernah dilog atau dikembalikan.

import crypto from 'node:crypto';
import { HubError } from './schemas.ts';

export type HubScope =
  | 'chat'
  | 'chat:stream'
  | 'research'
  | 'actions'
  | 'image'
  | 'tts'
  | 'documents'
  | 'agent';

export interface HubCredential {
  key_id: string;
  app_id: string;
  tenant_id: string;
  secret: string;
  scopes: HubScope[];
  status?: 'active' | 'revoked';
}

export interface HubConfig {
  enabled: boolean;
  credentials: HubCredential[];
  signatureToleranceSec: number;
  quotaTimezone: string;
}

const KNOWN_SCOPES = new Set<string>([
  'chat',
  'chat:stream',
  'research',
  'actions',
  'image',
  'tts',
  'documents',
  'agent',
]);

export function parseHubCredentials(raw: string | undefined): HubCredential[] {
  if (!raw || !raw.trim()) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out: HubCredential[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    if (
      typeof c.key_id !== 'string' ||
      typeof c.app_id !== 'string' ||
      typeof c.tenant_id !== 'string' ||
      typeof c.secret !== 'string' ||
      !c.key_id.trim() ||
      !c.secret.trim()
    ) {
      continue;
    }
    const scopes = Array.isArray(c.scopes)
      ? (c.scopes.filter((s) => typeof s === 'string' && KNOWN_SCOPES.has(s)) as HubScope[])
      : [];
    out.push({
      key_id: c.key_id.trim(),
      app_id: c.app_id.trim(),
      tenant_id: c.tenant_id.trim(),
      secret: c.secret,
      scopes,
      status: c.status === 'revoked' ? 'revoked' : 'active',
    });
  }
  return out;
}

export function loadHubConfig(env: NodeJS.ProcessEnv = process.env): HubConfig {
  return {
    enabled: String(env.HUB_ENABLED ?? '').trim().toLowerCase() === 'true',
    credentials: parseHubCredentials(env.HUB_CREDENTIALS_JSON),
    signatureToleranceSec: Math.max(30, Number(env.HUB_SIGNATURE_TOLERANCE_SEC) || 300),
    quotaTimezone: (env.HUB_QUOTA_TIMEZONE || 'Asia/Jakarta').trim() || 'Asia/Jakarta',
  };
}

export function sha256Hex(data: string | Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function signHubRequest(secret: string, timestamp: string, nonce: string, rawBody: string | Buffer): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${nonce}.${sha256Hex(rawBody)}`)
    .digest('hex');
}

export interface HubAuthInput {
  authorization?: string;
  timestamp?: string;
  nonce?: string;
  signature?: string;
  rawBody: string | Buffer;
}

export interface HubAuthResult {
  credential: HubCredential;
  nonce: string;
  timestampSec: number;
}

export function authenticateHubRequest(
  config: HubConfig,
  input: HubAuthInput,
  nowMs: number = Date.now()
): HubAuthResult {
  const auth = String(input.authorization ?? '').trim();
  const match = /^Bearer\s+nhk_([A-Za-z0-9._-]+)$/.exec(auth);
  if (!match) {
    throw new HubError(401, 'UNAUTHENTICATED', 'Kredensial hub tidak ada atau formatnya salah.');
  }
  const credential = config.credentials.find(
    (c) => c.key_id === match[1] && c.status !== 'revoked'
  );
  if (!credential) {
    throw new HubError(401, 'UNAUTHENTICATED', 'Kredensial hub tidak dikenal atau sudah dicabut.');
  }
  const timestamp = String(input.timestamp ?? '').trim();
  const nonce = String(input.nonce ?? '').trim();
  const signature = String(input.signature ?? '').trim().toLowerCase();
  if (!timestamp || !nonce || !signature) {
    throw new HubError(401, 'SIGNATURE_INVALID', 'Header tanda tangan hub tidak lengkap.');
  }
  const timestampSec = Number(timestamp);
  if (!Number.isFinite(timestampSec) || timestampSec <= 0) {
    throw new HubError(401, 'SIGNATURE_INVALID', 'Timestamp hub tidak valid.');
  }
  const skewSec = Math.abs(Math.floor(nowMs / 1000) - timestampSec);
  if (skewSec > config.signatureToleranceSec) {
    throw new HubError(401, 'SIGNATURE_INVALID', 'Timestamp hub di luar toleransi waktu.');
  }
  if (nonce.length < 8 || nonce.length > 128) {
    throw new HubError(401, 'SIGNATURE_INVALID', 'Nonce hub tidak valid.');
  }
  const expected = signHubRequest(credential.secret, timestamp, nonce, input.rawBody);
  const expectedBuf = Buffer.from(expected, 'hex');
  let givenBuf: Buffer;
  try {
    givenBuf = Buffer.from(signature, 'hex');
  } catch {
    givenBuf = Buffer.alloc(0);
  }
  if (givenBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(givenBuf, expectedBuf)) {
    throw new HubError(401, 'SIGNATURE_INVALID', 'Tanda tangan hub tidak cocok.');
  }
  return { credential, nonce, timestampSec };
}

export function requireHubScope(credential: HubCredential, scope: HubScope): void {
  if (!credential.scopes.includes(scope)) {
    throw new HubError(403, 'SCOPE_NOT_GRANTED', `Scope ${scope} belum diberikan untuk kredensial ini.`);
  }
}

export function requireTenantMatch(credential: HubCredential, appId: string, tenantId: string): void {
  if (credential.app_id !== appId || credential.tenant_id !== tenantId) {
    throw new HubError(
      403,
      'TENANT_MISMATCH',
      'app_id/tenant_id pada body tidak cocok dengan pemilik kredensial.'
    );
  }
}

export function hashHubUserId(appId: string, tenantId: string, userId: string): string {
  return sha256Hex(`${appId}:${tenantId}:${userId}`).slice(0, 32);
}
