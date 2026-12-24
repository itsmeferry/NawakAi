import React, { useState } from 'react';

interface NawakAppIconProps {
  iconStyleId?: string;
  size?: number;
  className?: string;
  alt?: string;
}

export const NawakAppIcon: React.FC<NawakAppIconProps> = ({
  size = 40,
  className = '',
  alt = 'NawakAi Launcher Icon',
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderColor: 'rgba(255, 255, 255, 0.14)',
        background:
          'var(--md-launcher-bg, linear-gradient(135deg, #2B060E 0%, #6E0F22 50%, #9E1B32 100%))',
      }}
      aria-label={alt}
      className={`relative shrink-0 inline-flex items-center justify-center rounded-[24%] overflow-hidden select-none shadow-sm border ${className}`}
    >
      {!imgError ? (
        <img
          src="/assets/nawakai/mascot-peeking-fg.png"
          alt={alt}
          width={size}
          height={size}
          decoding="async"
          draggable={false}
          onError={() => setImgError(true)}
          style={{ transform: 'scale(1.5) translateZ(0)' }}
          className="w-full h-full object-contain block pointer-events-none select-none"
        />
      ) : (
        <span className="font-display font-bold text-xs tracking-tight text-white">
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
