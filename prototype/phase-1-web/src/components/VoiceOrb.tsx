import React, { useMemo, useState } from 'react';
import { useApp } from '../state/AppContext';
import type {
  NawakMascotExpression,
  VoicePersonaId,
  VoiceState,
} from '../types/nawakai';

interface VoiceOrbProps {
  state: VoiceState;
  personaId?: VoicePersonaId;
  expressionOverride?: NawakMascotExpression | null;
  nightMode?: boolean;
  size?: number;
  audioLevel?: number; // 0..1 live mic or speech amplitude
  bands?: [number, number, number]; // low, mid, high 0..1
  onPressOrb?: () => void;
}

function resolveExpression(
  state: VoiceState,
  personaId: VoicePersonaId,
  override?: NawakMascotExpression | null
): NawakMascotExpression {
  if (override) return override;
  if (state === 'ERROR') return 'error_apologetic';
  if (state === 'LISTENING' || state === 'TRANSCRIBING') return 'listening_attentive';
  if (state === 'THINKING' || state === 'ROUTING' || state === 'WORKING') {
    return 'thinking_curious';
  }
  if (state === 'SPEAKING') {
    if (personaId === 'fokus') return 'speaking_focused';
    if (personaId === 'malam') return 'speaking_malam';
    return 'speaking_cheerful';
  }
  return 'idle_calm';
}

