import React, { useEffect, useState } from 'react';
import {
  AVATAR_PRESET_STORAGE_KEY,
  AVATAR_UPDATED_EVENT,
  type AvatarMode,
  getMascotExprItem,
  initialsOf,
  parseAvatarPreset,
} from './profile/profileData';

export function readStoredAvatarPreset(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AVATAR_PRESET_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function broadcastAvatarPreset(preset: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  try {
    if (preset && preset.trim()) {
      window.localStorage.setItem(AVATAR_PRESET_STORAGE_KEY, preset.trim());
    } else {
      window.localStorage.setItem(AVATAR_PRESET_STORAGE_KEY, '');
    }
  } catch {
    // ignore storage quota errors
  }
  try {
    window.dispatchEvent(
      new CustomEvent(AVATAR_UPDATED_EVENT, { detail: preset ?? null })
    );
  } catch {
    // ignore event errors
  }
}

function parseCssColorLuminance(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16) / 255;
      const g = parseInt(hex[1] + hex[1], 16) / 255;
      const b = parseInt(hex[2] + hex[2], 16) / 255;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
  }
  const m = s.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (m) {
    const r = Number(m[1]) / 255;
    const g = Number(m[2]) / 255;
    const b = Number(m[3]) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  return null;
}

export function useIsLightAvatarBg(cssVar = '--md-primary-container'): boolean {
  const compute = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    try {
      const raw = getComputedStyle(document.documentElement).getPropertyValue(cssVar);
      const lum = parseCssColorLuminance(raw);
      if (lum !== null) return lum > 0.62;
      return !document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  };
  const [isLight, setIsLight] = useState<boolean>(compute);

  useEffect(() => {
    setIsLight(compute());
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => setIsLight(compute()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme', 'data-palette', 'data-mode'],
    });
    return () => observer.disconnect();
  }, [cssVar]);

  return isLight;
}

export function useUserAvatar(profilePreset?: string | null): {
  avatarMode: AvatarMode;
  mascotExpr: string;
  preset: string;
} {
  const [stored, setStored] = useState<string | null>(() => readStoredAvatarPreset());

  useEffect(() => {
    if (profilePreset && profilePreset.trim()) {
      setStored(profilePreset.trim());
    }
  }, [profilePreset]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onCustom = (ev: Event) => {
      const detail = (ev as CustomEvent<string | null>).detail;
      setStored(detail && typeof detail === 'string' && detail.trim() ? detail.trim() : null);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === AVATAR_PRESET_STORAGE_KEY) {
        setStored(ev.newValue && ev.newValue.trim() ? ev.newValue.trim() : null);
      }
    };
    window.addEventListener(AVATAR_UPDATED_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(AVATAR_UPDATED_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const effective = stored ?? profilePreset ?? null;
  const parsed = parseAvatarPreset(effective);
  const preset =
    parsed.avatarMode === 'initials' ? 'initials' : `mascot:${parsed.mascotExpr}`;
  return { ...parsed, preset };
}

interface UserAvatarProps {
  name: string;
  avatarPreset?: string | null;
  size?: number;
  className?: string;
  alt?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  avatarPreset,
  size = 40,
  className = '',
  alt = 'Avatar pengguna NawakAi',
}) => {
  const { avatarMode, mascotExpr } = useUserAvatar(avatarPreset);
  const expr = getMascotExprItem(mascotExpr);
  const isLightBg = useIsLightAvatarBg('--md-primary-container');
  const src = isLightBg ? expr.navySrc : expr.whiteSrc;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const showMascot = avatarMode === 'mascot' && !imgError;

  return (
    <span
      style={{
        width: size,
        height: size,
        backgroundColor: showMascot
          ? 'var(--md-primary-container)'
          : 'var(--md-primary)',
        color: showMascot
          ? 'var(--md-on-primary-container)'
          : 'var(--md-on-primary)',
        border: 0,
      }}
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${className}`}
    >
      {showMascot ? (
        <img
          src={src}
          alt={alt}
          decoding="async"
          draggable={false}
          onError={() => setImgError(true)}
          style={{ width: '64%', height: '64%', objectFit: 'contain' }}
          className="block pointer-events-none select-none"
        />
      ) : (
        <span
          className="font-display font-bold leading-none"
          style={{ fontSize: Math.max(11, Math.round(size * 0.34)) }}
        >
          {initialsOf(name)}
        </span>
      )}
    </span>
  );
};
