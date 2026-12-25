/**
 * Registry Multi-Akun NawakAi — Aman, Terisolasi Per UID
 *
 * Aturan keamanan:
 * - TIDAK PERNAH menyimpan password atau refresh/access token mentah.
 * - Setiap akun memiliki instance Firebase Auth terpisah (`slotId`) sehingga
 *   sesi dikelola langsung oleh Firebase SDK (browserLocalPersistence / Keystore).
 * - Seluruh cache profil, onboarding, dan retry terisolasi per `uid`.
 * - Maksimal 5 akun tersimpan per perangkat.
 */
import type { StorageLike } from './onboardingSync';
import { cacheKey, retryKey } from './onboardingSync';
import { maskEmail, profileCacheKey, sanitizePhotoUrl } from './userProfile';

export const ACCOUNTS_REGISTRY_KEY = 'nawakai_accounts_v1';
export const ACTIVE_ACCOUNT_UID_KEY = 'nawakai_active_account_uid_v1';
export const MAX_SAVED_ACCOUNTS = 5;

export interface SavedAccountMeta {
  uid: string;
  slotId: string;
  displayName: string;
  username: string | null;
  emailMasked: string;
  photoURL: string | null;
  isDeveloperClaim: boolean;
  providerIds: string[];
  lastActiveAt: string;
}

export function userPrefsCacheKey(uid: string): string {
  return `nawakai_prefs_v1:${uid}`;
}

export function readSavedAccounts(storage: StorageLike): SavedAccountMeta[] {
  try {
    const raw = storage.getItem(ACCOUNTS_REGISTRY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((a): a is SavedAccountMeta => Boolean(a && typeof a.uid === 'string' && typeof a.slotId === 'string'))
      .slice(0, MAX_SAVED_ACCOUNTS);
  } catch {
    return [];
  }
}

export function writeSavedAccounts(storage: StorageLike, accounts: SavedAccountMeta[]): void {
  storage.setItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts.slice(0, MAX_SAVED_ACCOUNTS)));
}

export function readActiveAccountUid(storage: StorageLike): string | null {
  const val = storage.getItem(ACTIVE_ACCOUNT_UID_KEY);
  return val && val.trim() ? val.trim() : null;
}

export function writeActiveAccountUid(storage: StorageLike, uid: string | null): void {
  if (!uid) {
    storage.removeItem(ACTIVE_ACCOUNT_UID_KEY);
    return;
  }
  storage.setItem(ACTIVE_ACCOUNT_UID_KEY, uid);
}

export function allocateNextSlotId(accounts: SavedAccountMeta[]): string | null {
  const used = new Set(accounts.map((a) => a.slotId));
  if (!used.has('primary')) return 'primary';
  for (let i = 2; i <= MAX_SAVED_ACCOUNTS; i++) {
    const slot = `slot-${i}`;
    if (!used.has(slot)) return slot;
  }
  return null;
}

export function buildSavedAccountMeta(opts: {
  uid: string;
  slotId: string;
  displayName: string;
  username: string | null;
  email: string | null;
  photoURL: string | null;
  isDeveloperClaim: boolean;
  providerIds: string[];
  now?: () => Date;
}): SavedAccountMeta {
  return {
    uid: opts.uid,
    slotId: opts.slotId,
    displayName: opts.displayName.trim() || opts.username || 'Pengguna NawakAi',
    username: opts.username,
    emailMasked: maskEmail(opts.email),
    photoURL: sanitizePhotoUrl(opts.photoURL),
    isDeveloperClaim: opts.isDeveloperClaim,
    providerIds: opts.providerIds.slice(0, 10),
    lastActiveAt: (opts.now ?? (() => new Date()))().toISOString(),
  };
}

export function upsertSavedAccount(
  storage: StorageLike,
  meta: SavedAccountMeta
): { ok: true; accounts: SavedAccountMeta[] } | { ok: false; error: string } {
  const current = readSavedAccounts(storage);
  const existingIdx = current.findIndex((a) => a.uid === meta.uid);
  if (existingIdx >= 0) {
    const updated = [...current];
    updated[existingIdx] = meta;
    writeSavedAccounts(storage, updated);
    return { ok: true, accounts: updated };
  }
  if (current.length >= MAX_SAVED_ACCOUNTS) {
    return {
      ok: false,
      error: `Batas maksimal ${MAX_SAVED_ACCOUNTS} akun di perangkat ini sudah tercapai. Hapus salah satu akun dulu.`,
    };
  }
  const updated = [...current, meta];
  writeSavedAccounts(storage, updated);
  return { ok: true, accounts: updated };
}

export function clearAccountLocalCaches(storage: StorageLike, uid: string): void {
  storage.removeItem(profileCacheKey(uid));
  storage.removeItem(userPrefsCacheKey(uid));
  // Hapus cache onboarding lokal HANYA bila user menghapus akun dari perangkat ini.
  // Logout biasa tidak menghapus status onboarding server.
  storage.removeItem(cacheKey(uid));
  storage.removeItem(retryKey(uid));
}

export function removeAccountFromRegistry(
  storage: StorageLike,
  uid: string,
  clearOnboardingCache = false
): { remaining: SavedAccountMeta[]; nextActiveUid: string | null } {
  const current = readSavedAccounts(storage);
  const remaining = current.filter((a) => a.uid !== uid);
  writeSavedAccounts(storage, remaining);

  storage.removeItem(profileCacheKey(uid));
  storage.removeItem(userPrefsCacheKey(uid));
  if (clearOnboardingCache) {
    storage.removeItem(cacheKey(uid));
    storage.removeItem(retryKey(uid));
  }

  const active = readActiveAccountUid(storage);
  const nextActiveUid =
    active === uid ? (remaining[0]?.uid ?? null) : active;
  writeActiveAccountUid(storage, nextActiveUid);

  return { remaining, nextActiveUid };
}

export function readUserPrefsCache(
  storage: StorageLike,
  uid: string
): { language?: string; colorTheme?: string } | null {
  try {
    const raw = storage.getItem(userPrefsCacheKey(uid));
    if (!raw) return null;
    return JSON.parse(raw) as { language?: string; colorTheme?: string };
  } catch {
    return null;
  }
}

export function writeUserPrefsCache(
  storage: StorageLike,
  uid: string,
  prefs: { language?: string; colorTheme?: string }
): void {
  try {
    storage.setItem(userPrefsCacheKey(uid), JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors.
  }
}


/**
 * Ambil snapshot cache terisolasi saat berpindah ke UID target.
 * Selalu mengembalikan isDeveloperClaim=false sampai ID token target
 * diverifikasi ulang agar badge Developer akun sebelumnya tidak pernah bocor.
 */
export interface AccountTransitionState {
  onboardingCompleted: boolean;
  isDeveloperClaim: false;
  profile: ReturnType<typeof readProfileCacheSafe>;
}

function readProfileCacheSafe(storage: StorageLike, uid: string) {
  try {
    const raw = storage.getItem(profileCacheKey(uid));
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function readTransitionStateForUid(
  storage: StorageLike,
  targetUid: string
): AccountTransitionState {
  let onboardingCompleted = false;
  try {
    const raw = storage.getItem(cacheKey(targetUid));
    if (raw) {
      const parsed = JSON.parse(raw) as { onboardingCompleted?: unknown };
      onboardingCompleted = parsed.onboardingCompleted === true;
    }
  } catch {
    onboardingCompleted = false;
  }
  return {
    onboardingCompleted,
    isDeveloperClaim: false,
    profile: readProfileCacheSafe(storage, targetUid),
  };
}
