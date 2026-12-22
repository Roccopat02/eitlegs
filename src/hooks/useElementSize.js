// Mide un elemento y avisa cuando cambia de tamaño (ResizeObserver).
//
// useRef guarda un valor que persiste entre dibujos sin provocar uno nuevo.
// Acá lo usamos para tener una referencia al elemento del DOM: se pasa como
// ref={...} en el JSX y React deja el nodo en ref.current.

import { useEffect, useRef, useState } from 'react'

export function useElementSize() {
  const ref = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      )
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, size]
}
