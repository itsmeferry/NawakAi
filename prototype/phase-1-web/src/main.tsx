import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import './pwa/usePWAInstall';

if (typeof window !== 'undefined') {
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
    },
  });

  window.__NAWAK_UPDATE_SW__ = () => updateSW(true);
}

createRoot(document.getElementById('root')!).render(<App />);

