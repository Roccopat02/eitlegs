// Opciones del juego (ver options.js), guardadas en localStorage.

import { useEffect, useState } from 'react'
import { readOptions } from './options.js'
import { loadOptions, saveOptions } from './storage.js'

/** Devuelve [opciones, cambiar], donde cambiar({ volume: 40 }) cambia solo eso. */
export function useOptions() {
  const [options, setOptions] = useState(() => loadOptions())

  useEffect(() => {
    saveOptions(options)
  }, [options])

  const change = (patch) => setOptions((current) => readOptions({ ...current, ...patch }))

  return [options, change]
}
