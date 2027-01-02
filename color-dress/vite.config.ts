import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/color-dress/'

export default defineConfig({
  base: BASE,
  server: { port: 5184, strictPort: true },
  build: { outDir: '../dist/color-dress', emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Small enough to store everything up front, so one visit is enough to play offline.
      workbox: { globPatterns: ['**/*.{js,css,html,png,webp}'] },
      manifest: {
        id: BASE,
        start_url: BASE,
        scope: BASE,
        name: 'プリンセスの いろまぜドレス',
        short_name: 'いろまぜ',
        description: 'しずくを分けて色を混ぜ、ドレスを見本どおりに染める、小さな子ども向けのゲーム',
        lang: 'ja',
        theme_color: '#ffe6f0',
        background_color: '#fff4ee',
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
