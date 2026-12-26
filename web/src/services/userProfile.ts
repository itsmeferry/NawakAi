/**
 * Model Profil Pengguna & Operasi Firestore — NawakAi
 *
 * Seluruh batas panjang dan regex disinkronkan dengan firebase-blueprint.json
 * dan firestore.rules.
 */
import type { Auth, User } from 'firebase/auth';
import { updateProfile } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';
import { handleFirestoreError, OperationType } from './firebaseClient';
import { cleanUsername, isValidUsername } from './loginFlow';
import type { StorageLike } from './onboardingSync';

export const OWNER_DEVELOPER_EMAIL = 'fsurya1992@gmail.com';
export const RESERVED_OWNER_USERNAME = 'itsmefsw';

// Konstanta sinkron dengan firebase-blueprint.json & firestore.rules
export const DISPLAY_NAME_MAX_LENGTH = 60;
export const PHOTO_URL_MAX_LENGTH = 500;
export const EMAIL_MAX_LENGTH = 254;
export const LANGUAGE_MAX_LENGTH = 16;
export const COLOR_THEME_MAX_LENGTH = 40;
export const MAX_PROVIDER_IDS = 10;
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const USERNAME_REGEX = /^[a-z][a-z0-9_.]{3,19}$/;

export type AgeGroup = 'under_18' | '18_plus' | null;
export type SubscriptionPlan = 'free' | 'premium' | 'developer';
export type SubscriptionSource = 'local' | 'firebase' | 'play' | 'manual';
export type UserRole = 'user' | 'developer';
export const AVATAR_PRESET_REGEX = /^(initials|mascot:(happy|wink|curious|curiousUp|excited|proud|blissful|cozy|thinking|aha))$/;
export function sanitizeAvatarPreset(v: unknown): string | null { return typeof v==='string' && AVATAR_PRESET_REGEX.test(v) ? v : null; }

export interface UserProfileDoc {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string;
  username: string | null;
  usernameLower: string | null;
  photoURL: string | null;
  avatarPreset: string | null;
  phoneNumber: string | null;
  phoneVerified: boolean;
  ageGroup: AgeGroup;
  subscriptionPlan: SubscriptionPlan;
  subscriptionSource: SubscriptionSource;
  providerIds: string[];
  role: UserRole;
  onboardingCompleted: boolean;
  onboardingCompletedAt: string | null;
  language: string | null;
  colorTheme: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  lastLoginAt: string | null;
}

export interface ActiveProfileViewModel {
  uid: string;
  displayName: string;
  initials: string;
  username: string | null;
  usernameHandle: string | null;
  photoURL: string | null;
  avatarPreset: string | null;
  email: string | null;
  emailVerified: boolean;
  phoneNumber: string | null;
  phoneMasked: string | null;
  phoneVerified: boolean;
  ageGroup: AgeGroup;
  ageLabel: string;
  subscriptionPlan: SubscriptionPlan;
  subscriptionSource: SubscriptionSource;
  subscriptionLabel: string;
  isDeveloperClaim: boolean;
  providerIds: string[];
  onboardingCompleted: boolean;
  language: string | null;
  colorTheme: string | null;
  syncStatus: 'synced' | 'offline' | 'loading' | 'local';
}

export interface AllowedProfilePatch {
  displayName?: string;
  photoURL?: string | null;
  avatarPreset?: string | null;
  phoneNumber?: string | null;
  ageGroup?: AgeGroup;
  language?: string | null;
  colorTheme?: string | null;
}

export const profileCacheKey = (uid: string) => `nawakai_profile_v1:${uid}`;

export function isVerifiedOwnerAccount(email?: string | null, emailVerified?: boolean): boolean {
  return (
    Boolean(emailVerified) &&
    typeof email === 'string' &&
    email.trim().toLowerCase() === OWNER_DEVELOPER_EMAIL
  );
}

/**
 * Developer authority HANYA dari custom claim token (role === 'developer')
 * ditambah email_verified === true. Field Firestore tidak pernah memberi otorisasi.
 */
