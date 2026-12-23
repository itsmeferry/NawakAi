import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface NawakSWStatus {
  registered: boolean;
  offlineReady: boolean;
  needRefresh: boolean;
  swUrl: string | null;
}

declare global {
  interface Window {
    __NAWAK_DEFERRED_INSTALL__?: BeforeInstallPromptEvent | null;
    __NAWAK_SW_STATE__?: NawakSWStatus;
    __NAWAK_UPDATE_SW__?: () => Promise<void>;
  }
}

// Capture beforeinstallprompt early, even before React hydrates or splash finishes
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__NAWAK_DEFERRED_INSTALL__ = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new CustomEvent('nawak-install-prompt-changed'));
  });

  window.addEventListener('appinstalled', () => {
    window.__NAWAK_DEFERRED_INSTALL__ = null;
    window.dispatchEvent(new CustomEvent('nawak-install-prompt-changed'));
  });
}

function checkStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    Boolean((window.navigator as { standalone?: boolean }).standalone)
  );
}

function checkIOS(): boolean {
  if (typeof window === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as { MSStream?: unknown }).MSStream;
}

export function usePWAInstall() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__NAWAK_DEFERRED_INSTALL__ ?? null : null
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(checkStandalone);
  const [isIOS] = useState<boolean>(checkIOS);

  useEffect(() => {
    const syncPrompt = () => {
      setInstallPrompt(window.__NAWAK_DEFERRED_INSTALL__ ?? null);
    };

    const handleInstalled = () => {
      window.__NAWAK_DEFERRED_INSTALL__ = null;
      setInstallPrompt(null);
      setIsInstalled(true);
    };

    const displayModeMq = window.matchMedia('(display-mode: standalone)');
    const handleDisplayMode = (e: MediaQueryListEvent) => {
      if (e.matches) setIsInstalled(true);
    };

    window.addEventListener('nawak-install-prompt-changed', syncPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    displayModeMq.addEventListener('change', handleDisplayMode);

    return () => {
      window.removeEventListener('nawak-install-prompt-changed', syncPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
      displayModeMq.removeEventListener('change', handleDisplayMode);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = installPrompt ?? window.__NAWAK_DEFERRED_INSTALL__ ?? null;
    if (!promptEvent) return 'unavailable';

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      window.__NAWAK_DEFERRED_INSTALL__ = null;
      setInstallPrompt(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      return outcome;
    } catch {
      return 'unavailable';
    }
  }, [installPrompt]);

  const canTriggerNativePrompt = Boolean(installPrompt);
  const isInstallable = canTriggerNativePrompt || (isIOS && !isInstalled);

  return {
    isInstallable,
    canTriggerNativePrompt,
    isInstalled,
    isIOS,
    promptInstall,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function useServiceWorkerStatus() {
  const [status, setStatus] = useState<NawakSWStatus>(() => {
    if (typeof window !== 'undefined' && window.__NAWAK_SW_STATE__) {
      return window.__NAWAK_SW_STATE__;
    }
    const controlled =
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      Boolean(navigator.serviceWorker.controller);
    return {
      registered: controlled,
      offlineReady: controlled,
      needRefresh: false,
      swUrl: null,
    };
  });

  useEffect(() => {
    const sync = () => {
      if (window.__NAWAK_SW_STATE__) {
        setStatus({ ...window.__NAWAK_SW_STATE__ });
      }
    };
    window.addEventListener('nawak-sw-state', sync);
    sync();
    return () => window.removeEventListener('nawak-sw-state', sync);
  }, []);

  const applyUpdate = useCallback(async () => {
    if (window.__NAWAK_UPDATE_SW__) {
      await window.__NAWAK_UPDATE_SW__();
    } else {
      window.location.reload();
    }
  }, []);

  return { ...status, applyUpdate };
}
