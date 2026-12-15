import type { CapacitorConfig } from '@capacitor/cli';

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
      resize: 'native',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
