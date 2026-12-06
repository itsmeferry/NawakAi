import React from 'react';
import { NawakLauncherPalette } from '../types/nawak';

interface NawakMascotAvatarProps {
  size?: number;
  palette?: NawakLauncherPalette;
  className?: string;
  alt?: string;
}

const PALETTE_SWATCHES: Record<
  NawakLauncherPalette,
  { start: string; mid: string; end: string; spark: string; face: string; blush: string }
> = {
  nebula_lavender: {
    start: '#D5BBFC',
    mid: '#B78DF2',
    end: '#644BBF',
    spark: '#D9A407',
    face: '#150C2B',
    blush: '#F472B6',
  },
  golden_amber: {
    start: '#F3D69A',
    mid: '#D9A407',
    end: '#8C4E03',
    spark: '#D9BD8B',
    face: '#1F1302',
    blush: '#EA580C',
  },
  deep_indigo: {
    start: '#9D99FA',
    mid: '#6863F2',
    end: '#4630D9',
    spark: '#B78DF2',
    face: '#0A0140',
    blush: '#38BDF8',
  },
  dinamis: {
    start: '#E9D5FF',
    mid: '#C084FC',
    end: '#7E22CE',
    spark: '#D9A407',
    face: '#2E1065',
    blush: '#F472B6',
  },
};

export const NawakMascotAvatar: React.FC<NawakMascotAvatarProps> = ({
  size = 36,
  palette = 'nebula_lavender',
  className = '',
  alt = 'NawakAi Mascot',
}) => {
  const colors = PALETTE_SWATCHES[palette] ?? PALETTE_SWATCHES.nebula_lavender;
  const gradId = `nawak-mascot-grad-${palette}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      role="img"
      aria-label={alt}
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="20" y1="18" x2="100" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={colors.start} />
          <stop offset="52%" stopColor={colors.mid} />
          <stop offset="100%" stopColor={colors.end} />
        </linearGradient>
      </defs>

      {/* Subtle Android 17 Orbital Ring */}
      <ellipse
        cx="60"
        cy="62"
        rx="48"
        ry="21"
        transform="rotate(-18 60 62)"
        stroke={colors.mid}
        strokeOpacity="0.38"
        strokeWidth="2.4"
      />

      {/* Rounded Expressive Blob Body */}
      <path
        d="M27 42 C24 27 37 22 47 32 C54 38 66 38 73 32 C83 22 96 27 93 42 C90 52 91 65 95 75 C100 89 87 98 74 91 C65 86 55 86 46 91 C33 98 20 89 25 75 C29 65 30 52 27 42 Z"
        fill={`url(#${gradId})`}
      />

      {/* Expressive Eyes & Smile */}
      <circle cx="48" cy="59" r="4.2" fill={colors.face} />
      <circle cx="72" cy="59" r="4.2" fill={colors.face} />
      <circle cx="49.5" cy="57.6" r="1.4" fill="#FFFFFF" opacity="0.9" />
      <circle cx="73.5" cy="57.6" r="1.4" fill="#FFFFFF" opacity="0.9" />
      <ellipse cx="41" cy="65.5" rx="4.2" ry="2.5" fill={colors.blush} opacity="0.55" />
      <ellipse cx="79" cy="65.5" rx="4.2" ry="2.5" fill={colors.blush} opacity="0.55" />
      <path
        d="M52 67.5 C55.5 72.5 64.5 72.5 68 67.5"
        stroke={colors.face}
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Signature Gold 4-Point AI Spark */}
      <path
        d="M95 22 L97.5 29.5 L105 32 L97.5 34.5 L95 42 L92.5 34.5 L85 32 L92.5 29.5 Z"
        fill={colors.spark}
      />
    </svg>
  );
};
