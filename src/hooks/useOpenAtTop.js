// Las ventanas y pantallas se abren mostrando su principio, aunque el foco
// vaya a un botón de abajo (como "Listo"): al enfocarlo, el navegador
// desplaza la ventana hasta él.
//
// useLayoutEffect corre después de que React aplica el autoFocus de los
// botones de adentro y antes de que el navegador pinte: así nunca se ve la
// ventana desplazada.

import { useLayoutEffect, useRef } from 'react'

/** Devuelve una ref para el elemento que se desplaza (el que tiene overflow: auto). */
export function useOpenAtTop() {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = 0
  }, [])
  return ref
}
