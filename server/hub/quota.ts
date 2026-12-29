// Kuota, nonce anti-replay, dan idempotency Hub.
// Produksi memakai tabel/RPC Supabase master (migration 011) agar
// hitungan tidak reset saat proses restart; permukaan berbiaya
// fail-closed (502) bila store tidak terjangkau. Implementasi memory
// hanya untuk test dan pengembangan lokal eksplisit.

import { serverConfig } from '../config.ts';
import { HubError } from './schemas.ts';

export const HUB_CHAT_LIMITS = { appDay: 400, tenantDay: 200, userDay: 50 } as const;
// Fase 1b: satu riset = 5 unit dari kolam kuota gabungan yang sama
// (tanpa migration; kolom surface hanya label rincian).
export const HUB_RESEARCH_CHARGE = 5;
// Fase 2b: konteks selected_records (record termasking per KK) =
// 3 unit dari kolam gabungan yang sama, menggantikan charge chat
// biasa (bukan tambahan di atas charge Tier 3).
export const HUB_SELECTED_RECORDS_CHARGE = 3;
// Fase 3b: ekstraksi foto nota yang menghasilkan usulan valid =
// 3 unit kolam gabungan; gagal/tidak terbaca tanpa charge.
export const HUB_DOCUMENT_EXTRACT_CHARGE = 3;
// Fase 4: sapaan suara yang baru di-generate = 1 unit kolam gabungan;
// cache hit teks+suara = 0 (tidak ada biaya provider). Gagal tanpa charge.
export const HUB_TTS_GENERATE_CHARGE = 1;
export const HUB_RATE_LIMITS = {
  tenantPerMinute: 20,
  userPerMinute: 5,
  maxConcurrentStreamsPerTenant: 3,
} as const;

export interface HubUsageSnapshot {
  day: string;
  app_used: number;
  tenant_used: number;
  user_used: number | null;
  app_day_remaining: number;
  tenant_day_remaining: number;
  user_day_remaining: number | null;
}

export interface HubChargeResult {
  ok: boolean;
  usage: HubUsageSnapshot;
}

export interface HubIdempotencyRecord {
  bodyHash: string;
  status: 'pending' | 'completed';
  response: unknown | null;
}

export interface HubStore {
  claimNonce(keyId: string, nonce: string, expiresAtMs: number): Promise<boolean>;
  getUsage(params: {
    day: string;
    appId: string;
    tenantId: string;
    userHash?: string;
  }): Promise<HubUsageSnapshot>;
  charge(params: {
    day: string;
    appId: string;
    tenantId: string;
    userHash: string;
    surface: string;
    charge: number;
  }): Promise<HubChargeResult>;
  getIdempotency(keyId: string, idempotencyKey: string): Promise<HubIdempotencyRecord | null>;
  claimIdempotency(
    keyId: string,
    idempotencyKey: string,
    bodyHash: string,
    expiresAtMs: number
  ): Promise<'claimed' | 'exists'>;
  completeIdempotency(
    keyId: string,
    idempotencyKey: string,
    response: unknown
  ): Promise<void>;
  releaseIdempotency(keyId: string, idempotencyKey: string): Promise<void>;
}

export function hubQuotaDay(nowMs: number, timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(nowMs));
    return parts;
  } catch {
    return new Date(nowMs).toISOString().slice(0, 10);
  }
}

export function secondsUntilQuotaReset(nowMs: number, timezone: string): number {
  // Reset 00.00 zona kuota. Hitung offset zona saat ini lalu jarak ke
  // tengah malam berikutnya; cukup akurat untuk retry_after_sec.
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = Object.fromEntries(
      fmt.formatToParts(new Date(nowMs)).map((p) => [p.type, p.value])
    );
    const asUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour) % 24,
      Number(parts.minute),
      Number(parts.second)
    );
    const offsetMs = asUtc - nowMs;
    const nextMidnightUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day) + 1
    );
    return Math.max(1, Math.ceil((nextMidnightUtc - offsetMs - nowMs) / 1000));
  } catch {
    return 3600;
  }
}

function snapshot(
  day: string,
  appUsed: number,
  tenantUsed: number,
  userUsed: number | null
): HubUsageSnapshot {
  return {
    day,
    app_used: appUsed,
    tenant_used: tenantUsed,
    user_used: userUsed,
    app_day_remaining: Math.max(0, HUB_CHAT_LIMITS.appDay - appUsed),
    tenant_day_remaining: Math.max(0, HUB_CHAT_LIMITS.tenantDay - tenantUsed),
    user_day_remaining:
      userUsed === null ? null : Math.max(0, HUB_CHAT_LIMITS.userDay - userUsed),
  };
}

