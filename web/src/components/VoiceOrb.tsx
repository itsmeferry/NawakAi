import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator, CloudSun, Code2, FileText, Heart, HelpCircle,
  Image as ImageIcon, Lightbulb, Music, Search, Settings,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { VoicePersonaId, VoiceState } from '../types/nawakai';
import type { ThinkingStep, VoiceEyeExpression } from '../services/voiceExpression';

interface VoiceOrbProps {
  state: VoiceState;
  personaId?: VoicePersonaId;
  nightMode?: boolean;
  size?: number;
  audioLevel?: number;
  bands?: [number, number, number];
  onPressOrb?: () => void;
  expression?: VoiceEyeExpression;
  thinkingStep?: ThinkingStep | null;
  thinkingSide?: 'left' | 'right';
}

const ICONS = {
  ide: Lightbulb, tanya: HelpCircle, riset: Search, musik: Music,
  cuaca: CloudSun, kode: Code2, gambar: ImageIcon, dokumen: FileText,
  cerita: Heart, hitung: Calculator, gear: Settings,
} as const;

const EYE_SHAPES: Record<VoiceEyeExpression, { l: [number, number]; r: [number, number]; arc: number; tilt: number }> = {
  proud: { l: [1, 1], r: [1, 1], arc: 0, tilt: 0 },
  blissful: { l: [1, 0.55], r: [1, 0.55], arc: 1, tilt: 0 },
  happy: { l: [1.05, 0.5], r: [1.05, 0.5], arc: 1, tilt: 0 },
  curious: { l: [1.12, 1.18], r: [0.92, 0.95], arc: 0, tilt: -4 },
  deepThinking: { l: [1, 0.42], r: [1, 0.6], arc: 0, tilt: 3 },
  focused: { l: [0.95, 0.62], r: [0.95, 0.62], arc: 0, tilt: 0 },
  cozy: { l: [1, 0.45], r: [1, 0.45], arc: 0.35, tilt: 0 },
  surprised: { l: [1.25, 1.3], r: [1.25, 1.3], arc: 0, tilt: 0 },
  aha: { l: [1.18, 1.22], r: [1.18, 1.22], arc: 0.25, tilt: -2 },
  excited: { l: [1.1, 1.05], r: [1.1, 1.05], arc: 0.7, tilt: -3 },
  shy: { l: [0.95, 0.7], r: [0.95, 0.7], arc: 0.55, tilt: 2 },
};

/**
 * Mata maskot NawakAi (redesign NawakVoice v12, ACC Ferry 2026-12-24).
 * Tanpa intro, tanpa pixel: kapsul flat navy sesuai expression pack,
 * spring-physics rAF, pandangan mengikuti sentuhan, kedip natural,
 * amplitudo-reactive, bubble icon berpikir mungil di samping mata.
 */
