import React, { useState } from 'react';
import { useApp } from '../state/AppContext';
import type { VoiceState } from '../types/nawakai';

interface VoiceOrbProps {
  state: VoiceState;
  size?: number;
  audioLevel?: number; // 0..1 live mic or speech amplitude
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
  const isThinking = state === 'THINKING' || state === 'ROUTING' || state === 'WORKING';
  const isListening = state === 'LISTENING' || state === 'TRANSCRIBING';
  const isSpeaking = state === 'SPEAKING';
  const isActiveVoice = isListening || isSpeaking;

  const [low, mid, high] = bands;
  const effAudio = reducedMotion ? 0 : Math.max(0, Math.min(1, audioLevel));
  const effLow = reducedMotion ? 0 : Math.max(0, Math.min(1, low));
  const effMid = reducedMotion ? 0 : Math.max(0, Math.min(1, mid));
  const effHigh = reducedMotion ? 0 : Math.max(0, Math.min(1, high));

  // Pure GPU-composited scale & rotation for 120Hz smoothness across Preview, Web & Android WebView
  const orbScale = pressed
    ? 0.93
    : isPaused
      ? 0.95
      : isSpeaking
        ? 1 + effAudio * 0.14 + effMid * 0.03
        : isListening
          ? 1 + effAudio * 0.13 + effLow * 0.03
          : isThinking
            ? 1.03
            : 1;

  const orbRotateDeg = reducedMotion
    ? 0
    : isListening
      ? (effMid - effLow) * 14 + effAudio * 6
      : isSpeaking
        ? (effHigh - effLow) * 12 - effAudio * 5
        : 0;

  const orbOpacity = isPaused ? 0.62 : 1;

  const animationClass = reducedMotion || isPaused
    ? ''
    : isThinking
      ? 'orb-thinking'
      : state === 'IDLE'
        ? 'orb-idle'
        : '';

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({ x: nx * 7, y: ny * 7 });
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
      onPointerCancel={() => setPressed(false)}
      aria-label="Orb NawakVoice interaktif — ketuk untuk berbicara atau jeda"
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center select-none rounded-full focus:outline-none cursor-pointer touch-manipulation"
    >
      {/* Subtle outer aura ring behind orb */}
      <div
        aria-hidden="true"
        className="absolute inset-2 rounded-full border pointer-events-none nawak-gpu-layer"
        style={{
          borderColor: isError
            ? activeTokens.error
            : isActiveVoice || isThinking
              ? activeTokens.voiceOrbHighlight
              : activeTokens.outlineVariant,
          opacity: isError ? 0.72 : isActiveVoice ? 0.42 + effAudio * 0.35 : isThinking ? 0.52 : 0.24,
          transform: `scale(${1 + effAudio * 0.1 + (isThinking ? 0.04 : 0)}) translateZ(0)`,
          transition: reducedMotion ? 'none' : 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1), opacity 160ms ease',
        }}
      />

      {/* Secondary reactive pulse ring during listening/speaking/thinking */}
      {(isActiveVoice || isThinking) && !reducedMotion && (
        <div
          aria-hidden="true"
          className="absolute inset-4 rounded-full border pointer-events-none nawak-gpu-layer"
          style={{
            borderColor: isError ? activeTokens.error : activeTokens.voiceOrbBase,
            opacity: isThinking ? 0.45 : 0.24 + effAudio * 0.55,
            transform: `scale(${1 + effAudio * 0.17 + effHigh * 0.04}) translateZ(0)`,
            transition: 'transform 95ms cubic-bezier(0.16, 1, 0.3, 1), opacity 120ms ease',
          }}
        />
      )}

      {/* Luminous ambient halo */}
      <div
        aria-hidden="true"
        className="absolute inset-5 rounded-full blur-2xl pointer-events-none nawak-gpu-layer"
        style={{
          opacity: isPaused ? 0.16 : isActiveVoice ? 0.48 + effAudio * 0.34 : isThinking ? 0.55 : 0.36,
          transform: `translate3d(${pointerOffset.x * 0.4}px, ${pointerOffset.y * 0.4}px, 0) scale(${
            1 + effAudio * 0.14
          })`,
          transition: reducedMotion ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease',
          background: isError
            ? `radial-gradient(circle, ${activeTokens.error}, transparent 72%)`
            : `radial-gradient(circle at 42% 38%, ${activeTokens.voiceOrbGlow}, ${activeTokens.primaryContainer} 56%, transparent 78%)`,
        }}
      />

      {/* HD Swirling Orb Image (GPU-composited transform + opacity for silky 120Hz) */}
      <div
        className={`relative z-10 w-[88%] h-[88%] flex items-center justify-center pointer-events-none nawak-gpu-layer ${animationClass}`}
        style={{
          opacity: orbOpacity,
          transform: `translate3d(${pointerOffset.x}px, ${pointerOffset.y}px, 0) scale(${orbScale}) rotate(${orbRotateDeg}deg)`,
          transition: reducedMotion
            ? 'none'
            : 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease',
        }}
      >
        <img
          src="/nawakvoice-orb.png"
          alt="NawakVoice HD Orb"
          decoding="async"
          loading="eager"
          draggable={false}
          className="w-full h-full object-contain select-none pointer-events-none"
        />

        {/* Subtle state tint ring over orb when ERROR */}
        {isError && (
          <div
            aria-hidden="true"
            style={{
              background: `radial-gradient(circle, transparent 42%, color-mix(in srgb, ${activeTokens.error} 42%, transparent) 100%)`,
            }}
            className="absolute inset-[10%] rounded-full pointer-events-none"
          />
        )}
      </div>
    </button>
  );
};
