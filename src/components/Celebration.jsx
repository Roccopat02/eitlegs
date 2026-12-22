// Celebración al ganar. El mismo dibujo para los cuatro estilos: un puñado de
// piezas y unos textos. Cada CSS de src/themes/ decide qué se ve y cómo se
// mueve (chispas de píxeles, ventanitas en cascada, líneas de comando o rayos
// de neón). Es decorativa: no tapa los toques y se va sola.

import { useEffect } from 'react'

const PIECES = 24
const DURATION_MS = 3200

export default function Celebration({ onDone }) {
  useEffect(() => {
    const timer = setTimeout(onDone, DURATION_MS)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div className="celebration" aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => (
        <i
          key={i}
          className="celebration__piece"
          // Variables CSS por pieza: su número, su ángulo y un tamaño de 0 a 2.
          style={{ '--i': i, '--angle': `${(i * 360) / PIECES}deg`, '--size': i % 3 }}
        />
      ))}
      <p className="celebration__text">
        <span className="celebration__cmd">&gt; spider --verificar</span>
        <span className="celebration__title">¡Ganaste!</span>
        <span className="celebration__sub">8/8 escaleras completas</span>
      </p>
    </div>
  )
}
