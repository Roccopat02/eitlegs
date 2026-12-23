import { formatTime } from './format.js'
import Modal from './Modal.jsx'

/** delayed: aparece un momento después, para dejar ver la celebración. */
export default function WinDialog({ score, moves, elapsedMs, delayed = false, onNewGame, onHome }) {
  return (
    <Modal title="¡Ganaste!" className={delayed ? 'is-delayed' : ''}>
      <p>Completaste las 8 escaleras.</p>
      <dl className="win-stats">
        <dt>Puntaje</dt>
        <dd>{score}</dd>
        <dt>Movimientos</dt>
        <dd>{moves}</dd>
        <dt>Tiempo</dt>
        <dd>{formatTime(elapsedMs)}</dd>
      </dl>
      <div className="modal__actions">
        <button type="button" className="btn" onClick={onHome}>
          Ir al inicio
        </button>
        <button type="button" className="btn btn--primary" onClick={onNewGame} autoFocus>
          Nueva partida
        </button>
      </div>
    </Modal>
  )
}
