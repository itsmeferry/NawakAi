import React from 'react';
import { APP_ICON_STYLES } from '../data/demoData';

interface MascotAvatarProps {
  iconStyleId?: string;
  size?: number;
  className?: string;
  alt?: string;
}

export const NawakAppIcon: React.FC<MascotAvatarProps> = ({
  iconStyleId = 'default',
  size = 40,
  className = '',
  alt = 'NawakAi App Icon',
}) => {
  const style = APP_ICON_STYLES.find((s) => s.id === iconStyleId) ?? APP_ICON_STYLES[0];
  const uid = React.useId().replace(/:/g, '');

  const fillRef =
    style.markTone === 'light'
      ? '#FFFFFF'
      : style.markTone === 'dark'
        ? '#111827'
        : style.markTone === 'candy'
          ? `url(#nawakCandy-${uid})`
          : `url(#nawakIridescent-${uid})`;

  return (
    <div
      style={{
        width: size,
        height: size,
        background: style.backgroundStyle,
      }}
      aria-label={alt}
      className={`relative shrink-0 inline-flex items-center justify-center rounded-[26%] overflow-hidden select-none shadow-sm border ${
        style.borderClass ?? 'border-black/5 dark:border-white/10'
      } ${className}`}
    >
      {/* Clean NawakAi 4-point star / emblem */}
      <svg viewBox="0 0 64 64" className="w-[62%] h-[62%]">
        <defs>
          <linearGradient id={`nawakIridescent-${uid}`} x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="35%" stopColor="#38BDF8" />
            <stop offset="68%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id={`nawakCandy-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="50%" stopColor="#FB7185" />
            <stop offset="100%" stopColor="#FBBF24" />
          </linearGradient>
        </defs>
        <path
          d="M32 6 C35 23, 41 29, 58 32 C41 35, 35 41, 32 58 C29 41, 23 35, 6 32 C23 29, 29 23, 32 6 Z"
          fill={fillRef}
        />
      </svg>
    </div>
  );
};

// Backwards-compatible alias
export const MascotAvatar: React.FC<{
  themeId?: string;
  size?: number;
  variant?: 'mascot' | 'launcher';
  className?: string;
  alt?: string;
}> = ({ themeId, size, className, alt }) => (
  <NawakAppIcon iconStyleId={themeId} size={size} className={className} alt={alt} />
);
