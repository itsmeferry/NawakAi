import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../pwa/usePWAInstall';
import { useApp } from '../state/AppContext';
import { COPY } from '../utils/i18n';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { activeLanguage } = useApp();
  const copy = COPY[activeLanguage];
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        backgroundColor: 'var(--md-warning-container)',
        color: 'var(--md-on-warning-container)',
        top: 'calc(env(safe-area-inset-top, 0px) + 8px)',
      }}
      className="fixed left-1/2 -translate-x-1/2 z-[90] max-w-[calc(100vw-32px)] px-4 py-2 rounded-full flex items-center justify-center gap-2 text-xs font-semibold pointer-events-none shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">{copy.offlineBanner}</span>
    </div>
  );
};
