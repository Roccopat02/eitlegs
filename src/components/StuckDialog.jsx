// Aviso de que no queda ningún movimiento ni reparto. No dice qué jugar:
// solo ofrece deshacer, reiniciar o empezar otra.

import Modal from './Modal.jsx'

export default function StuckDialog({ canUndo, onUndo, onRestart, onNewGame }) {
  return (
    <Modal title="No quedan jugadas">
      <p>No hay ningún movimiento posible y no se puede repartir.</p>
      <div className="menu-list">
        {canUndo && (
          <button type="button" className="btn btn--item btn--primary" onClick={onUndo} autoFocus>
            Deshacer
          </button>
        )}
        <button type="button" className="btn btn--item" onClick={onRestart} autoFocus={!canUndo}>
          Reiniciar este mismo reparto
        </button>
        <button type="button" className="btn btn--item" onClick={onNewGame}>
          Nueva partida
        </button>
      </div>
    </Modal>
  )
}
