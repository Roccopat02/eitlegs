// Estadísticas y récords por dificultad, con un botón para borrar todo
// (que pide confirmación antes). Lo importante va en grande: el porcentaje
// de victorias con su barra, las rachas y los tres récords.

import { useState } from 'react'
import { DIFFICULTY_NAMES } from './difficulties.js'
import { formatTime } from './format.js'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import { DIFFICULTY_IDS, winRate } from '../game/stats.js'

const orDash = (value, format = String) => (value === null ? '—' : format(value))

function Tile({ icon, label, value }) {
  return (
    <div className="stat-tile">
      <span className="stat-tile__label">
        <Icon name={icon} />
        {label}
      </span>
      <span className="stat-tile__value">{value}</span>
    </div>
  )
}

/** Porcentaje de victorias en grande, con una barra y cuántas de cuántas. */
function WinRate({ record }) {
  const rate = winRate(record)
  return (
    <div className="win-rate">
      <div className="win-rate__top">
        <span className="win-rate__value">
          {rate}
          <small>%</small>
        </span>
        <span className="win-rate__detail">
          {record.won} {record.won === 1 ? 'ganada' : 'ganadas'} de {record.played} {record.played === 1 ? 'jugada' : 'jugadas'}
        </span>
      </div>
      <div className="meter" role="img" aria-label={`${rate}% de partidas ganadas`}>
        <span className="meter__fill" style={{ width: `${rate}%` }} />
      </div>
    </div>
  )
}

/** Sin partidas en esta dificultad todavía. */
function Empty({ difficulty, anyPlayed }) {
  return (
    <div className="stats-empty">
      <span className="stats-empty__icon">
        <Icon name="trophy" />
      </span>
      <p className="stats-empty__title">
        {anyPlayed ? `Todavía no jugaste en ${DIFFICULTY_NAMES[difficulty].toLowerCase()}` : 'Todavía no hay partidas'}
      </p>
      <p className="stats-empty__text">Cuando juegues, acá vas a ver cuántas ganaste, tus rachas y tus récords. ¡Suerte con la primera!</p>
    </div>
  )
}

export default function StatsDialog({ stats, initialDifficulty, onClear, onClose }) {
  const [difficulty, setDifficulty] = useState(initialDifficulty ?? 'easy')
  const [confirming, setConfirming] = useState(false)
  const record = stats.byDifficulty[difficulty]
  const anyPlayed = DIFFICULTY_IDS.some((id) => stats.byDifficulty[id].played > 0)

  const clear = () => {
    onClear()
    setConfirming(false)
  }

  return (
    <Modal title="Estadísticas" icon="stats">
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

      {record.played === 0 ? (
        <Empty difficulty={difficulty} anyPlayed={anyPlayed} />
      ) : (
        <>
          <WinRate record={record} />
          <div className="stat-tiles stat-tiles--two">
            <Tile icon="streak" label="Racha actual" value={record.streak} />
            <Tile icon="streak" label="Mejor racha" value={record.bestStreak} />
          </div>
          <h3 className="stats__subtitle">Récords</h3>
          <div className="stat-tiles stat-tiles--three">
            <Tile icon="score" label="Mejor puntaje" value={orDash(record.bestScore)} />
            <Tile icon="time" label="Mejor tiempo" value={orDash(record.bestTime, formatTime)} />
            <Tile icon="moves" label="Menos movimientos" value={orDash(record.fewestMoves)} />
          </div>
        </>
      )}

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
          {anyPlayed && (
            <button type="button" className="btn btn--danger" onClick={() => setConfirming(true)}>
              Borrar todo
            </button>
          )}
          <button type="button" className="btn" onClick={onClose} autoFocus>
            Listo
          </button>
        </div>
      )}
    </Modal>
  )
}
