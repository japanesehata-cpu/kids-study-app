import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/going-home/'

export default defineConfig({
  base: BASE,
  server: { port: 5183, strictPort: true },
  build: { outDir: '../dist/going-home', emptyOutDir: true },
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
        name: 'おうちへ かえろう',
        short_name: 'おうちへ',
        description: '道具の使い道を考えて、子ねこをおうちまで帰す、小さな子ども向けのゲーム',
        lang: 'ja',
        theme_color: '#d6effb',
        background_color: '#eaf7fd',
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
