/**
 * Cek auth Firebase untuk gerbang masuk NawakAi
 * (Splash -> Login -> Onboarding -> Beranda).
 *
 * Splash menunggu callback pertama onAuthStateChanged sebelum
 * berpindah (zero-flicker). Modul ini tidak pernah menyentuh flag
 * onboardingCompleted; sesi berakhir mengarahkan ke Login tanpa
 * menghapus flag onboarding akun.
 *
 * Rantai auth Supabase lama sudah dihapus pada cleanup tahap 6:
 * login produksi memakai Firebase (project nawakai-app). Supabase
 * server untuk memory/artifacts tidak terkait modul ini.
 */

export interface EntryAuthUpdate {
  isAuthResolved: true;
  isAuthenticated: boolean;
  /** false = akun email/password belum verifikasi email (gerbang Login). */
  emailVerified: boolean;
  userId: string | null;
  /** false bila env Firebase belum diisi (mode interim lokal). */
  authConfigured: boolean;
  /** Alasan update, untuk log/QA; bukan untuk ditampilkan mentah. */
  reason: 'initial-session' | 'auth-change' | 'session-expired' | 'not-configured' | 'check-failed';
}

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
      emailVerified: true,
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
      emailVerified: user?.emailVerified ?? false,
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
