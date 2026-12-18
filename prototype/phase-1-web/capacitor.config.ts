import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const config: CapacitorConfig = {
  appId: 'com.nawakai.fsw',
  appName: 'NawakAi',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    path: '../..',
  },
  plugins: {
    Keyboard: {
      resize: KeyboardResize.Native,
      resizeOnFullScreen: true,
    },
  },
};

export default config;
