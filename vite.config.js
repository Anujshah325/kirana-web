import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Smart Local Commerce',
        short_name: 'Smart Commerce',
        description: 'Shop from local stores, or run your shop: catalog, orders and sales.',
        theme_color: '#C1121F',
        background_color: '#FFFFFF',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Only the static app shell (JS/CSS/icons) is cached for
        // offline loading. API calls are never cached here, so orders,
        // catalog, and sales data always come fresh from the backend.
        runtimeCaching: [],
      },
    }),
  ],
  server: {
    // Listen on 0.0.0.0, not just localhost, so a phone on the same
    // Wi-Fi network can open the dev server via your computer's LAN IP.
    host: true,
    port: 5173,
  },
});
