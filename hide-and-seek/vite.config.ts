import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/hide-and-seek/'

export default defineConfig({
  base: BASE,
  server: { port: 5180, strictPort: true },
  build: { outDir: '../dist/hide-and-seek', emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Small enough to store everything up front, so one visit is enough to play offline.
      workbox: { globPatterns: ['**/*.{js,css,html,png,webp,m4a}'] },
      manifest: {
        id: BASE,
        start_url: BASE,
        scope: BASE,
        name: 'もりの かくれんぼ',
        short_name: 'かくれんぼ',
        description: '耳やしっぽを手がかりに、だれが隠れているかを考えて見つける、小さな子ども向けのかくれんぼ',
        lang: 'ja',
        theme_color: '#dff3d8',
        background_color: '#f1faec',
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
