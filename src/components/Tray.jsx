// Franja inferior: escaleras retiradas, el botón de sonido en el medio y el
// mazo. El mazo va a la derecha o a la izquierda según las opciones (eso lo
// resuelve el CSS con data-stock). El botón de sonido queda siempre en el
// mismo lugar, aunque el mazo se achique.

import { faceUrl } from '../cards/faces.js'
import { KING, TOTAL_RUNS } from '../game/cards.js'
import Icon from './Icon.jsx'

/** Cada escalera completa se muestra con su rey, con la figura del mazo. */
export default function Tray({ completed, dealsLeft, onDeal, muted, onToggleMuted, fourColor = false }) {
  const slots = Array.from({ length: TOTAL_RUNS }, (_, i) => completed[i] ?? null)

  return (
    <footer className="tray">
      <ol className="tray__runs" aria-label={`Escaleras completas: ${completed.length} de ${TOTAL_RUNS}`}>
        {slots.map((suit, i) => (
          <li key={i} className={`mini${suit ? ' mini--run' : ' mini--empty'}`}>
            {suit && <img className="mini__king" src={faceUrl({ rank: KING, suit }, fourColor)} alt="" draggable="false" />}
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
        <Icon name={muted ? 'soundOff' : 'sound'} />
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
