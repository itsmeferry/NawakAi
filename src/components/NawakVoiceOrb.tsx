import React, { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { VoiceOrbMode, VoiceOrbThemeKey } from '../types/nawak';

export interface VoiceAudioBands {
  volume: number;
  bass: number;
  mid: number;
  treble: number;
}

interface NawakVoiceOrbProps {
  /** Normalized audio amplitude 0..1 */
  amplitude: number;
  /** Optional split FFT audio bands from AnalyserNode */
  bands?: VoiceAudioBands;
  /** Orb state mode from voice-orb-kit: idle | listening | thinking | speaking */
  mode?: VoiceOrbMode;
  /** Official voice-orb-kit theme or 'auto' synced to CSS theme variables */
  orbTheme?: VoiceOrbThemeKey;
  /** True while assistant is thinking or speaking */
  speaking?: boolean;
  /** True when microphone is muted */
  muted?: boolean;
  /** Canvas diameter in CSS px */
  size?: number;
  className?: string;
}

interface SpherePoint {
  x: number;
  y: number;
  z: number;
  theta: number;
  phi: number;
}

type RgbTuple = [number, number, number];

interface OrbThemeColors {
  core: RgbTuple;
  mid: RgbTuple;
  outer: RgbTuple;
  highlight: RgbTuple;
}

const ORB_KIT_THEMES: Record<Exclude<VoiceOrbThemeKey, 'auto'>, OrbThemeColors> = {
  lavenderIndigo: {
    core: [183, 141, 242],
    mid: [100, 75, 191],
    outer: [49, 31, 115],
    highlight: [240, 228, 255],
  },
  deepVioletBlue: {
    core: [104, 99, 242],
    mid: [70, 48, 217],
    outer: [21, 2, 89],
    highlight: [226, 224, 255],
  },
  goldenrodAmber: {
    core: [217, 164, 7],
    mid: [191, 128, 10],
    outer: [217, 189, 139],
    highlight: [255, 244, 214],
  },
  neonNebula: {
    core: [255, 92, 224],
    mid: [148, 78, 255],
    outer: [76, 201, 240],
    highlight: [255, 242, 255],
  },
};

function buildSpherePoints(count: number): SpherePoint[] {
  const pts: SpherePoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    pts.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
      theta,
      phi: Math.acos(Math.max(-1, Math.min(1, y))),
    });
  }
  return pts;
}

function readCssColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return val || fallback;
}

function parseHexToRgb(hex: string, fallback: RgbTuple): RgbTuple {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return fallback;
}

/**
 * Sound-reactive 3D Fibonacci Dotted-Mesh & Layered Harmonic Wave Orb
 * ported directly from NawakAi voice-orb-kit.
 */
