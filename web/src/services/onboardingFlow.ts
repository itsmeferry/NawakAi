/**
 * Onboarding aman + replay (langkah 5). Hanya tampil bila sudah
 * login + belum selesai, atau replay dari Pengaturan. Setup hanya
 * bahasa + warna (username sudah di Login). Selesai/Lewati normal
 * menandai onboardingCompleted; replay tidak mengubah status akun.
 */
export type OnboardingAction = 'selesai' | 'lewati';
export type OnboardingReturnTo = 'beranda' | 'pengaturan';
export const ONBOARDING_PAGES = ['NawakVoice', 'NawakImage', 'NawakVideo', 'NawakAgent'] as const;
export const ONBOARDING_SETUP_STEPS = ['language', 'colour'] as const;
export type OnboardingSetupStep = (typeof ONBOARDING_SETUP_STEPS)[number];
/** 16 palet utuh seperti mockup; Burgundy Klasik/Emas Official terpisah. */
export const ONBOARDING_OFFICIAL_PALETTES = ['burgundy_klasik', 'burgundy_emas'] as const;
export const ONBOARDING_OTHER_PALETTES = [
  'burgundy', 'sky', 'slate', 'twilight', 'elan', 'fae_opal', 'sky_cyan',
  'periwinkle_indigo', 'aqua_turquoise', 'vibrant_azure', 'mint_seafoam',
  'warm_butter', 'coral_salmon', 'material_you',
] as const;
export const ONBOARDING_PALETTES = [
  ...ONBOARDING_OFFICIAL_PALETTES, ...ONBOARDING_OTHER_PALETTES,
] as const;
export function isValidPalette(id: string): boolean {
  return (ONBOARDING_PALETTES as readonly string[]).includes(id);
}
export function isOfficialPalette(id: string): boolean {
  return (ONBOARDING_OFFICIAL_PALETTES as readonly string[]).includes(id);
}
export function shouldShowOnboarding(s: {
  isAuthResolved: boolean; isAuthenticated: boolean;
  onboardingCompleted: boolean; isReplayOnboarding: boolean;
}): boolean {
  if (!s.isAuthResolved || !s.isAuthenticated) return false;
  return s.isReplayOnboarding || !s.onboardingCompleted;
}
export interface FinishPlan {
  markCompleted: boolean;
  onboardingCompletedAfter: boolean;
  returnTo: OnboardingReturnTo;
  navigation: 'replace';
}
export function resolveOnboardingFinish(opts: {
  action: OnboardingAction; isReplayOnboarding: boolean;
  onboardingCompletedBefore: boolean; replayReturnTo?: OnboardingReturnTo;
}): FinishPlan {
  if (opts.isReplayOnboarding) {
    return {
      markCompleted: false,
      onboardingCompletedAfter: opts.onboardingCompletedBefore,
      returnTo: opts.replayReturnTo ?? 'pengaturan',
      navigation: 'replace',
    };
  }
  return { markCompleted: true, onboardingCompletedAfter: true, returnTo: 'beranda', navigation: 'replace' };
}
export function nextSetupStep(step: OnboardingSetupStep): OnboardingSetupStep | null {
  const i = ONBOARDING_SETUP_STEPS.indexOf(step);
  return i < ONBOARDING_SETUP_STEPS.length - 1 ? ONBOARDING_SETUP_STEPS[i + 1] : null;
}
