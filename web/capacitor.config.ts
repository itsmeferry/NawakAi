import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const config: CapacitorConfig = {
  appId: 'com.nawakai.fsw',
  appName: 'NawakAi',
  webDir: 'dist',
  // Warna dasar splash Burgundy Klasik resmi (bg[2]) — bukan hitam polos,
  // selaras windowBackground Android #2B060E agar cold launch tidak kedip.
  backgroundColor: '#2B060E',
  server: {
    androidScheme: 'https',
  },
  android: {
    path: '../',
  },
  plugins: {
    Keyboard: {
      resize: KeyboardResize.Native,
    },
  },
};

export default config;
