/**
 * Firebase Auth Service — NawakAi
 *
 * Menangani:
 * - Email/Password signup (+ verifikasi email + transaksi profil & username atomik + rollback)
 * - Email/Password login (+ reset password + ganti kata sandi/reauth)
 * - Google Sign-In (popup web; di WebView Android beri panduan jujur bila popup diblokir
 *   sampai plugin native Capacitor + SHA selesai didaftarkan di Console)
 * - Refresh custom claim Developer (`getIdTokenResult(true)`)
 * - Pemetaan error Bahasa Indonesia tanpa membuka enumerasi email
 */
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithCredential,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { registerPlugin } from '@capacitor/core';
import { cleanUsername, evalPasswordStrength, isValidUsername, validateLoginInput } from './loginFlow';
import {
  createProfileWithOptionalUsername,
  ensureUserProfile,
  isDeveloperClaimValid,
  RESERVED_OWNER_USERNAME,
  isVerifiedOwnerAccount,
} from './userProfile';

export function mapFirebaseAuthError(err: unknown): string {
  const code = String((err as { code?: unknown })?.code ?? '').toLowerCase();
  const msg = String((err as { message?: unknown })?.message ?? err ?? '').toLowerCase();
  const text = `${code} ${msg}`;

  if (text.includes('auth/invalid-credential') || text.includes('auth/wrong-password') || text.includes('auth/user-not-found') || text.includes('invalid login credentials')) {
    return 'Email atau kata sandi belum cocok.';
  }
  if (text.includes('auth/invalid-email')) {
    return 'Format email belum benar.';
  }
  if (text.includes('auth/email-already-in-use') || text.includes('user already registered')) {
    return 'Email sudah terdaftar. Coba masuk atau gunakan Lupa kata sandi.';
  }
  if (text.includes('auth/account-exists-with-different-credential')) {
    return 'Email ini sudah terdaftar dengan metode masuk lain (misalnya email & kata sandi). Masuk dengan metode sebelumnya untuk menautkan akun.';
  }
  if (text.includes('auth/weak-password')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.';
  }
  if (text.includes('auth/too-many-requests') || text.includes('rate limit')) {
    return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
  }
  if (text.includes('auth/network-request-failed') || text.includes('failed to fetch') || text.includes('offline')) {
    return 'Koneksi internet bermasalah. Coba lagi saat online.';
  }
  if (text.includes('user_canceled') || text.includes('user-cancelled') || text.includes('dibatalkan')) {
    return 'Masuk Google dibatalkan.';
  }
  if (text.includes('no_credential') || text.includes('tidak ada akun google')) {
    return 'Tidak ada akun Google di perangkat ini. Tambahkan akun Google di Pengaturan Android lalu coba lagi.';
  }
  if (text.includes('missing_server_client_id') || text.includes('web client id')) {
    return 'Login Google native belum dikonfigurasi (google-services.json / Web Client ID). Gunakan Email & kata sandi sementara.';
  }
  if (text.includes('auth/popup-closed-by-user')) {
    return 'Jendela masuk Google ditutup sebelum selesai.';
  }
  if (text.includes('auth/popup-blocked') || text.includes('auth/operation-not-supported-in-this-environment')) {
    return 'Login Google popup tidak tersedia di browser/WebView ini. Gunakan email & kata sandi atau aktifkan Google Sign-In native Android.';
  }
  if (text.includes('auth/unauthorized-domain')) {
    return 'Domain aplikasi belum masuk Authorized Domains di Firebase Console.';
  }
  if (text.includes('auth/operation-not-allowed') || text.includes('provider is not enabled')) {
    return 'Metode login ini belum diaktifkan di Firebase Console.';
  }
  if (text.includes('auth/user-disabled')) {
    return 'Akun ini dinonaktifkan sementara.';
  }
  if (text.includes('auth/password-does-not-meet-requirements') || text.includes('auth/missing-password')) {
    return 'Kata sandi belum memenuhi syarat: minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.';
  }
  if (text.includes('auth/user-mismatch') || text.includes('auth/user-token-expired') || text.includes('auth/id-token-expired')) {
    return 'Sesi login sudah berakhir. Masuk ulang lalu coba lagi.';
  }
  if (text.includes('auth/requires-recent-login')) {
    return 'Demi keamanan, silakan masuk ulang terlebih dahulu sebelum mengubah pengaturan akun ini.';
  }
  if (text.includes('username sudah digunakan') || text.includes('duplicate')) {
    return 'Username sudah digunakan, pilih saran lain.';
  }
  if (text.includes('format username')) {
    return 'Format username belum benar (4–20 karakter, diawali huruf).';
  }
  return 'Login gagal. Periksa koneksi lalu coba lagi.';
}

