import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vuetify({ autoImport: true }),
    vueDevTools(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // Les adresses /api/ ne sont pas des pages : elles ne doivent jamais retomber sur index.html
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // Lecture hors ligne : réseau d'abord, puis la dernière réponse en cache
            urlPattern: ({ url }) => url.pathname.startsWith('/api/recettes') || url.pathname === '/api/me',
            handler: 'NetworkFirst',
            method: 'GET',
            options: {
              cacheName: 'api-donnees', // même nom dans core/auth/session.ts (purge à la déconnexion)
              networkTimeoutSeconds: 4,
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 200 },
            },
          },
        ],
      },
      manifest: {
        name: 'Cakemel',
        short_name: 'Cakemel',
        description: 'Mon livre de recettes',
        lang: 'fr',
        display: 'standalone',
        start_url: '/',
        theme_color: '#7B2D8B',
        background_color: '#FFF1E3',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  server: {
    // En développement, l'API est servie par `wrangler dev` (npm run dev:api)
    proxy: { '/api': 'http://localhost:8787' },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
