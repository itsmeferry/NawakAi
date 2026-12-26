import React, { useState } from 'react';
import { CheckCircle2, Download, PlusSquare, RefreshCw, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall, useServiceWorkerStatus } from '../pwa/usePWAInstall';
import { useApp } from '../state/AppContext';
import { COPY } from '../utils/i18n';
import { isNativeApp } from '../utils/nativeBridge';

interface PWAInstallButtonProps {
  variant?: 'drawer' | 'card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'drawer',
  className = '',
}) => {
  const { activeLanguage } = useApp();
  const copy = COPY[activeLanguage];
  const isEn = activeLanguage === 'en';
  const nativeAndroid = isNativeApp();
  const { isInstallable, canTriggerNativePrompt, isInstalled, isIOS, promptInstall } =
    usePWAInstall();
  const { registered, offlineReady, needRefresh, applyUpdate } = useServiceWorkerStatus();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const handleInstallClick = async () => {
    if (canTriggerNativePrompt) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (variant === 'drawer') {
    if (nativeAndroid || isInstalled || !isInstallable) {
      if (!nativeAndroid && needRefresh) {
        return (
          <button
            type="button"
            onClick={applyUpdate}
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className={`w-full min-h-[42px] px-3 rounded-xl text-sm font-medium flex items-center gap-3 m3-transition m3-pressable hover:opacity-95 ${className}`}
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span className="truncate">{copy.reloadNewVersion}</span>
          </button>
        );
      }
      return null;
    }

    return (
      <>
        <button
          type="button"
          onClick={handleInstallClick}
          style={{
            backgroundColor: 'var(--md-primary-container)',
            color: 'var(--md-on-primary-container)',
          }}
          className={`w-full min-h-[42px] px-3 rounded-xl text-sm font-medium flex items-center gap-3 m3-transition m3-pressable hover:opacity-95 ${className}`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="truncate">{copy.installApp}</span>
        </button>
        {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} isEn={isEn} />}
      </>
    );
  }

  return (
    <div
      style={{
        backgroundColor: 'var(--md-surface-container)',
        borderColor: 'var(--md-outline-variant)',
      }}
      className={`rounded-2xl border p-3.5 space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Smartphone
            style={{ color: 'var(--md-primary)' }}
            className="w-4 h-4 shrink-0"
          />
          <span className="text-xs sm:text-sm font-semibold truncate">
            {nativeAndroid ? copy.nativeApkLabel : copy.pwaLabel}
          </span>
        </div>
        <span
          style={{
            backgroundColor:
              nativeAndroid || registered
                ? 'var(--md-success-container)'
                : 'var(--md-surface-container-high)',
            color:
              nativeAndroid || registered
                ? 'var(--md-on-success-container)'
                : 'var(--md-on-surface-variant)',
          }}
          className="px-2 py-0.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
        >
          {(nativeAndroid || registered) && <CheckCircle2 className="w-3 h-3" />}
          {nativeAndroid
            ? 'Native APK'
            : offlineReady
              ? 'Offline Ready'
              : registered
                ? 'SW Active'
                : 'Initializing'}
        </span>
      </div>

      {nativeAndroid ? (
        <div
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="text-xs"
        >
          {copy.nativeApkDesc}
        </div>
      ) : isInstalled ? (
        <div
          style={{ color: 'var(--md-on-surface-variant)' }}
          className="text-xs flex items-center justify-between gap-2"
        >
          <span>
            {isEn
              ? 'Installed on device (Standalone Mode)'
              : 'Terpasang di perangkat (Mode Standalone)'}
          </span>
          {needRefresh && (
            <button
              type="button"
              onClick={applyUpdate}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[34px] px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 shrink-0 m3-transition m3-pressable"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{copy.reloadNewVersion}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs leading-relaxed">
            {canTriggerNativePrompt
              ? isEn
                ? 'Ready to install to your home screen as an Android/Desktop app.'
                : 'Siap dipasang ke layar utama sebagai aplikasi Android/Desktop.'
              : isIOS
                ? isEn
                  ? 'Install via Safari Share menu -> Add to Home Screen.'
                  : 'Pasang melalui menu Share Safari -> Add to Home Screen.'
                : isEn
                  ? 'Manifest & Service Worker active. In Chrome, open ⋮ menu and select Install app.'
                  : 'Manifest & Service Worker aktif. Di Android Chrome, buka menu ⋮ lalu pilih Install app.'}
          </span>
          {(canTriggerNativePrompt || isIOS) && (
            <button
              type="button"
              onClick={handleInstallClick}
              style={{
                backgroundColor: 'var(--md-primary)',
                color: 'var(--md-on-primary)',
              }}
              className="min-h-[38px] px-4 rounded-full text-xs font-medium inline-flex items-center gap-1.5 shrink-0 m3-transition m3-pressable hover:opacity-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{copy.installApp}</span>
            </button>
          )}
        </div>
      )}

      {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} isEn={isEn} />}
    </div>
  );
};

const IOSInstallModal: React.FC<{ onClose: () => void; isEn: boolean }> = ({ onClose, isEn }) => (
  <div
    style={{ backgroundColor: 'var(--md-scrim)' }}
    className="fixed inset-0 z-50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
  >
    <div
      style={{
        backgroundColor: 'var(--md-surface-container-low)',
        borderColor: 'var(--md-outline-variant)',
        color: 'var(--md-on-surface)',
      }}
      className="w-full max-w-sm rounded-3xl border p-6 space-y-4 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base">Install NawakAi</h3>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs mt-0.5">
            {isEn
              ? 'Follow these steps in Safari on iOS:'
              : 'Ikuti langkah berikut di browser Safari iOS:'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close install guide' : 'Tutup panduan instalasi'}
          className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center nawak-row-interactive"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <ol className="space-y-3 text-sm">
        <li className="flex items-center gap-3">
          <span
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0"
          >
            <Share className="w-4 h-4" />
          </span>
          <span>
            {isEn
              ? 'Tap the Share button in Safari menu bar'
              : 'Ketuk tombol Share di bilah menu Safari'}
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span
            style={{
              backgroundColor: 'var(--md-primary-container)',
              color: 'var(--md-on-primary-container)',
            }}
            className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0"
          >
            <PlusSquare className="w-4 h-4" />
          </span>
          <span>
            {isEn
              ? 'Select Add to Home Screen then tap Add'
              : 'Pilih Add to Home Screen lalu ketuk Add'}
          </span>
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        style={{
          backgroundColor: 'var(--md-primary)',
          color: 'var(--md-on-primary)',
        }}
        className="w-full min-h-[44px] rounded-2xl text-sm font-medium m3-transition m3-pressable"
      >
        {isEn ? 'Got it' : 'Mengerti'}
      </button>
    </div>
  </div>
);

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
