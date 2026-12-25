/**
 * Back button Android (checklist entry-flow item 6).
 *
 * Aturan plan:
 * - Root Beranda: Back keluar/minimize aplikasi; TIDAK PERNAH kembali
 *   ke Splash/Login/Onboarding.
 * - Onboarding (non-replay): Back mundur selangkah di dalam onboarding;
 *   di langkah pertama Back ditelan (stay) — tidak pernah ke Login.
 * - Onboarding replay ("Ulangi Pengenalan"): Back di langkah pertama
 *   kembali ke Pengaturan (replace), status akun tidak berubah.
 * - Login: Back menutup form bila terbuka; di akar Login Back
 *   keluar/minimize, tidak ada layar entry di belakangnya.
 * - Splash: Back ditelan selama splash/auth belum resolved.
 * - Semua transisi entry = replace (bukan push) + riwayat route
 *   dibersihkan, jadi tidak ada entri Splash/Login/Onboarding yang
 *   bisa di-pop dari Beranda.
 *
 * Modul murni (tanpa React/Capacitor) supaya matriksnya bisa diuji
 * unit. Prioritas keyboard/overlay/sheet tetap di goBack lama
 * (AppContext) SEBELUM aturan entry ini dipanggil.
 */

export type EntryDestination = 'splash' | 'login' | 'onboarding' | 'beranda';

export type BackAction =
  /** Tutup keyboard/sheet/modal dulu (ditangani goBack lama). */
  | 'close-overlay'
  /** Splash: telan Back, jangan keluar di tengah cek auth. */
  | 'stay-splash'
  /** Form Login terbuka: kembali ke pilihan Login. */
  | 'login-close-form'
  /** Akar Login / root Beranda: keluar/minimize aplikasi. */
  | 'minimize-app'
  /** Onboarding: mundur satu langkah internal. */
  | 'onboarding-prev-step'
  /** Onboarding langkah pertama non-replay: telan, jangan ke Login. */
  | 'stay-onboarding'
  /** Replay langkah pertama: kembali Pengaturan (replace). */
  | 'replay-return-settings'
  /** Beranda non-root: serahkan ke goBack lama (sub-route/riwayat). */
  | 'delegate-app';

export interface BackContext {
  destination: EntryDestination;
  /** Keyboard/sheet/modal/drawer aktif — ditutup paling dulu. */
  hasOverlay: boolean;
  /** Form email Login sedang terbuka. */
  loginFormOpen: boolean;
  /** Indeks langkah onboarding saat ini (0 = pertama). */
  onboardingStep: number;
  /** Mode "Ulangi Pengenalan" dari Pengaturan (memory-only). */
  isReplayOnboarding: boolean;
  /** Beranda di root (route home, tanpa sub-view/riwayat). */
  isBerandaRoot: boolean;
}

export interface BackPlan {
  action: BackAction;
  /** true = Back sudah ditangani, JANGAN window.history.back(). */
  handled: true;
  /** Tujuan sesudah Back; null = tidak pindah layar entry. */
  destinationAfter: EntryDestination | 'pengaturan' | null;
  /** Transisi layar entry selalu replace, tidak pernah push. */
  navigation: 'replace' | null;
}

/** Layar entry yang tidak boleh pernah jadi tujuan Back dari Beranda. */
export const FORBIDDEN_BACK_TARGETS: readonly EntryDestination[] = [
  'splash',
  'login',
  'onboarding',
];

export function resolveBackAction(ctx: BackContext): BackPlan {
  // 1. Keyboard/overlay selalu paling dulu, di layar mana pun.
  if (ctx.hasOverlay) {
    return { action: 'close-overlay', handled: true, destinationAfter: null, navigation: null };
  }
  switch (ctx.destination) {
    case 'splash':
      // Splash menahan sampai auth resolved; Back tidak membatalkan.
      return { action: 'stay-splash', handled: true, destinationAfter: 'splash', navigation: null };
    case 'login':
      if (ctx.loginFormOpen) {
        return { action: 'login-close-form', handled: true, destinationAfter: 'login', navigation: null };
      }
      // Akar Login tidak punya layar di belakangnya.
      return { action: 'minimize-app', handled: true, destinationAfter: null, navigation: null };
    case 'onboarding':
      if (ctx.onboardingStep > 0) {
        return { action: 'onboarding-prev-step', handled: true, destinationAfter: 'onboarding', navigation: null };
      }
      if (ctx.isReplayOnboarding) {
        return {
          action: 'replay-return-settings',
          handled: true,
          destinationAfter: 'pengaturan',
          navigation: 'replace',
        };
      }
      // Langkah pertama non-replay: TIDAK PERNAH kembali ke Login.
      return { action: 'stay-onboarding', handled: true, destinationAfter: 'onboarding', navigation: null };
    case 'beranda':
      if (ctx.isBerandaRoot) {
        // Root Beranda: keluar/minimize, bukan pop ke layar entry.
        return { action: 'minimize-app', handled: true, destinationAfter: null, navigation: null };
      }
      return { action: 'delegate-app', handled: true, destinationAfter: null, navigation: null };
  }
}

/**
 * Rencana transisi antar-layar entry. Selalu replace + bersihkan
 * riwayat route, supaya Back dari Beranda tidak menemukan
 * Splash/Login/Onboarding di tumpukan.
 */
export interface EntryTransitionPlan {
  navigation: 'replace';
  clearRouteHistory: true;
  /** Guard history web di-reset ke satu entri root. */
  resetHistoryGuard: true;
}

export function resolveEntryTransition(
  _from: EntryDestination,
  _to: EntryDestination | 'pengaturan',
): EntryTransitionPlan {
  return { navigation: 'replace', clearRouteHistory: true, resetHistoryGuard: true };
}

/**
 * Saring tumpukan riwayat route: buang entri layar entry dan duplikat
 * berurutan, supaya goBack lama tidak pernah mem-pop ke
 * Splash/Login/Onboarding sesudah masuk Beranda.
 */
export function sanitizeRouteHistory<T extends string>(
  stack: readonly T[],
  currentRoute: T,
): T[] {
  const forbidden = new Set<string>(FORBIDDEN_BACK_TARGETS);
  const out: T[] = [];
  for (const route of stack) {
    if (forbidden.has(route)) continue;
    if (route === currentRoute) continue;
    if (out[out.length - 1] === route) continue;
    out.push(route);
  }
  return out;
}

/** Benar bila tujuan Back terlarang dari Beranda. */
export function isForbiddenBackTarget(target: string): boolean {
  return (FORBIDDEN_BACK_TARGETS as readonly string[]).includes(target);
}
