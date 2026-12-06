import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        aria-label="Install NawakAi"
        title="Install NawakAi"
        className={
          compact
            ? 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nawak-primary)] text-[var(--nawak-on-primary)] transition hover:opacity-90 cursor-pointer'
            : 'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-[var(--nawak-primary)] px-4 py-2 text-xs font-semibold text-[var(--nawak-on-primary)] transition hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className={compact ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
        {!compact && <span>Install NawakAi</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-[var(--nawak-border)] bg-[var(--nawak-surface)] px-3.5 py-2 text-xs font-medium text-[var(--nawak-text)] transition hover:bg-[var(--nawak-surface-container)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install di iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-[var(--nawak-border)] bg-[var(--nawak-surface)] p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[var(--nawak-text)]">
                  Install di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--nawak-text-muted)] hover:bg-[var(--nawak-surface-container)] cursor-pointer"
                  aria-label="Tutup panduan"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[var(--nawak-text-muted)]">
                <li>
                  1. Ketuk tombol <strong className="text-[var(--nawak-text)]">Share</strong> pada toolbar Safari.
                </li>
                <li>
                  2. Gulir ke bawah lalu pilih{' '}
                  <strong className="text-[var(--nawak-text)]">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-full bg-[var(--nawak-primary)] text-sm font-semibold text-[var(--nawak-on-primary)] cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Mode Offline — Data lokal aktif</span>
    </div>
  );
};
