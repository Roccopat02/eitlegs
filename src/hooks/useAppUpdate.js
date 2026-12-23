// Juego sin conexión y versiones nuevas: registra el service worker (solo en
// la versión compilada; en desarrollo no se usa, para no servir archivos
// viejos) y avisa cuando hay una versión nueva lista (ver src/offline/register.js).

import { useEffect, useState } from 'react'
import { registerServiceWorker } from '../offline/register.js'

/** true cuando hay una versión nueva del juego esperando para usarse. */
export function useAppUpdate() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!import.meta.env.PROD) return
    // Después de cargar la página, para no competir con lo que hace falta para empezar.
    const start = () => registerServiceWorker(`${import.meta.env.BASE_URL}sw.js`, () => setReady(true))
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
  }, [])

  return ready
}