// Jam bisa diinjeksi agar expiry nonce/idempotency konsisten dengan
// jam pemanggil (router menerima `now` sendiri). Tanpa ini, expiry
// yang dihitung dari jam injeksi dibandingkan ke jam dinding dan
// replay bisa dianggap kedaluwarsa lalu dieksekusi ulang.
export function createMemoryHubStore(now: () => number = Date.now): HubStore {
  const nonces = new Map<string, number>();
  const usage = new Map<string, number>();
  const idem = new Map<string, HubIdempotencyRecord & { expiresAtMs: number }>();
  const usageKey = (day: string, scope: string, id: string) => `${day}|${scope}|${id}`;
  const readUsage = (day: string, appId: string, tenantId: string, userHash?: string) =>
    snapshot(
      day,
      usage.get(usageKey(day, 'app', appId)) ?? 0,
      usage.get(usageKey(day, 'tenant', `${appId}:${tenantId}`)) ?? 0,
      userHash ? usage.get(usageKey(day, 'user', `${appId}:${tenantId}:${userHash}`)) ?? 0 : null
    );
  return {
    async claimNonce(keyId, nonce, expiresAtMs) {
      const key = `${keyId}|${nonce}`;
      const existing = nonces.get(key);
      if (existing && existing > now()) return false;
      nonces.set(key, expiresAtMs);
      return true;
    },
    async getUsage({ day, appId, tenantId, userHash }) {
      return readUsage(day, appId, tenantId, userHash);
    },
    async charge({ day, appId, tenantId, userHash, charge }) {
      const before = readUsage(day, appId, tenantId, userHash);
      if (
        before.app_used + charge > HUB_CHAT_LIMITS.appDay ||
        before.tenant_used + charge > HUB_CHAT_LIMITS.tenantDay ||
        (before.user_used ?? 0) + charge > HUB_CHAT_LIMITS.userDay
      ) {
        return { ok: false, usage: before };
      }
      usage.set(usageKey(day, 'app', appId), before.app_used + charge);
      usage.set(usageKey(day, 'tenant', `${appId}:${tenantId}`), before.tenant_used + charge);
      usage.set(
        usageKey(day, 'user', `${appId}:${tenantId}:${userHash}`),
        (before.user_used ?? 0) + charge
      );
      return { ok: true, usage: readUsage(day, appId, tenantId, userHash) };
    },
    async getIdempotency(keyId, idempotencyKey) {
      const rec = idem.get(`${keyId}|${idempotencyKey}`);
      if (!rec || rec.expiresAtMs <= now()) return null;
      return { bodyHash: rec.bodyHash, status: rec.status, response: rec.response };
    },
    async claimIdempotency(keyId, idempotencyKey, bodyHash, expiresAtMs) {
      const key = `${keyId}|${idempotencyKey}`;
      const existing = idem.get(key);
      if (existing && existing.expiresAtMs > now()) return 'exists';
      idem.set(key, { bodyHash, status: 'pending', response: null, expiresAtMs });
      return 'claimed';
    },
    async completeIdempotency(keyId, idempotencyKey, response) {
      const key = `${keyId}|${idempotencyKey}`;
      const rec = idem.get(key);
      if (rec) idem.set(key, { ...rec, status: 'completed', response });
    },
    async releaseIdempotency(keyId, idempotencyKey) {
      idem.delete(`${keyId}|${idempotencyKey}`);
    },
  };
}

