import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/rainbow-path/'

export default defineConfig({
  base: BASE,
  server: { port: 5179, strictPort: true },
  build: { outDir: '../dist/rainbow-path', emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Small enough to store everything up front, so one visit is enough to play offline.
      workbox: { globPatterns: ['**/*.{js,css,html,png,webp,wav}'] },
      manifest: {
        id: BASE,
        start_url: BASE,
        scope: BASE,
        name: 'にじの みちづくり',
        short_name: 'にじの みち',
        description: '虹のかけらを回して道をつなぎ、ユニコーンをお城まで走らせる、子ども向けのパズル',
        lang: 'ja',
        theme_color: '#d8ecfb',
        background_color: '#f3f9ff',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
