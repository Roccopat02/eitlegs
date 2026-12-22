// Barra superior: datos de la partida y botones. Siempre visible.

import { formatTime } from './format.js'

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
    </div>
  )
}

export default function Hud({ score, moves, elapsedMs, dealsLeft, runs, canUndo, onUndo, onNewGame }) {
  return (
    <header className="hud">
      <h1 className="hud__title">Spider retro</h1>
      <div className="hud__stats" aria-live="polite">
        <Stat label="Puntaje" value={score} />
        <Stat label="Movs." value={moves} />
        <Stat label="Tiempo" value={formatTime(elapsedMs)} />
        <Stat label="Repartos" value={dealsLeft} />
        <Stat label="Escaleras" value={`${runs}/8`} />
      </div>
      <div className="hud__actions">
        <button type="button" className="btn" onClick={onUndo} disabled={!canUndo}>
          Deshacer
        </button>
        <button type="button" className="btn" onClick={onNewGame}>
          Nueva partida
        </button>
      </div>
    </header>
  )
}
