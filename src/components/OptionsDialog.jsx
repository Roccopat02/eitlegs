// Opciones: sonido, animaciones, qué datos mostrar, lado del mazo y baraja de
// 4 colores. Se aplican al instante y quedan guardadas.

import { ANIMATION_SPEEDS, STOCK_SIDES } from '../hooks/options.js'
import Modal from './Modal.jsx'
import Segmented from './Segmented.jsx'
import Suit from './Suit.jsx'
import Switch from './Switch.jsx'

function Section({ title, children }) {
  return (
    <section className="options__section">
      <h3 className="options__title">{title}</h3>
      {children}
    </section>
  )
}

export default function OptionsDialog({ options, onChange, muted, onToggleMuted, onClose }) {
  return (
    <Modal title="Opciones" icon="options" className="modal-backdrop--light">
      <Section title="Sonido">
        <Switch label="Silencio" checked={muted} onChange={onToggleMuted} />
        <label className="slider">
          <span className="slider__label">Volumen</span>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={options.volume}
            disabled={muted}
            onChange={(e) => onChange({ volume: Number(e.target.value) })}
          />
          <span className="slider__value">{options.volume}</span>
        </label>
      </Section>

      <Section title="Animaciones">
        <Segmented label="Animaciones" options={ANIMATION_SPEEDS} value={options.animations} onChange={(animations) => onChange({ animations })} />
      </Section>

      <Section title="Mostrar">
        <Switch label="Tiempo" checked={options.showTime} onChange={(showTime) => onChange({ showTime })} />
        <Switch label="Puntaje" checked={options.showScore} onChange={(showScore) => onChange({ showScore })} />
      </Section>

      <Section title="Mazo">
        <Segmented label="Lado del mazo" options={STOCK_SIDES} value={options.stockSide} onChange={(stockSide) => onChange({ stockSide })} />
      </Section>

      <Section title="Cartas">
        <Switch
          label="Baraja de 4 colores"
          detail={
            <span className="four-preview" aria-label="Picas negras, corazones rojos, diamantes azules y tréboles verdes">
              {['spades', 'hearts', 'diamonds', 'clubs'].map((suit) => (
                <Suit key={suit} suit={suit} className={`suit-${suit}`} />
              ))}
            </span>
          }
          checked={options.fourColor}
          onChange={(fourColor) => onChange({ fourColor })}
        />
      </Section>

      <div className="modal__actions">
        <button type="button" className="btn" onClick={onClose} autoFocus>
          Listo
        </button>
      </div>
    </Modal>
  )
}
