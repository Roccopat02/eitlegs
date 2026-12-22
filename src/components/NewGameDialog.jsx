import Modal from './Modal.jsx'

const OPTIONS = [
  { id: 'easy', name: 'Fácil', detail: '1 palo: picas' },
  { id: 'medium', name: 'Media', detail: '2 palos: picas y corazones' },
  { id: 'hard', name: 'Difícil', detail: 'Los 4 palos' },
]

/** onCancel es opcional: la primera vez no hay partida a la que volver. */
export default function NewGameDialog({ onChoose, onCancel, abandoning }) {
  return (
    <Modal title="Nueva partida" onClose={onCancel}>
      <p>Elegí la dificultad.</p>
      {abandoning && <p className="modal__warning">La partida actual se va a abandonar.</p>}
      <div className="difficulty-list">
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
      {onCancel && (
        <div className="modal__actions">
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      )}
    </Modal>
  )
}
