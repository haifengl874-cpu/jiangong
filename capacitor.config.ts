import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jiangong.app',
  appName: '监工',
  webDir: 'mobile-web',
  bundledWebRuntime: false,
  plugins: {
    StatusBar: {
      overlaysWebView: false
    }
  }
};

export default config;