export const NawakVoiceOrb: React.FC<NawakVoiceOrbProps> = ({
  amplitude,
  bands,
  mode,
  orbTheme = 'auto',
  speaking = false,
  muted = false,
  size = 264,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ampRef = useRef(amplitude);
  const bandsRef = useRef(bands);
  const modeRef = useRef<VoiceOrbMode>(
    mode ?? (speaking ? 'speaking' : muted ? 'idle' : 'listening')
  );
  const themeRef = useRef<VoiceOrbThemeKey>(orbTheme);
  const mutedRef = useRef(muted);
  const prefersReduced = useReducedMotion();

  const innerDots = useMemo(() => buildSpherePoints(1400), []);
  const midDots = useMemo(() => buildSpherePoints(950), []);
  const outerDots = useMemo(() => buildSpherePoints(650), []);

  useEffect(() => {
    ampRef.current = amplitude;
  }, [amplitude]);

  useEffect(() => {
    bandsRef.current = bands;
  }, [bands]);

  useEffect(() => {
    modeRef.current = mode ?? (speaking ? 'speaking' : muted ? 'idle' : 'listening');
    mutedRef.current = muted;
  }, [mode, speaking, muted]);

  useEffect(() => {
    themeRef.current = orbTheme;
  }, [orbTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let simTime = 0;
    let lastTs = performance.now();
    const smooth = { volume: 0.12, bass: 0.12, mid: 0.12, treble: 0.08 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);

    const drawWaveShell = (
      cx: number,
      cy: number,
      baseR: number,
      amp: number,
      t: number,
      lobes: number,
      phaseOffset: number,
      rgb: RgbTuple,
      alpha: number,
      lineWidth: number,
      fillAlpha: number
    ) => {
      const steps = 140;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const n1 = Math.sin(a * lobes + t * 1.7 + phaseOffset);
        const n2 = Math.cos(a * (lobes + 2) - t * 1.3 + phaseOffset * 1.7) * 0.55;
        const n3 = Math.sin(a * (lobes + 5) + t * 2.5 - phaseOffset) * 0.25;
        const r = baseR + (n1 + n2 + n3) * amp;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      if (fillAlpha > 0) {
        const grad = ctx.createRadialGradient(
          cx,
          cy,
          baseR * 0.1,
          cx,
          cy,
          baseR + amp * 1.5
        );
        grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${fillAlpha})`);
        grad.addColorStop(
          0.7,
          `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${fillAlpha * 0.45})`
        );
        grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    const drawDottedShell = (
      points: SpherePoint[],
      cx: number,
      cy: number,
      baseR: number,
      amp: number,
      t: number,
      rotY: number,
      rotX: number,
      rgb: RgbTuple,
      dotSize: number,
      alphaBase: number
    ) => {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const wave =
          Math.sin(p.theta * 4 + t * 1.9) * Math.cos(p.phi * 3 - t * 1.4) +
          0.5 * Math.sin(p.theta * 7 - t * 2.4 + p.phi * 5);
        const r = baseR + wave * amp;

        const px = p.x * r;
        const py = p.y * r;
        const pz = p.z * r;

        const x1 = px * cosY - pz * sinY;
        const z1 = pz * cosY + px * sinY;
        const y2 = py * cosX - z1 * sinX;
        const z2 = z1 * cosX + py * sinX;

        const depth = (z2 / (baseR + amp + 1) + 1) * 0.5;
        const rim = Math.max(0, 1 - Math.abs(z2) / (baseR * 0.95));
        const alpha = alphaBase * (0.28 + depth * 0.52 + rim * 0.45);
        const sz = dotSize * (0.75 + depth * 0.55);

        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.min(1, alpha)})`;
        ctx.fillRect(cx + x1 - sz * 0.5, cy + y2 - sz * 0.5, sz, sz);
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;

      const curMode = modeRef.current;
      const speedMult = prefersReduced ? 0.2 : curMode === 'thinking' ? 1.65 : 1.0;
      simTime += dt * speedMult;

      const sensitivity = 1.4;
      const extBands = bandsRef.current;
      const rawAmp = mutedRef.current ? 0 : ampRef.current;

      let targetVol = 0;
      let targetBass = 0;
      let targetMid = 0;
      let targetTreble = 0;

      if (curMode === 'speaking') {
        const phraseGate = Math.max(0, Math.sin(simTime * 1.15) + 0.55);
        const syllable =
          0.38 * Math.abs(Math.sin(simTime * 6.8)) +
          0.25 * Math.abs(Math.sin(simTime * 11.3 + 1.1)) +
          0.15 * Math.abs(Math.cos(simTime * 17.0));
        const lvl = Math.min(
          1,
          Math.max(rawAmp * sensitivity, phraseGate * syllable * 0.85 * sensitivity)
        );
        targetBass = Math.min(1, lvl * 0.92);
        targetMid = Math.min(1, lvl * 1.05);
        targetTreble = Math.min(1, lvl * 0.65);
        targetVol = lvl;
      } else if (curMode === 'thinking') {
        const swirl = 0.24 + 0.14 * Math.sin(simTime * 6.0) * Math.cos(simTime * 2.3);
        targetBass = swirl * 0.85;
        targetMid = swirl;
        targetTreble = 0.28 + 0.15 * Math.sin(simTime * 8.5);
        targetVol = swirl;
      } else if (curMode === 'listening' && (rawAmp > 0.015 || (extBands?.volume ?? 0) > 0.015)) {
        const vol = Math.min(1, (extBands?.volume ?? rawAmp) * sensitivity);
        targetBass = Math.min(1, (extBands?.bass ?? rawAmp * 0.92) * sensitivity);
        targetMid = Math.min(1, (extBands?.mid ?? rawAmp) * sensitivity);
        targetTreble = Math.min(1, (extBands?.treble ?? rawAmp * 0.7) * sensitivity);
        targetVol = vol;
      } else if (curMode === 'listening') {
        const pulse =
          0.14 + 0.09 * Math.sin(simTime * 2.8) + 0.05 * Math.cos(simTime * 5.1);
        targetBass = pulse;
        targetMid = pulse * 1.1;
        targetTreble = 0.08;
        targetVol = pulse;
      } else {
        const breath = 0.06 + 0.04 * Math.sin(simTime * 1.4);
        targetBass = breath;
        targetMid = breath * 0.8;
        targetTreble = 0.03;
        targetVol = breath;
      }

      const attack = 0.24;
      const release = 0.11;
      smooth.volume += (targetVol - smooth.volume) * (targetVol > smooth.volume ? attack : release);
      smooth.bass += (targetBass - smooth.bass) * (targetBass > smooth.bass ? attack : release);
      smooth.mid += (targetMid - smooth.mid) * (targetMid > smooth.mid ? attack : release);
      smooth.treble += (targetTreble - smooth.treble) * (targetTreble > smooth.treble ? attack : release);

      const { volume: vol, bass, mid, treble } = smooth;

      const selectedTheme = themeRef.current;
      let pal: OrbThemeColors;
      if (selectedTheme !== 'auto') {
        pal = ORB_KIT_THEMES[selectedTheme];
      } else {
        const orb1 = parseHexToRgb(readCssColor('--nawak-orb-1', '#B78DF2'), [183, 141, 242]);
        const orb2 = parseHexToRgb(readCssColor('--nawak-orb-2', '#644BBF'), [100, 75, 191]);
        const orb3 = parseHexToRgb(readCssColor('--nawak-orb-3', '#F472B6'), [244, 114, 182]);
        pal = {
          core: orb1,
          mid: orb2,
          outer: orb3,
          highlight: [244, 236, 255],
        };
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, size, size);

      const cx = size * 0.5;
      const cy = size * 0.5;
      const baseRadius = Math.max(54, size * 0.255) * (1 + bass * 0.14);

      const auraGrad = ctx.createRadialGradient(
        cx,
        cy,
        baseRadius * 0.15,
        cx,
        cy,
        baseRadius * 2.1
      );
      auraGrad.addColorStop(
        0,
        `rgba(${pal.core[0]}, ${pal.core[1]}, ${pal.core[2]}, ${0.28 + vol * 0.22})`
      );
      auraGrad.addColorStop(
        0.5,
        `rgba(${pal.mid[0]}, ${pal.mid[1]}, ${pal.mid[2]}, ${0.14 + vol * 0.12})`
      );
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, size, size);

      ctx.globalCompositeOperation = 'lighter';

      const ampScale = size / 320;

      // Outer shell
      drawWaveShell(
        cx,
        cy,
        baseRadius * (1.16 + vol * 0.12),
        (9 + bass * 20 + mid * 8) * ampScale,
        simTime * 0.85,
        6,
        0.4,
        pal.outer,
        0.5 + vol * 0.35,
        1.8,
        0.12 + vol * 0.08
      );
      drawDottedShell(
        outerDots,
        cx,
        cy,
        baseRadius * 1.12,
        (8 + bass * 17) * ampScale,
        simTime * 0.9,
        simTime * 0.32,
        simTime * 0.21,
        pal.outer,
        1.4,
        0.38 + vol * 0.3
      );

      // Middle shell
      drawWaveShell(
        cx,
        cy,
        baseRadius * (1.02 + mid * 0.08),
        (7 + mid * 19 + treble * 7) * ampScale,
        simTime * 1.15,
        5,
        2.1,
        pal.mid,
        0.62 + vol * 0.35,
        2.2,
        0.17 + vol * 0.1
      );
      drawDottedShell(
        midDots,
        cx,
        cy,
        baseRadius * 0.98,
        (6 + mid * 15) * ampScale,
        simTime * 1.1,
        -simTime * 0.42,
        simTime * 0.28,
        pal.mid,
        1.5,
        0.48 + vol * 0.35
      );

      // Core shell
      drawWaveShell(
        cx,
        cy,
        baseRadius * (0.86 + bass * 0.06),
        (5 + vol * 16 + treble * 8) * ampScale,
        simTime * 1.35,
        4,
        4.2,
        pal.core,
        0.8 + vol * 0.2,
        2.6,
        0.28 + vol * 0.16
      );
      drawDottedShell(
        innerDots,
        cx,
        cy,
        baseRadius * 0.84,
        (5 + vol * 14) * ampScale,
        simTime * 1.3,
        simTime * 0.55,
        -simTime * 0.3,
        pal.core,
        1.55,
        0.58 + vol * 0.35
      );

      // Highlight rim crest
      drawWaveShell(
        cx,
        cy,
        baseRadius * (0.85 + bass * 0.05),
        (4 + vol * 13) * ampScale,
        simTime * 1.35,
        4,
        4.2,
        pal.highlight,
        0.42 + vol * 0.5,
        1.4 + vol * 1.2,
        0
      );

      ctx.restore();
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [size, prefersReduced, innerDots, midDots, outerDots]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block select-none ${className}`}
      aria-hidden="true"
    />
  );
};
