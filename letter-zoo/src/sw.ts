/// <reference lib="webworker" />
import { cacheNames, clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, getCacheKeyForURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] }

const files = self.__WB_MANIFEST
const AT_ONCE = 8

/* Workbox fetches the files of a new version one after another. With hundreds of pictures and
 * voices that is half a minute on a phone, and an app closed before then stays on the old
 * version. This runs beside it, several files at a time and from the other end of the list;
 * Workbox skips what is already kept, and still decides whether the version is complete. */
async function fetchTogether(): Promise<void> {
  const cache = await caches.open(cacheNames.precache)
  const left = [...files]
  const work = async () => {
    for (let file = left.pop(); file; file = left.pop()) {
      const key = getCacheKeyForURL(file.url)
      if (!key || (await cache.match(key))) continue
      const response = await fetch(file.url, { cache: 'reload', credentials: 'same-origin' })
      if (response.ok) await cache.put(key, response)
    }
  }
  // A file that fails here is left to Workbox.
  await Promise.allSettled(Array.from({ length: AT_ONCE }, work))
}

self.addEventListener('install', (event) => event.waitUntil(fetchTogether()))
self.skipWaiting()
clientsClaim()
precacheAndRoute(files)
cleanupOutdatedCaches()
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))
