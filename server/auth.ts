import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { serverConfig } from './config.ts';
import { dataStore, type DbUser, type UserRole } from './store.ts';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  isGuest: boolean;
  displayName: string;
  email: string | null;
  iat: number;
  exp: number;
}

export interface AuthedRequest extends Request {
  auth?: AccessTokenPayload;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function signAccessToken(user: DbUser): { token: string; expiresAt: string } {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + serverConfig.accessTtlSeconds;
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: AccessTokenPayload = {
    sub: user.id,
    role: user.role,
    isGuest: user.is_guest,
    displayName: user.display_name,
    email: user.email,
    iat: nowSec,
    exp: expSec,
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', serverConfig.jwtSecret).update(`${header}.${body}`).digest()
  );
  return {
    token: `${header}.${body}.${sig}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', serverConfig.jwtSecret).update(`${header}.${body}`).digest()
  );
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(body).toString('utf8')) as AccessTokenPayload;
    if (!payload.sub || typeof payload.exp !== 'number') return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function issueSessionTokens(
  user: DbUser,
  meta: { deviceLabel?: string; userAgent?: string; ipAddress?: string } = {}
): Promise<{
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  user: {
    id: string;
    email: string | null;
    displayName: string;
    role: UserRole;
    isGuest: boolean;
  };
}> {
  const { token: accessToken, expiresAt: accessExpiresAt } = signAccessToken(user);
  const refreshToken = `nwk_rt_${crypto.randomBytes(32).toString('hex')}`;
  const refreshExpiresAt = new Date(Date.now() + serverConfig.refreshTtlSeconds * 1000).toISOString();

  await dataStore.createSession({
    user_id: user.id,
    refresh_token_hash: hashToken(refreshToken),
    device_label: meta.deviceLabel || 'web',
    user_agent: meta.userAgent || null,
    ip_address: meta.ipAddress || null,
    expires_at: refreshExpiresAt,
  });

  return {
    accessToken,
    accessExpiresAt,
    refreshToken,
    refreshExpiresAt,
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      role: user.role,
      isGuest: user.is_guest,
    },
  };
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      error: 'AUTH_REQUIRED',
      message: 'Sesi login diperlukan untuk mengakses resource ini.',
    });
    return;
  }
  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({
      error: 'INVALID_OR_EXPIRED_TOKEN',
      message: 'Token akses tidak valid atau sudah kedaluwarsa.',
    });
    return;
  }
  req.auth = payload;
  next();
}

export function optionalAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyAccessToken(token);
    if (!payload) {
      // Token dikirim tapi kedaluwarsa/rusak: jangan diam-diam turun
      // jadi anonim (kuota/identitas berubah tanpa disadari klien).
      // 401 membuat klien me-refresh sesi lalu mengulang sekali.
      res.status(401).json({
        error: 'INVALID_OR_EXPIRED_TOKEN',
        message: 'Token akses tidak valid atau sudah kedaluwarsa.',
      });
      return;
    }
    req.auth = payload;
  }
  next();
}

/** Sesi akun terdaftar (bukan tamu/anonim) untuk endpoint operasional. */
export function requireNonGuestAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.auth || req.auth.isGuest) {
      res.status(403).json({
        error: 'ACCOUNT_REQUIRED',
        message: 'Endpoint ini memerlukan sesi akun terdaftar.',
      });
      return;
    }
    next();
  });
}
