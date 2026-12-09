import React, { useState } from 'react';
import { useApp } from '../state/AppContext';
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
  const { activeTokens, reducedMotion } = useApp();
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [pressed, setPressed] = useState(false);

  const isError = state === 'ERROR';
  const isPaused = state === 'PAUSED' || state === 'CANCELLED';
  const isActiveVoice =
    state === 'LISTENING' || state === 'TRANSCRIBING' || state === 'SPEAKING';

  const [low, mid, high] = bands;

  const effAudio = reducedMotion ? 0 : audioLevel;
  const effLow = reducedMotion ? 0 : low;
  const effMid = reducedMotion ? 0 : mid;
  const effHigh = reducedMotion ? 0 : high;

  const baseScale = pressed ? 0.94 : 1 + effAudio * 0.14;
  const primaryScale = 1 + effLow * 0.13;
  const secondaryScale = 1 + effMid * 0.15;
  const tertiaryScale = 1 + effHigh * 0.14;
  const ribbonRotate = (effMid - effLow) * 16 + effAudio * 10;

  const stateClass =
    reducedMotion || isPaused
      ? ''
      : state === 'ROUTING' || state === 'WORKING'
        ? 'orb-thinking'
        : state === 'IDLE'
          ? 'orb-idle'
          : '';

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({ x: nx * 9, y: ny * 9 });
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
      aria-label="Orb NawakVoice interaktif — ketuk untuk mulai atau jeda suara"
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center select-none rounded-full focus:outline-none cursor-pointer"
    >
      {/* Outer thin orbital ring harmonized with active palette */}
      <div
        className="absolute inset-0 rounded-full border m3-transition"
        style={{
          borderColor: isError
            ? activeTokens.error
            : isActiveVoice
              ? activeTokens.voiceOrbHighlight
              : activeTokens.outlineVariant,
          opacity: isError || isActiveVoice ? 0.55 : 0.4,
          transform: `scale(${1 + effAudio * 0.08})`,
        }}
      />

      {/* Secondary reactive pulse ring when active */}
      {isActiveVoice && !reducedMotion && (
        <div
          className="absolute inset-3 rounded-full border pointer-events-none"
          style={{
            borderColor: activeTokens.voiceOrbBase,
            transform: `scale(${1 + effAudio * 0.16})`,
            opacity: 0.25 + effAudio * 0.55,
          }}
        />
      )}

      {/* Restrained luminous ambient halo */}
      <div
        className="absolute inset-5 rounded-full blur-2xl pointer-events-none m3-transition"
        style={{
          opacity: isPaused ? 0.18 : 0.45 + effAudio * 0.35,
          transform: `translate3d(${pointerOffset.x * 0.5}px, ${pointerOffset.y * 0.5}px, 0) scale(${
            1 + effAudio * 0.12
          })`,
          background: isError
            ? `radial-gradient(circle, ${activeTokens.error}, transparent 70%)`
            : `radial-gradient(circle at 35% 30%, ${activeTokens.voiceOrbGlow}, ${activeTokens.primaryContainer} 60%, transparent 78%)`,
        }}
      />

      {/* Approved Organic Luminous 4-Lobe Orb consuming Palette Tokens */}
      <svg
        viewBox="0 0 240 240"
        className={`w-[78%] h-[78%] drop-shadow-2xl ${stateClass}`}
        style={{
          transform: `translate3d(${pointerOffset.x}px, ${pointerOffset.y}px, 0) scale(${baseScale})`,
          transition: reducedMotion ? 'none' : 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <defs>
          <radialGradient id="orbLobePrimary" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={activeTokens.voiceOrbHighlight} />
            <stop offset="55%" stopColor={activeTokens.voiceOrbBase} />
            <stop offset="100%" stopColor={activeTokens.primary} stopOpacity="0.92" />
          </radialGradient>
          <radialGradient id="orbLobeSecondary" cx="65%" cy="35%" r="70%">
            <stop offset="0%" stopColor={activeTokens.voiceOrbRibbon} />
            <stop offset="55%" stopColor={activeTokens.secondary} />
            <stop offset="100%" stopColor={activeTokens.primaryContainer} stopOpacity="0.9" />
          </radialGradient>
          <radialGradient id="orbLobeTertiary" cx="55%" cy="72%" r="70%">
            <stop offset="0%" stopColor={activeTokens.voiceOrbHighlight} />
            <stop offset="55%" stopColor={activeTokens.tertiary} />
            <stop offset="100%" stopColor={activeTokens.voiceOrbBase} stopOpacity="0.88" />
          </radialGradient>
          <linearGradient id="orbCenterRibbon" x1="0%" y1="50%" x2="100%" y2="40%">
            <stop offset="0%" stopColor={activeTokens.voiceOrbBase} />
            <stop offset="50%" stopColor={activeTokens.voiceOrbHighlight} />
            <stop offset="100%" stopColor={activeTokens.voiceOrbRibbon} />
          </linearGradient>
        </defs>

        {/* Primary lobe */}
        <g
          style={{
            transformOrigin: '96px 90px',
            transform: `scale(${primaryScale}) translate(${-pointerOffset.x * 0.25}px, ${
              -pointerOffset.y * 0.25
            }px)`,
          }}
        >
          <circle
            cx="96"
            cy="90"
            r="52"
            fill={isError ? activeTokens.error : 'url(#orbLobePrimary)'}
            opacity="0.95"
          />
        </g>

        {/* Tertiary lobe */}
        <g
          style={{
            transformOrigin: '142px 146px',
            transform: `scale(${tertiaryScale}) translate(${pointerOffset.x * 0.22}px, ${
              pointerOffset.y * 0.22
            }px)`,
          }}
        >
          <circle
            cx="142"
            cy="146"
            r="52"
            fill={isError ? activeTokens.errorContainer : 'url(#orbLobeTertiary)'}
            opacity="0.92"
          />
        </g>

        {/* Secondary lobe */}
        <g
          style={{
            transformOrigin: '152px 96px',
            transform: `scale(${secondaryScale})`,
          }}
        >
          <circle
            cx="152"
            cy="96"
            r="50"
            fill={isError ? activeTokens.error : 'url(#orbLobeSecondary)'}
            opacity="0.9"
          />
        </g>

        {/* Organic sweeping center ribbon */}
        <g
          style={{
            transformOrigin: '120px 120px',
            transform: `rotate(${ribbonRotate}deg) scale(${1 + effAudio * 0.06})`,
          }}
        >
          <path
            d="M 48 128 C 48 92, 92 94, 122 114 C 150 132, 192 128, 190 92 C 198 134, 158 164, 118 148 C 86 135, 58 158, 48 128 Z"
            fill={isError ? activeTokens.onErrorContainer : 'url(#orbCenterRibbon)'}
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
          opacity={0.22 + effAudio * 0.14}
          transform="rotate(-22 92 70)"
        />
      </svg>
    </button>
  );
};
