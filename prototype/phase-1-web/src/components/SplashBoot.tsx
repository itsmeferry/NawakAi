import React from 'react';
import { useApp } from '../state/AppContext';
import { NawakAppIcon } from './MascotAvatar';

export const SplashBoot: React.FC = () => {
  const { dismissSplash, onboarding } = useApp();

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F8F9FC] dark:bg-[#0B0E14] px-6 transition-opacity duration-300">
      <div className="flex flex-col items-center text-center max-w-xs">
        <div className="relative mb-6">
          <NawakAppIcon
            iconStyleId={onboarding.appIconStyle}
            size={84}
            className="rounded-3xl shadow-xl shadow-blue-500/10"
            alt="NawakAi Launcher"
          />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          NawakAi
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Satu asisten, banyak ruang kerja.
        </p>
        <div className="mt-6 w-32 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: onboarding.completed ? '100%' : '72%',
              backgroundColor: 'var(--nawak-accent)',
            }}
          />
        </div>
        <button
          type="button"
          onClick={dismissSplash}
          className="mt-8 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white min-h-[44px] px-4"
        >
          Lanjutkan
        </button>
      </div>
    </div>
  );
};
