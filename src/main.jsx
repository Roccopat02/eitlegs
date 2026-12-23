import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { migrateLegacyKeys } from './hooks/storage.js'

// Antes de leer nada: lo guardado cuando el juego se llamaba "Spider retro"
// pasa a las claves de Eitlegs.
migrateLegacyKeys()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Sin conexión: el service worker (generado al compilar) guarda el juego
// completo. En desarrollo no se usa, para no servir archivos viejos.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Sin service worker el juego anda igual, solo necesita conexión.
    })
  })
}
