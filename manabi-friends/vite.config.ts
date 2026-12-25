import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

// Shown on the parent screen (docs/functional-design.md F-12) so "is this phone running the
// latest deploy?" has an answer. GitHub Actions provides the commit; locally, ask git.
function appVersion(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return 'unknown'
  }
}

// https://vite.dev/config/
// GitHub Pages serves this repo at https://<user>.github.io/kids-study-app/, not the
// domain root, so every asset URL needs this prefix — import.meta.env.BASE_URL already
// threads it through everywhere in the app that builds an image/audio path.
const BASE = '/kids-study-app/'

export default defineConfig({
  base: BASE,
  build: { outDir: '../dist', emptyOutDir: true },
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-icon.png', 'fonts/*.woff2'],
      workbox: {
        // Every other app of this repo is published inside this one's URL scope. Without these
        // two lines this worker would answer their pages with まなびフレンズ and delete their
        // offline files on every update (README.md「同じサイトに置くための決まり」). Naming this
        // app's own page, not the others, means a new app needs no change here.
        navigateFallbackAllowlist: [new RegExp(`^${BASE}(index\\.html)?(\\?|$)`)],
        cleanupOutdatedCaches: false,
        // Pictures and recorded speech (~850MB in all) are far too big to download up front,
        // so each file is kept on the phone the first time it is used — enough for "once
        // played, works offline" (docs/functional-design.md F-15). The app's own JS/CSS/HTML
        // and the font are precached as usual.
        runtimeCaching: [
          {
            // A RegExp, not a function: the pattern is written into sw.js as-is, so it can't
            // refer to BASE at run time.
            urlPattern: new RegExp(`^https?://[^/]+${BASE}images/`),
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 4000, purgeOnQuotaError: true },
            },
          },
          {
            urlPattern: new RegExp(`^https?://[^/]+${BASE}audio/`),
            handler: 'CacheFirst',
            options: {
              cacheName: 'audio',
              cacheableResponse: { statuses: [200] },
              // <audio> elements ask for byte ranges; this answers them from the cached file.
              rangeRequests: true,
              expiration: { maxEntries: 8000, purgeOnQuotaError: true },
            },
          },
        ],
      },
      manifest: {
        name: 'まなびフレンズ / Manabi Friends',
        short_name: 'まなびフレンズ',
        description: '算数・英語・ことば・考える力を、キャラクターと遊びながら養う子ども向け学習アプリ',
        theme_color: '#ff8fc7',
        background_color: '#ffe9f4',
        display: 'standalone',
        // Portrait only — the app is built for a parent's phone held upright (docs/architecture.md).
        orientation: 'portrait',
        icons: [
          {
            src: 'pwa-icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})
