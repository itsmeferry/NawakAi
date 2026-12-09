import React from 'react';
import { MASCOT_THEMES } from '../data/demoData';

interface MascotAvatarProps {
  themeId?: string;
  size?: number;
  variant?: 'mascot' | 'launcher';
  className?: string;
  alt?: string;
}

export const MascotAvatar: React.FC<MascotAvatarProps> = ({
  themeId = '01_sky_cyan',
  size = 40,
  variant = 'mascot',
  className = '',
  alt = 'NawakAi Mascot',
}) => {
  const theme = MASCOT_THEMES.find((t) => t.id === themeId) ?? MASCOT_THEMES[0];
  const src =
    variant === 'launcher'
      ? '/assets/nawakai/nawakai_v4_launcher_round_512.png'
      : theme.imagePath;

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 inline-flex items-center justify-center rounded-2xl overflow-hidden select-none ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
};
