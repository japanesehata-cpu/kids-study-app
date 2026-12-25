import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from まなびフレンズ, published inside its site. Built after it, because that
// build empties dist/ (games/docs/architecture.md「同居するための条件」).
const BASE = '/kids-study-app/games/'

export default defineConfig({
  base: BASE,
  server: { port: 5174, strictPort: true },
  build: { outDir: '../dist/games', emptyOutDir: true },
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
        name: 'おとぎパズル',
        short_name: 'おとぎパズル',
        description: '妖精・プリンセス・動物と遊ぶ、子ども向けのパズルゲーム集',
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
