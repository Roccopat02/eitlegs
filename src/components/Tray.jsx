// Franja inferior: escaleras retiradas, el botón de sonido en el medio y el
// mazo. El mazo va a la derecha o a la izquierda según las opciones (eso lo
// resuelve el CSS con data-stock). El botón de sonido queda siempre en el
// mismo lugar, aunque el mazo se achique.

import { TOTAL_RUNS, isRed } from '../game/cards.js'
import Suit from './Suit.jsx'

/** Parlante de líneas redondeadas, con ondas o tachado. */
function SoundIcon({ muted }) {
  return (
    <svg
      className="sound-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity="0.18" />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
          <path d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8" />
        </>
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
          <li
            key={i}
            className={`mini${suit ? ` mini--run suit-${suit} ${isRed(suit) ? 'is-red' : 'is-black'}` : ' mini--empty'}`}
          >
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
        className="btn btn--icon tray__sound"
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
