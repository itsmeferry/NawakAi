import React, { useState } from 'react';
import type { VoiceState } from '../types/nawakai';

interface VoiceOrbProps {
  state: VoiceState;
  size?: number;
  audioLevel?: number; // 0..1 live mic or simulated amplitude
  bands?: [number, number, number]; // low, mid, high 0..1
  onPressOrb?: () => void;
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state,
  size = 240,
  audioLevel = 0,
  bands = [0, 0, 0],
  onPressOrb,
}) => {
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [pressed, setPressed] = useState(false);

  const isError = state === 'ERROR';
  const isPaused = state === 'PAUSED' || state === 'CANCELLED';
  const isActiveVoice =
    state === 'LISTENING' || state === 'TRANSCRIBING' || state === 'SPEAKING';

  const [low, mid, high] = bands;

  // Dynamic scales driven by real-time voice amplitude + frequency bands
  const baseScale = pressed ? 0.94 : 1 + audioLevel * 0.16;
  const cyanScale = 1 + low * 0.14;
  const coralScale = 1 + mid * 0.16;
  const mintScale = 1 + high * 0.15;
  const ribbonRotate = (mid - low) * 18 + audioLevel * 12;

  const stateClass =
    state === 'ROUTING' || state === 'WORKING'
      ? 'orb-thinking'
      : state === 'IDLE'
        ? 'orb-idle'
        : '';

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({ x: nx * 10, y: ny * 10 });
  };

  return (
    <button
      type="button"
      onClick={onPressOrb}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setPointerOffset({ x: 0, y: 0 });
        setPressed(false);
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      aria-label="Orb NawakLive interaktif — ketuk untuk mulai atau jeda suara"
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center select-none rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer"
    >
      {/* Outer thin orbital ring inspired by Gambar 4 */}
      <div
        className={`absolute inset-0 rounded-full border transition-all duration-150 ${
          isError
            ? 'border-rose-400/45'
            : isActiveVoice
              ? 'border-cyan-300/35'
              : 'border-white/12'
        }`}
        style={{
          transform: `scale(${1 + audioLevel * 0.08})`,
        }}
      />

      {/* Secondary reactive pulse ring when user speaks */}
      {isActiveVoice && (
        <div
          className="absolute inset-3 rounded-full border border-violet-300/25 pointer-events-none transition-transform duration-75"
          style={{
            transform: `scale(${1 + audioLevel * 0.18})`,
            opacity: 0.2 + audioLevel * 0.65,
          }}
        />
      )}

      {/* Restrained luminous ambient halo */}
      <div
        className={`absolute inset-6 rounded-full blur-2xl transition-opacity duration-150 pointer-events-none ${
          isPaused ? 'opacity-20' : ''
        }`}
        style={{
          opacity: isPaused ? 0.2 : 0.48 + audioLevel * 0.42,
          transform: `translate3d(${pointerOffset.x * 0.5}px, ${pointerOffset.y * 0.5}px, 0) scale(${
            1 + audioLevel * 0.14
          })`,
          background: isError
            ? 'radial-gradient(circle, rgba(244,63,94,0.5), transparent 70%)'
            : 'radial-gradient(circle at 35% 30%, rgba(56,189,248,0.52), rgba(168,85,247,0.38) 55%, rgba(52,211,153,0.34) 85%, transparent)',
        }}
      />

      {/* Gambar 4 Layered Organic Luminous 4-Lobe Orb */}
      <svg
        viewBox="0 0 240 240"
        className={`w-[78%] h-[78%] drop-shadow-2xl transition-transform duration-75 ${
          isPaused ? '' : stateClass
        }`}
        style={{
          transform: `translate3d(${pointerOffset.x}px, ${pointerOffset.y}px, 0) scale(${baseScale})`,
        }}
      >
        <defs>
          <radialGradient id="orbCyan4" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="60%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.88" />
          </radialGradient>
          <radialGradient id="orbCoral4" cx="65%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="50%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.9" />
          </radialGradient>
          <radialGradient id="orbMint4" cx="55%" cy="72%" r="70%">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="60%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.88" />
          </radialGradient>
          <linearGradient id="orbRibbon4" x1="0%" y1="50%" x2="100%" y2="40%">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="48%" stopColor="#E879F9" />
            <stop offset="100%" stopColor="#FDA4AF" />
          </linearGradient>
        </defs>

        {/* Cyan lobe (reacts to low band) */}
        <g
          style={{
            transformOrigin: '96px 90px',
            transform: `scale(${cyanScale}) translate(${-pointerOffset.x * 0.3}px, ${
              -pointerOffset.y * 0.3
            }px)`,
          }}
        >
          <circle
            cx="96"
            cy="90"
            r="52"
            fill={isError ? '#FB7185' : 'url(#orbCyan4)'}
            opacity="0.95"
          />
        </g>

        {/* Mint lobe (reacts to high band) */}
        <g
          style={{
            transformOrigin: '142px 146px',
            transform: `scale(${mintScale}) translate(${pointerOffset.x * 0.25}px, ${
              pointerOffset.y * 0.25
            }px)`,
          }}
        >
          <circle
            cx="142"
            cy="146"
            r="52"
            fill={isError ? '#E11D48' : 'url(#orbMint4)'}
            opacity="0.92"
          />
        </g>

        {/* Coral / Magenta lobe (reacts to mid band) */}
        <g
          style={{
            transformOrigin: '152px 96px',
            transform: `scale(${coralScale})`,
          }}
        >
          <circle cx="152" cy="96" r="50" fill="url(#orbCoral4)" opacity="0.92" />
        </g>

        {/* Organic sweeping center ribbon */}
        <g
          style={{
            transformOrigin: '120px 120px',
            transform: `rotate(${ribbonRotate}deg) scale(${1 + audioLevel * 0.06})`,
          }}
        >
          <path
            d="M 48 128 C 48 92, 92 94, 122 114 C 150 132, 192 128, 190 92 C 198 134, 158 164, 118 148 C 86 135, 58 158, 48 128 Z"
            fill="url(#orbRibbon4)"
            opacity="0.93"
          />
        </g>

        {/* Specular highlight */}
        <ellipse
          cx="92"
          cy="70"
          rx="22"
          ry="11"
          fill="#FFFFFF"
          opacity={0.22 + audioLevel * 0.15}
          transform="rotate(-22 92 70)"
        />
      </svg>
    </button>
  );
};