export function isDeveloperClaimValid(
  claims: Record<string, unknown> | null | undefined,
  emailVerified: boolean
): boolean {
  return Boolean(emailVerified && claims && claims.role === 'developer');
}

export function sanitizePhotoUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > PHOTO_URL_MAX_LENGTH) return null;
  if (!trimmed.startsWith('https://')) return null;
  return trimmed;
}

export function maskEmail(email: string | null | undefined): string {
  if (!email) return '';
  const trimmed = email.trim();
  const at = trimmed.indexOf('@');
  if (at <= 0) return trimmed;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  if (local.length <= 2) return `${local[0] ?? '*'}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export function maskPhoneNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const cleaned = phone.trim();
  if (!cleaned) return null;
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  const last4 = digits.slice(-4);
  if (cleaned.startsWith('+62')) return `+62 •••• •••• ${last4}`;
  if (cleaned.startsWith('+')) {
    const cc = digits.slice(0, Math.min(2, Math.max(1, digits.length - 8)));
    return `+${cc} •••• •••• ${last4}`;
  }
  return `•••• •••• ${last4}`;
}

export function formatAgeGroupLabel(ageGroup: AgeGroup, lang: 'id' | 'en' = 'id'): string {
  if (ageGroup === '18_plus') return lang === 'en' ? '18 and over' : '18 tahun ke atas';
  if (ageGroup === 'under_18') return lang === 'en' ? 'Under 18' : 'Di bawah 18 tahun';
  return lang === 'en' ? 'Not set' : 'Belum diatur';
}

export function parseAgeGroupOption(label: string): AgeGroup {
  const l = label.trim().toLowerCase();
  if (l === '18_plus' || l.includes('18 tahun ke atas') || l.includes('18 and over')) {
    return '18_plus';
  }
  if (l === 'under_18' || l.includes('di bawah 18') || l.includes('under 18')) {
    return 'under_18';
  }
  return null;
}

export function formatSubscriptionLabel(
  plan: SubscriptionPlan,
  source: SubscriptionSource,
  isDeveloperClaim: boolean,
  lang: 'id' | 'en' = 'id'
): string {
  if (isDeveloperClaim || plan === 'developer') return 'Developer';
  if (plan === 'premium') {
    const src = source === 'play' ? 'Google Play' : source === 'firebase' ? 'Firebase' : 'Aktif';
    return `Premium · ${src}`;
  }
  const srcLabel =
    source === 'firebase'
      ? 'Firebase'
      : source === 'play'
        ? 'Google Play'
        : source === 'manual'
          ? 'Manual'
          : lang === 'en'
            ? 'Local'
            : 'Lokal';
  return lang === 'en' ? `Free · ${srcLabel}` : `Gratis · ${srcLabel}`;
}

export function resolveDisplayName(profile: {
  displayName?: string | null;
  username?: string | null;
}): string {
  const d = (profile.displayName ?? '').trim();
  if (d) return d.slice(0, DISPLAY_NAME_MAX_LENGTH);
  const u = (profile.username ?? '').trim();
  if (u) return u;
  return 'Pengguna NawakAi';
}

export function resolveInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'N';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0][0].toUpperCase();
}

export function mapProfileToViewModel(opts: {
  profile: UserProfileDoc;
  isDeveloperClaim: boolean;
  syncStatus: ActiveProfileViewModel['syncStatus'];
  lang?: 'id' | 'en';
}): ActiveProfileViewModel {
  const { profile, isDeveloperClaim, syncStatus, lang = 'id' } = opts;
  const displayName = resolveDisplayName(profile);
  const username = profile.username ? cleanUsername(profile.username) : null;
  const effectivePlan: SubscriptionPlan =
    isDeveloperClaim && profile.subscriptionPlan === 'developer'
      ? 'developer'
      : isDeveloperClaim
        ? 'developer'
        : profile.subscriptionPlan === 'developer'
          ? 'free'
          : profile.subscriptionPlan;

  return {
    uid: profile.uid,
    displayName,
    initials: resolveInitials(displayName),
    username,
    usernameHandle: username ? `@${username}` : null,
    photoURL: sanitizePhotoUrl(profile.photoURL),
    avatarPreset: sanitizeAvatarPreset(profile.avatarPreset),
    email: profile.email,
    emailVerified: profile.emailVerified,
    phoneNumber: profile.phoneNumber,
    phoneMasked: maskPhoneNumber(profile.phoneNumber),
    phoneVerified: profile.phoneVerified,
    ageGroup: profile.ageGroup,
    ageLabel: formatAgeGroupLabel(profile.ageGroup, lang),
    subscriptionPlan: effectivePlan,
    subscriptionSource: profile.subscriptionSource,
    subscriptionLabel: formatSubscriptionLabel(
      effectivePlan,
      profile.subscriptionSource,
      isDeveloperClaim,
      lang
    ),
    isDeveloperClaim,
    providerIds: profile.providerIds.slice(0, MAX_PROVIDER_IDS),
    onboardingCompleted: profile.onboardingCompleted,
    language: profile.language,
    colorTheme: profile.colorTheme,
    syncStatus,
  };
}

export function validateProfilePatch(patch: AllowedProfilePatch): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if ('displayName' in patch && patch.displayName !== undefined) {
    out.displayName = patch.displayName.trim().slice(0, DISPLAY_NAME_MAX_LENGTH);
  }
  if ('photoURL' in patch) {
    if (patch.photoURL === null) {
      out.photoURL = null;
    } else {
      const safe = sanitizePhotoUrl(patch.photoURL);
      if (!safe) {
        throw new Error('URL foto profil harus berupa HTTPS yang valid (maksimal 500 karakter).');
      }
      out.photoURL = safe;
    }
  }
  if ('avatarPreset' in patch) { const safe=sanitizeAvatarPreset(patch.avatarPreset); if(patch.avatarPreset!==null && !safe) throw new Error('Pilihan avatar tidak valid.'); out.avatarPreset=safe; }
  if ('phoneNumber' in patch) {
    if (patch.phoneNumber === null) {
      out.phoneNumber = null;
    } else if (typeof patch.phoneNumber === 'string' && /^\+[1-9][0-9]{6,14}$/.test(patch.phoneNumber.trim())) {
      out.phoneNumber = patch.phoneNumber.trim();
    } else {
      throw new Error('Nomor telepon harus format internasional, misalnya +6281234567890.');
    }
  }
  if ('ageGroup' in patch) {
    if (patch.ageGroup === null || patch.ageGroup === 'under_18' || patch.ageGroup === '18_plus') {
      out.ageGroup = patch.ageGroup;
    } else {
      throw new Error('Pilihan kelompok usia tidak valid.');
    }
  }
  if ('language' in patch) {
    out.language = patch.language ? patch.language.trim().slice(0, LANGUAGE_MAX_LENGTH) : null;
  }
  if ('colorTheme' in patch) {
    out.colorTheme = patch.colorTheme
      ? patch.colorTheme.trim().slice(0, COLOR_THEME_MAX_LENGTH)
      : null;
  }
  return out;
}

function toIsoOrNull(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

export function normalizeProfileDoc(uid: string, raw: Record<string, unknown>): UserProfileDoc {
  const username =
    typeof raw.username === 'string' && isValidUsername(raw.username.toLowerCase())
      ? raw.username.toLowerCase()
      : null;
  const ageGroup: AgeGroup =
    raw.ageGroup === 'under_18' || raw.ageGroup === '18_plus' ? raw.ageGroup : null;
  const subscriptionPlan: SubscriptionPlan =
    raw.subscriptionPlan === 'premium' || raw.subscriptionPlan === 'developer'
      ? raw.subscriptionPlan
      : 'free';
  const subscriptionSource: SubscriptionSource =
    raw.subscriptionSource === 'firebase' ||
    raw.subscriptionSource === 'play' ||
    raw.subscriptionSource === 'manual'
      ? raw.subscriptionSource
      : 'local';
  const role: UserRole = raw.role === 'developer' ? 'developer' : 'user';
  const providerIds = Array.isArray(raw.providerIds)
    ? raw.providerIds.filter((p): p is string => typeof p === 'string').slice(0, MAX_PROVIDER_IDS)
    : [];

  return {
    uid: typeof raw.uid === 'string' ? raw.uid : uid,
    email: typeof raw.email === 'string' ? raw.email : null,
    emailVerified: raw.emailVerified === true,
    displayName: typeof raw.displayName === 'string' ? raw.displayName.slice(0, DISPLAY_NAME_MAX_LENGTH) : '',
    username,
    usernameLower: username,
    photoURL: sanitizePhotoUrl(typeof raw.photoURL === 'string' ? raw.photoURL : null),
    avatarPreset: sanitizeAvatarPreset(raw.avatarPreset),
    phoneNumber: typeof raw.phoneNumber === 'string' ? raw.phoneNumber : null,
    phoneVerified: raw.phoneVerified === true,
    ageGroup,
    subscriptionPlan,
    subscriptionSource,
    providerIds,
    role,
    onboardingCompleted: raw.onboardingCompleted === true,
    onboardingCompletedAt: toIsoOrNull(raw.onboardingCompletedAt),
    language: typeof raw.language === 'string' ? raw.language : null,
    colorTheme: typeof raw.colorTheme === 'string' ? raw.colorTheme : null,
    createdAt: toIsoOrNull(raw.createdAt),
    updatedAt: toIsoOrNull(raw.updatedAt),
    lastLoginAt: toIsoOrNull(raw.lastLoginAt),
  };
}

export function readProfileCache(storage: StorageLike, uid: string): UserProfileDoc | null {
  try {
    const raw = storage.getItem(profileCacheKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return normalizeProfileDoc(uid, parsed);
  } catch {
    return null;
  }
}

export function writeProfileCache(storage: StorageLike, profile: UserProfileDoc): void {
  try {
    storage.setItem(profileCacheKey(profile.uid), JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors.
  }
}

export function removeProfileCache(storage: StorageLike, uid: string): void {
  storage.removeItem(profileCacheKey(uid));
}

export async function checkUsernameAvailableFirestore(
  db: Firestore | null,
  candidate: string,
  requester?: { email?: string | null; emailVerified?: boolean }
): Promise<'empty' | 'invalid' | 'ok' | 'taken' | 'unknown'> {
  const v = cleanUsername(candidate);
  if (!v) return 'empty';
  if (!isValidUsername(v)) return 'invalid';

  if (v === RESERVED_OWNER_USERNAME) {
    if (!isVerifiedOwnerAccount(requester?.email, requester?.emailVerified)) {
      return 'taken';
    }
  } else {
    const blocked = new Set(['ferry', 'nawakai', 'admin', 'nawak', 'support', 'official', 'user', 'test']);
    if (blocked.has(v)) return 'taken';
  }

  if (!db) return 'unknown';

  try {
    const snap = await getDoc(doc(db, 'usernames', v));
    return snap.exists() ? 'taken' : 'ok';
  } catch {
    return 'unknown';
  }
}

function buildNewUserPayload(
  user: User,
  opts?: {
    displayName?: string;
    username?: string | null;
    language?: string | null;
    colorTheme?: string | null;
  }
) {
  const cleanName = (opts?.displayName ?? user.displayName ?? '')
    .trim()
    .slice(0, DISPLAY_NAME_MAX_LENGTH);
  const username = opts?.username ? cleanUsername(opts.username) : null;
  const validUser = username && isValidUsername(username) ? username : null;
  const providerIds = user.providerData
    .map((p) => p.providerId)
    .filter(Boolean)
    .slice(0, MAX_PROVIDER_IDS);

  return {
    uid: user.uid,
    email: user.email ? user.email.trim().slice(0, EMAIL_MAX_LENGTH) : null,
    emailVerified: user.emailVerified === true,
    displayName: cleanName,
    username: validUser,
    usernameLower: validUser,
    photoURL: sanitizePhotoUrl(user.photoURL),
    avatarPreset: null,
    phoneNumber: null,
    phoneVerified: false,
    ageGroup: null,
    subscriptionPlan: 'free' as const,
    subscriptionSource: 'firebase' as const,
    providerIds,
    role: 'user' as const,
    onboardingCompleted: false,
    onboardingCompletedAt: null,
    language: opts?.language ? opts.language.slice(0, LANGUAGE_MAX_LENGTH) : null,
    colorTheme: opts?.colorTheme ? opts.colorTheme.slice(0, COLOR_THEME_MAX_LENGTH) : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  };
}

/**
 * Buat profil pengguna + reservasi username secara atomik dalam satu Firestore transaction.
 * Tidak akan pernah meninggalkan username terkunci bila pembuatan profil gagal.
 */
export async function createProfileWithOptionalUsername(
  db: Firestore,
  auth: Auth,
  user: User,
  opts?: {
    displayName?: string;
    username?: string | null;
    language?: string | null;
    colorTheme?: string | null;
  }
): Promise<UserProfileDoc> {
  const username = opts?.username ? cleanUsername(opts.username) : null;
  if (username && !isValidUsername(username)) {
    throw new Error('Format username tidak valid.');
  }
  if (username === RESERVED_OWNER_USERNAME && !isVerifiedOwnerAccount(user.email, user.emailVerified)) {
    throw new Error('Username @itsmefsw sudah digunakan.');
  }

  const userRef = doc(db, 'users', user.uid);
  const usernameRef = username ? doc(db, 'usernames', username) : null;

  try {
    await runTransaction(db, async (tx) => {
      if (usernameRef) {
        const uSnap = await tx.get(usernameRef);
        if (uSnap.exists()) {
          throw new Error('DUPLICATE_USERNAME');
        }
        tx.set(usernameRef, {
          uid: user.uid,
          username,
          createdAt: serverTimestamp(),
        });
      }
      tx.set(userRef, buildNewUserPayload(user, { ...opts, username }));
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'DUPLICATE_USERNAME') {
      throw new Error('Username sudah digunakan, pilih saran lain.');
    }
    handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`, auth);
  }

  const fresh = await getDoc(userRef);
  return normalizeProfileDoc(user.uid, (fresh.data() ?? {}) as Record<string, unknown>);
}

