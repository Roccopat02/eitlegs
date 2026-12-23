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

// El service worker (juego sin conexión y versiones nuevas) lo registra App,
// con useAppUpdate.
