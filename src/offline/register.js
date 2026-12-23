// Registro del service worker y aviso de versión nueva.
//
// Cuando se publica una versión nueva, el navegador baja el service worker
// nuevo y guarda los archivos nuevos, pero no lo activa: queda "esperando"
// (waiting) mientras haya una pestaña abierta con la versión vieja. Así la
// partida no se corta. Recién cuando el jugador toca "Actualizar" se le pide
// al nuevo que se active y la página se recarga; la partida, el tiempo y el
// historial de deshacer ya están guardados en localStorage y siguen igual.
// Si no lo toca, la versión nueva se usa la próxima vez que abra el juego.

const CHECK_EVERY_MS = 60 * 60 * 1000

let registration = null
let reloadRequested = false

/**
 * Registra el service worker (url) y llama a onUpdate() cuando hay una versión
 * nueva lista para usar. No hace nada si el navegador no tiene service workers.
 */
export function registerServiceWorker(url, onUpdate) {
  const sw = globalThis.navigator?.serviceWorker
  if (!sw) return

  // Sin service worker el juego anda igual, solo necesita conexión.
  sw.register(url, { updateViaCache: 'none' })
    .then((reg) => {
      registration = reg
      // En la primera visita no hay versión vieja: no hay nada que avisar.
      const hasOldVersion = () => sw.controller !== null
      if (reg.waiting && hasOldVersion()) onUpdate()
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && hasOldVersion()) onUpdate()
        })
      })

      // Una app instalada puede quedar abierta días: se busca una versión
      // nueva al volver a ella y, si sigue abierta, cada tanto.
      const check = () => reg.update().catch(() => {})
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) check()
      })
      setInterval(check, CHECK_EVERY_MS)
    })
    .catch(() => {})

  // Otra pestaña ya actualizó: esta sigue con la versión vieja hasta recargar,
  // así que también ofrece actualizar. En la primera visita el service worker
  // también toma el control, pero ahí no hay versión vieja.
  let hadController = sw.controller !== null
  sw.addEventListener('controllerchange', () => {
    if (reloadRequested) window.location.reload()
    else if (hadController) onUpdate()
    hadController = true
  })
}

/** Pasa a la versión nueva y recarga la página (todo lo guardado sigue). */
export function applyUpdate() {
  reloadRequested = true
  const waiting = registration?.waiting
  if (waiting) waiting.postMessage({ type: 'skip-waiting' })
  else window.location.reload() // Ya estaba activa (la activó otra pestaña).
}
