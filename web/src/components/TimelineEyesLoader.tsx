import React from 'react';
import '../styles/nawak-timeline-eyes.css';

import type { TimelineEyeExpression } from '../services/timelineEyes';

export type { TimelineEyeExpression, TimelineEyeMode } from '../services/timelineEyes';
export { resolveTimelineEyeExpr } from '../services/timelineEyes';

interface TimelineEyesLoaderProps {
  expression: TimelineEyeExpression;
  /** Lebar SVG dalam px; slot selalu persegi sebesar nilai ini. Bawaan 18. */
  size?: number;
  className?: string;
  title?: string;
  reducedMotion?: boolean;
}

function EyeShape({ expression }: { expression: TimelineEyeExpression }) {
  switch (expression) {
    case 'intent':
      return (
        <>
          <rect x="5" y="4" width="10" height="14" rx="5" fill="currentColor" />
          <rect x="25" y="5.5" width="10" height="12.5" rx="5" fill="currentColor" />
        </>
      );
    case 'thought':
      return (
        <>
          <rect x="5.5" y="4.5" width="9.5" height="12" rx="4.75" fill="currentColor" />
          <rect x="25" y="4.5" width="9.5" height="12" rx="4.75" fill="currentColor" />
        </>
      );
    case 'search':
      return (
        <>
          <circle cx="11" cy="11" r="5.6" fill="currentColor" />
          <circle cx="29" cy="11" r="5.6" fill="currentColor" />
        </>
      );
    case 'file':
      return (
        <>
          <rect x="5" y="6.5" width="11" height="9" rx="4.5" fill="currentColor" />
          <rect x="24" y="6.5" width="11" height="9" rx="4.5" fill="currentColor" />
        </>
      );
    case 'code':
      return (
        <>
          <rect x="4.5" y="7.8" width="12" height="6.4" rx="3.2" fill="currentColor" />
          <rect x="23.5" y="7.8" width="12" height="6.4" rx="3.2" fill="currentColor" />
        </>
      );
    case 'creative':
      return (
        <>
          <ellipse cx="10.5" cy="11" rx="6" ry="7" fill="currentColor" />
          <ellipse cx="29.5" cy="11" rx="6" ry="7" fill="currentColor" />
        </>
      );
    case 'voice':
      return (
        <>
          <rect className="nwk-tl-eye-accent" x="6" y="4" width="8.6" height="14" rx="4.3" />
          <rect className="nwk-tl-eye-accent" x="25.4" y="4" width="8.6" height="14" rx="4.3" />
        </>
      );
    case 'validate':
      return (
        <>
          <path d="M5 12C5 8.2 7.6 5.5 11 5.5C14.4 5.5 16.5 8.2 16.5 12H5Z" fill="currentColor" />
          <path d="M23.5 12C23.5 8.2 25.6 5.5 29 5.5C32.4 5.5 35 8.2 35 12H23.5Z" fill="currentColor" />
        </>
      );
    case 'repair':
      return (
        <>
          <circle className="nwk-tl-eye-accent" cx="10.5" cy="11" r="6.6" />
          <circle className="nwk-tl-eye-accent" cx="29.5" cy="11" r="5" />
        </>
      );
    case 'greeting':
      return (
        <>
          <path
            d="M4.5 14C6.2 7.2 14.3 7.2 16 14"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="29.5" cy="11.5" rx="5.2" ry="6" fill="currentColor" />
        </>
      );
    case 'error':
      return (
        <>
          <path
            className="nwk-tl-eye-accent-soft"
            d="M5 10C7 14.5 14 14.5 16 10"
            strokeWidth="3.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            className="nwk-tl-eye-accent-soft"
            d="M24 10C26 14.5 33 14.5 35 10"
            strokeWidth="3.4"
            strokeLinecap="round"
            fill="none"
          />
        </>
      );
    case 'done':
    default:
      return (
        <>
          <path
            d="M4.5 14.5C6.2 7 14.3 7 16 14.5"
            stroke="currentColor"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M24 14.5C25.7 7 33.8 7 35.5 14.5"
            stroke="currentColor"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
        </>
      );
  }
}

/**
 * Ikon mata timeline SVG vektor ringkas 18px (slot 18x18, tinggi SVG
 * proporsional dari viewBox 40x22). Animasi murni transform/opacity GPU
 * per ekspresi di nawak-timeline-eyes.css; warna utama currentColor
 * (putih di gelap, #1B1416 di terang), aksen voice/repair/error dari
 * variabel CSS. Menggantikan sprite WebP lebar di header timeline;
 * asset mata terpusat tetap dipakai NawakVoice dan avatar Profil.
 */
export const TimelineEyesLoader: React.FC<TimelineEyesLoaderProps> = ({
  expression,
  size = 18,
  className = '',
  title,
  reducedMotion = false,
}) => {
  return (
    <span
      className={`nwk-tl-eye-slot nwk-tl-expr-${expression}${reducedMotion ? ' nwk-tl-reduced-motion' : ''} ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-label={title || expression}
      role="img"
    >
      <svg
        className="nwk-tl-eyes-svg"
        viewBox="0 0 40 22"
        width={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <g className="nwk-tl-eye-group">
          <EyeShape expression={expression} />
        </g>
      </svg>
    </span>
  );
};

export default TimelineEyesLoader;
