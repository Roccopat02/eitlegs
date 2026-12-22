// Barra superior: título, botones y datos de la partida. Siempre visible.
// Cada estilo la acomoda a su manera (barra de título, menú, marcador...).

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

export default function Hud({
  score,
  record,
  moves,
  elapsedMs,
  dealsLeft,
  runs,
  canUndo,
  onUndo,
  onNewGame,
  onTheme,
  onStats,
}) {
  return (
    <header className="hud">
      <div className="hud__bar">
        <h1 className="hud__title">Spider retro</h1>
      </div>
      <nav className="hud__menu" aria-label="Acciones">
        <button type="button" className="btn btn--menu" onClick={onNewGame} aria-label="Nueva partida">
          <Label long="Nueva partida" short="Nueva" />
        </button>
        <button type="button" className="btn btn--menu" onClick={onUndo} disabled={!canUndo}>
          Deshacer
        </button>
        <button type="button" className="btn btn--menu" onClick={onStats} aria-label="Estadísticas">
          <Label long="Estadísticas" short="Récords" />
        </button>
        <button type="button" className="btn btn--menu" onClick={onTheme}>
          Estilo
        </button>
      </nav>
      <div className="hud__stats" aria-live="polite">
        <Stat label="Puntaje" value={score} className="stat--score" />
        <Stat label="Récord" value={record ?? '—'} className="stat--record" />
        <Stat label="Movs." value={moves} />
        <Stat label="Tiempo" value={formatTime(elapsedMs)} />
        <Stat label="Repartos" value={dealsLeft} />
        <Stat label="Escaleras" value={`${runs}/8`} />
      </div>
    </header>
  )
}
