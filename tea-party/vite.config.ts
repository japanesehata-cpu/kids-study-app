import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/tea-party/'

export default defineConfig({
  base: BASE,
  server: { port: 5177, strictPort: true },
  build: { outDir: '../dist/tea-party', emptyOutDir: true },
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
        name: 'プリンセスの おちゃかい',
        short_name: 'おちゃかい',
        description: 'お客さんのほしい数だけおやつを運び、楽しい変身を見る、小さな子ども向けのゲーム',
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
