import { registerSW } from 'virtual:pwa-register';

const SW_CHECK_INTERVAL_MS = 30 * 60 * 1000;

export function initSilentAutoUpdateSW(): void {
  if (typeof window === 'undefined') return;

  const controlled =
    'serviceWorker' in navigator && Boolean(navigator.serviceWorker.controller);

  window.__NAWAK_SW_STATE__ = {
    registered: controlled,
    offlineReady: controlled,
    needRefresh: false,
    swUrl: null,
  };

  const emitSWState = () => {
    window.dispatchEvent(new CustomEvent('nawak-sw-state'));
  };

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      window.__NAWAK_SW_STATE__ = {
        ...(window.__NAWAK_SW_STATE__ ?? {
          registered: true,
          offlineReady: true,
          swUrl: null,
        }),
        registered: true,
        needRefresh: true,
      };
      emitSWState();
      // Silent Auto-Update: warm updated SW without intrusive UI popups;
      // new bundle claims clients automatically on next navigation/session.
      try {
        void updateSW(false);
      } catch {
        // Ignore silent SW refresh failures
      }
    },
    onOfflineReady() {
      window.__NAWAK_SW_STATE__ = {
        ...(window.__NAWAK_SW_STATE__ ?? {
          registered: true,
          needRefresh: false,
          swUrl: null,
        }),
        registered: true,
        offlineReady: true,
      };
      emitSWState();
    },
    onRegisteredSW(swUrl, registration) {
      window.__NAWAK_SW_STATE__ = {
        ...(window.__NAWAK_SW_STATE__ ?? {
          offlineReady: Boolean(registration?.active),
          needRefresh: false,
        }),
        registered: true,
        offlineReady:
          window.__NAWAK_SW_STATE__?.offlineReady || Boolean(registration?.active),
        swUrl,
      };
      emitSWState();

      if (registration) {
        const triggerIdleUpdateCheck = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
          registration.update().catch(() => {});
        };
        window.setInterval(triggerIdleUpdateCheck, SW_CHECK_INTERVAL_MS);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            triggerIdleUpdateCheck();
          }
        });
      }
    },
  });

  window.__NAWAK_UPDATE_SW__ = () => updateSW(true);
}