export async function ensureUserProfile(
  db: Firestore,
  auth: Auth,
  user: User
): Promise<{ profile: UserProfileDoc; isNew: boolean }> {
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const created = await createProfileWithOptionalUsername(db, auth, user, {
        displayName: user.displayName ?? '',
        username: null,
      });
      return { profile: created, isNew: true };
    }

    const providerIds = user.providerData
      .map((p) => p.providerId)
      .filter(Boolean)
      .slice(0, MAX_PROVIDER_IDS);

    await updateDoc(userRef, {
      email: user.email ? user.email.trim().slice(0, EMAIL_MAX_LENGTH) : null,
      emailVerified: user.emailVerified === true,
      providerIds,
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const refreshed = await getDoc(userRef);
    return {
      profile: normalizeProfileDoc(user.uid, (refreshed.data() ?? {}) as Record<string, unknown>),
      isNew: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`, auth);
  }
}

export async function claimUsernameAtomic(
  db: Firestore,
  auth: Auth,
  user: User,
  rawUsername: string
): Promise<string> {
  const username = cleanUsername(rawUsername);
  if (!isValidUsername(username)) {
    throw new Error('Username harus 4–20 karakter, diawali huruf, hanya huruf kecil/angka/._');
  }
  if (username === RESERVED_OWNER_USERNAME && !isVerifiedOwnerAccount(user.email, user.emailVerified)) {
    throw new Error('Username @itsmefsw sudah digunakan.');
  }

  const userRef = doc(db, 'users', user.uid);
  const usernameRef = doc(db, 'usernames', username);

  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) {
        throw new Error('Profil pengguna belum siap. Muat ulang aplikasi.');
      }
      if (userSnap.data().username) {
        throw new Error('Username sudah ditetapkan dan tidak dapat ditimpa.');
      }
      const uSnap = await tx.get(usernameRef);
      if (uSnap.exists()) {
        throw new Error('DUPLICATE_USERNAME');
      }
      tx.set(usernameRef, {
        uid: user.uid,
        username,
        createdAt: serverTimestamp(),
      });
      tx.update(userRef, {
        username,
        usernameLower: username,
        updatedAt: serverTimestamp(),
      });
    });
    return username;
  } catch (error) {
    if (error instanceof Error && error.message === 'DUPLICATE_USERNAME') {
      throw new Error('Username sudah digunakan, pilih saran lain.');
    }
    if (error instanceof Error && (error.message.includes('sudah') || error.message.includes('belum'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`, auth);
  }
}