async function supabaseHubFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (!serverConfig.supabaseEnabled) {
    throw new HubError(
      502,
      'PROVIDER_UNAVAILABLE',
      'Store hub belum terkonfigurasi; permukaan berbiaya ditutup sementara.'
    );
  }
  let res: Response;
  try {
    res = await fetch(`${serverConfig.supabaseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serverConfig.supabaseServiceRoleKey,
        Authorization: `Bearer ${serverConfig.supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new HubError(502, 'PROVIDER_UNAVAILABLE', 'Store hub tidak terjangkau.');
  }
  if (!res.ok) {
    // Jangan teruskan isi error store ke pemanggil.
    throw new HubError(502, 'PROVIDER_UNAVAILABLE', 'Store hub tidak terjangkau.');
  }
  return res;
}

export function createSupabaseHubStore(): HubStore {
  return {
    async claimNonce(keyId, nonce, expiresAtMs) {
      const res = await supabaseHubFetch('rpc/hub_claim_nonce', {
        method: 'POST',
        body: JSON.stringify({
          p_key_id: keyId,
          p_nonce: nonce,
          p_expires_at: new Date(expiresAtMs).toISOString(),
        }),
      });
      return (await res.json()) === true;
    },
    async getUsage({ day, appId, tenantId, userHash }) {
      const res = await supabaseHubFetch('rpc/hub_get_usage', {
        method: 'POST',
        body: JSON.stringify({
          p_day: day,
          p_app_id: appId,
          p_tenant_id: tenantId,
          p_user_hash: userHash ?? null,
        }),
      });
      const row = (await res.json()) as {
        app_used: number;
        tenant_used: number;
        user_used: number | null;
      };
      return snapshot(day, Number(row.app_used) || 0, Number(row.tenant_used) || 0,
        row.user_used === null || row.user_used === undefined ? null : Number(row.user_used));
    },
    async charge({ day, appId, tenantId, userHash, surface, charge }) {
      const res = await supabaseHubFetch('rpc/hub_charge_usage', {
        method: 'POST',
        body: JSON.stringify({
          p_day: day,
          p_app_id: appId,
          p_tenant_id: tenantId,
          p_user_hash: userHash,
          p_surface: surface,
          p_charge: charge,
          p_app_limit: HUB_CHAT_LIMITS.appDay,
          p_tenant_limit: HUB_CHAT_LIMITS.tenantDay,
          p_user_limit: HUB_CHAT_LIMITS.userDay,
        }),
      });
      const row = (await res.json()) as {
        ok: boolean;
        app_used: number;
        tenant_used: number;
        user_used: number;
      };
      return {
        ok: row.ok === true,
        usage: snapshot(day, Number(row.app_used) || 0, Number(row.tenant_used) || 0, Number(row.user_used) || 0),
      };
    },
    async getIdempotency(keyId, idempotencyKey) {
      const res = await supabaseHubFetch(
        `hub_idempotency?key_id=eq.${encodeURIComponent(keyId)}&idempotency_key=eq.${encodeURIComponent(idempotencyKey)}&limit=1`
      );
      const rows = (await res.json()) as Array<{
        body_hash: string;
        status: 'pending' | 'completed';
        response: unknown;
        expires_at: string;
      }>;
      const row = rows[0];
      if (!row || new Date(row.expires_at).getTime() <= Date.now()) return null;
      return { bodyHash: row.body_hash, status: row.status, response: row.response ?? null };
    },
    async claimIdempotency(keyId, idempotencyKey, bodyHash, expiresAtMs) {
      // Insert dengan ignore-duplicates: baris kembali hanya bila klaim baru.
      const res = await supabaseHubFetch('hub_idempotency?on_conflict=key_id,idempotency_key', {
        method: 'POST',
        headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
        body: JSON.stringify({
          key_id: keyId,
          idempotency_key: idempotencyKey,
          body_hash: bodyHash,
          status: 'pending',
          expires_at: new Date(expiresAtMs).toISOString(),
        }),
      });
      const rows = (await res.json()) as unknown[];
      return Array.isArray(rows) && rows.length > 0 ? 'claimed' : 'exists';
    },
    async completeIdempotency(keyId, idempotencyKey, response) {
      await supabaseHubFetch(
        `hub_idempotency?key_id=eq.${encodeURIComponent(keyId)}&idempotency_key=eq.${encodeURIComponent(idempotencyKey)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: 'completed', response }),
        }
      );
    },
    async releaseIdempotency(keyId, idempotencyKey) {
      await supabaseHubFetch(
        `hub_idempotency?key_id=eq.${encodeURIComponent(keyId)}&idempotency_key=eq.${encodeURIComponent(idempotencyKey)}`,
        { method: 'DELETE' }
      );
    },
  };
}

// Rate limit menit + stream bersamaan: batas proses lokal (kuota harian
// tetap persisten di store). Cukup untuk fase 0 satu instance Render.
export class HubRateLimiter {
  private hits = new Map<string, number[]>();
  private streams = new Map<string, number>();

  check(tenantKey: string, userKey: string, nowMs: number = Date.now()): void {
    const prune = (key: string) => {
      const arr = (this.hits.get(key) ?? []).filter((t) => nowMs - t < 60_000);
      this.hits.set(key, arr);
      return arr;
    };
    const tenantHits = prune(`t|${tenantKey}`);
    const userHits = prune(`u|${userKey}`);
    if (
      tenantHits.length >= HUB_RATE_LIMITS.tenantPerMinute ||
      userHits.length >= HUB_RATE_LIMITS.userPerMinute
    ) {
      throw new HubError(429, 'RATE_LIMITED', 'Terlalu banyak request hub; coba lagi sebentar.', 60);
    }
    tenantHits.push(nowMs);
    userHits.push(nowMs);
  }

  acquireStream(tenantKey: string): () => void {
    const current = this.streams.get(tenantKey) ?? 0;
    if (current >= HUB_RATE_LIMITS.maxConcurrentStreamsPerTenant) {
      throw new HubError(429, 'RATE_LIMITED', 'Stream hub bersamaan untuk tenant ini penuh.', 30);
    }
    this.streams.set(tenantKey, current + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.streams.set(tenantKey, Math.max(0, (this.streams.get(tenantKey) ?? 1) - 1));
    };
  }
}
