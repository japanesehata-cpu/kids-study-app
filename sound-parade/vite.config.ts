import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/sound-parade/'

export default defineConfig({
  base: BASE,
  server: { port: 5182, strictPort: true },
  build: { outDir: '../dist/sound-parade', emptyOutDir: true },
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
        name: 'おとの パレード',
        short_name: 'パレード',
        description: '動物に楽器を持たせて並べると、並び順が曲になって行進する、小さな子ども向けの音遊び',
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
