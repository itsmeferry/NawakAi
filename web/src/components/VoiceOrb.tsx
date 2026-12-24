import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import type {
  VoicePersonaId,
  VoiceState,
  VoiceThinkingLevel,
} from '../types/nawakai';
import {
  NAWAK_EYE_ASSETS,
  VOICE_DART_MS_BY_LEVEL,
  VOICE_SPEAK_BOUNCE_BY_LEVEL,
  nawakEyeUrl,
  resolveNawakEyeFile,
  type ThinkingStep,
  type VoiceEyeExpression,
  type VoiceThoughtIcon,
} from '../services/voiceExpression';

export interface VoiceOrbProps {
  state: VoiceState;
  personaId: VoicePersonaId;
  nightMode?: boolean;
  size?: number;
  audioLevel?: number;
  bands?: [number, number, number];
  onPressOrb?: () => void;
  onPoke?: () => void;
  expression?: VoiceEyeExpression;
  thinkingStep?: ThinkingStep | null;
  thinkingSide?: 'left' | 'right';
  thinkingLevel?: VoiceThinkingLevel;
  isError?: boolean;
}

interface SpringState {
  x: number;
  v: number;
}

function makeSpring(x: number): SpringState {
  return { x, v: 0 };
}

function stepSpring(s: SpringState, target: number, k: number, d: number, dt: number): number {
  const a = (target - s.x) * k - s.v * d;
  s.v += a * dt;
  s.x += s.v * dt;
  return s.x;
}

function mapStateToV14(state: VoiceState): 'idle' | 'listening' | 'thinking' | 'speaking' {
  if (state === 'LISTENING' || state === 'TRANSCRIBING') return 'listening';
  if (state === 'THINKING' || state === 'ROUTING' || state === 'WORKING') return 'thinking';
  if (state === 'SPEAKING') return 'speaking';
  return 'idle';
}

function renderThoughtIconSvg(icon: VoiceThoughtIcon): React.ReactNode {
  switch (icon) {
    case 'ide':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="rays">
            <path d="M24 3v5M8 10l4 4M40 10l-4 4M4 24h5M44 24h-5" />
          </g>
          <path className="bulb-glass" d="M16 27a11 11 0 1 1 16 0c-2 2-3 4-3 6H19c0-2-1-4-3-6z" />
          <path d="M19 38h10M21 43h6" />
        </svg>
      );
    case 'tanya':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="qmark">
            <path d="M15 17a9 9 0 0 1 18 1c0 6-9 7-9 13" />
            <circle cx="24" cy="40" r="2.2" fill="currentColor" stroke="none" />
          </g>
        </svg>
      );
    case 'riset':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="scan">
            <circle cx="21" cy="21" r="11" />
            <path d="M29.5 29.5L40 40" />
          </g>
        </svg>
      );
    case 'musik':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="note">
            <path d="M18 35V12l20-4v23" />
            <circle cx="13" cy="35" r="5" fill="currentColor" stroke="none" />
            <circle cx="33" cy="31" r="5" fill="currentColor" stroke="none" />
          </g>
        </svg>
      );
    case 'cuaca':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="sun-peek">
            <circle cx="18" cy="18" r="6" fill="currentColor" fillOpacity="0.16" />
            <path d="M18 6v3M7 18h3M10.2 10.2l2.1 2.1M25.8 10.2l-2.1 2.1" />
          </g>
          <path
            className="cloud"
            d="M16 37h19a7 7 0 0 0 1.4-13.86A10 10 0 0 0 17.3 20.5a6.8 6.8 0 0 0-1.3 13.5"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path className="cloud" d="M16 37a7 7 0 0 1-.6-13.97" />
        </svg>
      );
    case 'kode':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 14L6 24l10 10M32 14l10 10-10 10" />
          <path className="caret" d="M27 10l-6 28" />
        </svg>
      );
    case 'gambar':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="6" y="9" width="36" height="30" rx="5" />
          <circle className="img-sun" cx="17" cy="19" r="3.6" />
          <path d="M8 36l10-10 7 7 6-5 9 8" />
        </svg>
      );
    case 'dokumen':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 5h13l8 8v30a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
          <path d="M27 5v8h8" />
          <path className="doc-line l1" d="M18 24h12" />
          <path className="doc-line l2" d="M18 31h12" />
          <path className="doc-line l3" d="M18 38h8" />
        </svg>
      );
    case 'cerita':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path
            className="book-page"
            d="M24 13c-3.5-2.6-8.6-3.4-14.5-2.2A2.5 2.5 0 0 0 7.5 13v22.5a2 2 0 0 0 2.4 2c5.4-1 10.2-.1 14.1 2.5"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path
            className="book-page"
            d="M24 13c3.5-2.6 8.6-3.4 14.5-2.2a2.5 2.5 0 0 1 2 2.2v22.5a2 2 0 0 1-2.4 2c-5.4-1-10.2-.1-14.1 2.5"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M24 13v27" />
        </svg>
      );
    case 'hitung':
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="11" y="5" width="26" height="38" rx="5" />
          <path className="calc-display" d="M17 14h14" />
          <circle cx="18" cy="24" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="24" cy="24" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="30" cy="24" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="18" cy="32" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="24" cy="32" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="30" cy="32" r="1.7" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'gear':
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="gear">
            <circle cx="24" cy="24" r="7" />
            <path d="M24 6v7M24 35v7M6 24h7M35 24h7M11.3 11.3l5 5M31.7 31.7l5 5M36.7 11.3l-5 5M16.3 31.7l-5 5" />
          </g>
        </svg>
      );
  }
}