export interface AuthActionResult {
  ok: true;
  user: User;
  uid: string;
  isNew: boolean;
  emailVerified: boolean;
  isDeveloperClaim: boolean;
  needsEmailConfirmation: boolean;
  onboardingCompleted: boolean;
}

export interface AuthActionError {
  ok: false;
  error: string;
}

export async function readDeveloperClaim(user: User, forceRefresh = false): Promise<boolean> {
  try {
    const token = await user.getIdTokenResult(forceRefresh);
    return isDeveloperClaimValid(token.claims, user.emailVerified);
  } catch {
    return false;
  }
}

export async function signUpWithEmailFirebase(
  auth: Auth,
  db: Firestore,
  email: string,
  password: string,
  profile: { nickname?: string; username?: string; language?: string; colorTheme?: string }
): Promise<AuthActionResult | AuthActionError> {
  const inputErr = validateLoginInput(email, password);
  if (inputErr) return { ok: false, error: inputErr };

  const cleanEmail = email.trim();
  const username = profile.username ? cleanUsername(profile.username) : '';
  if (!username || !isValidUsername(username)) {
    return {
      ok: false,
      error: 'Format username belum benar (4–20 karakter, diawali huruf).',
    };
  }
  if (username === RESERVED_OWNER_USERNAME && !isVerifiedOwnerAccount(cleanEmail, false)) {
    return {
      ok: false,
      error: 'Username @itsmefsw khusus pemilik terverifikasi. Masuk dengan Google pemilik atau pilih username lain.',
    };
  }

  let createdUser: User | null = null;
  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    createdUser = cred.user;

    const displayName = (profile.nickname ?? '').trim().slice(0, 60);
    if (displayName) {
      await updateProfile(createdUser, { displayName }).catch(() => {});
    }

    const docProfile = await createProfileWithOptionalUsername(db, auth, createdUser, {
      displayName,
      username,
      language: profile.language ?? null,
      colorTheme: profile.colorTheme ?? null,
    });

    await sendEmailVerification(createdUser).catch(() => {
      // Non-fatal: user can resend verification later from Profile.
    });

    const isDeveloperClaim = await readDeveloperClaim(createdUser, false);
    return {
      ok: true,
      user: createdUser,
      uid: createdUser.uid,
      isNew: true,
      emailVerified: createdUser.emailVerified,
      isDeveloperClaim,
      needsEmailConfirmation: !createdUser.emailVerified,
      onboardingCompleted: docProfile.onboardingCompleted,
    };
  } catch (error) {
    // Rollback akun Auth baru bila transaksi reservasi username/profil gagal.
    if (createdUser) {
      await deleteUser(createdUser).catch(() => {});
    }
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}

export async function signInWithEmailFirebase(
  auth: Auth,
  db: Firestore,
  email: string,
  password: string
): Promise<AuthActionResult | AuthActionError> {
  const inputErr = validateLoginInput(email, password);
  if (inputErr) return { ok: false, error: inputErr };

  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!cred.user.emailVerified) {
      // Gerbang masuk menahan akun belum terverifikasi di Login; kirim
      // ulang tautannya di sini supaya tidak terkunci bila email lama hilang.
      await sendEmailVerification(cred.user).catch(() => {});
    }
    const { profile, isNew } = await ensureUserProfile(db, auth, cred.user);
    const isDeveloperClaim = await readDeveloperClaim(cred.user, false);
    return {
      ok: true,
      user: cred.user,
      uid: cred.user.uid,
      isNew,
      emailVerified: cred.user.emailVerified,
      isDeveloperClaim,
      needsEmailConfirmation: !cred.user.emailVerified,
      onboardingCompleted: profile.onboardingCompleted,
    };
  } catch (error) {
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}

