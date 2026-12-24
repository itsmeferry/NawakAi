import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import type { NawakMascotExpression, VoicePersonaId, VoiceState } from '../types/nawakai';

interface VoiceOrbProps {
  state: VoiceState;
  personaId?: VoicePersonaId;
  expressionOverride?: NawakMascotExpression | null;
  nightMode?: boolean;
  size?: number;
  audioLevel?: number;
  bands?: [number, number, number];
  onPressOrb?: () => void;
}

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = Number.parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [79, 179, 218];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

interface Particle { x: number; y: number; z: number; seed: number; size: number }

const PARTICLE_COUNT = 850;

function buildParticles(): Particle[] {
  const pts: Particle[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const y = 1 - (i / (PARTICLE_COUNT - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const seed = ((i * 2654435761) % 1000) / 1000;
    pts.push({ x: Math.cos(theta) * radius, y, z: Math.sin(theta) * radius, seed, size: 0.8 + seed * 1.5 });
  }
  return pts;
}

/**
 * NawakVoice particle/pixel sphere (redesign 2026-12-24).
 * Dotted sphere per Ferry's reference, glowing in the app's dynamic color
 * palette (primary -> voiceOrbBase -> tertiary), reacting to voice state
 * and live amplitude. Pure canvas; voice logic untouched.
 */
export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state,
  nightMode = false,
  size = 320,
  audioLevel = 0,
  bands = [0, 0, 0],
  onPressOrb,
}) => {
  const { activeTokens, reducedMotion } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pressed, setPressed] = useState(false);
  const particles = useMemo(buildParticles, []);

  const isError = state === 'ERROR';
  const isPaused = state === 'PAUSED' || state === 'CANCELLED';
  const isThinking = state === 'THINKING' || state === 'ROUTING' || state === 'WORKING';
  const isListening = state === 'LISTENING' || state === 'TRANSCRIBING';
  const isSpeaking = state === 'SPEAKING';

  const colors = useMemo(() => {
    if (isError) {
      const err = hexToRgb(activeTokens.error);
      return { from: err, mid: err, to: hexToRgb(activeTokens.voiceOrbHighlight), glow: activeTokens.error };
    }
    return {
      from: hexToRgb(activeTokens.primary),
      mid: hexToRgb(activeTokens.voiceOrbBase),
      to: hexToRgb(activeTokens.tertiary),
      glow: activeTokens.voiceOrbGlow,
    };
  }, [activeTokens, isError]);

  const liveRef = useRef({ state, audioLevel, bands, colors, nightMode, isPaused });
  liveRef.current = { state, audioLevel, bands, colors, nightMode, isPaused };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    let raf = 0;
    let running = true;
    let angle = 0;
    let smoothed = 0;
    let last = performance.now();

    const draw = (now: number) => {
      if (!running) return;
      const dt = Math.min(50, now - last);
      last = now;
      const live = liveRef.current;
      const level = reducedMotion ? 0 : Math.max(0, Math.min(1, live.audioLevel));
      smoothed += (level - smoothed) * 0.18;
      const amp = smoothed;
      const [low, mid, high] = live.bands;
      const thinking = live.state === 'THINKING' || live.state === 'ROUTING' || live.state === 'WORKING';
      const listening = live.state === 'LISTENING' || live.state === 'TRANSCRIBING';
      const speaking = live.state === 'SPEAKING';

      if (!reducedMotion) {
        angle += dt * (thinking ? 0.0011 : listening || speaking ? 0.00045 + amp * 0.0006 : 0.00022);
      }

      const w = canvas.width;
      const cx = w / 2;
      const cy = canvas.height / 2;
      ctx.clearRect(0, 0, w, canvas.height);

      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.5);
      glow.addColorStop(0, live.colors.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, live.isPaused ? 0.1 : 0.22 + amp * 0.4 + (thinking ? 0.12 : 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, canvas.height);
      ctx.restore();

      const breathe = reducedMotion ? 0 : Math.sin(now * 0.0011) * 0.012;
      const stateScale = thinking
        ? 0.92 + Math.sin(now * 0.0022) * 0.02
        : listening
          ? 1 + amp * 0.16 + low * 0.04
          : speaking
            ? 1 + amp * 0.13 + mid * 0.04
            : 1 + breathe;
      const baseR = w * 0.36 * stateScale * (live.isPaused ? 0.96 : 1);
      const tilt = 0.42;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const swirl = thinking && !reducedMotion ? Math.sin(now * 0.0016) * 0.35 : 0;

      const projected = particles.map((p) => {
        const a = angle + swirl * p.y;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const x1 = p.x * ca + p.z * sa;
        const z1 = -p.x * sa + p.z * ca;
        return { p, x: x1, y: p.y * cosT - z1 * sinT, z: p.y * sinT + z1 * cosT };
      });
      projected.sort((m, n) => m.z - n.z);

      for (const { p, x, y, z } of projected) {
        const depth = (z + 1) / 2;
        const jitter = reducedMotion || !(listening || speaking)
          ? 0
          : Math.sin(now * 0.012 + p.seed * Math.PI * 2) * amp * 0.045 * (0.4 + high);
        const r = baseR * (1 + jitter);
        const dot = Math.max(1, p.size * dpr * (0.55 + depth * 0.85) * (1 + amp * 0.5));
        const t = Math.max(0, Math.min(1, ((p.y + 1) / 2) * 0.75 + p.seed * 0.25));
        const rgb = t < 0.5
          ? mix(live.colors.from, live.colors.mid, t * 2)
          : mix(live.colors.mid, live.colors.to, (t - 0.5) * 2);
        const alpha = (live.isPaused ? 0.35 : 0.25 + depth * 0.75) * (live.nightMode ? 0.92 : 1);
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
        ctx.fillRect(cx + x * r - dot / 2, cy + y * r - dot / 2, dot, dot);
      }

      if (!reducedMotion && !document.hidden) raf = requestAnimationFrame(draw);
      else raf = 0;
    };

    const onVisibility = () => {
      if (!document.hidden && running && !raf && !reducedMotion) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(draw);
    return () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [particles, reducedMotion, size]);

  return (
    <button
      type="button"
      onClick={onPressOrb}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      aria-label="Orb NawakVoice — ketuk untuk berbicara atau jeda"
      data-voice-state={state}
      style={{
        width: size,
        height: size,
        transform: pressed && !reducedMotion ? 'scale(0.97)' : 'scale(1)',
        transition: reducedMotion ? 'none' : 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
        opacity: isPaused ? 0.75 : 1,
      }}
      className="relative flex items-center justify-center select-none rounded-full focus:outline-none cursor-pointer touch-manipulation"
    >
      <canvas ref={canvasRef} aria-hidden="true" style={{ width: size, height: size }} className="pointer-events-none" />
      {(isListening || isSpeaking || isThinking) && (
        <span className="sr-only">{isListening ? 'Mendengarkan' : isSpeaking ? 'Berbicara' : 'Berpikir'}</span>
      )}
    </button>
  );
};
