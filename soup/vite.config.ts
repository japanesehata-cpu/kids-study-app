import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from まなびフレンズ and おとぎパズル, published inside the same site. Built
// last, because まなびフレンズ's build empties dist/ (soup/docs/architecture.md「同じサイトに
// 置くための条件」).
const BASE = '/kids-study-app/soup/'

export default defineConfig({
  base: BASE,
  server: { port: 5176, strictPort: true },
  build: { outDir: '../dist/soup', emptyOutDir: true },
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
        name: 'まほうの スープやさん',
        short_name: 'スープやさん',
        description: '材料をお鍋に入れてまぜ、どんな動物が出てくるかを楽しむ、小さな子ども向けのゲーム',
        lang: 'ja',
        theme_color: '#ffd9e8',
        background_color: '#fff1f7',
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
