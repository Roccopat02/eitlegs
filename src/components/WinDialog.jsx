import { formatTime } from './format.js'
import Modal from './Modal.jsx'

export default function WinDialog({ score, moves, elapsedMs, onNewGame }) {
  return (
    <Modal title="¡Ganaste!">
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
        <button type="button" className="btn" onClick={onNewGame} autoFocus>
          Nueva partida
        </button>
      </div>
    </Modal>
  )
}
