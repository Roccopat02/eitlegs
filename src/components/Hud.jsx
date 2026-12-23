// Barra superior: título, botones y datos de la partida. El tiempo y el
// puntaje se pueden ocultar desde Opciones.

import { formatTime } from './format.js'

/** Texto de botón con una versión corta para pantallas angostas. */
function Label({ long, short }) {
  return (
    <>
      <span className="label-long">{long}</span>
      <span className="label-short" aria-hidden="true">
        {short}
      </span>
    </>
  )
}

function Stat({ label, value, className = '' }) {
  return (
    <div className={`stat ${className}`}>
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
    </div>
  )
}

function PauseIcon() {
  return (
    <svg className="btn__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6.5" y="5" width="4" height="14" rx="1.4" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.4" />
    </svg>
  )
}

export default function Hud({
  score,
  moves,
  elapsedMs,
  dealsLeft,
  runs,
  showScore,
  showTime,
  canUndo,
  onUndo,
  onNewGame,
  onPause,
}) {
  return (
    <header className="hud">
      <div className="hud__bar">
        <h1 className="hud__title">Eitlegs</h1>
      </div>
      <nav className="hud__menu" aria-label="Acciones">
        <button type="button" className="btn btn--menu" onClick={onNewGame} aria-label="Nueva partida">
          <Label long="Nueva partida" short="Nueva" />
        </button>
        <button type="button" className="btn btn--menu" onClick={onUndo} disabled={!canUndo}>
          Deshacer
        </button>
        <button type="button" className="btn btn--menu btn--pause" onClick={onPause} aria-label="Pausa">
          <PauseIcon />
          <span className="label-long">Pausa</span>
        </button>
      </nav>
      <div className="hud__stats" aria-live="polite">
        {showScore && <Stat label="Puntaje" value={score} className="stat--score" />}
        <Stat label="Movs." value={moves} />
        {showTime && <Stat label="Tiempo" value={formatTime(elapsedMs)} />}
        <Stat label="Repartos" value={dealsLeft} />
        <Stat label="Escaleras" value={`${runs}/8`} />
      </div>
    </header>
  )
}
