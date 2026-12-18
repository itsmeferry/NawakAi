import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import {
  computeSplashLayoutMetrics,
  type SplashLayoutInput,
  type SplashLayoutMetrics,
} from '../utils/android17Stabilization';

export { computeSplashLayoutMetrics, type SplashLayoutInput, type SplashLayoutMetrics };

const DURATION = 4600;
const EXIT_HOLD_MS = 60;
const EXIT_FADE_MS = 260;

const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpoish = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -8.5 * t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function sampleBlink(ms: number): number {
  const closeMs = 90;
  const holdMs = 75;
  const openMs = 120;
  const total = closeMs + holdMs + openMs;
  if (ms < 0 || ms > total) return 0;
  if (ms < closeMs) return easeInCubic(ms / closeMs);
  if (ms < closeMs + holdMs) return 1;
  return 1 - easeOutCubic((ms - closeMs - holdMs) / openMs);
}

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
    new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
  ]);
}

export const SplashBoot: React.FC = () => {
  const { dismissSplash, reducedMotion } = useApp();
  const [isDone, setIsDone] = useState(false);

  const rootRef = useRef<HTMLElement | null>(null);
  const mascotRef = useRef<HTMLDivElement | null>(null);
  const bodyLayerRef = useRef<HTMLImageElement | null>(null);
  const eyeOpenLayerRef = useRef<HTMLImageElement | null>(null);
  const eyeClosedLayerRef = useRef<HTMLImageElement | null>(null);
  const wordmarkRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const bottomLoaderWrapRef = useRef<HTMLDivElement | null>(null);
  const loaderFillRef = useRef<HTMLDivElement | null>(null);
  const exitedRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setIsDone(true);
    window.setTimeout(() => {
      dismissSplash();
    }, EXIT_FADE_MS);
  }, [dismissSplash]);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let holdTimer: number | null = null;
    let cleanupResize: (() => void) | null = null;

    const fallbackTimer = window.setTimeout(
      () => {
        if (!cancelled) triggerExit();
      },
      reducedMotion ? 900 : 5500
    );

    const startSplash = async () => {
      try {
        const splashRoot = rootRef.current;
        const mascotActor = mascotRef.current;
        const bodyLayer = bodyLayerRef.current;
        const eyeOpenLayer = eyeOpenLayerRef.current;
        const eyeClosedLayer = eyeClosedLayerRef.current;
        const wordmarkActor = wordmarkRef.current;
        const ambientGlow = glowRef.current;
        const bottomLoaderWrap = bottomLoaderWrapRef.current;
        const loaderFill = loaderFillRef.current;

        if (
          !splashRoot ||
          !mascotActor ||
          !bodyLayer ||
          !eyeOpenLayer ||
          !eyeClosedLayer ||
          !wordmarkActor ||
          !ambientGlow
        ) {
          triggerExit();
          return;
        }

        const fontReadyPromise = document.fonts?.ready
          ? Promise.race([
              document.fonts.ready.catch(() => undefined),
              new Promise<void>((resolve) => window.setTimeout(resolve, 150)),
            ])
          : Promise.resolve();

        await Promise.all([
          decodeImageElement(bodyLayer),
          decodeImageElement(eyeOpenLayer),
          decodeImageElement(eyeClosedLayer),
          fontReadyPromise,
        ]);

        if (cancelled) return;

        if (reducedMotion) {
          mascotActor.style.opacity = '1';
          mascotActor.style.transform = 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)';
          eyeOpenLayer.style.transform = 'translate3d(0%, 0%, 0) scaleY(1)';
          eyeOpenLayer.style.opacity = '1';
          eyeClosedLayer.style.transform = 'translate3d(0%, 0%, 0)';
          eyeClosedLayer.style.opacity = '0';
          wordmarkActor.style.opacity = '1';
          wordmarkActor.style.transform = 'translate3d(0px, 0, 0) scale(1)';
          ambientGlow.style.opacity = '0.72';
          ambientGlow.style.transform = 'translate3d(0, 0, 0) scale(1)';
          if (bottomLoaderWrap && loaderFill) {
            bottomLoaderWrap.style.opacity = '1';
            bottomLoaderWrap.style.transform = 'translate3d(-50%, 0px, 0)';
            loaderFill.style.transform = 'scaleX(1) translateZ(0)';
          }
          holdTimer = window.setTimeout(triggerExit, 420);
          return;
        }

        // Cache layout measurements once on init and viewport resize (zero forced reflow inside rAF)
        let introScale = 7.4;
        let cx = 75;

        const measureLayout = () => {
          const metrics = computeSplashLayoutMetrics({
            rootW: splashRoot.clientWidth || window.innerWidth,
            rootH: splashRoot.clientHeight || window.innerHeight,
            mascotW: mascotActor.offsetWidth || 74,
            mascotH: mascotActor.offsetHeight || 70.8,
            wordmarkW: wordmarkActor.offsetWidth || 138,
            marginLeft: parseFloat(getComputedStyle(wordmarkActor).marginLeft) || 12,
          });
          introScale = metrics.introScale;
          cx = metrics.centerShiftX;
        };

        measureLayout();
        window.addEventListener('resize', measureLayout, { passive: true });
        cleanupResize = () => window.removeEventListener('resize', measureLayout);

        let splashStart: number | null = null;
        let completed = false;
        let lastGxQ = -9999;
        let lastGyQ = -9999;
        let lastBlinkQ = -1;

        mascotActor.style.opacity = '1';

        const tick = (now: number) => {
          if (cancelled) return;
          if (splashStart === null) splashStart = now;
          const elapsed = now - splashStart;
          const p = Math.min(1, elapsed / DURATION);

          let tx = cx;
          let ty = 0;
          let sc = introScale;
          let rot = 0;

          if (elapsed < 600) {
            const k = easeInOutSine(elapsed / 600);
            rot = lerp(0, 1.8, k);
            ty = lerp(0, -3, k);
          } else if (elapsed < 1340) {
            const k = easeInOutSine((elapsed - 600) / 740);
            rot = lerp(1.8, -1.8, k);
            ty = lerp(-3, 2, k);
          } else if (elapsed < 1720) {
            const k = easeInOutSine((elapsed - 1340) / 380);
            rot = lerp(-1.8, 0, k);
            ty = lerp(2, 0, k);
          } else if (elapsed < 2450) {
            rot = 0;
            ty = 0;
          } else if (elapsed < 3020) {
            const k = easeOutExpoish((elapsed - 2450) / 570);
            sc = lerp(introScale, 1.0, k);
            rot = lerp(0, 3.6, Math.sin(k * Math.PI));
          } else if (elapsed < 3460) {
            const k = easeOutExpoish((elapsed - 3020) / 440);
            tx = lerp(cx, 0, k);
            sc = 1.0;
            rot = 0;
          } else {
            tx = 0;
            sc = 1.0;
            rot = 0;
          }

          let gxPct = 0;
          let gyPct = 0;
          if (elapsed < 330) {
            const k = easeInOutSine(elapsed / 330);
            gxPct = lerp(0, 6.2, k);
            gyPct = lerp(0, -0.6, k);
          } else if (elapsed < 630) {
            gxPct = 6.2;
            gyPct = -0.6;
          } else if (elapsed < 1030) {
            const k = easeInOutSine((elapsed - 630) / 400);
            gxPct = lerp(6.2, -6.2, k);
            gyPct = lerp(-0.6, 0.5, k);
          } else if (elapsed < 1360) {
            gxPct = -6.2;
            gyPct = 0.5;
          } else if (elapsed < 1680) {
            const k = easeInOutSine((elapsed - 1360) / 320);
            gxPct = lerp(-6.2, 0, k);
            gyPct = lerp(0.5, 0, k);
          }

          const blinkT = Math.max(
            sampleBlink(elapsed - 1750),
            sampleBlink(elapsed - 2160)
          );

          let wmOpacity = 0;
          let wmX = 12;
          let wmScale = 0.96;
          if (elapsed >= 3220) {
            const k = easeOutExpoish(clamp01((elapsed - 3220) / 400));
            wmOpacity = k;
            wmX = lerp(12, 0, k);
            wmScale = lerp(0.96, 1, k);
          }

          let glowOp = 0;
          let glowScale = 0.86;
          if (elapsed >= 2420 && elapsed < 3120) {
            const k = easeInOutSine((elapsed - 2420) / 700);
            glowOp = lerp(0, 0.92, k);
            glowScale = lerp(0.86, 1.05, k);
          } else if (elapsed >= 3120) {
            const k = easeInOutSine(clamp01((elapsed - 3120) / 960));
            glowOp = lerp(0.92, 0.72, k);
            glowScale = lerp(1.05, 1.0, k);
          }

          let loaderOpacity = 0;
          let loaderY = 6;
          let loaderScaleX = 0;
          if (elapsed >= 3520) {
            const fadeK = easeOutCubic(clamp01((elapsed - 3520) / 220));
            loaderOpacity = fadeK;
            loaderY = lerp(6, 0, fadeK);
            loaderScaleX = easeInOutCubic(clamp01((elapsed - 3580) / 960));
          }

          mascotActor.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;

          const gxQ = Math.round(gxPct * 100);
          const gyQ = Math.round(gyPct * 100);
          const blinkQ = Math.round(blinkT * 1000);
          if (gxQ !== lastGxQ || gyQ !== lastGyQ || blinkQ !== lastBlinkQ) {
            lastGxQ = gxQ;
            lastGyQ = gyQ;
            lastBlinkQ = blinkQ;
            const eyeTransform = `translate3d(${gxPct.toFixed(2)}%, ${gyPct.toFixed(2)}%, 0)`;
            eyeOpenLayer.style.transform = `${eyeTransform} scaleY(${(1 - blinkT * 0.55).toFixed(3)})`;
            eyeOpenLayer.style.opacity = clamp01(1 - blinkT * 1.45).toFixed(3);
            eyeClosedLayer.style.transform = eyeTransform;
            eyeClosedLayer.style.opacity = clamp01((blinkT - 0.35) / 0.55).toFixed(3);
          }

          wordmarkActor.style.opacity = wmOpacity.toFixed(3);
          wordmarkActor.style.transform = `translate3d(${wmX.toFixed(2)}px, 0, 0) scale(${wmScale.toFixed(4)})`;
          ambientGlow.style.opacity = glowOp.toFixed(3);
          ambientGlow.style.transform = `translate3d(0, 0, 0) scale(${glowScale.toFixed(4)})`;

          if (bottomLoaderWrap && loaderFill) {
            bottomLoaderWrap.style.opacity = loaderOpacity.toFixed(3);
            bottomLoaderWrap.style.transform = `translate3d(-50%, ${loaderY.toFixed(2)}px, 0)`;
            loaderFill.style.transform = `scaleX(${loaderScaleX.toFixed(4)}) translateZ(0)`;
          }

          if (p < 1) {
            rafId = window.requestAnimationFrame(tick);
          } else if (!completed) {
            completed = true;
            cleanupResize?.();
            cleanupResize = null;
            holdTimer = window.setTimeout(triggerExit, EXIT_HOLD_MS);
          }
        };

        rafId = window.requestAnimationFrame(tick);
      } catch {
        if (!cancelled) triggerExit();
      }
    };

    void startSplash();

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      if (holdTimer !== null) window.clearTimeout(holdTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      cleanupResize?.();
    };
  }, [reducedMotion, triggerExit]);

  return (
    <main
      ref={rootRef}
      onClick={triggerExit}
      aria-label="NawakAi splash screen"
      style={{
        contain: 'layout style paint',
        transition: `opacity ${EXIT_FADE_MS}ms cubic-bezier(0.2, 0, 0, 1)`,
      }}
      className={`fixed inset-0 w-screen h-[100dvh] bg-[#000000] overflow-hidden z-[9999] flex items-center justify-center select-none ${
        isDone ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        ref={glowRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          transform: 'translate3d(0, 0, 0) scale(0.86)',
          background:
            'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.25) 0%, rgba(6, 182, 212, 0.13) 34%, rgba(0, 0, 0, 0) 68%)',
          willChange: 'opacity, transform',
        }}
        className="pointer-events-none absolute -inset-[30%]"
      />

      <div className="relative z-[2] flex items-center justify-center pointer-events-none">
        <div
          ref={mascotRef}
          style={{
            width: 'clamp(68px, min(19.5vw, 9.5dvh), 92px)',
            aspectRatio: '1129 / 1080',
            opacity: 0,
            transformOrigin: 'center center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: 'transform, opacity',
          }}
          className="relative z-[3] shrink-0"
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
            className="pointer-events-none absolute block select-none"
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
              willChange: 'transform, opacity',
            }}
            className="pointer-events-none absolute block select-none"
          />
        </div>

        <div
          ref={wordmarkRef}
          style={{
            marginLeft: 'calc(clamp(68px, min(19.5vw, 9.5dvh), 92px) * 0.165)',
            fontFamily: "'Plus Jakarta Sans', 'Google Sans', 'Segoe UI', system-ui, sans-serif",
            fontWeight: 700,
            fontSize: 'calc(clamp(68px, min(19.5vw, 9.5dvh), 92px) * 0.445)',
            lineHeight: 1,
            letterSpacing: '-0.032em',
            fontFeatureSettings: '"ss01" 1, "cv01" 1',
            color: '#ffffff',
            opacity: 0,
            transformOrigin: 'left center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: 'transform, opacity',
          }}
          className="relative z-[2] shrink-0 whitespace-nowrap"
        >
          NawakAi
        </div>
      </div>

      <div
        ref={bottomLoaderWrapRef}
        aria-hidden="true"
        style={{
          bottom:
            'max(68px, calc(max(env(safe-area-inset-bottom, 0px), var(--native-nav-bottom, 0px)) + 56px))',
          transform: 'translate3d(-50%, 6px, 0)',
          width: 'clamp(132px, 36vw, 178px)',
          opacity: 0,
          willChange: 'opacity, transform',
        }}
        className="pointer-events-none absolute left-1/2 z-[4]"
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
            ref={loaderFillRef}
            style={{
              borderRadius: '999px',
              backgroundColor: '#ffffff',
              boxShadow: '0 0 10px rgba(255, 255, 255, 0.5)',
              transformOrigin: 'left center',
              transform: 'scaleX(0) translateZ(0)',
              willChange: 'transform',
            }}
            className="h-full w-full"
          />
        </div>
      </div>
    </main>
  );
};