function simulatedVoiceAmp(tMs: number, mode: 'speaking' | 'listening'): number {
  const s = tMs / 1000;
  const syllable = 0.5 + 0.5 * Math.sin(s * (mode === 'speaking' ? 11.5 : 8.5) + Math.sin(s * 3.1) * 1.6);
  const texture = 0.72 + 0.28 * Math.sin(s * 23.7 + 1.7) * Math.sin(s * 7.3);
  const gate = 0.35 + 0.65 * Math.max(0, Math.sin(s * 1.55 + 0.6));
  return Math.min(1, Math.max(0, syllable * texture * gate * 1.25));
}

const IDLE_RELAX_MS = 18_000;

/**
 * Mata maskot NawakVoice v14 Patched:
 * halo + ring1 + ring2 + orbit + 6 sparkle + eyeShadow + thoughtBubble (10 SVG intent)
 * + 27 aset WebP mata transparan asli (webp-white/) dengan fisika spring lean/gaze/breath/blink.
 */
export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state,
  personaId,
  nightMode = false,
  audioLevel = 0,
  onPressOrb,
  onPoke,
  expression,
  thinkingStep = null,
  thinkingSide = 'right',
  thinkingLevel = 'minimal',
  isError = false,
}) => {
  const { reducedMotion } = useApp();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const ring1Ref = useRef<HTMLDivElement | null>(null);
  const ring2Ref = useRef<HTMLDivElement | null>(null);
  const eyeShadowRef = useRef<HTMLDivElement | null>(null);
  const eyesLeanRef = useRef<HTMLDivElement | null>(null);
  const eyesGazeRef = useRef<HTMLDivElement | null>(null);
  const eyesBounceRef = useRef<HTMLDivElement | null>(null);
  const realEyeWrapRef = useRef<HTMLDivElement | null>(null);
  const sparkleRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const thoughtRef = useRef<HTMLDivElement | null>(null);

  const v14State = mapStateToV14(state);
  const effectiveIsError = isError || state === 'ERROR';

  const [pokePhase, setPokePhase] = useState<0 | 1 | 2 | 3>(0);
  const [pokeCount, setPokeCount] = useState(0);
  const [idleRelaxed, setIdleRelaxed] = useState(false);
  const [variantIdx, setVariantIdx] = useState(0);

  const pokeTimersRef = useRef<number[]>([]);
  const idleTimerRef = useRef<number | null>(null);

  // Preload all 27 transparent WebP eye assets once for zero-flicker swaps
  useEffect(() => {
    const preloaded: HTMLImageElement[] = [];
    for (const file of NAWAK_EYE_ASSETS) {
      const img = new Image();
      img.decoding = 'async';
      img.src = nawakEyeUrl(file);
      preloaded.push(img);
    }
    return () => {
      preloaded.length = 0;
    };
  }, []);

  // Track long idle state -> switch smoothly to 12_relaxed_puddle.webp
  useEffect(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (v14State !== 'idle' || pokePhase !== 0 || effectiveIsError) {
      setIdleRelaxed(false);
      return;
    }
    idleTimerRef.current = window.setTimeout(() => {
      setIdleRelaxed(true);
    }, IDLE_RELAX_MS);
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, [v14State, pokePhase, effectiveIsError, personaId]);

  // Subtle expression cycling during listening (02/08/25) & speaking santai (01/24/10)
  useEffect(() => {
    if (reducedMotion || (v14State !== 'listening' && v14State !== 'speaking')) {
      setVariantIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setVariantIdx((v) => v + 1);
    }, 3200);
    return () => window.clearInterval(id);
  }, [v14State, reducedMotion]);

  const propsRef = useRef({
    v14State,
    personaId,
    audioLevel,
    expression,
    thinkingStep,
    thinkingSide,
    thinkingLevel,
    reducedMotion,
    pokePhase,
  });
  propsRef.current = {
    v14State,
    personaId,
    audioLevel,
    expression,
    thinkingStep,
    thinkingSide,
    thinkingLevel,
    reducedMotion,
    pokePhase,
  };

  const simRef = useRef({
    gazeX: makeSpring(0),
    gazeY: makeSpring(0),
    leanRot: makeSpring(0),
    leanScale: makeSpring(1),
    squashX: makeSpring(1),
    squashY: makeSpring(1),
    amp: 0,
    ampSlow: 0,
    pointer: null as { x: number; y: number } | null,
    gazeOverride: null as { x: number; y: number } | null,
    gazeOverrideUntil: 0,
    wander: { x: 0, y: 0 },
    wanderAt: 0,
    dart: { x: 14, y: -15 },
    dartAt: 0,
    nodAt: 0,
    nodStart: -1e9,
    pokePhase: 0 as 0 | 1 | 2 | 3,
    sparkleEnergy: 0,
    blinkStart: -1e9,
    blinkDur: 240,
    nextBlinkAt: 0,
    doubleBlink: false,
  });

  // Keep simRef pokePhase synchronized
  simRef.current.pokePhase = pokePhase;

  // Trigger quick thought bubble pop animation on step change
  useEffect(() => {
    const el = thoughtRef.current;
    if (!el || !thinkingStep) return;
    simRef.current.dartAt = 0;
    if (thinkingStep.expression === 'aha' || thinkingStep.expression === 'excited') {
      simRef.current.sparkleEnergy = Math.max(simRef.current.sparkleEnergy, 0.85);
    }
    if (!reducedMotion && el.animate) {
      el.animate(
        [
          { transform: 'translate(0,0) scale(.72) rotate(-6deg)' },
          { transform: 'translate(0,0) scale(1.12) rotate(3deg)', offset: 0.55 },
          { transform: 'translate(0,0) scale(1) rotate(0deg)' },
        ],
        { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' }
      );
    }
  }, [thinkingStep?.label, thinkingStep?.expression, reducedMotion]);

  // Subtle greeting glance + double blink shortly after mount
  useEffect(() => {
    const sim = simRef.current;
    const now = performance.now();
    sim.nextBlinkAt = now + 1400;
    if (reducedMotion) return;
    const t1 = window.setTimeout(() => {
      sim.gazeOverride = { x: -15, y: 2 };
      sim.gazeOverrideUntil = performance.now() + 520;
    }, 650);
    const t2 = window.setTimeout(() => {
      sim.gazeOverride = { x: 0, y: 0 };
      sim.gazeOverrideUntil = performance.now() + 700;
      sim.blinkStart = performance.now();
      sim.blinkDur = 250;
      sim.doubleBlink = true;
    }, 1250);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reducedMotion]);

  // Global bounded pointer tracking over window/stage
  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      simRef.current.pointer = {
        x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)),
        y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.45) * 2)),
      };
    };
    const handleLeave = () => {
      simRef.current.pointer = null;
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointercancel', handleLeave);
    document.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointercancel', handleLeave);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  // Main 60/120Hz rAF spring loop (GPU-only transform + opacity)
  useEffect(() => {
    const sim = simRef.current;
    let raf = 0;
    let lastT = performance.now();

    const startBlink = (isDouble: boolean, curState: string) => {
      sim.blinkStart = performance.now();
      sim.blinkDur = curState === 'thinking' ? 340 : 230;
      sim.doubleBlink = isDouble;
    };

    const blinkAt = (t: number) => {
      const p = (t - sim.blinkStart) / sim.blinkDur;
      if (p < 0 || p > 1) return 1;
      if (p < 0.32) return 1 - (p / 0.32) * 0.93;
      if (p < 0.48) return 0.07;
      const q = (p - 0.48) / 0.52;
      return 0.07 + (1 - Math.pow(1 - q, 3)) * 0.93;
    };

    const loop = () => {
      const p = propsRef.current;
      const t = performance.now();
      const dt = Math.min(0.033, Math.max(0.001, (t - lastT) / 1000));
      lastT = t;
      const s = t / 1000;
      const {
        v14State: curState,
        personaId: gaya,
        audioLevel: liveAmp,
        thinkingSide: side,
        thinkingLevel: level,
        reducedMotion: reduced,
        pokePhase: curPoke,
      } = p;

      // Amplitude (attack fast, release smooth)
      let ampTarget = 0;
      if (!reduced && curState === 'listening') {
        ampTarget = Math.max(liveAmp * 0.95, simulatedVoiceAmp(t, 'listening') * 0.48);
      } else if (!reduced && curState === 'speaking') {
        ampTarget = Math.max(liveAmp, simulatedVoiceAmp(t, 'speaking') * 0.85);
      }
      ampTarget = Math.min(1, ampTarget);
      sim.amp += (ampTarget - sim.amp) * (ampTarget > sim.amp ? 0.42 : 0.14);
      sim.ampSlow += (sim.amp - sim.ampSlow) * 0.055;

      // Fast blink scheduling (scaleY down to 0.07)
      if (!reduced && t > sim.nextBlinkAt && curPoke === 0) {
        startBlink(Math.random() < 0.24, curState);
        sim.nextBlinkAt =
          t + (curState === 'speaking' ? 2800 : 2100) + Math.random() * 2500;
      }
      const blinkValue = reduced ? 1 : blinkAt(t);
      if (sim.doubleBlink && t - sim.blinkStart > sim.blinkDur + 90) {
        sim.doubleBlink = false;
        startBlink(false, curState);
      }

      // Gaze target
      let gx = 0;
      let gy = 0;
      let gazeStiff = 90;
      let gazeDamp = 15;
      if (reduced) {
        gx = 0;
        gy = 0;
      } else if (sim.gazeOverride && t < sim.gazeOverrideUntil) {
        gx = sim.gazeOverride.x;
        gy = sim.gazeOverride.y;
        gazeStiff = 140;
        gazeDamp = 17;
      } else if (curState === 'thinking') {
        if (t > sim.dartAt) {
          const dartMs = VOICE_DART_MS_BY_LEVEL[level] ?? 600;
          sim.dartAt = t + dartMs + Math.random() * (dartMs * 0.65);
          const dir = side === 'right' ? 1 : -1;
          sim.dart = { x: dir * (13 + Math.random() * 6), y: -12 - Math.random() * 5 };
        }
        gx = sim.dart.x;
        gy = sim.dart.y;
        gazeStiff = level === 'high' ? 135 : 88;
        gazeDamp = 15;
      } else if (sim.pointer) {
        gx = sim.pointer.x * 16;
        gy = sim.pointer.y * 10;
        gazeStiff = 110;
        gazeDamp = 16;
      } else if (curState === 'idle' || curState === 'listening') {
        if (t > sim.wanderAt) {
          sim.wanderAt = t + 1600 + Math.random() * 2000;
          sim.wander =
            Math.random() < 0.34
              ? { x: 0, y: 0 }
              : { x: (Math.random() - 0.5) * 20, y: (Math.random() - 0.5) * 11 };
        }
        gx = sim.wander.x;
        gy = sim.wander.y;
        gazeStiff = 62;
        gazeDamp = 13;
      }

      let nodY = 0;
      if (!reduced && curState === 'listening') {
        if (t > sim.nodAt) {
          sim.nodAt = t + 2400 + Math.random() * 1800;
          sim.nodStart = t;
        }
        const np = (t - sim.nodStart) / 520;
        if (np >= 0 && np <= 1) nodY = Math.sin(np * Math.PI * 2) * 5.5 * (1 - np * 0.4);
      }

      stepSpring(sim.gazeX, gx, gazeStiff, gazeDamp, dt);
      stepSpring(sim.gazeY, gy, gazeStiff, gazeDamp, dt);

      // Lean toward pointer / state / poke
      let leanTarget = 0;
      let scaleTarget = 1;
      if (!reduced && sim.pointer) leanTarget = sim.pointer.x * 5.5;
      if (curState === 'thinking' && !reduced) {
        const leanAmp = level === 'high' ? 4.2 : level === 'medium' ? 3.2 : level === 'minimal' ? 1.2 : 2.4;
        const dir = side === 'right' ? 1 : -1;
        leanTarget += dir * (leanAmp * 0.7 + Math.sin(s * (level === 'high' ? 2.1 : 1.35)) * leanAmp * 0.55);
      }
      if (curState === 'listening' && !reduced) leanTarget += -2.8;
      if (curState === 'listening') scaleTarget = 1.05 + sim.amp * 0.045;
      if (curState === 'speaking') scaleTarget = 1.02 + sim.amp * 0.055;
      if (curPoke === 1) scaleTarget = 1.1;
      else if (curPoke === 2) leanTarget += 6;
      else if (curPoke === 3) scaleTarget = 1.07;

      stepSpring(sim.leanRot, leanTarget, 70, 13, dt);
      stepSpring(sim.leanScale, scaleTarget, 110, 14, dt);
      stepSpring(sim.squashX, 1, 190, 15, dt);
      stepSpring(sim.squashY, 1, 190, 15, dt);

      // Breathing & bounce
      let breathY = 0;
      let breathScale = 1;
      let bounceY = 0;
      if (!reduced) {
        if (curState === 'idle') {
          breathY = Math.sin(s * 1.65) * 5;
          breathScale = 1 + Math.sin(s * 1.65) * 0.015;
        }
        if (curState === 'listening') bounceY = -sim.amp * 7 + nodY;
        if (curState === 'speaking') {
          const gayaEnergy = gaya === 'fokus' ? 0.5 : gaya === 'malam' ? 0.32 : 1;
          bounceY =
            (-sim.amp * 15 + Math.sin(s * 6.2) * 2.2) *
            gayaEnergy *
            (VOICE_SPEAK_BOUNCE_BY_LEVEL[level] ?? 1);
        }
        if (curState === 'thinking') {
          const thinkTempo = level === 'high' ? 2.4 : level === 'medium' ? 1.8 : 1.35;
          breathY = Math.sin(s * thinkTempo + 1) * (level === 'minimal' ? 2.5 : 4);
        }
        if (curPoke === 1) bounceY += -10;
        else if (curPoke === 3) bounceY += -Math.abs(Math.sin(s * 12)) * 12;
      }

      // Apply transforms (GPU-only)
      if (eyesLeanRef.current) {
        eyesLeanRef.current.style.transform =
          `rotate(${sim.leanRot.x.toFixed(2)}deg) scale(${(sim.leanScale.x * sim.squashX.x * breathScale).toFixed(4)},${(sim.leanScale.x * sim.squashY.x * breathScale).toFixed(4)})`;
      }
      if (eyesGazeRef.current) {
        eyesGazeRef.current.style.transform =
          `translate3d(${sim.gazeX.x.toFixed(2)}px,${sim.gazeY.x.toFixed(2)}px,0)`;
      }
      if (eyesBounceRef.current) {
        eyesBounceRef.current.style.transform =
          `translate3d(0,${(breathY + bounceY).toFixed(2)}px,0)`;
      }
      if (realEyeWrapRef.current) {
        const sx = 1 + (1 - blinkValue) * 0.04;
        const sy = blinkValue;
        realEyeWrapRef.current.style.transform = `scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
      }

      // Halo, rings & shadow ride the voice amplitude
      if (haloRef.current) {
        const haloScale = 1.02 + sim.amp * 0.16 + (reduced ? 0 : Math.sin(s * 1.65) * 0.025);
        haloRef.current.style.transform = `scale(${haloScale.toFixed(4)})`;
        haloRef.current.style.opacity = (0.72 + sim.amp * 0.28).toFixed(3);
      }
      if (ring1Ref.current) {
        ring1Ref.current.style.transform = `scale(${(0.78 + sim.amp * 0.34).toFixed(4)})`;
        ring1Ref.current.style.opacity = (sim.amp * 0.75).toFixed(3);
      }
      if (ring2Ref.current) {
        ring2Ref.current.style.transform = `scale(${(0.72 + sim.ampSlow * 0.42).toFixed(4)})`;
        ring2Ref.current.style.opacity = (sim.ampSlow * 0.5).toFixed(3);
      }
      if (eyeShadowRef.current) {
        const shadowScale = 1 - (breathY + bounceY) * -0.006 - sim.amp * 0.08;
        eyeShadowRef.current.style.transform = `translateX(-50%) scaleX(${shadowScale.toFixed(3)})`;
        eyeShadowRef.current.style.opacity = (0.85 - sim.amp * 0.25).toFixed(3);
      }

      // Sparkles: speaking shimmer + poke burst
      sim.sparkleEnergy = Math.max(0, sim.sparkleEnergy - dt * 0.85);
      const sparkleBase = curState === 'speaking' && !reduced ? sim.amp * 0.85 : 0;
      for (let k = 0; k < 6; k++) {
        const el = sparkleRefs.current[k];
        if (!el) continue;
        const tw = 0.5 + 0.5 * Math.sin(s * (5 + k * 1.3) + k * 2.1);
        const energy = Math.max(sparkleBase * tw, sim.sparkleEnergy * (0.45 + tw * 0.55));
        el.style.opacity = energy.toFixed(3);
        el.style.transform = `scale(${(0.4 + energy * 0.9).toFixed(3)}) rotate(${((s * 40 + k * 60) % 90).toFixed(1)}deg)`;
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      pokeTimersRef.current.forEach((id) => window.clearTimeout(id));
      pokeTimersRef.current = [];
    };
  }, []);

  const handleEyePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const stage = stageRef.current;
    const sim = simRef.current;
    let lookX = 0;
    let lookY = 0;
    if (stage) {
      const r = stage.getBoundingClientRect();
      const px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      const py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.45) * 2));
      lookX = px * 14;
      lookY = py * 8;
      if (!reducedMotion) {
        sim.squashX.v -= 1.5;
        sim.squashY.v += 1.1;
        sim.leanRot.v += px * 14;
      }
    }
    setIdleRelaxed(false);
    if (v14State === 'idle' || v14State === 'listening') {
      pokeTimersRef.current.forEach((id) => window.clearTimeout(id));
      pokeTimersRef.current = [];
      setPokeCount((c) => c + 1);
      setPokePhase(1);
      sim.sparkleEnergy = 1;
      sim.gazeOverride = { x: lookX, y: lookY };
      sim.gazeOverrideUntil = performance.now() + 1350;
      sim.leanScale.v += 2.6;
      const t1 = window.setTimeout(() => {
        setPokePhase(2);
        sim.sparkleEnergy = Math.max(sim.sparkleEnergy, 0.9);
      }, 240);
      const t2 = window.setTimeout(() => {
        setPokePhase(3);
        sim.sparkleEnergy = 1;
      }, 780);
      const t3 = window.setTimeout(() => {
        setPokePhase(0);
      }, 1380);
      pokeTimersRef.current.push(t1, t2, t3);
    }
  };

  const thoughtIconKey: VoiceThoughtIcon = thinkingStep?.icon ?? 'ide';
  const thoughtDataIntent = thoughtIconKey === 'gear' ? 'proses' : thoughtIconKey;
  const showThought = Boolean(thinkingStep) && (v14State === 'thinking' || v14State === 'speaking');

  const activeEyeFile = useMemo(
    () =>
      resolveNawakEyeFile({
        v14State,
        gaya: personaId,
        expression,
        thoughtIcon: showThought || v14State === 'thinking' ? thoughtIconKey : null,
        pokePhase,
        idleRelaxed,
        isError: effectiveIsError,
        variantIdx: pokePhase === 2 ? pokeCount : variantIdx,
      }),
    [
      v14State,
      personaId,
      expression,
      showThought,
      thoughtIconKey,
      pokePhase,
      idleRelaxed,
      effectiveIsError,
      pokeCount,
      variantIdx,
    ]
  );

  return (
    <div
      ref={stageRef}
      className="nv14-eye-stage"
      data-state={v14State}
      data-eye-asset={activeEyeFile}
      data-night={nightMode ? 'true' : 'false'}
      aria-label="Mata maskot NawakAi"
    >
      <div ref={haloRef} className="nv14-halo" aria-hidden="true" />
      <div ref={ring1Ref} className="nv14-ring" aria-hidden="true" />
      <div ref={ring2Ref} className="nv14-ring r2" aria-hidden="true" />
      <div className="nv14-orbit" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      {(['s1', 's2', 's3', 's4', 's5', 's6'] as const).map((cls, idx) => (
        <span
          key={cls}
          ref={(el) => { sparkleRefs.current[idx] = el; }}
          className={`nv14-sparkle ${cls}`}
          aria-hidden="true"
        />
      ))}

      <div ref={eyeShadowRef} className="nv14-eye-shadow" aria-hidden="true" />

      <div
        ref={thoughtRef}
        className={`nv14-thought${showThought ? ' show' : ''}`}
        data-intent={thoughtDataIntent}
        data-side={thinkingSide}
        aria-hidden="true"
      >
        <div className="nv14-thought-bubble">
          <span className="nv14-thought-spark a" />
          <span className="nv14-thought-spark b" />
          <span className="nv14-thought-icon">
            {renderThoughtIconSvg(thoughtIconKey)}
          </span>
          <span className="nv14-thought-tail" />
        </div>
      </div>

      <button
        type="button"
        className="nv14-eyes-btn"
        aria-label="Ketuk mata NawakAi untuk menyapanya"
        title="Ketuk matanya"
        onPointerDown={handleEyePointerDown}
        onClick={() => {
          onPoke?.();
          onPressOrb?.();
        }}
      >
        <div ref={eyesLeanRef} className="nv14-eyes-lean">
          <div ref={eyesGazeRef} className="nv14-eyes-gaze">
            <div ref={eyesBounceRef} className="nv14-eyes-bounce" role="img" aria-label="Dua mata maskot NawakAi">
              <div ref={realEyeWrapRef} className="nv14-real-eye-wrap">
                <img
                  className="nv14-real-eye-img"
                  src={nawakEyeUrl(activeEyeFile)}
                  alt=""
                  draggable={false}
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
};
