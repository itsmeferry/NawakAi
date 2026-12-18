import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';

const DURATION = 4700;
const EXIT_FADE_MS = 350;
const MAX_INTRO_SCALE = 4.5;

const SPLASH_ASSETS = [
  '/splash/assets/mascot_eyeless_ultra_hd.png',
  '/splash/assets/eye_patch_open.png',
  '/splash/assets/eye_patch_closed.png',
] as const;

const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpoish = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t));
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const v = clamp01((x - e0) / (e1 - e0));
  return v * v * (3 - 2 * v);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function preloadAndDecodeImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Proceed cleanly if decode() rejects on an already-ready image
        }
      }
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

function sampleBlinkEnvelope(
  ms: number,
  closeMs: number,
  holdMs: number,
  openMs: number
): number {
  const total = closeMs + holdMs + openMs;
  if (ms < 0 || ms > total) return 0;
  if (ms < closeMs) return easeInCubic(ms / closeMs);
  if (ms < closeMs + holdMs) return 1;
  return 1 - easeOutCubic((ms - closeMs - holdMs) / openMs);
}

export const SplashBoot: React.FC = () => {
  const { dismissSplash, reducedMotion } = useApp();
  const [isDone, setIsDone] = useState(false);

  const rootRef = useRef<HTMLElement | null>(null);
  const mascotRef = useRef<HTMLDivElement | null>(null);
  const eyeLayerRef = useRef<HTMLDivElement | null>(null);
  const openEyeRef = useRef<HTMLImageElement | null>(null);
  const closedEyeRef = useRef<HTMLImageElement | null>(null);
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
      reducedMotion ? 1200 : 6500
    );

    const startSplash = async () => {
      try {
        const fontReadyPromise = document.fonts?.ready
          ? Promise.race([
              document.fonts.ready.catch(() => undefined),
              new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
            ])
          : Promise.resolve();

        await Promise.all([
          ...SPLASH_ASSETS.map((src) => preloadAndDecodeImage(src)),
          fontReadyPromise,
        ]);

        if (cancelled) return;

        const splashRoot = rootRef.current;
        const mascotActor = mascotRef.current;
        const eyeLayer = eyeLayerRef.current;
        const openEye = openEyeRef.current;
        const closedEye = closedEyeRef.current;
        const wordmarkActor = wordmarkRef.current;
        const ambientGlow = glowRef.current;
        const bottomLoaderWrap = bottomLoaderWrapRef.current;
        const loaderFill = loaderFillRef.current;

        if (
          !splashRoot ||
          !mascotActor ||
          !eyeLayer ||
          !openEye ||
          !closedEye ||
          !wordmarkActor ||
          !ambientGlow
        ) {
          triggerExit();
          return;
        }

        const applyEyeState = (mt: number, gx: number, gy: number, baseW: number, baseH: number) => {
          const gxo = gx * baseW * (1 - mt * 0.55);
          const gyo = gy * baseH * (1 - mt * 0.55);
          eyeLayer.style.transform = `translate3d(${gxo.toFixed(2)}px, ${gyo.toFixed(2)}px, 0)`;

          const openOpacity = Math.max(0, 1 - smoothstep(0.06, 0.5, mt));
          const openScaleY = 1 - mt * 0.42;
          openEye.style.opacity = openOpacity.toFixed(3);
          openEye.style.transform = `translate3d(0, 0, 0) scaleY(${openScaleY.toFixed(4)})`;

          const closedOpacity = smoothstep(0.24, 0.66, mt);
          const closedScaleY = 0.86 + mt * 0.14;
          closedEye.style.opacity = closedOpacity.toFixed(3);
          closedEye.style.transform = `translate3d(0, 0, 0) scaleY(${closedScaleY.toFixed(4)})`;
        };

        if (reducedMotion) {
          mascotActor.style.opacity = '1';
          mascotActor.style.transform = 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)';
          applyEyeState(0, 0, 0, mascotActor.offsetWidth || 76, mascotActor.offsetHeight || 73);
          wordmarkActor.style.opacity = '1';
          wordmarkActor.style.transform = 'translate3d(0px, 0, 0) scale(1)';
          ambientGlow.style.opacity = '0.68';
          ambientGlow.style.transform = 'translate3d(0, 0, 0) scale(1)';
          if (bottomLoaderWrap && loaderFill) {
            bottomLoaderWrap.style.opacity = '1';
            bottomLoaderWrap.style.transform = 'translate3d(-50%, 0px, 0)';
            loaderFill.style.transform = 'scaleX(1) translateZ(0)';
          }
          holdTimer = window.setTimeout(triggerExit, 550);
          return;
        }

        // Measure layout metrics once & on viewport resize so rAF ticks cause zero layout reflow
        let baseW = 76;
        let baseH = 72.7;
        let introScale = 4.2;
        let cx = 82;

        const measureLayout = () => {
          baseW = mascotActor.offsetWidth || 76;
          baseH = mascotActor.offsetHeight || 72.7;
          const rootW = splashRoot.clientWidth || window.innerWidth;
          const rootH = splashRoot.clientHeight || window.innerHeight;
          const proportionalTarget = Math.min(rootW * 0.82, rootH * 0.44);
          introScale = Math.min(
            MAX_INTRO_SCALE,
            Math.max(3.2, proportionalTarget / Math.max(1, baseW))
          );
          const marginL = parseFloat(getComputedStyle(wordmarkActor).marginLeft) || 12;
          const wmWidth = wordmarkActor.getBoundingClientRect().width || wordmarkActor.offsetWidth || 140;
          cx = (wmWidth + marginL) / 2;
        };

        measureLayout();
        window.addEventListener('resize', measureLayout, { passive: true });
        cleanupResize = () => window.removeEventListener('resize', measureLayout);

        let lastBlinkQ = -1;
        let lastGxQ = -999;
        let lastGyQ = -999;
        let splashStart: number | null = null;
        let completed = false;

        // Ensure mascot appears only after images & fonts decoded cleanly
        mascotActor.style.opacity = '1';

        const tick = (now: number) => {
          if (cancelled) return;
          if (splashStart === null) splashStart = now;
          const elapsed = now - splashStart;
          const p = Math.min(1, elapsed / DURATION);

          // 1-4. Eyes sequence (0.00s - 2.60s)
          // 0.00s - 0.65s: Look RIGHT (+0.024) & hold
          // 0.65s - 1.45s: Look LEFT (-0.024) & hold
          // 1.45s - 1.85s: Return to CENTER (0)
          // 1.85s - 2.60s: Blink 2x (#1 @ 1880ms, 180ms pause, #2 @ 2260ms)
          let gx = 0;
          let gy = 0;
          if (elapsed < 220) {
            const k = easeInOutSine(elapsed / 220);
            gx = lerp(0, 0.024, k);
            gy = lerp(0, -0.003, k);
          } else if (elapsed < 650) {
            gx = 0.024;
            gy = -0.003;
          } else if (elapsed < 1030) {
            const k = easeInOutSine((elapsed - 650) / 380);
            gx = lerp(0.024, -0.024, k);
            gy = lerp(-0.003, 0.003, k);
          } else if (elapsed < 1450) {
            gx = -0.024;
            gy = 0.003;
          } else if (elapsed < 1810) {
            const k = easeInOutSine((elapsed - 1450) / 360);
            gx = lerp(-0.024, 0, k);
            gy = lerp(0.003, 0, k);
          }

          // Blink #1: 1880..2080 (75/50/75 ms), Pause: 180ms (2080..2260), Blink #2: 2260..2480 (80/55/85 ms)
          const blinkT = Math.max(
            sampleBlinkEnvelope(elapsed - 1880, 75, 50, 75),
            sampleBlinkEnvelope(elapsed - 2260, 80, 55, 85)
          );

          // Mascot transform choreography:
          // 0.00s - 2.60s: Centered at introScale (<= 4.5) with gentle alive float/tilt
          // 2.60s - 3.22s: Kinetic zoom-out (introScale -> 1.0) + soft tilt settle
          // 3.20s - 3.46s: Shift mascot LEFT FIRST (tx: cx -> 0) to clear space for NawakAi
          let tx = cx;
          let ty = 0;
          let sc = introScale;
          let rot = 0;

          if (elapsed < 650) {
            const k = easeInOutSine(elapsed / 650);
            ty = lerp(0, -2.5, k);
            rot = lerp(0, 1.8, k);
          } else if (elapsed < 1450) {
            const k = easeInOutSine((elapsed - 650) / 800);
            ty = lerp(-2.5, 2.0, k);
            rot = lerp(1.8, -1.8, k);
          } else if (elapsed < 1850) {
            const k = easeInOutSine((elapsed - 1450) / 400);
            ty = lerp(2.0, 0, k);
            rot = lerp(-1.8, 0, k);
          } else if (elapsed < 2600) {
            ty = 0;
            sc = introScale;
            rot = 0;
          } else if (elapsed < 3180) {
            const k = easeOutExpoish((elapsed - 2600) / 580);
            sc = lerp(introScale, 1.0, k);
            rot = elapsed < 2960
              ? lerp(0, 4.2, easeInOutSine((elapsed - 2600) / 360))
              : lerp(4.2, 0, easeInOutSine((elapsed - 2960) / 220));
          } else {
            sc = 1.0;
            rot = 0;
          }

          // Strict left-shift completion before wordmark starts appearing (prevents "awakAi" overlap)
          if (elapsed >= 3200 && elapsed < 3460) {
            const k = easeOutCubic((elapsed - 3200) / 260);
            tx = lerp(cx, 0, k);
          } else if (elapsed >= 3460) {
            tx = 0;
          }

          // 5. Ambient glow (2.60s - 3.30s soft rise, then settles gently)
          let glowOp = 0;
          let glowScale = 0.85;
          if (elapsed >= 2600 && elapsed < 3300) {
            const k = easeInOutSine((elapsed - 2600) / 700);
            glowOp = lerp(0, 0.88, k);
            glowScale = lerp(0.85, 1.04, k);
          } else if (elapsed >= 3300) {
            const k = easeInOutSine(Math.min(1, (elapsed - 3300) / 1400));
            glowOp = lerp(0.88, 0.68, k);
            glowScale = lerp(1.04, 1.0, k);
          }

          // 6. Wordmark NawakAi reveals AFTER mascot settled left (3.46s - 3.70s)
          // Slide slightly from right (+10px -> 0px) so it never crosses into the mascot
          let wmOpacity = 0;
          let wmX = 10;
          let wmScale = 0.96;
          if (elapsed >= 3460) {
            const k = easeOutCubic(Math.min(1, (elapsed - 3460) / 240));
            wmOpacity = k;
            wmX = lerp(10, 0, k);
            wmScale = lerp(0.96, 1.0, k);
          }

          // 7. Thin 2.5px white bottom loader bar (3.65s - 4.70s)
          let loaderOpacity = 0;
          let loaderY = 6;
          let loaderScaleX = 0;
          if (elapsed >= 3650) {
            const fadeK = easeOutCubic(Math.min(1, (elapsed - 3650) / 180));
            loaderOpacity = fadeK;
            loaderY = lerp(6, 0, fadeK);
            const fillP = clamp01((elapsed - 3680) / (DURATION - 3680));
            loaderScaleX = easeInOutCubic(fillP);
          }

          mascotActor.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
          wordmarkActor.style.opacity = wmOpacity.toFixed(3);
          wordmarkActor.style.transform = `translate3d(${wmX.toFixed(2)}px, 0, 0) scale(${wmScale.toFixed(4)})`;
          ambientGlow.style.opacity = glowOp.toFixed(3);
          ambientGlow.style.transform = `translate3d(0, 0, 0) scale(${glowScale.toFixed(4)})`;

          if (bottomLoaderWrap && loaderFill) {
            bottomLoaderWrap.style.opacity = loaderOpacity.toFixed(3);
            bottomLoaderWrap.style.transform = `translate3d(-50%, ${loaderY.toFixed(2)}px, 0)`;
            loaderFill.style.transform = `scaleX(${loaderScaleX.toFixed(4)}) translateZ(0)`;
          }

          // Quantized GPU-only eye patch update (skips redundant style writes once settled)
          const bq = Math.round(blinkT * 1000);
          const gxq = Math.round(gx * 10000);
          const gyq = Math.round(gy * 10000);
          if (bq !== lastBlinkQ || gxq !== lastGxQ || gyq !== lastGyQ) {
            lastBlinkQ = bq;
            lastGxQ = gxq;
            lastGyQ = gyq;
            const mt = easeInOutSine(clamp01(blinkT));
            applyEyeState(mt, gx, gy, baseW, baseH);
          }

          if (p < 1) {
            rafId = window.requestAnimationFrame(tick);
          } else if (!completed) {
            completed = true;
            cleanupResize?.();
            cleanupResize = null;
            triggerExit();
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
          transform: 'translate3d(0, 0, 0) scale(0.85)',
          background:
            'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.24) 0%, rgba(6, 182, 212, 0.12) 34%, rgba(0, 0, 0, 0) 68%)',
          willChange: 'opacity, transform',
        }}
        className="pointer-events-none absolute -inset-[30%]"
      />

      <div className="relative z-[2] flex items-center justify-center overflow-visible pointer-events-none">
        <div
          ref={mascotRef}
          style={{
            width: 'clamp(64px, min(18.97vw, 9.024dvh), 92px)',
            aspectRatio: '1129 / 1080',
            opacity: 0,
            transformOrigin: 'center center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: 'transform, opacity',
          }}
          className="relative z-[2] shrink-0"
        >
          <img
            src="/splash/assets/mascot_eyeless_ultra_hd.png"
            alt="NawakAi"
            decoding="async"
            loading="eager"
            draggable={false}
            style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
            className="pointer-events-none block h-full w-full select-none object-contain"
          />
          <div
            ref={eyeLayerRef}
            aria-hidden="true"
            style={{
              left: '22.7635%',
              top: '26.6667%',
              width: '56.4216%',
              height: '41.6667%',
              transform: 'translate3d(0, 0, 0)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              willChange: 'transform',
            }}
            className="pointer-events-none absolute"
          >
            <img
              ref={openEyeRef}
              src="/splash/assets/eye_patch_open.png"
              alt=""
              decoding="async"
              loading="eager"
              draggable={false}
              style={{
                opacity: 1,
                transformOrigin: 'center 58%',
                transform: 'translate3d(0, 0, 0) scaleY(1)',
                backfaceVisibility: 'hidden',
                willChange: 'transform, opacity',
              }}
              className="pointer-events-none absolute inset-0 block h-full w-full select-none object-fill"
            />
            <img
              ref={closedEyeRef}
              src="/splash/assets/eye_patch_closed.png"
              alt=""
              decoding="async"
              loading="eager"
              draggable={false}
              style={{
                opacity: 0,
                transformOrigin: 'center 58%',
                transform: 'translate3d(0, 0, 0) scaleY(0.86)',
                backfaceVisibility: 'hidden',
                willChange: 'transform, opacity',
              }}
              className="pointer-events-none absolute inset-0 block h-full w-full select-none object-fill"
            />
          </div>
        </div>

        <div
          ref={wordmarkRef}
          style={{
            marginLeft: 'calc(clamp(64px, min(18.97vw, 9.024dvh), 92px) * 0.165)',
            fontFamily: "'Plus Jakarta Sans', 'Google Sans', 'Segoe UI', system-ui, sans-serif",
            fontWeight: 700,
            fontSize: 'calc(clamp(64px, min(18.97vw, 9.024dvh), 92px) * 0.44)',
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
          className="relative z-[1] shrink-0 whitespace-nowrap"
        >
          NawakAi
        </div>
      </div>

      <div
        ref={bottomLoaderWrapRef}
        aria-hidden="true"
        style={{
          bottom: 'max(48px, calc(env(safe-area-inset-bottom, 0px) + 32px))',
          transform: 'translate3d(-50%, 6px, 0)',
          width: 'clamp(128px, 36vw, 176px)',
          opacity: 0,
          willChange: 'opacity, transform',
        }}
        className="pointer-events-none fixed left-1/2 z-[3]"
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
              boxShadow: '0 0 10px rgba(255, 255, 255, 0.48)',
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
