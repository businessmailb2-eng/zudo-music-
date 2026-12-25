import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.zudo.music',
  appName: 'ZUDO MUSIC',
  webDir: 'dist',
  backgroundColor: '#06050A',
  android: {
    backgroundColor: '#06050A',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
