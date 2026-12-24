import React, { useEffect, useRef } from 'react';
import { useApp } from '../state/AppContext';
import type {
  VoicePersonaId,
  VoiceState,
  VoiceThinkingLevel,
} from '../types/nawakai';
import {
  GAYA_BASE_SHAPES,
  VOICE_DART_MS_BY_LEVEL,
  VOICE_EXPR_DEFS,
  VOICE_IDLE_LEVEL_SQUINT,
  VOICE_LISTENING_BY_LEVEL,
  VOICE_SPEAK_BOUNCE_BY_LEVEL,
  type EyeShapeSpec,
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
            <circle cx="24" cy="39" r="2.2" fill="currentColor" stroke="none" />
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
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="rays">
            <path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M37.5 10.5L34 14M14 34l-3.5 3.5" />
          </g>
          <circle cx="24" cy="24" r="9" fill="currentColor" fillOpacity="0.18" />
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
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path className="heart" d="M24 41S7 30.5 7 18.6A8.6 8.6 0 0 1 24 13a8.6 8.6 0 0 1 17 5.6C41 30.5 24 41 24 41z" fill="currentColor" fillOpacity="0.22" />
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

/**
 * Mata maskot NawakVoice v14 — 100% identik dengan NawakVoice-Mockup-v14:
 * halo + ring1 + ring2 + orbit + 6 sparkle + eyeShadow + thoughtBubble
 * + hierarki spring-physics eyesLean -> eyesGaze -> eyesBounce -> capsules/arcs.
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
  const eyeRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);
  const capRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);
  const arcRefs = useRef<[SVGSVGElement | null, SVGSVGElement | null]>([null, null]);
  const sparkleRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const thoughtRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    v14State: mapStateToV14(state),
    personaId,
    audioLevel,
    expression,
    thinkingStep,
    thinkingSide,
    thinkingLevel,
    reducedMotion,
  });
  propsRef.current = {
    v14State: mapStateToV14(state),
    personaId,
    audioLevel,
    expression,
    thinkingStep,
    thinkingSide,
    thinkingLevel,
    reducedMotion,
  };

  const simRef = useRef({
    gazeX: makeSpring(0),
    gazeY: makeSpring(0),
    leanRot: makeSpring(0),
    leanScale: makeSpring(1),
    squashX: makeSpring(1),
    squashY: makeSpring(1),
    eyeScale: [
      { sx: makeSpring(1), sy: makeSpring(1), rot: makeSpring(0), ty: makeSpring(0), lid: makeSpring(0) },
      { sx: makeSpring(1), sy: makeSpring(1), rot: makeSpring(0), ty: makeSpring(0), lid: makeSpring(0) },
    ],
    arcMix: makeSpring(0),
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
    pokePhase: 0,
    sparkleEnergy: 0,
    nextSmileAt: 0,
    smileUntil: 0,
    blinkStart: -1e9,
    blinkDur: 240,
    nextBlinkAt: 0,
    doubleBlink: false,
    timers: [] as number[],
  });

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
    sim.nextSmileAt = now + 5200;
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

  // Main 60/120Hz rAF spring loop
  useEffect(() => {
    const sim = simRef.current;
    let raf = 0;
    let lastT = performance.now();

    const startBlink = (isDouble: boolean, v14State: string) => {
      sim.blinkStart = performance.now();
      sim.blinkDur = v14State === 'thinking' ? 360 : 250;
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
      const { v14State, personaId: gaya, audioLevel: liveAmp, expression: exprOverride, thinkingSide: side, thinkingLevel: level, reducedMotion: reduced } = p;

      // Amplitude (attack fast, release smooth)
      let ampTarget = 0;
      if (!reduced && v14State === 'listening') {
        ampTarget = Math.max(liveAmp * 0.95, simulatedVoiceAmp(t, 'listening') * 0.48);
      } else if (!reduced && v14State === 'speaking') {
        ampTarget = Math.max(liveAmp, simulatedVoiceAmp(t, 'speaking') * 0.85);
      }
      ampTarget = Math.min(1, ampTarget);
      sim.amp += (ampTarget - sim.amp) * (ampTarget > sim.amp ? 0.42 : 0.14);
      sim.ampSlow += (sim.amp - sim.ampSlow) * 0.055;

      // Blink scheduling
      if (!reduced && t > sim.nextBlinkAt && v14State !== 'speaking' && sim.pokePhase === 0) {
        startBlink(Math.random() < 0.26, v14State);
        sim.nextBlinkAt = t + 2100 + Math.random() * 2600;
      }
      const blinkValue = blinkAt(t);
      if (sim.doubleBlink && t - sim.blinkStart > sim.blinkDur + 90) {
        sim.doubleBlink = false;
        startBlink(false, v14State);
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
        gazeStiff = 170;
        gazeDamp = 17;
      } else if (v14State === 'thinking') {
        if (t > sim.dartAt) {
          const dartMs = VOICE_DART_MS_BY_LEVEL[level] ?? 600;
          sim.dartAt = t + dartMs + Math.random() * (dartMs * 0.65);
          const dir = side === 'right' ? 1 : -1;
          sim.dart = { x: dir * (13 + Math.random() * 6), y: -15 - Math.random() * 5 };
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
      } else if (v14State === 'idle' || v14State === 'listening') {
        if (t > sim.wanderAt) {
          sim.wanderAt = t + 1500 + Math.random() * 1900;
          sim.wander =
            Math.random() < 0.3
              ? { x: 0, y: 0 }
              : { x: (Math.random() - 0.5) * 24, y: (Math.random() - 0.5) * 13 };
        }
        gx = sim.wander.x;
        gy = sim.wander.y;
        gazeStiff = 62;
        gazeDamp = 13;
      }

      let nodY = 0;
      if (!reduced && v14State === 'listening') {
        if (t > sim.nodAt) {
          sim.nodAt = t + 2400 + Math.random() * 1800;
          sim.nodStart = t;
        }
        const np = (t - sim.nodStart) / 520;
        if (np >= 0 && np <= 1) nodY = Math.sin(np * Math.PI * 2) * 5.5 * (1 - np * 0.4);
      }
      stepSpring(sim.gazeX, gx, gazeStiff, gazeDamp, dt);
      stepSpring(sim.gazeY, gy, gazeStiff, gazeDamp, dt);

      // Lean toward pointer / state
      let leanTarget = 0;
      let scaleTarget = 1;
      if (!reduced && sim.pointer) leanTarget = sim.pointer.x * 5.5;
      if (v14State === 'thinking' && !reduced) {
        const leanAmp = level === 'high' ? 4.2 : level === 'medium' ? 3.2 : level === 'minimal' ? 1.2 : 2.4;
        const dir = side === 'right' ? 1 : -1;
        leanTarget += dir * (leanAmp * 0.7 + Math.sin(s * (level === 'high' ? 2.1 : 1.35)) * leanAmp * 0.55);
      }
      if (v14State === 'listening' && !reduced) leanTarget += -3;
      if (v14State === 'listening') scaleTarget = 1.055 + sim.amp * 0.045;
      if (sim.pokePhase === 1) scaleTarget = 1.1;
      stepSpring(sim.leanRot, leanTarget, 70, 13, dt);
      stepSpring(sim.leanScale, scaleTarget, 110, 14, dt);
      stepSpring(sim.squashX, 1, 190, 15, dt);
      stepSpring(sim.squashY, 1, 190, 15, dt);

      // Eye shape morph
      let shape: [EyeShapeSpec, EyeShapeSpec] = GAYA_BASE_SHAPES.santai;
      let arcTarget = v14State === 'speaking' ? 1 : 0;

      if (v14State === 'thinking') {
        const def = exprOverride ? VOICE_EXPR_DEFS[exprOverride] : VOICE_EXPR_DEFS.deepThinking;
        shape = def.shape;
        arcTarget = def.arc;
      } else if (v14State === 'listening') {
        shape = VOICE_LISTENING_BY_LEVEL[level] ?? VOICE_EXPR_DEFS.curious.shape;
        arcTarget = 0;
      } else if (v14State === 'speaking') {
        shape = VOICE_EXPR_DEFS.happy.shape;
        arcTarget = 1;
      } else if (v14State === 'idle' && sim.pokePhase === 0) {
        const base = GAYA_BASE_SHAPES[gaya] ?? GAYA_BASE_SHAPES.santai;
        const squint = VOICE_IDLE_LEVEL_SQUINT[level] ?? 1;
        const inward = level === 'high' ? 4 : level === 'medium' ? 2 : 0;
        shape = [
          { sx: base[0].sx, sy: base[0].sy * squint, rot: base[0].rot + inward, ty: base[0].ty || 0, lid: base[0].lid || 0 },
          { sx: base[1].sx, sy: base[1].sy * squint, rot: base[1].rot - inward, ty: base[1].ty || 0, lid: base[1].lid || 0 },
        ];
        if (!reduced && gaya !== 'fokus') {
          if (t > sim.nextSmileAt) {
            sim.smileUntil = t + (gaya === 'malam' ? 1500 : 1000);
            sim.nextSmileAt = t + (gaya === 'malam' ? 9000 : 6500) + Math.random() * 4500;
          }
          if (t < sim.smileUntil) arcTarget = 1;
        }
      }

      if (sim.pokePhase === 1) {
        shape = VOICE_EXPR_DEFS.surprised.shape;
        arcTarget = 0;
      } else if (sim.pokePhase === 2) {
        arcTarget = 1;
      }

      const stiff = sim.pokePhase === 1 ? 300 : 96;
      for (let i = 0; i < 2; i++) {
        stepSpring(sim.eyeScale[i].sx, shape[i].sx, stiff, 15, dt);
        stepSpring(sim.eyeScale[i].sy, shape[i].sy, stiff, 15, dt);
        stepSpring(sim.eyeScale[i].rot, shape[i].rot, 84, 14, dt);
        stepSpring(sim.eyeScale[i].ty, shape[i].ty || 0, 96, 15, dt);
        stepSpring(sim.eyeScale[i].lid, shape[i].lid || 0, 96, 15, dt);
      }
      stepSpring(sim.arcMix, arcTarget, 150, 17, dt);
      const arc = Math.max(0, Math.min(1, sim.arcMix.x));

      // Breathing & bounce
      let breathY = 0;
      let breathScale = 1;
      let bounceY = 0;
      if (!reduced) {
        if (v14State === 'idle') {
          breathY = Math.sin(s * 1.65) * 5;
          breathScale = 1 + Math.sin(s * 1.65) * 0.014;
        }
        if (v14State === 'listening') bounceY = -sim.amp * 7 + nodY;
        if (v14State === 'speaking') {
          const gayaEnergy = gaya === 'fokus' ? 0.5 : gaya === 'malam' ? 0.32 : 1;
          bounceY = (-sim.amp * 17 + Math.sin(s * 6.2) * 2.2) * gayaEnergy * (VOICE_SPEAK_BOUNCE_BY_LEVEL[level] ?? 1);
        }
        if (v14State === 'thinking') {
          const thinkTempo = level === 'high' ? 2.4 : level === 'medium' ? 1.8 : 1.35;
          breathY = Math.sin(s * thinkTempo + 1) * (level === 'minimal' ? 2.5 : 4);
        }
        if (sim.pokePhase === 2) {
          bounceY += -Math.abs(Math.sin(s * 11)) * 13;
        }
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

      for (let j = 0; j < 2; j++) {
        const blinkSquash = 1 - (1 - blinkValue) * (1 - arc);
        const eyeEl = eyeRefs.current[j];
        const capEl = capRefs.current[j];
        const arcEl = arcRefs.current[j];
        if (eyeEl) {
          eyeEl.style.transform =
            `translateY(${sim.eyeScale[j].ty.x.toFixed(2)}px) rotate(${sim.eyeScale[j].rot.x.toFixed(2)}deg) scale(${(sim.eyeScale[j].sx.x * (1 + (1 - blinkSquash) * 0.07)).toFixed(4)},${(sim.eyeScale[j].sy.x * blinkSquash).toFixed(4)})`;
        }
        if (capEl) {
          capEl.style.opacity = (1 - arc).toFixed(3);
          capEl.style.transform = `scaleY(${(1 - arc * 0.45).toFixed(3)})`;
          const lidPct = Math.max(0, Math.min(0.6, sim.eyeScale[j].lid.x)) * 100;
          capEl.style.clipPath = lidPct > 0.5 ? `inset(${lidPct.toFixed(1)}% 0 0 0)` : '';
        }
        if (arcEl) {
          arcEl.style.opacity = arc.toFixed(3);
          arcEl.style.transform = `translate(-50%,-50%) scale(${(0.55 + arc * 0.45 + sim.amp * 0.07).toFixed(3)})`;
        }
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
      const sparkleBase = v14State === 'speaking' && !reduced ? sim.amp * 0.85 : 0;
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
      sim.timers.forEach((id) => window.clearTimeout(id));
      sim.timers = [];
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
    const v14State = propsRef.current.v14State;
    if (v14State === 'idle' || v14State === 'listening') {
      sim.pokePhase = 1;
      sim.sparkleEnergy = 1;
      sim.gazeOverride = { x: lookX, y: lookY };
      sim.gazeOverrideUntil = performance.now() + 1100;
      sim.leanScale.v += 2.6;
      const t1 = window.setTimeout(() => {
        sim.pokePhase = 2;
        sim.sparkleEnergy = Math.max(sim.sparkleEnergy, 0.9);
      }, 240);
      const t2 = window.setTimeout(() => {
        sim.pokePhase = 0;
      }, 1040);
      sim.timers.push(t1, t2);
    }
  };

  const v14State = mapStateToV14(state);
  const thoughtIconKey: VoiceThoughtIcon = thinkingStep?.icon ?? 'ide';
  const thoughtDataIntent = thoughtIconKey === 'gear' ? 'proses' : thoughtIconKey;
  const showThought = Boolean(thinkingStep) && (v14State === 'thinking' || v14State === 'speaking');

  return (
    <div
      ref={stageRef}
      className="nv14-eye-stage"
      data-state={v14State}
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
              <div
                ref={(el) => { eyeRefs.current[0] = el; }}
                className="nv14-eye left"
                aria-hidden="true"
              >
                <div ref={(el) => { capRefs.current[0] = el; }} className="nv14-eye-capsule" />
                <svg
                  ref={(el) => { arcRefs.current[0] = el; }}
                  className="nv14-eye-arc"
                  viewBox="0 0 86 52"
                  aria-hidden="true"
                >
                  <path d="M10 44 A33 33 0 0 1 76 44" />
                </svg>
              </div>
              <div
                ref={(el) => { eyeRefs.current[1] = el; }}
                className="nv14-eye right"
                aria-hidden="true"
              >
                <div ref={(el) => { capRefs.current[1] = el; }} className="nv14-eye-capsule" />
                <svg
                  ref={(el) => { arcRefs.current[1] = el; }}
                  className="nv14-eye-arc"
                  viewBox="0 0 86 52"
                  aria-hidden="true"
                >
                  <path d="M10 44 A33 33 0 0 1 76 44" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
};
