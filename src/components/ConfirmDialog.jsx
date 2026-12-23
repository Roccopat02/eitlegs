// Pregunta antes de algo que no se puede deshacer, como abandonar una partida.
// El foco arranca en Cancelar: con Enter por costumbre no se pierde nada.

import Modal from './Modal.jsx'

export default function ConfirmDialog({ title, text, confirmLabel, icon = 'restart', onConfirm, onCancel }) {
  return (
    <Modal title={title} icon={icon}>
      <p>{text}</p>
      <div className="modal__actions">
        <button type="button" className="btn" onClick={onCancel} autoFocus>
          Cancelar
        </button>
        <button type="button" className="btn btn--danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
