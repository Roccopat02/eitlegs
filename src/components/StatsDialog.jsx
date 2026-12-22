// Estadísticas y récords por dificultad, con un botón para borrar todo
// (que pide confirmación antes).

import { Fragment, useState } from 'react'
import { DIFFICULTY_NAMES } from './difficulties.js'
import { formatTime } from './format.js'
import Modal from './Modal.jsx'
import { DIFFICULTY_IDS, winRate } from '../game/stats.js'

const orDash = (value, format = String) => (value === null ? '—' : format(value))

export default function StatsDialog({ stats, initialDifficulty, onClear, onClose }) {
  const [difficulty, setDifficulty] = useState(initialDifficulty ?? 'easy')
  const [confirming, setConfirming] = useState(false)
  const record = stats.byDifficulty[difficulty]

  const rows = [
    ['Jugadas', record.played],
    ['Ganadas', record.won],
    ['Porcentaje', `${winRate(record)}%`],
    ['Racha actual', record.streak],
    ['Mejor racha', record.bestStreak],
    ['Mejor puntaje', orDash(record.bestScore)],
    ['Mejor tiempo', orDash(record.bestTime, formatTime)],
    ['Menos movimientos', orDash(record.fewestMoves)],
  ]

  const clear = () => {
    onClear()
    setConfirming(false)
  }

  return (
    <Modal title="Estadísticas" onClose={confirming ? () => setConfirming(false) : onClose}>
      <div className="tabs" role="group" aria-label="Dificultad">
        {DIFFICULTY_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={`btn btn--tab${id === difficulty ? ' is-current' : ''}`}
            aria-pressed={id === difficulty}
            onClick={() => setDifficulty(id)}
          >
            {DIFFICULTY_NAMES[id]}
          </button>
        ))}
      </div>

      {/* Fragment (<>…</>) agrupa sin agregar una etiqueta; con key hay que escribirlo completo. */}
      <dl className="win-stats">
        {rows.map(([label, value]) => (
          <Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>

      {confirming ? (
        <div className="confirm">
          <p className="modal__warning">¿Borrar las estadísticas de las tres dificultades? No se puede deshacer.</p>
          <div className="modal__actions">
            <button type="button" className="btn" onClick={() => setConfirming(false)} autoFocus>
              Cancelar
            </button>
            <button type="button" className="btn btn--danger" onClick={clear}>
              Sí, borrar
            </button>
          </div>
        </div>
      ) : (
        <div className="modal__actions">
          <button type="button" className="btn btn--danger" onClick={() => setConfirming(true)}>
            Borrar todo
          </button>
          <button type="button" className="btn" onClick={onClose} autoFocus>
            Listo
          </button>
        </div>
      )}
    </Modal>
  )
}
