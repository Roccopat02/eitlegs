// Franja inferior: escaleras retiradas a la izquierda, el botón de sonido y el
// mazo a la derecha.

import { TOTAL_RUNS, isRed } from '../game/cards.js'
import Suit from './Suit.jsx'

/** Parlante dibujado en una grilla de 10 × 8, con ondas o con una cruz. */
function SoundIcon({ muted }) {
  return (
    <svg className="sound-icon" viewBox="0 0 10 8" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M0 3h2v2H0zM2 2h1v4H2zM3 1h1v6H3zM4 0h1v8H4z" fill="currentColor" />
      {muted ? (
        <path d="M6 2h1v1H6zM9 2h1v1H9zM7 3h2v2H7zM6 5h1v1H6zM9 5h1v1H9z" fill="currentColor" />
      ) : (
        <path d="M6 3h1v2H6zM8 1h1v1H8zM9 2h1v4H9zM8 6h1v1H8z" fill="currentColor" />
      )}
    </svg>
  )
}

export default function Tray({ completed, dealsLeft, onDeal, muted, onToggleMuted }) {
  const slots = Array.from({ length: TOTAL_RUNS }, (_, i) => completed[i] ?? null)

  return (
    <footer className="tray">
      <ol className="tray__runs" aria-label={`Escaleras completas: ${completed.length} de ${TOTAL_RUNS}`}>
        {slots.map((suit, i) => (
          <li key={i} className={`mini${suit ? ` mini--run ${isRed(suit) ? 'is-red' : 'is-black'}` : ' mini--empty'}`}>
            {suit && (
              <>
                <span className="mini__rank" aria-hidden="true">K</span>
                <Suit suit={suit} className="mini__suit" />
              </>
            )}
          </li>
        ))}
      </ol>

      <button
        type="button"
        className="btn btn--icon"
        onClick={onToggleMuted}
        aria-pressed={muted}
        aria-label="Silenciar"
        title={muted ? 'Sonido apagado' : 'Sonido encendido'}
      >
        <SoundIcon muted={muted} />
      </button>

      <button
        type="button"
        className="stock"
        onClick={onDeal}
        disabled={dealsLeft === 0}
        aria-label={dealsLeft > 0 ? `Repartir. Quedan ${dealsLeft} repartos` : 'No quedan repartos'}
      >
        {dealsLeft === 0 && <span className="mini mini--empty" />}
        {Array.from({ length: dealsLeft }, (_, i) => (
          <span key={i} className="mini mini--back" />
        ))}
      </button>
    </footer>
  )
}
