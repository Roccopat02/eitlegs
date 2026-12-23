// Service worker: guarda todos los archivos del juego la primera vez, para
// que después ande sin conexión, y los sirve desde ahí.
//
// Este archivo no se usa tal cual: al compilar (npm run build), el plugin de
// vite.config.js reemplaza __FILES__ por la lista de archivos de esa versión
// y __VERSION__ por un número que cambia con ellos. Cuando hay una versión
// nueva, el navegador instala este service worker de nuevo y guarda los
// archivos nuevos. El nuevo queda esperando hasta que el jugador toca
// "Actualizar" (ver register.js) o cierra el juego: recién ahí se activa y
// borra los archivos viejos. Así nunca cambia el juego en medio de una partida.

const VERSION = '__VERSION__'
const FILES = __FILES__
const CACHE = `eitlegs-${VERSION}`
const scope = new URL(self.registration.scope)
const urls = FILES.map((file) => new URL(file, scope).href)

// El código se pide con "crossorigin" (con el encabezado Origin) y algunos
// servidores responden "Vary: Origin": sin ignoreVary, lo guardado no
// coincidiría con el pedido y sin conexión no se encontraría.
const MATCH = { ignoreVary: true }

self.addEventListener('install', (event) => {
  // cache: 'reload' pide cada archivo al servidor, salteando la caché común
  // del navegador: si no, la página de la versión vieja (que GitHub Pages deja
  // guardar unos minutos) podría quedar guardada con la versión nueva.
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))),
  )
})

// "Actualizar": el service worker nuevo deja de esperar y se activa.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'skip-waiting') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('eitlegs-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== scope.origin) return

  // Abrir la página (con o sin parámetros) siempre da el juego guardado.
  if (request.mode === 'navigate') {
    event.respondWith(caches.match(scope.href, MATCH).then((cached) => cached ?? fetch(request)))
    return
  }

  // El resto: primero lo guardado; si no estaba, de la red.
  event.respondWith(caches.match(request, MATCH).then((cached) => cached ?? fetch(request)))
})
