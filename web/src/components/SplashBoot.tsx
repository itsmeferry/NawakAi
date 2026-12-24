import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import {
  computeSplashCssVars,
  type SplashCssVarsInput,
  type SplashCssVarsResult,
} from '../utils/android17Stabilization';
import '../styles/nawak-splash.css';

export { computeSplashCssVars, type SplashCssVarsInput, type SplashCssVarsResult };

const SPLASH_DURATION_MS = 4400;
const SPLASH_EXIT_FADE_MS = 260;
const SPLASH_HARD_FALLBACK_MS = 5200;
const SPLASH_REDUCED_HOLD_MS = 420;
const ASSET_DECODE_TIMEOUT_MS = 450;

export const SplashBoot: React.FC = () => {
  const { dismissSplash, reducedMotion } = useApp();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const rootRef = useRef<HTMLElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const hdRef = useRef<HTMLDivElement | null>(null);
  const wmRef = useRef<HTMLDivElement | null>(null);
  const exitedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);

  const triggerExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setIsExiting(true);
    fadeTimerRef.current = window.setTimeout(() => {
      dismissSplash();
    }, SPLASH_EXIT_FADE_MS);
  }, [dismissSplash]);

  useEffect(() => {
    let cancelled = false;
    let sequenceTimer: number | null = null;
    let decodeTimeoutTimer: number | null = null;

    const root = rootRef.current;
    const slot = slotRef.current;
    const hd = hdRef.current;
    const wm = wmRef.current;

    const updateCssVars = () => {
      if (!root || !slot || !hd || !wm) return;
      const marginLeft = parseFloat(window.getComputedStyle(wm).marginLeft);
      const { endScale, centerDx } = computeSplashCssVars({
        slotWidth: slot.offsetWidth,
        hdWidth: hd.offsetWidth,
        wordmarkWidth: wm.offsetWidth,
        marginLeft,
      });
      root.style.setProperty('--nawak-end-scale', endScale);
      root.style.setProperty('--nawak-center-dx', centerDx);
    };

    updateCssVars();
    window.addEventListener('resize', updateCssVars, { passive: true });

    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled) triggerExit();
    }, SPLASH_HARD_FALLBACK_MS);

    const startSequence = async () => {
      try {
        const imgs = root ? Array.from(root.querySelectorAll('img')) : [];
        const readiness = Promise.all([
          ...imgs.map((img) => {
            if (typeof img.decode === 'function') {
              return img.decode().catch(() => undefined);
            }
            if (img.complete) return Promise.resolve();
            return new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            });
          }),
          document.fonts?.ready ? document.fonts.ready.catch(() => undefined) : Promise.resolve(),
        ]);

        const timeoutPromise = new Promise<void>((resolve) => {
          decodeTimeoutTimer = window.setTimeout(resolve, ASSET_DECODE_TIMEOUT_MS);
        });

        await Promise.race([readiness, timeoutPromise]);
        if (cancelled) return;

        updateCssVars();
        if (root) {
          void root.offsetWidth;
        }

        if (reducedMotion) {
          sequenceTimer = window.setTimeout(() => {
            if (!cancelled) triggerExit();
          }, SPLASH_REDUCED_HOLD_MS);
          return;
        }

        setIsPlaying(true);
        sequenceTimer = window.setTimeout(() => {
          if (!cancelled) triggerExit();
        }, SPLASH_DURATION_MS);
      } catch {
        if (!cancelled) triggerExit();
      }
    };

    void startSequence();

    return () => {
      cancelled = true;
      window.removeEventListener('resize', updateCssVars);
      window.clearTimeout(fallbackTimer);
      if (sequenceTimer !== null) window.clearTimeout(sequenceTimer);
      if (decodeTimeoutTimer !== null) window.clearTimeout(decodeTimeoutTimer);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    };
  }, [reducedMotion, triggerExit]);

  const rootClassName = [
    'nawak-splash-root',
    isPlaying ? 'is-playing' : '',
    isExiting ? 'is-exiting' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <main
      ref={rootRef}
      onClick={triggerExit}
      aria-label="NawakAi splash screen"
      data-reduced-motion={reducedMotion ? 'true' : undefined}
      className={rootClassName}
    >
      <div className="nawak-splash-glow" aria-hidden="true" />
      <div className="nawak-splash-particles" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => (
          <span key={i} style={{ '--i': i } as React.CSSProperties} />
        ))}
      </div>
      <div className="nawak-splash-lockup">
        <div ref={slotRef} className="nawak-mascot-slot">
          <div ref={hdRef} className="nawak-mascot-hd">
           <div className="nawak-mascot-breathe">
            <img
              className="nawak-mascot-body"
              src="/splash/assets/mascot_eyeless_ultra_hd.png"
              alt="NawakAi"
              decoding="async"
              loading="eager"
              draggable={false}
            />
            <img
              className="nawak-eye-patch nawak-eye-open"
              src="/splash/assets/eye_patch_open.png"
              alt=""
              aria-hidden="true"
              decoding="async"
              loading="eager"
              draggable={false}
            />
            <img
              className="nawak-eye-patch nawak-eye-closed"
              src="/splash/assets/eye_patch_closed.png"
              alt=""
              aria-hidden="true"
              decoding="async"
              loading="eager"
              draggable={false}
            />
            <img
              className="nawak-eye-patch nawak-eye-expression nawak-eye-happy"
              src="/assets/nawak-eyes/01_happy_squish.webp"
              alt=""
              aria-hidden="true"
              decoding="async"
              loading="eager"
              draggable={false}
            />
            <img
              className="nawak-eye-patch nawak-eye-expression nawak-eye-blissful"
              src="/assets/nawak-eyes/27_blissful_smile.webp"
              alt=""
              aria-hidden="true"
              decoding="async"
              loading="eager"
              draggable={false}
            />
           </div>
          </div>
        </div>
        <div ref={wmRef} className="nawak-splash-wordmark" aria-label="NawakAi">
          {'NawakAi'.split('').map((ch, i) => (
            <span key={i} aria-hidden="true" style={{ '--i': i } as React.CSSProperties}>
              {ch}
            </span>
          ))}
        </div>
      </div>
      <div className="nawak-splash-loader" aria-hidden="true">
        <div className="nawak-splash-loader-track">
          <div className="nawak-splash-loader-fill" />
        </div>
      </div>
    </main>
  );
};
