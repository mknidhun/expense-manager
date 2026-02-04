import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: true },
      manifest: {
        name: 'Expense Manager',
        short_name: 'Expenses',
        description: 'A local-first, hybrid expense manager.',
        start_url: '/',
        display: 'standalone',
        theme_color: '#0b172a',
        background_color: '#0b172a',
        icons: [
          {
            src: 'pwa.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}']
      }
    })
  ],
  server: {
    port: 5173,
    strictPort: true
  }
});
