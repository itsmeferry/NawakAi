/**
 * Firebase Auth Service — NawakAi
 *
 * Menangani:
 * - Email/Password signup (+ verifikasi email + transaksi profil & username atomik + rollback)
 * - Email/Password login (+ reset password)
 * - Google Sign-In (popup web; di WebView Android beri panduan jujur bila popup diblokir
 *   sampai plugin native Capacitor + SHA selesai didaftarkan di Console)
 * - Refresh custom claim Developer (`getIdTokenResult(true)`)
 * - Pemetaan error Bahasa Indonesia tanpa membuka enumerasi email
 */
import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { cleanUsername, isValidUsername, validateLoginInput } from './loginFlow';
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
    return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan huruf besar dan angka.';
  }
  if (text.includes('auth/too-many-requests') || text.includes('rate limit')) {
    return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
  }
  if (text.includes('auth/network-request-failed') || text.includes('failed to fetch') || text.includes('offline')) {
    return 'Koneksi internet bermasalah. Coba lagi saat online.';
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

export async function signInWithGoogleFirebase(
  auth: Auth,
  db: Firestore
): Promise<AuthActionResult | AuthActionError> {
  if (isNativeCapacitorAndroid()) {
    return {
      ok: false,
      error: "Login Google belum aktif di APK Android (menunggu google-services.json & plugin native). Untuk sementara gunakan Email & kata sandi.",
    };
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    const { profile, isNew } = await ensureUserProfile(db, auth, cred.user);
    const isDeveloperClaim = await readDeveloperClaim(cred.user, false);
    return {
      ok: true,
      user: cred.user,
      uid: cred.user.uid,
      isNew,
      emailVerified: cred.user.emailVerified,
      isDeveloperClaim,
      needsEmailConfirmation: false,
      onboardingCompleted: profile.onboardingCompleted,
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
