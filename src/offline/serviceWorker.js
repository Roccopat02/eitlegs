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

// En el mismo dominio puede haber otras apps (por ejemplo, otras páginas de
// usuario.github.io), y todas comparten el mismo almacenamiento de cachés.
// Por eso este service worker solo toca lo suyo: lee únicamente su propia
// caché, al actualizarse borra únicamente las que empiezan con PREFIX, y solo
// atiende pedidos de su carpeta (scope).
const PREFIX = 'eitlegs-'
const VERSION = '__VERSION__'
const FILES = __FILES__
const CACHE = `${PREFIX}${VERSION}`
const scope = new URL(self.registration.scope)
const urls = FILES.map((file) => new URL(file, scope).href)

// El código se pide con "crossorigin" (con el encabezado Origin) y algunos
// servidores responden "Vary: Origin": sin ignoreVary, lo guardado no
// coincidiría con el pedido y sin conexión no se encontraría.
const MATCH = { ignoreVary: true }

/** Busca en la caché de esta versión, nunca en las de otras apps del dominio. */
function fromCache(request) {
  return caches.open(CACHE).then((cache) => cache.match(request, MATCH))
}

/** Cachés viejas de Eitlegs: las de otras apps del dominio no se tocan. */
function oldCaches(keys) {
  return keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE)
}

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
      .then((keys) => Promise.all(oldCaches(keys).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  // Solo lo de la carpeta del juego; el resto del dominio sigue de largo.
  if (request.method !== 'GET' || !request.url.startsWith(scope.href)) return

  // Abrir la página (con o sin parámetros) siempre da el juego guardado.
  if (request.mode === 'navigate') {
    event.respondWith(fromCache(scope.href).then((cached) => cached ?? fetch(request)))
    return
  }

  // El resto: primero lo guardado; si no estaba, de la red.
  event.respondWith(fromCache(request).then((cached) => cached ?? fetch(request)))
})
