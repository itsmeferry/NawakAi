/**
 * Layar Login NawakAi (checklist Palet Global + Entry Flow langkah 4,
 * port persis preview ACC Ferry 2026-12-25).
 * Hanya tampil bila belum login. Login sukses: onboardingCompleted
 * true -> Beranda, false -> Onboarding, transisi replace (gerbang
 * langkah 3 yang memutuskan; modul ini memvalidasi + memetakan error).
 * Provider: email+password dan Google OAuth via Supabase Auth.
 * Username unik dicek via RPC `username_available` (migrasi 007,
 * dijalankan Ferry manual di Supabase setelah 006).
 * Tidak ada secret di client selain anon key (dilindungi RLS).
 */
export type LoginDestination = 'beranda' | 'onboarding';
export function shouldShowLogin(s: { isAuthResolved: boolean; isAuthenticated: boolean }): boolean {
  return s.isAuthResolved && !s.isAuthenticated;
}
export function destinationAfterLogin(onboardingCompleted: boolean): LoginDestination {
  return onboardingCompleted ? 'beranda' : 'onboarding';
}
/** Kontrak navigasi: selalu replace, Back tidak kembali ke Login. */
export const LOGIN_NAVIGATION = { mode: 'replace' as const };
export function validateLoginInput(email: string, password: string): string | null {
  const e = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return 'Format email belum benar.';
  if (password.length < 6) return 'Kata sandi minimal 6 karakter.';
  return null;
}
export const OWNER_EMAIL = 'fsurya1992@gmail.com';
export const OWNER_USERNAME = 'itsmefsw';

export function isUsernameReservedForUser(
  username: string,
  requester?: { email?: string | null; emailVerified?: boolean }
): boolean {
  const v = cleanUsername(username);
  if (v === OWNER_USERNAME) {
    return !(
      requester?.emailVerified === true &&
      typeof requester?.email === 'string' &&
      requester.email.trim().toLowerCase() === OWNER_EMAIL
    );
  }
  return RESERVED_USERNAMES.has(v);
}

export function mapAuthError(err: unknown): string {
  const code = String((err as { code?: unknown })?.code ?? '').toLowerCase();
  const m = `${code} ${String((err as { message?: unknown })?.message ?? err ?? '').toLowerCase()}`;
  if (
    m.includes('auth/invalid-credential') ||
    m.includes('auth/wrong-password') ||
    m.includes('auth/user-not-found') ||
    m.includes('invalid login credentials')
  ) {
    return 'Email atau kata sandi salah.';
  }
  if (m.includes('auth/invalid-email')) return 'Format email belum benar.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masukmu.';
  if (m.includes('auth/email-already-in-use') || m.includes('user already registered')) {
    return 'Email sudah terdaftar. Coba masuk.';
  }
  if (m.includes('auth/account-exists-with-different-credential')) {
    return 'Email ini sudah terdaftar dengan metode masuk lain. Masuk dengan metode sebelumnya untuk menautkan akun.';
  }
  if (m.includes('auth/weak-password')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.';
  }
  if (m.includes('provider is not enabled') || m.includes('unsupported provider')) {
    return 'Login Google belum diaktifkan di Firebase Console.';
  }
  if (m.includes('auth/operation-not-allowed')) {
    return 'Metode login ini belum diaktifkan di Firebase Console.';
  }
  if (m.includes('auth/popup-closed-by-user')) {
    return 'Jendela masuk Google ditutup sebelum selesai.';
  }
  if (m.includes('auth/popup-blocked')) {
    return 'Popup Google diblokir browser/WebView ini.';
  }
  if (m.includes('auth/unauthorized-domain')) {
    return 'Domain aplikasi belum diizinkan di Firebase Console.';
  }
  if (m.includes('profiles_username_unique') || m.includes('duplicate key') || m.includes('username sudah digunakan')) {
    return 'Username sudah digunakan, pilih saran lain.';
  }
  if (m.includes('auth/network-request-failed') || m.includes('network') || m.includes('fetch')) {
    return 'Koneksi bermasalah. Coba lagi saat online.';
  }
  if (m.includes('auth/too-many-requests') || m.includes('rate limit') || m.includes('too many')) {
    return 'Terlalu banyak percobaan. Tunggu sebentar.';
  }
  if (m.includes('auth/requires-recent-login')) {
    return 'Demi keamanan, silakan masuk ulang terlebih dahulu.';
  }
  const rawMsg = String((err as { message?: unknown })?.message ?? (typeof err === 'string' ? err : '')).trim();
  if (
    rawMsg &&
    !rawMsg.includes('auth/') &&
    rawMsg.length <= 220 &&
    /email|kata sandi|username|login google|koneksi|domain|verifikasi|terdaftar|belum cocok|belum aktif|terlalu banyak|nonaktif|demi keamanan/i.test(rawMsg)
  ) {
    return rawMsg;
  }
  return 'Login gagal. Coba lagi.';
}