export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state, personaId, nightMode = false, size = 260, audioLevel = 0,
  onPressOrb, expression, thinkingStep = null, thinkingSide = 'right',
}) => {
  const { activeTokens, reducedMotion } = useApp();
  const rootRef = useRef<HTMLButtonElement | null>(null);
  const eyesRef = useRef<HTMLDivElement | null>(null);
  const gazeTarget = useRef({ x: 0, y: 0 });
  const gaze = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const [blinking, setBlinking] = useState(false);
  const [poked, setPoked] = useState(false);

  const baseExpression: VoiceEyeExpression = expression ?? (
    state === 'LISTENING' || state === 'TRANSCRIBING' ? 'curious'
    : state === 'THINKING' || state === 'ROUTING' || state === 'WORKING' ? 'deepThinking'
    : state === 'SPEAKING' ? 'happy'
    : state === 'ERROR' ? 'surprised'
    : personaId === 'malam' ? 'cozy'
    : personaId === 'fokus' ? 'focused' : 'proud');
  const shape = EYE_SHAPES[poked ? 'surprised' : baseExpression];
  const amp = Math.min(1, Math.max(0, audioLevel));
  // Mata putih di latar gelap (dark mode / persona malam), navy di terang.
  const bgHex = String(activeTokens.background || '#FFFFFF').replace('#', '');
  const bgLuminance = bgHex.length >= 6
    ? (0.2126 * parseInt(bgHex.slice(0, 2), 16)
      + 0.7152 * parseInt(bgHex.slice(2, 4), 16)
      + 0.0722 * parseInt(bgHex.slice(4, 6), 16)) / 255
    : 1;
  const eyeColor = nightMode || bgLuminance < 0.45 ? '#FFFFFF' : '#10233B';

  useEffect(() => {
    if (reducedMotion) return;
    let alive = true; let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!alive) return;
        setBlinking(true);
        window.setTimeout(() => alive && setBlinking(false), 130);
        if (Math.random() < 0.25) {
          window.setTimeout(() => alive && setBlinking(true), 260);
          window.setTimeout(() => alive && setBlinking(false), 390);
        }
        schedule();
      }, 2200 + Math.random() * 2800);
    };
    schedule();
    return () => { alive = false; window.clearTimeout(timer); };
  }, [reducedMotion]);

  useEffect(() => {
    if (thinkingStep) gazeTarget.current = { x: thinkingSide === 'right' ? 0.85 : -0.85, y: -0.7 };
  }, [thinkingStep, thinkingSide]);

  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    const tick = () => {
      const g = gaze.current; const t = gazeTarget.current;
      g.vx += (t.x - g.x) * 0.16; g.vy += (t.y - g.y) * 0.16;
      g.vx *= 0.72; g.vy *= 0.72; g.x += g.vx; g.y += g.vy;
      if (eyesRef.current) {
        eyesRef.current.style.transform = `translate(${g.x * 16}px, ${g.y * 11}px) rotate(${g.x * 3}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const handlePointer = (e: React.PointerEvent) => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    gazeTarget.current = {
      x: Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.9))),
      y: Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / (rect.height * 0.9))),
    };
  };

  const eyeW = size * 0.13; const eyeH = size * 0.34; const gap = size * 0.16;
  const bounce = state === 'SPEAKING' ? 1 + amp * 0.14 : state === 'LISTENING' ? 1 + amp * 0.1 : 1;
  const ThinkingIcon = thinkingStep ? ICONS[thinkingStep.icon] : null;
  const trans = reducedMotion ? 'none' : 'transform 260ms cubic-bezier(.34,1.56,.64,1), opacity 220ms ease';

  const renderEye = (side: 'l' | 'r') => {
    const [sx, sy] = shape[side];
    return (
      <div key={side} className="relative" style={{ width: eyeW, height: eyeH }}>
        <div style={{
          backgroundColor: eyeColor, opacity: 1 - shape.arc,
          transform: `scale(${sx}, ${blinking ? 0.06 : sy * bounce})`, transition: trans,
        }} className="absolute inset-0 rounded-full" />
        <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 w-full h-full overflow-visible"
          style={{ opacity: shape.arc, transform: `scale(${sx * 1.25}, ${blinking ? 0.2 : bounce})`, transition: trans }}>
          <path d="M8 68 Q50 14 92 68" fill="none" stroke={eyeColor} strokeWidth="17" strokeLinecap="round" />
        </svg>
      </div>
    );
  };

  return (
    <button ref={rootRef} type="button" aria-label="Mata NawakAi"
      onClick={() => { setPoked(true); window.setTimeout(() => setPoked(false), 650); onPressOrb?.(); }}
      onPointerMove={handlePointer} onPointerDown={handlePointer}
      className="relative inline-flex items-center justify-center touch-manipulation select-none"
      style={{ width: size, height: size * 0.72 }}>
      <span aria-hidden="true" className="absolute rounded-full pointer-events-none" style={{
        width: size * 0.78, height: size * 0.78,
        background: `radial-gradient(circle, ${activeTokens.voiceOrbGlow} 0%, transparent 68%)`,
        opacity: state === 'IDLE' ? 0.5 : 0.9,
        transform: `scale(${1 + amp * 0.18})`,
        transition: reducedMotion ? 'none' : 'transform 180ms ease, opacity 300ms ease',
      }} />
      <div ref={eyesRef} className="relative flex items-center will-change-transform" style={{ gap }}>
        {renderEye('l')}{renderEye('r')}
      </div>
      {thinkingStep && ThinkingIcon && (
        <span aria-hidden="true" className="absolute pointer-events-none"
          style={{ top: '2%', [thinkingSide === 'right' ? 'right' : 'left']: '4%' } as React.CSSProperties}>
          <span key={thinkingStep.label} className="flex items-center justify-center rounded-full shadow-lg" style={{
            width: 50, height: 50,
            backgroundColor: activeTokens.primaryContainer, color: activeTokens.onPrimaryContainer,
            animation: reducedMotion ? 'none' : 'nawak-think-pop 420ms cubic-bezier(.34,1.56,.64,1), nawak-think-bob 1.6s ease-in-out 420ms infinite',
          }}>
            <ThinkingIcon className="w-6 h-6" />
          </span>
          <span className="absolute rounded-full" style={{
            width: 10, height: 10, bottom: -14,
            [thinkingSide === 'right' ? 'left' : 'right']: 6,
            backgroundColor: activeTokens.primaryContainer, opacity: 0.75,
          } as React.CSSProperties} />
          <span className="absolute rounded-full" style={{
            width: 6, height: 6, bottom: -24,
            [thinkingSide === 'right' ? 'left' : 'right']: -2,
            backgroundColor: activeTokens.primaryContainer, opacity: 0.5,
          } as React.CSSProperties} />
        </span>
      )}
      <style>{`
        @keyframes nawak-think-pop { from { transform: scale(.4) translateY(10px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
        @keyframes nawak-think-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
      `}</style>
    </button>
  );
};
