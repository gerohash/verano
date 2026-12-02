/* Service Worker de verano. — Network-First para no quedar atrapado en caché vieja. */
const CACHE_PREFIX = 'verano-pwa-'
const CACHE_NAME = `${CACHE_PREFIX}v1`
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      await Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

function shouldHandle(request) {
  if (request.method !== 'GET') return false

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return false
  if (url.pathname === '/sw.js') return false
  if (request.headers.has('range')) return false

  // Videos locales grandes: siempre red, nunca caché.
  if (/\.(mp4|webm|mov|m4v|mp3|wav)$/i.test(url.pathname)) return false

  return true
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME)

  try {
    const response = await fetch(request)

    if (response.ok && response.type === 'basic') {
      cache.put(request, response.clone()).catch(() => undefined)
    }

    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached

    if (request.mode === 'navigate') {
      const shell = await cache.match('/')
      if (shell) return shell
    }

    return new Response('Sin conexión. Volvé a intentarlo cuando tengas internet.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}

self.addEventListener('fetch', (event) => {
  if (!shouldHandle(event.request)) return
  event.respondWith(networkFirst(event.request))
})
