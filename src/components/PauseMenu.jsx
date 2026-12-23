// Menú de pausa: se abre con el botón Pausa o con Esc. Mientras está abierto
// el reloj no corre.

import Modal from './Modal.jsx'

export default function PauseMenu({ onResume, onRestart, onNewGame, onOptions, onHelp, onHome }) {
  const items = [
    ['Reiniciar este mismo reparto', onRestart],
    ['Nueva partida', onNewGame],
    ['Opciones', onOptions],
    ['Cómo jugar', onHelp],
    ['Ir al inicio', onHome],
  ]
  return (
    <Modal title="Pausa" className="modal-backdrop--menu">
      <div className="menu-list">
        <button type="button" className="btn btn--item btn--primary" onClick={onResume} autoFocus>
          Seguir
        </button>
        {items.map(([label, onClick]) => (
          <button key={label} type="button" className="btn btn--item" onClick={onClick}>
            {label}
          </button>
        ))}
      </div>
    </Modal>
  )
}