export async function updateUserProfileSafe(
  db: Firestore,
  auth: Auth,
  uid: string,
  patch: AllowedProfilePatch
): Promise<void> {
  const validated = validateProfilePatch(patch);
  if (Object.keys(validated).length === 0) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...validated,
      updatedAt: serverTimestamp(),
    });
    if ('displayName' in validated && auth.currentUser?.uid === uid) {
      await updateProfile(auth.currentUser, {
        displayName: String(validated.displayName ?? ''),
      }).catch(() => {});
    }
    if ('photoURL' in validated && auth.currentUser?.uid === uid) {
      await updateProfile(auth.currentUser, {
        photoURL: validated.photoURL ? String(validated.photoURL) : '',
      }).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`, auth);
  }
}

export async function completeOnboardingFirestore(
  db: Firestore,
  auth: Auth,
  uid: string,
  extra?: { language?: string | null; colorTheme?: string | null }
): Promise<void> {
  const refDoc = doc(db, 'users', uid);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) return;
    if (snap.data().onboardingCompleted === true) return;
    await updateDoc(refDoc, {
      onboardingCompleted: true,
      onboardingCompletedAt: serverTimestamp(),
      ...(extra?.language ? { language: extra.language.slice(0, LANGUAGE_MAX_LENGTH) } : {}),
      ...(extra?.colorTheme ? { colorTheme: extra.colorTheme.slice(0, COLOR_THEME_MAX_LENGTH) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`, auth);
  }
}

