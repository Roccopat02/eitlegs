// Celebración al ganar: la mesa se ilumina, suben unas chispas doradas y
// aparece el título. Es decorativa: no tapa los toques y se va sola.

import { useEffect } from 'react'

const SPARKS = 28
const DURATION_MS = 3400

export default function Celebration({ onDone }) {
  useEffect(() => {
    const timer = setTimeout(onDone, DURATION_MS)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div className="celebration" aria-hidden="true">
      <span className="celebration__glow" />
      {Array.from({ length: SPARKS }, (_, i) => (
        <i
          key={i}
          className="celebration__piece"
          // Variables CSS por chispa: dónde nace (de 0 a 1 a lo ancho), cuándo y cuánto mide.
          style={{ '--x': ((i * 37) % SPARKS) / SPARKS, '--delay': `${(i % 7) * 140}ms`, '--size': i % 3 }}
        />
      ))}
      <p className="celebration__text">
        <span className="celebration__title">¡Ganaste!</span>
        <span className="celebration__sub">8 de 8 escaleras completas</span>
      </p>
    </div>
  )
}
