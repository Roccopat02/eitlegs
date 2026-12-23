import { DIFFICULTY_OPTIONS as OPTIONS } from './difficulties.js'
import Modal from './Modal.jsx'

/** Elegir la dificultad. Si hay que abandonar una partida, App pide confirmación después. */
export default function NewGameDialog({ onChoose, onCancel }) {
  return (
    <Modal title="Nueva partida">
      <p>Elegí la dificultad.</p>
      <div className="option-list">
        {OPTIONS.map((option, i) => (
          <button
            key={option.id}
            type="button"
            className="btn btn--big"
            onClick={() => onChoose(option.id)}
            autoFocus={i === 0}
          >
            <span className="btn__main">{option.name}</span>
            <span className="btn__detail">{option.detail}</span>
          </button>
        ))}
      </div>
      <div className="modal__actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </Modal>
  )
}
