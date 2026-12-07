import React, { useEffect, useState } from 'react';
import { NawakExpression, NawakLauncherPalette } from '../types/nawak';

interface NawakMascotAvatarProps {
  size?: number;
  palette?: NawakLauncherPalette;
  expression?: NawakExpression;
  animated?: boolean;
  className?: string;
  alt?: string;
}

export function resolveAssetPalette(palette: NawakLauncherPalette = 'hyper_lavender'): string {
  if (palette === 'dinamis') return 'hyper_lavender';
  return palette;
}

export const NawakMascotAvatar: React.FC<NawakMascotAvatarProps> = ({
  size = 36,
  palette = 'hyper_lavender',
  expression = 'default',
  animated = true,
  className = '',
  alt = 'NawakAi Mascot',
}) => {
  const assetPalette = resolveAssetPalette(palette);
  const mascotPngUrl = `/assets/mascots/${assetPalette}.png`;
  const exprUrl =
    expression && expression !== 'default'
      ? `/assets/expressions/${assetPalette}/${expression}.webp`
      : mascotPngUrl;

  const [src, setSrc] = useState<string>(animated ? exprUrl : mascotPngUrl);

  useEffect(() => {
    setSrc(animated ? exprUrl : mascotPngUrl);
  }, [exprUrl, mascotPngUrl, animated]);

  const handleError = () => {
    if (src !== mascotPngUrl) {
      setSrc(mascotPngUrl);
    } else if (src !== '/nawakai-mascot.png') {
      setSrc('/nawakai-mascot.png');
    }
  };

  return (
    <img
      src={src}
      width={size}
      height={size}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleError}
      style={{ width: size, height: size }}
      className={`shrink-0 select-none object-contain ${className}`}
    />
  );
};
