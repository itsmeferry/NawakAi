import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface NawakVoiceOrbProps {
  /** Normalized audio amplitude 0..1 */
  amplitude: number;
  /** True while assistant is thinking or speaking */
  speaking?: boolean;
  /** True when microphone is muted */
  muted?: boolean;
  /** Canvas diameter in CSS px */
  size?: number;
  className?: string;
}

function readCssColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return val || fallback;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(183, 141, 242, ${alpha})`;
}

/**
 * Sound-reactive undulating mesh-particle flower orb inspired by Image 5.
 */
export const NawakVoiceOrb: React.FC<NawakVoiceOrbProps> = ({
  amplitude,
  speaking = false,
  muted = false,
  size = 264,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ampRef = useRef(amplitude);
  const speakingRef = useRef(speaking);
  const mutedRef = useRef(muted);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    ampRef.current = amplitude;
  }, [amplitude]);

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let smoothAmp = 0;
    let phase = 0;
    let lastTs = performance.now();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;

      const orb1 = readCssColor('--nawak-orb-1', '#B78DF2');
      const orb2 = readCssColor('--nawak-orb-2', '#644BBF');
      const orb3 = readCssColor('--nawak-orb-3', '#F472B6');

      const speakingPulse = speakingRef.current
        ? 0.34 + 0.24 * Math.sin(now * 0.011) + 0.14 * Math.cos(now * 0.019)
        : 0;
      const targetAmp = mutedRef.current
        ? 0.05
        : Math.min(1, Math.max(ampRef.current, speakingPulse));
      smoothAmp += (targetAmp - smoothAmp) * (prefersReduced ? 0.15 : 0.22);

      const speed = prefersReduced ? 0.25 : 1.05 + smoothAmp * 2.2;
      phase += dt * speed;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const baseR = size * 0.295 * (1 + smoothAmp * 0.14);

      // Soft ambient aura glow
      const glow = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, size * 0.49);
      glow.addColorStop(0, hexToRgba(orb3, 0.32 + smoothAmp * 0.24));
      glow.addColorStop(0.45, hexToRgba(orb1, 0.22 + smoothAmp * 0.16));
      glow.addColorStop(0.75, hexToRgba(orb2, 0.1 + smoothAmp * 0.08));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
      ctx.fill();

      // Multi-layer undulating harmonic ribbons + particle mesh
      const layers = [
        { scale: 1.18, lobesA: 5, lobesB: 3, offset: 0.0, color: orb2, alpha: 0.55, lineW: 1.5, dots: 96 },
        { scale: 1.05, lobesA: 4, lobesB: 6, offset: 1.35, color: orb1, alpha: 0.72, lineW: 1.8, dots: 112 },
        { scale: 0.93, lobesA: 6, lobesB: 4, offset: 2.55, color: orb3, alpha: 0.84, lineW: 2.0, dots: 120 },
        { scale: 0.81, lobesA: 3, lobesB: 5, offset: 3.9, color: orb1, alpha: 0.88, lineW: 2.2, dots: 96 },
      ];

      ctx.globalCompositeOperation = 'lighter';

      layers.forEach((layer, idx) => {
        const waveStrength = (0.065 + smoothAmp * 0.18) * (1 + idx * 0.06);
        const steps = layer.dots;
        const pointsX = new Float32Array(steps);
        const pointsY = new Float32Array(steps);

        for (let i = 0; i < steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const harm1 = Math.sin(theta * layer.lobesA + phase * (1.2 + idx * 0.18) + layer.offset);
          const harm2 = Math.cos(theta * layer.lobesB - phase * (0.95 + idx * 0.14) + layer.offset * 0.7);
          const harm3 = Math.sin(theta * 2 + phase * 0.75 - idx);
          const r =
            baseR *
            layer.scale *
            (1 + waveStrength * (0.52 * harm1 + 0.34 * harm2 + 0.14 * harm3));
          pointsX[i] = cx + Math.cos(theta) * r;
          pointsY[i] = cy + Math.sin(theta) * r;
        }

        // Translucent fill gradient inside wave contour
        const fillGrad = ctx.createRadialGradient(
          cx - baseR * 0.18,
          cy - baseR * 0.18,
          baseR * 0.08,
          cx,
          cy,
          baseR * layer.scale * 1.25
        );
        fillGrad.addColorStop(0, hexToRgba(orb3, 0.16 + smoothAmp * 0.14));
        fillGrad.addColorStop(0.55, hexToRgba(layer.color, 0.12 + smoothAmp * 0.1));
        fillGrad.addColorStop(1, hexToRgba(orb2, 0.03));

        ctx.beginPath();
        for (let i = 0; i < steps; i++) {
          if (i === 0) ctx.moveTo(pointsX[i], pointsY[i]);
          else ctx.lineTo(pointsX[i], pointsY[i]);
        }
        ctx.closePath();
        ctx.fillStyle = fillGrad;
        ctx.fill();

        // Glowing crisp wave rim
        ctx.strokeStyle = hexToRgba(layer.color, layer.alpha);
        ctx.lineWidth = layer.lineW + smoothAmp * 0.9;
        ctx.stroke();

        // Fine particle mesh rings inspired by Image 5
        const ringRadii = [0.98, 0.86, 0.72];
        ringRadii.forEach((rr, rIdx) => {
          const dotAlpha = (0.48 - rIdx * 0.12) * (mutedRef.current ? 0.5 : 0.85 + smoothAmp * 0.35);
          ctx.fillStyle = rIdx === 0 ? `rgba(255, 255, 255, ${dotAlpha})` : hexToRgba(layer.color, dotAlpha);
          const stride = rIdx === 0 ? 1 : 2;
          for (let i = 0; i < steps; i += stride) {
            const px = cx + (pointsX[i] - cx) * rr;
            const py = cy + (pointsY[i] - cy) * rr;
            const dotSize = rIdx === 0 ? 1.05 + smoothAmp * 0.65 : 0.85;
            ctx.fillRect(px - dotSize * 0.5, py - dotSize * 0.5, dotSize, dotSize);
          }
        });
      });

      // Luminous inner core flower crest
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 0.68);
      coreGrad.addColorStop(0, `rgba(255, 255, 255, ${mutedRef.current ? 0.42 : 0.68 + smoothAmp * 0.25})`);
      coreGrad.addColorStop(0.35, hexToRgba(orb3, 0.45 + smoothAmp * 0.25));
      coreGrad.addColorStop(0.75, hexToRgba(orb1, 0.22));
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.beginPath();
      const corePts = 72;
      for (let i = 0; i < corePts; i++) {
        const theta = (i / corePts) * Math.PI * 2;
        const ripple =
          1 +
          (0.08 + smoothAmp * 0.2) *
            (Math.sin(theta * 4 - phase * 1.6) * 0.6 + Math.cos(theta * 3 + phase * 1.1) * 0.4);
        const r = baseR * 0.62 * ripple;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 255, 255, ${mutedRef.current ? 0.35 : 0.72 + smoothAmp * 0.22})`;
      ctx.lineWidth = 1.6 + smoothAmp * 0.9;
      ctx.stroke();

      ctx.restore();

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [size, prefersReduced]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block select-none ${className}`}
      aria-hidden="true"
    />
  );
};
