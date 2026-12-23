// Barra superior: a la izquierda, pausa y dificultad; al centro, los datos de
// la partida; a la derecha, Deshacer. Todo lo demás está en el menú de pausa.
//
// En el celular vertical, pausa y Deshacer bajan a la franja del pulgar
// (ThumbBar, abajo de todo). En el celular acostado, la barra de arriba y la
// franja de las escaleras se juntan en una sola fila angosta. Eso lo decide
// el CSS: acá solo se arman las piezas.
//
// Donde no entran los títulos de los datos (celular y tablet), cada dato se
// reconoce por su ícono; al tocarlo aparece un cartelito con su nombre.

import { useEffect, useState } from 'react'
import { DIFFICULTIES } from '../game/cards.js'
import { DIFFICULTY_NAMES } from './difficulties.js'
import { formatTime } from './format.js'
import Icon from './Icon.jsx'
import { LogoMark } from './Logo.jsx'
import Suit from './Suit.jsx'

const TIP_MS = 1800

/** Un dato de la partida. onShow: muestra su nombre en un cartelito (tip: si se ve ahora). */
function Stat({ icon, label, value, className = '', tip, onShow }) {
  return (
    <button type="button" className={`stat ${className}`} title={label} onClick={() => onShow(label)}>
      <span className="stat__label">{label}</span>
      <span className="stat__value">
        <Icon name={icon} className="stat__icon" />
        {value}
      </span>
      {tip && (
        <span className="stat__tip" aria-hidden="true">
          {label}
        </span>
      )}
    </button>
  )
}

/** Qué dato muestra su nombre ahora: { label, id }, o null. Se va solo. */
function useStatTip() {
  const [tip, setTip] = useState(null)
  useEffect(() => {
    if (!tip) return
    const timer = setTimeout(() => setTip(null), TIP_MS)
    return () => clearTimeout(timer)
  }, [tip])
  return [tip?.label ?? null, (label) => setTip({ label, id: Date.now() })]
}

export function PauseButton({ onPause, className = '' }) {
  return (
    <button type="button" className={`btn btn--round ${className}`} onClick={onPause} aria-label="Pausa" title="Pausa (Esc)">
      <Icon name="pause" />
    </button>
  )
}

export function UndoButton({ onUndo, canUndo, className = '' }) {
  return (
    <button
      type="button"
      className={`btn btn--undo ${className}`}
      onClick={onUndo}
      disabled={!canUndo}
      title="Deshacer (Ctrl+Z)"
    >
      <Icon name="undo" />
      <span>Deshacer</span>
    </button>
  )
}

export default function Hud({
  difficulty,
  score,
  moves,
  elapsedMs,
  dealsLeft,
  runs,
  showScore,
  showTime,
  canUndo,
  onUndo,
  onPause,
}) {
  const [tip, showTip] = useStatTip()
  const stat = (props) => <Stat {...props} tip={tip === props.label} onShow={showTip} />
  return (
    <header className="hud">
      <div className="hud__left">
        <PauseButton onPause={onPause} className="hud__pause" />
        <h1 className="hud__brand">
          {/* En el celular se usa la versión simplificada (lo decide el CSS). */}
          <LogoMark className="hud__logo hud__logo--full" />
          <LogoMark small className="hud__logo hud__logo--small" />
          <span className="hud__names">
            <span className="hud__title">Eitlegs</span>
            <span className="hud__difficulty">
              <span className="visually-hidden">Dificultad: </span>
              {DIFFICULTY_NAMES[difficulty]}
              <span className="hud__suits">
                {DIFFICULTIES[difficulty].map((suit) => (
                  <Suit key={suit} suit={suit} />
                ))}
              </span>
            </span>
          </span>
        </h1>
      </div>

      <div className="hud__stats" aria-live="polite">
        {showScore && stat({ icon: 'score', label: 'Puntaje', value: score })}
        {stat({ icon: 'moves', label: 'Movimientos', value: moves })}
        {showTime && stat({ icon: 'time', label: 'Tiempo', value: formatTime(elapsedMs) })}
        {stat({ icon: 'deals', label: 'Repartos', value: dealsLeft })}
        {stat({ icon: 'runs', label: 'Escaleras', value: `${runs}/8`, className: 'stat--runs' })}
      </div>

      <div className="hud__right">
        <UndoButton onUndo={onUndo} canUndo={canUndo} className="hud__undo" />
      </div>
    </header>
  )
}

/** Celular vertical: pausa y Deshacer abajo, al alcance del pulgar. */
export function ThumbBar({ canUndo, onUndo, onPause }) {
  return (
    <nav className="thumb-bar" aria-label="Acciones">
      <PauseButton onPause={onPause} />
      <UndoButton onUndo={onUndo} canUndo={canUndo} />
    </nav>
  )
}
