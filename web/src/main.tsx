import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import App from './App.tsx';
import './styles/theme-tokens.css';
import './styles/nawakai-android17-m3-expressive.css';
import './index.css';
import './styles/nawakvoice-v14.css';
import './pwa/usePWAInstall';
import { initSilentAutoUpdateSW } from './pwa/swRegister';

if (Capacitor.isNativePlatform()) {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
  }
} else {
  initSilentAutoUpdateSW();
}

createRoot(document.getElementById('root')!).render(<App />);