export function subscribeUserProfile(
  db: Firestore,
  auth: Auth,
  uid: string,
  onData: (profile: UserProfileDoc | null) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(normalizeProfileDoc(uid, snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.error('onSnapshot profile error:', path, error);
      onError(error);
    }
  );
}

/**
 * Kompres avatar di client menjadi JPEG/WebP max 256px sebelum diunggah
 * ke Firebase Storage `users/{uid}/avatar/...`.
 */
async function compressAvatarFile(file: File): Promise<{ blob: Blob; contentType: string; ext: string }> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Ukuran file foto terlalu besar (maksimal 10 MB sebelum kompresi).');
  }
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    if (file.size > MAX_AVATAR_BYTES) throw new Error('Ukuran foto maksimal 2 MB.');
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    return { blob: file, contentType: file.type, ext };
  }

  const bitmap = await createImageBitmap(file);
  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Gagal memproses gambar.');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal mengompresi foto.'))),
      'image/webp',
      0.85
    );
  });
  if (blob.size > MAX_AVATAR_BYTES) {
    throw new Error('Ukuran foto setelah kompresi masih di atas 2 MB.');
  }
  return { blob, contentType: 'image/webp', ext: 'webp' };
}

export async function uploadUserAvatar(
  storage: FirebaseStorage,
  db: Firestore,
  auth: Auth,
  uid: string,
  file: File
): Promise<string> {
  const { blob, contentType, ext } = await compressAvatarFile(file);
  const storageRef = ref(storage, `users/${uid}/avatar/profile-${Date.now()}.${ext}`);
  await uploadBytes(storageRef, blob, { contentType });
  const downloadURL = await getDownloadURL(storageRef);
  await updateUserProfileSafe(db, auth, uid, { photoURL: downloadURL });
  return downloadURL;
}