const MascotExpressionOverlay: React.FC<{
  expression: NawakMascotExpression;
  audioLevel: number;
  nightMode: boolean;
  reducedMotion: boolean;
}> = ({ expression, audioLevel, nightMode, reducedMotion }) => {
  const strokeColor = nightMode ? '#E7EEFF' : '#FFFFFF';
  const accentFill = nightMode ? 'rgba(130, 178, 255, 0.25)' : 'rgba(255, 255, 255, 0.24)';
  const mouthOpenScaleY = reducedMotion ? 1 : 0.72 + audioLevel * 1.15;
  const eyeLiftY = reducedMotion ? 0 : expression === 'listening_attentive' ? -audioLevel * 1.8 : 0;

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="w-[46%] h-[46%] pointer-events-none select-none nawak-gpu-layer"
      style={{
        transform: `translate3d(0, ${eyeLiftY}px, 0)`,
        transition: reducedMotion ? 'none' : 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Subtle face glass halo (pure SVG fill, zero backdrop-filter) */}
      <circle cx="60" cy="60" r="52" fill={accentFill} />

      {/* Eyes per expression */}
      {expression === 'speaking_cheerful' && (
        <g stroke={strokeColor} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M31 53 Q40 42 49 53" />
          <path d="M71 53 Q80 42 89 53" />
        </g>
      )}

      {(expression === 'speaking_malam' || (expression === 'idle_calm' && nightMode)) && (
        <g stroke={strokeColor} strokeWidth="4.6" strokeLinecap="round" fill="none">
          <path d="M32 52 Q40 59 48 52" />
          <path d="M72 52 Q80 59 88 52" />
        </g>
      )}

      {expression === 'idle_calm' && !nightMode && (
        <g fill={strokeColor}>
          <ellipse cx="40" cy="51" rx="5.2" ry="7.2" />
          <ellipse cx="80" cy="51" rx="5.2" ry="7.2" />
          <circle cx="42" cy="48.5" r="1.8" fill="rgba(16,24,40,0.45)" />
          <circle cx="82" cy="48.5" r="1.8" fill="rgba(16,24,40,0.45)" />
        </g>
      )}

      {expression === 'listening_attentive' && (
        <g>
          <ellipse cx="40" cy="50" rx="6.2" ry="8.8" fill={strokeColor} />
          <ellipse cx="80" cy="50" rx="6.2" ry="8.8" fill={strokeColor} />
          <circle cx="41.5" cy="47.5" r="2.2" fill="rgba(15, 25, 45, 0.42)" />
          <circle cx="81.5" cy="47.5" r="2.2" fill="rgba(15, 25, 45, 0.42)" />
          <path
            d="M32 37 Q40 33 47 36"
            stroke={strokeColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M73 36 Q80 33 88 37"
            stroke={strokeColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {expression === 'thinking_curious' && (
        <g>
          <ellipse cx="40" cy="47" rx="5" ry="6.6" fill={strokeColor} />
          <ellipse cx="80" cy="47" rx="5" ry="6.6" fill={strokeColor} />
          <path
            d="M32 35 L47 37"
            stroke={strokeColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M72 37 Q80 31 88 34"
            stroke={strokeColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {expression === 'speaking_focused' && (
        <g>
          <rect x="33" y="45" width="14" height="9.5" rx="4.5" fill={strokeColor} />
          <rect x="73" y="45" width="14" height="9.5" rx="4.5" fill={strokeColor} />
          <path
            d="M32 39 L48 42"
            stroke={strokeColor}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M88 39 L72 42"
            stroke={strokeColor}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
      )}

      {expression === 'barge_in_surprised' && (
        <g fill="none" stroke={strokeColor} strokeWidth="4.4">
          <circle cx="40" cy="49" r="7" />
          <circle cx="80" cy="49" r="7" />
          <circle cx="40" cy="49" r="2.2" fill={strokeColor} />
          <circle cx="80" cy="49" r="2.2" fill={strokeColor} />
        </g>
      )}

      {expression === 'error_apologetic' && (
        <g stroke={strokeColor} strokeWidth="4.2" strokeLinecap="round" fill="none">
          <path d="M33 45 L46 53 M46 45 L33 53" />
          <path d="M74 45 L87 53 M87 45 L74 53" />
        </g>
      )}

      {/* Mouths per expression */}
      {(expression === 'speaking_cheerful' ||
        expression === 'speaking_focused' ||
        expression === 'speaking_malam') && (
        <g
          style={{
            transformOrigin: '60px 75px',
            transform: `scale(1, ${mouthOpenScaleY})`,
          }}
        >
          <rect
            x={expression === 'speaking_focused' ? '50' : '48'}
            y="69"
            width={expression === 'speaking_focused' ? '20' : '24'}
            height={expression === 'speaking_malam' ? '9' : '12'}
            rx="6"
            fill={strokeColor}
          />
        </g>
      )}

      {expression === 'idle_calm' && (
        <path
          d="M49 72 Q60 80 71 72"
          stroke={strokeColor}
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {expression === 'listening_attentive' && (
        <path
          d="M50 72 Q60 79 70 72"
          stroke={strokeColor}
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {expression === 'thinking_curious' && (
        <path
          d="M50 74 Q57 70 64 74 T73 72"
          stroke={strokeColor}
          strokeWidth="4.2"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {expression === 'barge_in_surprised' && (
        <ellipse cx="60" cy="75" rx="6.5" ry="8.5" fill={strokeColor} />
      )}

      {expression === 'error_apologetic' && (
        <path
          d="M49 78 Q60 69 71 78"
          stroke={strokeColor}
          strokeWidth="4.4"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
};

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state,
  personaId = 'santai',
  expressionOverride = null,
  nightMode = false,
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

  const activeExpression = useMemo(
    () => resolveExpression(state, personaId, expressionOverride),
    [expressionOverride, personaId, state]
  );

  // Pure GPU-composited scale & rotation for 120Hz smoothness across Preview, Web & Android WebView
  const orbScale = pressed
    ? 0.93
    : isPaused
      ? 0.95
      : expressionOverride === 'barge_in_surprised'
        ? 1.09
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

  const orbOpacity = isPaused ? 0.62 : nightMode ? 0.86 : 1;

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
      data-expression={activeExpression}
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
            : nightMode
              ? 'rgba(130, 178, 255, 0.45)'
              : isActiveVoice || isThinking
                ? activeTokens.voiceOrbHighlight
                : activeTokens.outlineVariant,
          opacity: isError
            ? 0.72
            : isActiveVoice
              ? (nightMode ? 0.28 : 0.42) + effAudio * 0.35
              : isThinking
                ? 0.52
                : 0.24,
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
            borderColor: isError
              ? activeTokens.error
              : nightMode
                ? 'rgba(147, 197, 253, 0.55)'
                : activeTokens.voiceOrbBase,
            opacity: isThinking ? 0.45 : (nightMode ? 0.18 : 0.24) + effAudio * 0.52,
            transform: `scale(${1 + effAudio * 0.17 + effHigh * 0.04}) translateZ(0)`,
            transition: 'transform 95ms cubic-bezier(0.16, 1, 0.3, 1), opacity 120ms ease',
          }}
        />
      )}

      {/* Luminous ambient halo (GPU-composited radial gradient, zero backdrop-filter) */}
      <div
        aria-hidden="true"
        className="absolute inset-5 rounded-full blur-2xl pointer-events-none nawak-gpu-layer"
        style={{
          opacity: isPaused
            ? 0.14
            : nightMode
              ? 0.22 + effAudio * 0.18
              : isActiveVoice
                ? 0.48 + effAudio * 0.34
                : isThinking
                  ? 0.55
                  : 0.36,
          transform: `translate3d(${pointerOffset.x * 0.4}px, ${pointerOffset.y * 0.4}px, 0) scale(${
            1 + effAudio * 0.14
          })`,
          transition: reducedMotion ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease',
          background: isError
            ? `radial-gradient(circle, ${activeTokens.error}, transparent 72%)`
            : nightMode
              ? 'radial-gradient(circle at 42% 38%, rgba(99, 140, 232, 0.55), rgba(30, 41, 72, 0.42) 56%, transparent 78%)'
              : `radial-gradient(circle at 42% 38%, ${activeTokens.voiceOrbGlow}, ${activeTokens.primaryContainer} 56%, transparent 78%)`,
        }}
      />

      {/* HD Swirling Pastel Plasma Orb + 8 Vector Mascot Expressions (pure transform + opacity) */}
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
          alt="NawakVoice Pastel Plasma Orb"
          decoding="async"
          loading="eager"
          draggable={false}
          className="w-full h-full object-contain select-none pointer-events-none"
        />

        {/* Expressive Nawak Mascot Face Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{
            transform: `translate3d(${pointerOffset.x * 0.45}px, ${pointerOffset.y * 0.45}px, 0)`,
            transition: reducedMotion ? 'none' : 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <MascotExpressionOverlay
            expression={activeExpression}
            audioLevel={effAudio}
            nightMode={nightMode}
            reducedMotion={reducedMotion}
          />
        </div>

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
