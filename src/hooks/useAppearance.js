// Madera de la mesa y color del dorso elegidos, guardados en localStorage.
// Cambiarlos no toca la partida: solo cambian dos atributos del contenedor
// principal (data-wood y data-back), y con ellos el CSS que se aplica.

import { useEffect, useState } from 'react'
import { readAppearance } from '../styles/appearance.js'
import { loadAppearance, saveAppearance } from './storage.js'

/** Devuelve [apariencia, cambiar], donde cambiar({ wood }) o cambiar({ back }) cambia una sola cosa. */
export function useAppearance() {
  // Pasarle una función a useState hace que se lea una sola vez, al empezar.
  const [appearance, setAppearance] = useState(() => loadAppearance())

  useEffect(() => {
    saveAppearance(appearance)
  }, [appearance])

  const change = (patch) => setAppearance((current) => readAppearance({ ...current, ...patch }))

  return [appearance, change]
}
