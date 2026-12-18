import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import {
  computeSplashLayoutMetrics,
  type SplashLayoutInput,
  type SplashLayoutMetrics,
} from '../utils/android17Stabilization';

export { computeSplashLayoutMetrics, type SplashLayoutInput, type SplashLayoutMetrics };

const TIMELINE_DURATION_MS = 3200;
const EXIT_START_MS = 3000;
const EXIT_FADE_MS = 240;
const HARD_FALLBACK_MS = 4200;
const REDUCED_MOTION_HOLD_MS = 450;

function decodeImageElement(img: HTMLImageElement | null): Promise<void> {
  if (!img) return Promise.resolve();
  const readyWait = img.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
      });

  const decoded = readyWait.then(() => {
    if (typeof img.decode === 'function') {
      return img.decode().catch(() => undefined);
    }
    return undefined;
  });

  return Promise.race([
    decoded,
    new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
  ]);
}

export const SplashBoot: React.FC = () => {
  const { dismissSplash, reducedMotion } = useApp();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [metrics, setMetrics] = useState<SplashLayoutMetrics>(() =>
    computeSplashLayoutMetrics({
      rootW: typeof window !== 'undefined' ? window.innerWidth : 390,
      rootH: typeof window !== 'undefined' ? window.innerHeight : 844,
    })
  );

  const rootRef = useRef<HTMLElement | null>(null);
  const bodyLayerRef = useRef<HTMLImageElement | null>(null);
  const eyeOpenLayerRef = useRef<HTMLImageElement | null>(null);
  const eyeClosedLayerRef = useRef<HTMLImageElement | null>(null);
  const wordmarkRef = useRef<HTMLDivElement | null>(null);
  const exitedRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setIsDone(true);
    window.setTimeout(() => {
      dismissSplash();
    }, EXIT_FADE_MS);
  }, [dismissSplash]);

  const syncMetrics = useCallback(() => {
    const rootW = rootRef.current?.clientWidth || window.innerWidth || 390;
    const rootH = rootRef.current?.clientHeight || window.innerHeight || 844;
    const measuredWordmarkW = wordmarkRef.current?.offsetWidth;
    setMetrics(
      computeSplashLayoutMetrics({
        rootW,
        rootH,
        wordmarkW: measuredWordmarkW && measuredWordmarkW > 40 ? measuredWordmarkW : undefined,
      })
    );
  }, []);

  useLayoutEffect(() => {
    syncMetrics();
    window.addEventListener('resize', syncMetrics, { passive: true });
    return () => window.removeEventListener('resize', syncMetrics);
  }, [syncMetrics]);

  useEffect(() => {
    let cancelled = false;
    let sequenceTimer: number | null = null;

    const fallbackTimer = window.setTimeout(
      () => {
        if (!cancelled) triggerExit();
      },
      reducedMotion ? REDUCED_MOTION_HOLD_MS + 450 : HARD_FALLBACK_MS
    );

    const startPlayback = async () => {
      try {
        const fontReadyPromise = document.fonts?.ready
          ? Promise.race([
              document.fonts.ready.catch(() => undefined),
              new Promise<void>((resolve) => window.setTimeout(resolve, 150)),
            ])
          : Promise.resolve();

        await Promise.all([
          decodeImageElement(bodyLayerRef.current),
          decodeImageElement(eyeOpenLayerRef.current),
          decodeImageElement(eyeClosedLayerRef.current),
          fontReadyPromise,
        ]);

        if (cancelled) return;
        syncMetrics();
        setIsPlaying(true);

        sequenceTimer = window.setTimeout(
          () => {
            if (!cancelled) triggerExit();
          },
          reducedMotion ? REDUCED_MOTION_HOLD_MS : Math.min(TIMELINE_DURATION_MS, EXIT_START_MS)
        );
      } catch {
        if (!cancelled) triggerExit();
      }
    };

    void startPlayback();

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      if (sequenceTimer !== null) window.clearTimeout(sequenceTimer);
    };
  }, [reducedMotion, syncMetrics, triggerExit]);

  const rootStyle = {
    contain: 'layout style paint',
    transition: `opacity ${EXIT_FADE_MS}ms cubic-bezier(0.2, 0, 0, 1)`,
    '--splash-full-w': `${metrics.fullMascotW}px`,
    '--splash-full-h': `${metrics.fullMascotH}px`,
    '--splash-final-scale': `${metrics.finalScale}`,
    '--splash-final-tx': `${metrics.finalMascotTx}px`,
    '--splash-wm-x': `${metrics.wordmarkLeftOffset}px`,
  } as React.CSSProperties;

  return (
    <main
      ref={rootRef}
      onClick={triggerExit}
      aria-label="NawakAi splash screen"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      style={rootStyle}
      className={`nawak-splash-root fixed inset-0 w-screen h-[100dvh] bg-[#000000] overflow-hidden z-[9999] select-none ${
        isPlaying ? 'is-playing' : ''
      } ${isDone ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      <div
        aria-hidden="true"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.25) 0%, rgba(6, 182, 212, 0.13) 34%, rgba(0, 0, 0, 0) 68%)',
          willChange: 'opacity',
        }}
        className="nawak-splash-glow pointer-events-none absolute -inset-[24%]"
      />

      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: `${metrics.fullMascotW}px`,
          height: `${metrics.fullMascotH}px`,
          marginLeft: `${-metrics.fullMascotW / 2}px`,
          marginTop: `${-metrics.fullMascotH / 2}px`,
          opacity: 0,
          transformOrigin: 'center center',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          willChange: 'transform, opacity',
        }}
        className="nawak-splash-mascot pointer-events-none z-[3]"
      >
        <img
          ref={bodyLayerRef}
          src="/splash/assets/mascot_eyeless_ultra_hd.png"
          alt="NawakAi"
          decoding="async"
          loading="eager"
          draggable={false}
          style={{ backfaceVisibility: 'hidden' }}
          className="pointer-events-none absolute inset-0 block h-full w-full select-none object-contain"
        />
        <img
          ref={eyeOpenLayerRef}
          src="/splash/assets/eye_patch_open.png"
          alt=""
          aria-hidden="true"
          decoding="async"
          loading="eager"
          draggable={false}
          style={{
            left: '22.7635%',
            top: '26.6667%',
            width: '56.4216%',
            height: '41.6667%',
            transformOrigin: 'center center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: 'transform, opacity',
          }}
          className="nawak-splash-eye-open pointer-events-none absolute block select-none"
        />
        <img
          ref={eyeClosedLayerRef}
          src="/splash/assets/eye_patch_closed.png"
          alt=""
          aria-hidden="true"
          decoding="async"
          loading="eager"
          draggable={false}
          style={{
            left: '22.7635%',
            top: '26.6667%',
            width: '56.4216%',
            height: '41.6667%',
            opacity: 0,
            transformOrigin: 'center center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: 'opacity',
          }}
          className="nawak-splash-eye-closed pointer-events-none absolute block select-none"
        />
      </div>

      <div
        ref={wordmarkRef}
        style={{
          position: 'absolute',
          left: `calc(50% + ${metrics.wordmarkLeftOffset}px)`,
          top: '50%',
          fontFamily: "'Plus Jakarta Sans', 'Google Sans', 'Segoe UI', system-ui, sans-serif",
          fontWeight: 700,
          fontSize: `${metrics.wordmarkFontSize}px`,
          lineHeight: 1,
          letterSpacing: '-0.032em',
          fontFeatureSettings: '"ss01" 1, "cv01" 1',
          color: '#ffffff',
          opacity: 0,
          transform: 'translate3d(14px, -50%, 0)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          willChange: 'transform, opacity',
        }}
        className="nawak-splash-wordmark pointer-events-none z-[2] whitespace-nowrap"
      >
        NawakAi
      </div>

      <div
        aria-hidden="true"
        style={{
          bottom:
            'max(68px, calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)) + 56px))',
          transform: 'translate3d(-50%, 6px, 0)',
          width: 'clamp(132px, 36vw, 178px)',
          opacity: 0,
          willChange: 'opacity, transform',
        }}
        className="nawak-splash-loader-wrap pointer-events-none absolute left-1/2 z-[4]"
      >
        <div
          style={{
            height: '2.5px',
            borderRadius: '999px',
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
          }}
          className="relative w-full overflow-hidden"
        >
          <div
            style={{
              borderRadius: '999px',
              backgroundColor: '#ffffff',
              boxShadow: '0 0 10px rgba(255, 255, 255, 0.5)',
              transformOrigin: 'left center',
              transform: 'scaleX(0) translateZ(0)',
              willChange: 'transform',
            }}
            className="nawak-splash-loader-fill h-full w-full"
          />
        </div>
      </div>
    </main>
  );
};