/* ---------- Username: @ bawaan, saran otomatis + acak, ketersediaan ---------- */
export const RESERVED_USERNAMES = new Set([
  'ferry', 'nawakai', 'admin', 'itsmefsw', 'nawak', 'support', 'official', 'user', 'test',
]);
export function cleanUsername(s: string): string {
  return s.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_.]/g, '').slice(0, 20);
}
export function isValidUsername(v: string): boolean {
  return /^[a-z][a-z0-9_.]{3,19}$/.test(v);
}
const USER_ADJ = ['senja', 'pagi', 'kopi', 'bintang', 'awan', 'hujan', 'rimba', 'laut', 'bulan', 'fajar', 'embun', 'angin'];
const USER_NOUN = ['nawak', 'kawan', 'sahabat', 'teman', 'cerita', 'langkah', 'mimpi', 'cahaya', 'suara', 'jejak'];
export function randomUsername(rand: () => number = Math.random): string {
  const pick = (a: string[]) => a[Math.floor(rand() * a.length)];
  return `${pick(USER_ADJ)}.${pick(USER_NOUN)}${Math.floor(10 + rand() * 89)}`;
}
export function usernameSuggestions(nickname: string, email: string, rand: () => number = Math.random): string[] {
  const base =
    nickname.trim().toLowerCase().replace(/[^a-z0-9]/g, '') ||
    (email.split('@')[0] ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const out: string[] = [];
  if (base) {
    out.push(base, `${base}_${Math.floor(10 + rand() * 89)}`, `${base}.${USER_ADJ[Math.floor(rand() * USER_ADJ.length)]}`);
  }
  while (out.length < 3) out.push(randomUsername(rand));
  return [...new Set(out.map(cleanUsername).filter(isValidUsername))].slice(0, 3);
}
export type UsernameState = 'empty' | 'invalid' | 'checking' | 'ok' | 'taken' | 'unknown';
export interface UsernameRpcClientLike {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
}
/**
 * Cek ketersediaan via RPC security-definer `username_available`
 * (migrasi 007). RPC belum terpasang / jaringan gagal -> 'unknown'
 * (jujur: belum bisa dipastikan; unique index tetap menjaga saat
 * profil disimpan). Nama terlarang selalu 'taken'.
 */
export async function checkUsernameAvailable(
  client: UsernameRpcClientLike | null,
  candidate: string,
  requester?: { email?: string | null; emailVerified?: boolean }
): Promise<UsernameState> {
  const v = cleanUsername(candidate);
  if (!v) return 'empty';
  if (!isValidUsername(v)) return 'invalid';
  if (isUsernameReservedForUser(v, requester)) return 'taken';
  if (!client) return 'unknown';
  try {
    const { data, error } = await client.rpc('username_available', { candidate: v });
    if (error) return 'unknown';
    return data === true ? 'ok' : 'taken';
  } catch {
    return 'unknown';
  }
}

/* ---------- Kekuatan kata sandi (meter 3 segmen preview ACC) ---------- */
export interface PasswordStrength {
  score: number;
  hasUpper: boolean;
  hasNumber: boolean;
  hasLength: boolean;
}
export function passwordStrength(v: string): PasswordStrength {
  const hasUpper = /[A-Z]/.test(v);
  const hasNumber = /\d/.test(v);
  const hasLength = v.length >= 8;
  return { score: [hasUpper, hasNumber, hasLength].filter(Boolean).length, hasUpper, hasNumber, hasLength };
}

/* ---------- Kekuatan kata sandi 5 syarat (meter 5 segmen) ----------
   Sama persis semantik evalPasswordStrength di profileData
   (Profil > Ganti kata sandi) agar Login & Profil konsisten:
   minimal 8 karakter, huruf besar, huruf kecil, angka, simbol.
   passwordStrength lama di atas dipertahankan untuk pemanggil lama. */
export interface PasswordEval {
  len: boolean;
  up: boolean;
  lo: boolean;
  num: boolean;
  sym: boolean;
  score: number;
  label: string;
  match: boolean;
  valid: boolean;
}
export function evalPasswordStrength(pw: string, confirm = ''): PasswordEval {
  const len = pw.length >= 8;
  const up = /[A-Z]/.test(pw);
  const lo = /[a-z]/.test(pw);
  const num = /\d/.test(pw);
  const sym = /[^A-Za-z0-9]/.test(pw);
  const score = [len, up, lo, num, sym].filter(Boolean).length;
  const labels = ['', 'Sangat Lemah', 'Lemah', 'Cukup', 'Hampir Kuat', 'Kuat'];
  const match = confirm.length > 0 && pw === confirm;
  return { len, up, lo, num, sym, score, label: labels[score] || 'Belum diisi', match, valid: score === 5 && match };
}

export interface LoginClientLike {
  auth: {
    signInWithPassword(c: { email: string; password: string }): Promise<{ data: { user: { id: string } | null }; error: unknown }>;
    signUp(c: {
      email: string;
      password: string;
      options?: { data?: Record<string, unknown> };
    }): Promise<{ data: { user: { id: string } | null; session: unknown }; error: unknown }>;
    signInWithOAuth(o: { provider: 'google'; options?: { redirectTo?: string } }): Promise<{ error: unknown }>;
    resetPasswordForEmail(email: string, options?: { redirectTo?: string }): Promise<{ error: unknown }>;
  };
  rpc?: UsernameRpcClientLike['rpc'];
  checkUsername?: (candidate: string) => Promise<UsernameState>;
  from?: (table: string) => {
    upsert: (row: Record<string, unknown>, opts?: { onConflict?: string }) => Promise<{ error: unknown }>;
  };
}
export async function loginWithEmail(client: LoginClientLike, email: string, password: string) {
  const v = validateLoginInput(email, password);
  if (v) return { ok: false as const, error: v };
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error || !data.user) return { ok: false as const, error: mapAuthError(error) };
  return { ok: true as const, userId: data.user.id };
}
export async function registerWithEmail(
  client: LoginClientLike,
  email: string,
  password: string,
  profile?: { nickname?: string; username?: string }
) {
  const v = validateLoginInput(email, password);
  if (v) return { ok: false as const, error: v };
  const username = profile?.username ? cleanUsername(profile.username) : undefined;
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: profile ? { data: { nickname: profile.nickname?.trim() || undefined, username } } : undefined,
  });
  if (error) return { ok: false as const, error: mapAuthError(error) };
  // Simpan username ke profil bila sesi langsung aktif; unique index
  // migrasi 007 menolak duplikat. Konfirmasi email aktif (session
  // null) -> username tetap tersimpan di metadata user di atas.
  if (data.session && data.user && username && client.from) {
    const { error: profileError } = await client
      .from('profiles')
      .upsert({ id: data.user.id, username }, { onConflict: 'id' });
    if (profileError) return { ok: false as const, error: mapAuthError(profileError) };
  }
  return { ok: true as const, needsEmailConfirmation: !data.session, userId: data.user?.id ?? null };
}
export async function loginWithGoogle(client: LoginClientLike, redirectTo?: string) {
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: redirectTo ? { redirectTo } : undefined,
  });
  return error ? { ok: false as const, error: mapAuthError(error) } : { ok: true as const };
}