function isNativeCapacitorAndroid(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

interface NawakGoogleAuthPlugin {
  signIn(opts: { serverClientId?: string }): Promise<{ idToken: string; email?: string }>;
}
const NawakGoogleAuth = registerPlugin<NawakGoogleAuthPlugin>('NawakGoogleAuth');

export interface GoogleNativeDeps {
  getIdToken: (serverClientId?: string) => Promise<{ idToken: string }>;
  signInCredential: (auth: Auth, credential: ReturnType<typeof GoogleAuthProvider.credential>) => Promise<{ user: User }>;
  ensureProfile: typeof ensureUserProfile;
  readClaim: typeof readDeveloperClaim;
}

export async function completeGoogleIdTokenSignIn(
  auth: Auth,
  db: Firestore,
  deps: Partial<GoogleNativeDeps> = {}
): Promise<AuthActionResult | AuthActionError> {
  const getIdToken = deps.getIdToken ?? ((serverClientId?: string) => NawakGoogleAuth.signIn({ serverClientId }));
  const signInCredential = deps.signInCredential ?? ((a: Auth, c: ReturnType<typeof GoogleAuthProvider.credential>) => signInWithCredential(a, c));
  const ensureProfile = deps.ensureProfile ?? ensureUserProfile;
  const readClaim = deps.readClaim ?? readDeveloperClaim;
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
    const serverClientId = (env.VITE_FIREBASE_GOOGLE_WEB_CLIENT_ID ?? '').trim() || undefined;
    const { idToken } = await getIdToken(serverClientId);
    if (!idToken) return { ok: false, error: 'Login Google gagal. Token Google kosong, coba lagi.' };
    // auth adalah instance slot aktif dari pemanggil (termasuk Tambah Akun), bukan [DEFAULT].
    const cred = await signInCredential(auth, GoogleAuthProvider.credential(idToken));
    const { profile, isNew } = await ensureProfile(db, auth, cred.user);
    const isDeveloperClaim = await readClaim(cred.user, false);
    return {
      ok: true, user: cred.user, uid: cred.user.uid, isNew,
      emailVerified: cred.user.emailVerified, isDeveloperClaim,
      needsEmailConfirmation: false, onboardingCompleted: profile.onboardingCompleted,
    };
  } catch (error) {
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}

export async function signInWithGoogleFirebase(
  auth: Auth,
  db: Firestore
): Promise<AuthActionResult | AuthActionError> {
  if (isNativeCapacitorAndroid()) {
    return completeGoogleIdTokenSignIn(auth, db);
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    const { profile, isNew } = await ensureUserProfile(db, auth, cred.user);
    const isDeveloperClaim = await readDeveloperClaim(cred.user, false);
    return {
      ok: true, user: cred.user, uid: cred.user.uid, isNew,
      emailVerified: cred.user.emailVerified, isDeveloperClaim,
      needsEmailConfirmation: false, onboardingCompleted: profile.onboardingCompleted,
    };
  } catch (error) {
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}

export async function sendResetPasswordFirebase(
  auth: Auth,
  email: string
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const e = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
    return { ok: false, error: 'Masukkan email yang valid untuk reset kata sandi.' };
  }
  try {
    await sendPasswordResetEmail(auth, e);
    return {
      ok: true,
      message: 'Bila email tersebut terdaftar, tautan reset kata sandi telah dikirim ke kotak masukmu.',
    };
  } catch (error) {
    const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
    // Hindari enumerasi email pada user-not-found.
    if (code === 'auth/user-not-found') {
      return {
        ok: true,
        message: 'Bila email tersebut terdaftar, tautan reset kata sandi telah dikirim ke kotak masukmu.',
      };
    }
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}

/* ---------- Ganti kata sandi (Profil > Keamanan) ---------- */
export interface ChangePasswordDeps {
  updatePasswordFn?: (user: User, newPassword: string) => Promise<void>;
  reauthenticateFn?: (user: User, email: string, currentPassword: string) => Promise<void>;
  sendResetFn?: (auth: Auth, email: string) => Promise<void>;
}
export type ChangePasswordResult =
  | { ok: true; method: 'password' | 'reset-email'; message: string }
  | { ok: false; error: string; needsReauth?: boolean };

function authErrorCode(err: unknown): string {
  return String((err as { code?: unknown })?.code ?? '').toLowerCase();
}

/**
 * Ganti kata sandi akun yang sedang login.
 * - Akun email & kata sandi: updatePassword langsung; bila Firebase
 *   menolak `auth/requires-recent-login`, reauth memakai
 *   currentPassword lalu updatePassword diulang sekali. Tanpa
 *   currentPassword -> { needsReauth: true } agar UI memintanya.
 * - Akun Google-only (tanpa provider `password`): belum punya kata
 *   sandi, jadi kirim sendPasswordResetEmail ke email akun untuk
 *   membuat kata sandi lewat tautan reset.
 * Kata sandi baru wajib memenuhi 5 syarat evalPasswordStrength.
 */
export async function changePassword(
  auth: Auth,
  user: User | null | undefined,
  currentPassword: string,
  newPassword: string,
  deps: ChangePasswordDeps = {}
): Promise<ChangePasswordResult> {
  if (!user) {
    return { ok: false, error: 'Sesi login tidak ditemukan. Masuk ulang lalu coba lagi.' };
  }
  if (evalPasswordStrength(newPassword).score < 5) {
    return {
      ok: false,
      error: 'Kata sandi baru belum memenuhi syarat: minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.',
    };
  }
  if (currentPassword && newPassword === currentPassword) {
    return { ok: false, error: 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.' };
  }
  const updatePasswordFn = deps.updatePasswordFn ?? ((u: User, pw: string) => updatePassword(u, pw));
  const reauthenticateFn =
    deps.reauthenticateFn ??
    (async (u: User, email: string, pw: string) => {
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(email, pw));
    });
  const sendResetFn = deps.sendResetFn ?? ((a: Auth, email: string) => sendPasswordResetEmail(a, email));

  const providerIds = (user.providerData ?? []).map((pr) => pr.providerId);
  const hasPasswordProvider = providerIds.includes('password');
  if (!hasPasswordProvider) {
    // Google-only (atau provider lain tanpa kata sandi).
    const email = (user.email ?? '').trim();
    if (!email) {
      return { ok: false, error: 'Akun ini masuk dengan Google dan tidak punya email untuk tautan reset kata sandi.' };
    }
    try {
      await sendResetFn(auth, email);
      return {
        ok: true,
        method: 'reset-email',
        message: 'Akunmu masuk dengan Google dan belum punya kata sandi. Tautan untuk membuat kata sandi telah dikirim ke emailmu.',
      };
    } catch (error) {
      return { ok: false, error: mapFirebaseAuthError(error) };
    }
  }

  try {
    await updatePasswordFn(user, newPassword);
    return { ok: true, method: 'password', message: 'Kata sandi berhasil diubah.' };
  } catch (error) {
    if (authErrorCode(error) !== 'auth/requires-recent-login') {
      return { ok: false, error: mapFirebaseAuthError(error) };
    }
  }
  // Sesi terlalu lama: reauth dengan kata sandi saat ini, lalu ulangi sekali.
  if (!currentPassword) {
    return {
      ok: false,
      needsReauth: true,
      error: 'Demi keamanan, masukkan kata sandi saat ini untuk melanjutkan ganti kata sandi.',
    };
  }
  const email = (user.email ?? '').trim();
  if (!email) {
    return { ok: false, error: 'Email akun tidak ditemukan. Masuk ulang lalu coba lagi.' };
  }
  try {
    await reauthenticateFn(user, email, currentPassword);
  } catch (error) {
    const code = authErrorCode(error);
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return { ok: false, needsReauth: true, error: 'Kata sandi saat ini belum cocok.' };
    }
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
  try {
    await updatePasswordFn(user, newPassword);
    return { ok: true, method: 'password', message: 'Kata sandi berhasil diubah.' };
  } catch (error) {
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}

export async function resendVerificationEmailFirebase(
  user: User
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await sendEmailVerification(user);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}

export async function signOutFirebase(auth: Auth): Promise<{ ok: boolean; error?: string }> {
  try {
    await signOut(auth);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: mapFirebaseAuthError(error) };
  }
}
