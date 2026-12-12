import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './pwa/usePWAInstall';
import { initSilentAutoUpdateSW } from './pwa/swRegister';

initSilentAutoUpdateSW();

createRoot(document.getElementById('root')!).render(<App />);
