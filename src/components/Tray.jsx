// Franja inferior: escaleras retiradas a la izquierda y mazo a la derecha.

import { TOTAL_RUNS, isRed } from '../game/cards.js'
import Suit from './Suit.jsx'

export default function Tray({ completed, dealsLeft, onDeal }) {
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
