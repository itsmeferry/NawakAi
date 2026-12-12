import React, { useState } from 'react';
import { resolveIconStyle } from '../data/demoData';

interface NawakAppIconProps {
  iconStyleId?: string;
  size?: number;
  className?: string;
  alt?: string;
}

export const NawakAppIcon: React.FC<NawakAppIconProps> = ({
  iconStyleId = '00_default_master_icon',
  size = 40,
  className = '',
  alt = 'NawakAi Launcher Icon',
}) => {
  const style = resolveIconStyle(iconStyleId);
  const [imgError, setImgError] = useState(false);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderColor: 'var(--md-outline-variant)',
        backgroundColor: 'var(--md-surface-container-highest)',
      }}
      aria-label={alt}
      className={`relative shrink-0 inline-flex items-center justify-center rounded-[24%] overflow-hidden select-none shadow-sm border ${className}`}
    >
      {!imgError ? (
        <img
          src={style.assetPath}
          alt={alt}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          style={{ transform: 'translateZ(0)' }}
          className="w-full h-full object-cover block"
        />
      ) : (
        <span
          style={{ color: 'var(--md-on-surface)' }}
          className="font-display font-bold text-xs tracking-tight"
        >
          NW
        </span>
      )}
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
