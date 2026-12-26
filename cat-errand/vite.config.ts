import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/cat-errand/'

export default defineConfig({
  base: BASE,
  server: { port: 5181, strictPort: true },
  build: { outDir: '../dist/cat-errand', emptyOutDir: true },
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
        name: 'こねこの おつかい まほう',
        short_name: 'こねこ おつかい',
        description: '魔法のカードを順に並べて、こねこを歩かせ、おともだちへ届け物をする、子ども向けのパズル',
        lang: 'ja',
        theme_color: '#e4f4d4',
        background_color: '#f6fbee',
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
