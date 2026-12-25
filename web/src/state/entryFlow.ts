/**
 * Gerbang masuk tunggal NawakAi (checklist entry-flow item 1).
 *
 * Urutan resmi: Splash -> Login -> Onboarding -> Beranda.
 * Modul ini murni (tanpa React/storage) supaya matriks plan bisa diuji
 * unit. State-nya dipegang AppContext; sumber auth Supabase menyusul
 * di item 2, layar Login di item 4.
 */

export type EntryDestination = 'splash' | 'login' | 'onboarding' | 'beranda';

export interface EntryState {
  /** Animasi splash selesai. */
  splashDone: boolean;
  /**
   * Pengecekan sesi awal selesai. Selama false, splash menahan transisi
   * (zero-flicker: layar Login tidak boleh sempat berkedip).
   */
  isAuthResolved: boolean;
  /** Sesi pengguna valid. */
  isAuthenticated: boolean;
  /** Setup awal akun sudah selesai (sumber Supabase menyusul item 3). */
  onboardingCompleted: boolean;
  /**
   * Mode "Ulangi Pengenalan" dari Pengaturan (memory-only).
   * Tidak mengubah onboardingCompleted akun.
   */
  isReplayOnboarding: boolean;
}

export const INITIAL_ENTRY_STATE: Pick<
  EntryState,
  'isAuthResolved' | 'isAuthenticated' | 'isReplayOnboarding'
> = {
  isAuthResolved: false,
  isAuthenticated: false,
  isReplayOnboarding: false,
};

/**
 * Tentukan satu-satunya tujuan setelah splash, sesuai matriks plan:
 * - belum login -> Login
 * - sudah login, onboarding belum selesai -> Onboarding
 * - sudah login & selesai -> Beranda
 * - replay (sudah login) -> Onboarding tanpa mengubah status akun
 * Selama splash berjalan atau auth belum resolved -> tetap Splash.
 */
export function resolveEntryDestination(state: EntryState): EntryDestination {
  if (!state.splashDone || !state.isAuthResolved) return 'splash';
  if (!state.isAuthenticated) return 'login';
  if (state.isReplayOnboarding) return 'onboarding';
  if (!state.onboardingCompleted) return 'onboarding';
  return 'beranda';
}
