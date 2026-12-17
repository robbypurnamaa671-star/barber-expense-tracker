import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.barberexpensetracker.app',
  appName: 'Barber Expense Tracker',
  webDir: 'dist',
  plugins: {
    SystemBars: {
      // Edge-to-edge WebView; the UI pads itself with env(safe-area-inset-*).
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DARK',
    },
  },
  android: {
    // Keep the WebView strictly local: no remote server URL, no mixed content.
    allowMixedContent: false,
  },
};

export default config;
