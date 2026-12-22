// Estilo elegido, guardado en localStorage. Si no hay nada guardado, o lo
// guardado no es un estilo conocido, usa el estilo por defecto.

import { useEffect, useState } from 'react'
import { DEFAULT_THEME, isTheme } from '../themes/themes.js'

const STORAGE_KEY = 'spider-retro:theme'

function readTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return isTheme(saved) ? saved : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME // localStorage bloqueado (modo privado, permisos)
  }
}

export function useTheme() {
  // Pasarle una función a useState hace que se lea una sola vez, al empezar.
  const [theme, setTheme] = useState(readTheme)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Sin lugar o sin permiso: el estilo sigue andando, solo no se recuerda.
    }
  }, [theme])

  const chooseTheme = (id) => {
    if (isTheme(id)) setTheme(id)
  }

  return [theme, chooseTheme]
}
