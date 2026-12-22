// Selector de estilo. Cambiar de estilo no toca la partida: solo cambia el
// atributo data-theme, y con él el CSS que se aplica.

import { THEMES } from '../themes/themes.js'
import Modal from './Modal.jsx'

export default function ThemeDialog({ current, onChoose, onClose }) {
  return (
    <Modal title="Estilo" onClose={onClose}>
      <p>La partida sigue igual.</p>
      <div className="option-list">
        {THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className={`btn btn--big${theme.id === current ? ' is-current' : ''}`}
            aria-pressed={theme.id === current}
            onClick={() => onChoose(theme.id)}
            autoFocus={theme.id === current}
          >
            <span className="btn__main">{theme.name}</span>
            <span className="btn__detail">{theme.detail}</span>
          </button>
        ))}
      </div>
      <div className="modal__actions">
        <button type="button" className="btn" onClick={onClose}>
          Listo
        </button>
      </div>
    </Modal>
  )
}
