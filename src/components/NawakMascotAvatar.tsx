import React, { useState } from 'react';

interface NawakMascotAvatarProps {
  size?: number;
  className?: string;
  alt?: string;
}

export const NawakMascotAvatar: React.FC<NawakMascotAvatarProps> = ({
  size = 36,
  className = '',
  alt = 'NawakAi Mascot',
}) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--nawak-primary-container)] text-[var(--nawak-on-primary-container)] font-bold ${className}`}
        aria-label={alt}
      >
        <svg viewBox="0 0 64 64" className="h-3/4 w-3/4" fill="none">
          <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="4" opacity="0.3" />
          <path
            d="M22 42V22L32 35L42 22V42"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <img
      src="/nawakai-mascot.png"
      alt={alt}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
};
