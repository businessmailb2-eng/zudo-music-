import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-maskable.svg'],
      manifest: {
        name: 'ZUDO MUSIC',
        short_name: 'ZUDO',
        description: 'Sound, refracted. A premium open-source music streaming experience.',
        theme_color: '#07060B',
        background_color: '#07060B',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        categories: ['music', 'entertainment'],
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg,woff2,png}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.audius\.co\/.*/i,
            handler: 'NetworkFirst',
            options: { cacheName: 'audius-api', expiration: { maxEntries: 60, maxAgeSeconds: 3600 } },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    host: true,
    allowedHosts: [
      'e37130cd-70e3-4406-9182-570dad5564fe--5173.westus.adcproxy.io',
      '.adcproxy.io',
    ],
    proxy: {
      '/api': {
        target: process.env.ZUDO_API ?? 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
  },
});
