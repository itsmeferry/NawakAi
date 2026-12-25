// Watchdog anti-macet splash (paket All-in-One 01-splash) untuk
// web/src/components/SplashBoot.tsx. Exit normal tetap lewat timeline
// splashFlow; helper ini jaring pengaman independen requestAnimationFrame:
// hard timeout, pemulihan visibilitychange/pageshow sesudah WebView
// dibekukan di background, dan tap-skip. Semua elapsed dari jam dinding
// Date.now() (bukan akumulasi rAF/performance.now) supaya sesudah beku
// elapsed langsung mengejar waktu nyata. Tap-skip TIDAK dikunci
// authResolved: gerbang auth tetap di entryFlow (splashDone di-set,
// destinasi tetap splash sampai auth resolved, tanpa flicker Login).

export const SPLASH_HARD_TIMEOUT_MS = 7500;
export const SPLASH_TAP_SKIP_AFTER_MS = 2500;

export type SplashWatchdogReason =
  | 'hard_timeout'
  | 'visibility_recover'
  | 'tap_skip'
  | 'webgl_error';

export function attachSplashWatchdog(options: {
  /** Awal splash di jam dinding (Date.now()). */
  startMs: number;
  onForceExit: (reason: SplashWatchdogReason) => void;
  /** Default SPLASH_HARD_TIMEOUT_MS (7500); reduced-motion boleh lebih singkat. */
  hardTimeoutMs?: number;
  /** Default SPLASH_TAP_SKIP_AFTER_MS (2500); reduced-motion boleh 0. */
  tapSkipAfterMs?: number;
}) {
  const { startMs, onForceExit } = options;
  const hardTimeoutMs = options.hardTimeoutMs ?? SPLASH_HARD_TIMEOUT_MS;
  const tapSkipAfterMs = options.tapSkipAfterMs ?? SPLASH_TAP_SKIP_AFTER_MS;
  let exited = false;

  const onRecover = () => {
    if (document.visibilityState === 'visible' && Date.now() - startMs >= hardTimeoutMs) {
      fire('visibility_recover');
    }
  };

  const timer = window.setTimeout(() => fire('hard_timeout'), hardTimeoutMs);

  const cleanup = () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onRecover);
    window.removeEventListener('pageshow', onRecover);
  };

  const fire = (reason: SplashWatchdogReason) => {
    if (exited) return;
    exited = true;
    cleanup();
    onForceExit(reason);
  };

  document.addEventListener('visibilitychange', onRecover);
  window.addEventListener('pageshow', onRecover);

  const canTapSkip = () => Date.now() - startMs >= tapSkipAfterMs;

  return {
    fireTapSkip: () => {
      if (canTapSkip()) fire('tap_skip');
    },
    fireWebglError: () => fire('webgl_error'),
    cleanup,
  };
}
