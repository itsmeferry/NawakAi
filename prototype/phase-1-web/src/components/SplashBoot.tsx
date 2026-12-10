import React from 'react';
import { useApp } from '../state/AppContext';
import { NawakAppIcon } from './MascotAvatar';

export const SplashBoot: React.FC = () => {
  const { dismissSplash, onboarding } = useApp();

  return (
    <div
      style={{
        backgroundColor: 'var(--md-background)',
        color: 'var(--md-on-background)',
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 m3-transition"
    >
      <div className="flex flex-col items-center text-center max-w-xs">
        <div className="relative mb-6">
          <NawakAppIcon
            iconStyleId={onboarding.appIconStyle}
            size={84}
            className="rounded-3xl shadow-xl"
            alt="NawakAi Launcher"
          />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight">NawakAi</h1>
        <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-1.5 text-sm">
          Satu asisten, banyak ruang kerja.
        </p>
        <div
          style={{ backgroundColor: 'var(--md-surface-container-highest)' }}
          className="mt-6 w-32 h-1.5 rounded-full overflow-hidden"
        >
          <div
            className="h-full rounded-full m3-transition"
            style={{
              width: onboarding.completed ? '100%' : '72%',
              backgroundColor: 'var(--md-primary)',
            }}
          />
        </div>
        <button
          type="button"
          onClick={dismissSplash}
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="mt-8 text-xs font-medium min-h-[44px] px-4 rounded-xl m3-transition m3-pressable hover:opacity-80"
        >
          Lanjutkan
        </button>
      </div>
    </div>
  );
};
