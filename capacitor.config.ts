import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.89c07568083a48ae9770d812fbc9e27c',
  appName: 'fintrackprov2',
  webDir: 'dist',
  server: {
    url: 'https://89c07568-083a-48ae-9770-d812fbc9e27c.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;
