// Personalización: madera de la mesa y color del dorso, elegidos con muestras.
// Se aplican al instante, con la ventana abierta, y no tocan la partida.

import { BACKS, WOODS } from '../styles/appearance.js'
import Modal from './Modal.jsx'

/** Grupo de muestras en el que se elige una sola (como botones de opción). */
function Swatches({ label, options, current, kind, onChoose }) {
  return (
    <fieldset className="swatches">
      <legend className="swatches__label">{label}</legend>
      <div className="swatches__list">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`swatch${option.id === current ? ' is-current' : ''}`}
            aria-pressed={option.id === current}
            onClick={() => onChoose(option.id)}
          >
            {/* La muestra usa el mismo CSS que la mesa o el dorso de verdad. */}
            <span className={`swatch__sample swatch__sample--${kind}`} data-wood={kind === 'wood' ? option.id : undefined} data-back={kind === 'back' ? option.id : undefined} />
            <span className="swatch__name">{option.name}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function AppearanceDialog({ appearance, onChange, onClose }) {
  return (
    <Modal title="Personalizar" onClose={onClose} className="modal-backdrop--light">
      <p>Los cambios se ven al instante. La partida sigue igual.</p>
      <Swatches label="Mesa" options={WOODS} current={appearance.wood} kind="wood" onChoose={(wood) => onChange({ wood })} />
      <Swatches label="Dorso" options={BACKS} current={appearance.back} kind="back" onChoose={(back) => onChange({ back })} />
      <div className="modal__actions">
        <button type="button" className="btn" onClick={onClose} autoFocus>
          Listo
        </button>
      </div>
    </Modal>
  )
}
