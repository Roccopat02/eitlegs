// Pantalla de victoria: una sola pantalla con la celebración (luz dorada y
// chispas que suben) y el resultado. Puntaje, tiempo y movimientos se
// comparan con los récords que había antes de esta partida.

import { DIFFICULTY_NAMES } from './difficulties.js'
import { formatTime } from './format.js'
import { useOpenAtTop } from '../hooks/useOpenAtTop.js'
import Icon from './Icon.jsx'

const SPARKS = 28

/** Un dato del resultado con su récord anterior. metric: { value, best, isRecord } o null. */
function Result({ icon, label, value, metric, format = String }) {
  let note = null
  if (metric?.isRecord) note = <span className="result__badge">{metric.best === null ? 'Primer récord' : '¡Récord!'}</span>
  else if (metric) note = <span className="result__best">Récord: {format(metric.best)}</span>
  return (
    <div className={`result${metric?.isRecord ? ' is-record' : ''}`}>
      <span className="result__label">
        <Icon name={icon} />
        {label}
      </span>
      <span className="result__value">{format(value)}</span>
      {note}
    </div>
  )
}

/**
 * records: lo que devuelve compareWithRecords, o null si no se sabe (una
 * partida ganada que se volvió a abrir): entonces no se compara.
 * celebrate: recién ganada, con chispas y el panel que entra un momento después.
 */
export default function VictoryScreen({ difficulty, score, moves, elapsedMs, records, celebrate, onPlayAgain, onHome }) {
  const newRecord = records && Object.values(records).some((m) => m.isRecord)
  const scrollRef = useOpenAtTop()
  return (
    <div
      ref={scrollRef}
      className={`screen screen--over victory${celebrate ? ' is-celebrating' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <span className="victory__glow" aria-hidden="true" />
      {celebrate && (
        <span className="victory__sparks" aria-hidden="true">
          {Array.from({ length: SPARKS }, (_, i) => (
            <i
              key={i}
              className="victory__spark"
              // Variables CSS por chispa: dónde nace (de 0 a 1 a lo ancho), cuándo y cuánto mide.
              style={{ '--x': ((i * 37) % SPARKS) / SPARKS, '--delay': `${(i % 7) * 140}ms`, '--size': i % 3 }}
            />
          ))}
        </span>
      )}

      <div className="screen__inner victory__inner">
        <header className="victory__header">
          <span className="victory__trophy">
            <Icon name="trophy" />
          </span>
          <h2 id="victory-title" className="victory__title">
            ¡Ganaste!
          </h2>
          <p className="victory__sub">{DIFFICULTY_NAMES[difficulty]} · 8 de 8 escaleras</p>
          {newRecord && <p className="victory__record">¡Nuevo récord!</p>}
        </header>

        <div className="menu-panel">
          <div className="results">
            <Result icon="score" label="Puntaje" value={score} metric={records?.score} />
            <Result icon="time" label="Tiempo" value={elapsedMs} metric={records?.time} format={formatTime} />
            <Result icon="moves" label="Movimientos" value={moves} metric={records?.moves} />
          </div>
          <div className="victory__actions">
            <button type="button" className="btn btn--primary victory__again" onClick={onPlayAgain} autoFocus>
              <Icon name="restart" />
              Jugar de nuevo
            </button>
            <button type="button" className="btn victory__home" onClick={onHome}>
              <Icon name="home" />
              Inicio
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
