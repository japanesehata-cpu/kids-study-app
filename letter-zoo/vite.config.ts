import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// A separate app from the others, published inside the same site
// (README.md「同じサイトに置くための決まり」).
const BASE = '/kids-study-app/letter-zoo/'

export default defineConfig({
  base: BASE,
  server: { port: 5178, strictPort: true },
  build: { outDir: '../dist/letter-zoo', emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Small enough to store everything up front, so one visit is enough to play offline.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,webp,m4a}'] },
      manifest: {
        id: BASE,
        start_url: BASE,
        scope: BASE,
        name: 'もじもじ どうぶつえん',
        short_name: 'どうぶつえん',
        description: '文字をつないで、隠れている動物を日本語と英語で見つける、小さな子ども向けのゲーム',
        lang: 'ja',
        theme_color: '#d8f1e4',
        background_color: '#f2fbf6',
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
