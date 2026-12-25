/**
 * Sesi Supabase client untuk gerbang masuk NawakAi
 * (checklist entry-flow item 2).
 *
 * Tugas modul ini hanya memberi makan gerbang item 1
 * (`resolveEntryDestination`): cek sesi lokal selama splash tampil,
 * lalu dengarkan perubahan auth / sesi kedaluwarsa.
 *
 * Kontrak penting:
 * - Modul ini TIDAK menyentuh `onboardingCompleted`. Sesi kedaluwarsa
 *   mengarahkan ke Login (item 4) tanpa menghapus flag onboarding
 *   akun di server (item 3).
 * - Offline: `getSession()` supabase-js membaca sesi dari storage
 *   lokal tanpa jaringan, jadi pengguna lama tetap masuk Beranda dan
 *   sinkronisasi berjalan di latar belakang.
 * - Konfigurasi belum diisi (env kosong): resolve sebagai sesi lokal
 *   lama (perilaku item 1) supaya pengguna tidak terkunci sebelum
 *   Ferry mengisi env dan layar Login (item 4) siap. Ini interim
 *   yang disengaja, bukan mode produksi.
 *
 * Env client (Vite, publik — dilindungi RLS, BUKAN service role):
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 * Service role key tidak boleh pernah masuk client/bundle.
 */

export interface AuthSessionSnapshot {
  userId: string;
  /** Epoch detik kedaluwarsa access token, bila diketahui. */
  expiresAt?: number | null;
}

export type AuthChangeEvent =
  | 'INITIAL_SESSION'
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY';

/** Bentuk minimal client supabase-js yang dipakai modul ini. */
export interface AuthClientLike {
  auth: {
    getSession: () => Promise<{
      data: { session: { user: { id: string }; expires_at?: number } | null };
      error: unknown;
    }>;
    onAuthStateChange: (
      callback: (
        event: AuthChangeEvent,
        session: { user: { id: string }; expires_at?: number } | null
      ) => void
    ) => { data: { subscription: { unsubscribe: () => void } } };
  };
}

export interface EntryAuthUpdate {
  isAuthResolved: true;
  isAuthenticated: boolean;
  userId: string | null;
  /** false bila env Supabase client belum diisi (mode interim item 1). */
  authConfigured: boolean;
  /** Alasan update, untuk log/QA; bukan untuk ditampilkan mentah. */
  reason: 'initial-session' | 'auth-change' | 'session-expired' | 'not-configured' | 'check-failed';
}

export interface SupabaseClientConfig {
  url: string;
  anonKey: string;
}

