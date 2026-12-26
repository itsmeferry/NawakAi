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
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [expr.src]);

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
      }}
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${className}`}
    >
      {showMascot ? (
        <img
          src={expr.src}
          alt={alt}
          width={size}
          height={size}
          decoding="async"
          draggable={false}
          onError={() => setImgError(true)}
          className="w-full h-full object-contain block pointer-events-none select-none p-[3px]"
        />
      ) : (
        <span className="font-display font-bold leading-none" style={{ fontSize: Math.max(11, Math.round(size * 0.34)) }}>
          {initialsOf(name)}
        </span>
      )}
    </span>
  );
};
