// Aviso de que no queda ningún movimiento ni reparto. No dice qué jugar:
// solo ofrece deshacer, reiniciar o empezar otra. "Ver la mesa" cierra el
// aviso para mirar las cartas; vuelve a salir si la partida cambia y sigue trabada.

import { MenuAction } from './Menu.jsx'
import Modal from './Modal.jsx'

export default function StuckDialog({ canUndo, onUndo, onRestart, onNewGame, onLook }) {
  return (
    <Modal title="No quedan jugadas" icon="deals">
      <p>No hay ningún movimiento posible y no se puede repartir.</p>
      <div className="menu-list">
        {canUndo && <MenuAction primary icon="undo" label="Deshacer" detail="Volver a la jugada anterior" onClick={onUndo} autoFocus />}
        <MenuAction primary={!canUndo} icon="restart" label="Reiniciar este mismo reparto" onClick={onRestart} autoFocus={!canUndo} />
        <MenuAction icon="newGame" label="Nueva partida" onClick={onNewGame} />
        <MenuAction icon="look" label="Ver la mesa" onClick={onLook} />
      </div>
    </Modal>
  )
}