/** Baca konfigurasi dari env Vite; kosong -> null (belum dikonfigurasi). */
export function readSupabaseClientConfig(
  env: Record<string, string | undefined>
): SupabaseClientConfig | null {
  const url = (env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const anonKey = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

/** Sesi dianggap kedaluwarsa bila expires_at sudah lewat (epoch detik). */
export function isSessionExpired(
  session: AuthSessionSnapshot | null,
  nowSeconds: number
): boolean {
  if (!session) return true;
  if (session.expiresAt == null) return false;
  return session.expiresAt <= nowSeconds;
}

function toUpdate(
  session: AuthSessionSnapshot | null,
  nowSeconds: number,
  reason: EntryAuthUpdate['reason']
): EntryAuthUpdate {
  const expired = isSessionExpired(session, nowSeconds);
  return {
    isAuthResolved: true,
    isAuthenticated: Boolean(session) && !expired,
    userId: session && !expired ? session.userId : null,
    authConfigured: true,
    reason: session && expired ? 'session-expired' : reason,
  };
}

/**
 * Mulai cek auth untuk gerbang masuk.
 *
 * Urutan: subscribe dulu (supaya perubahan selama cek awal tidak
 * hilang), lalu `getSession()` dari storage lokal selama splash.
 * Setiap hasil diteruskan ke `onUpdate` untuk mengisi state item 1
 * (`setEntryAuth`). Kembalikan fungsi berhenti (unsubscribe).
 */
export function startEntryAuthCheck(options: {
  client: AuthClientLike | null;
  onUpdate: (update: EntryAuthUpdate) => void;
  nowSeconds?: () => number;
}): () => void {
  const now = options.nowSeconds ?? (() => Math.floor(Date.now() / 1000));

  if (!options.client) {
    // Env belum diisi: pertahankan perilaku item 1 (sesi lokal lama)
    // agar tidak mengunci pengguna sebelum Login (item 4) siap.
    options.onUpdate({
      isAuthResolved: true,
      isAuthenticated: true,
      userId: null,
      authConfigured: false,
      reason: 'not-configured',
    });
    return () => {};
  }

  const client = options.client;
  let stopped = false;

  const { data } = client.auth.onAuthStateChange((event, session) => {
    if (stopped) return;
    // SIGNED_OUT / sesi kosong -> belum login -> gerbang ke Login.
    // Flag onboardingCompleted tidak disentuh di sini.
    const snapshot = session
      ? { userId: session.user.id, expiresAt: session.expires_at ?? null }
      : null;
    options.onUpdate(
      toUpdate(snapshot, now(), event === 'INITIAL_SESSION' ? 'initial-session' : 'auth-change')
    );
  });

  client.auth
    .getSession()
    .then(({ data: sessionData, error }) => {
      if (stopped) return;
      if (error) {
        // Gagal cek (mis. storage rusak): jangan kunci splash selamanya.
        // Resolve belum login; gerbang mengarahkan ke Login (item 4),
        // flag onboarding server tetap utuh.
        options.onUpdate({
          isAuthResolved: true,
          isAuthenticated: false,
          userId: null,
          authConfigured: true,
          reason: 'check-failed',
        });
        return;
      }
      const session = sessionData.session;
      options.onUpdate(
        toUpdate(
          session
            ? { userId: session.user.id, expiresAt: session.expires_at ?? null }
            : null,
          now(),
          'initial-session'
        )
      );
    })
    .catch(() => {
      if (stopped) return;
      options.onUpdate({
        isAuthResolved: true,
        isAuthenticated: false,
        userId: null,
        authConfigured: true,
        reason: 'check-failed',
      });
    });

  return () => {
    stopped = true;
    data.subscription.unsubscribe();
  };
}

/**
 * Buat client supabase-js dari env Vite. Mengembalikan null bila env
 * belum diisi. Import dinamis supaya bundle tidak memuat supabase-js
 * sebelum konfigurasi tersedia.
 */
export async function createSupabaseAuthClient(
  env: Record<string, string | undefined>
): Promise<AuthClientLike | null> {
  const config = readSupabaseClientConfig(env);
  if (!config) return null;
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }) as unknown as AuthClientLike;
}


/**
 * Cek auth Firebase untuk gerbang masuk tunggal (onAuthStateChanged).
 * Splash menunggu callback pertama sebelum berpindah (zero-flicker).
 * Tidak pernah menyentuh flag onboardingCompleted.
 */
export interface FirebaseAuthLike {
  onAuthStateChanged: (
    callback: (user: { uid: string; emailVerified: boolean; email: string | null } | null) => void
  ) => () => void;
}

export function startFirebaseEntryAuthCheck(options: {
  auth: FirebaseAuthLike | null;
  onUpdate: (update: EntryAuthUpdate) => void;
}): () => void {
  if (!options.auth) {
    // Env Firebase belum diisi: pertahankan mode interim lokal agar
    // pengguna lama tidak terkunci sebelum konfigurasi dipasang.
    options.onUpdate({
      isAuthResolved: true,
      isAuthenticated: true,
      userId: null,
      authConfigured: false,
      reason: 'not-configured',
    });
    return () => {};
  }

  let stopped = false;
  let sawInitial = false;
  const unsubscribe = options.auth.onAuthStateChanged((user) => {
    if (stopped) return;
    const reason: EntryAuthUpdate['reason'] = sawInitial ? 'auth-change' : 'initial-session';
    sawInitial = true;
    options.onUpdate({
      isAuthResolved: true,
      isAuthenticated: Boolean(user),
      userId: user?.uid ?? null,
      authConfigured: true,
      reason,
    });
  });

  return () => {
    stopped = true;
    unsubscribe();
  };
}
