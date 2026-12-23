import { DIFFICULTIES } from '../game/cards.js'
import { DIFFICULTY_OPTIONS as OPTIONS } from './difficulties.js'
import { MenuAction } from './Menu.jsx'
import Modal from './Modal.jsx'
import Suit from './Suit.jsx'

/** Los palos de una dificultad, en el cuadradito del ícono. */
function Suits({ difficulty }) {
  const suits = DIFFICULTIES[difficulty]
  return (
    <span className={`suit-set suit-set--${suits.length}`}>
      {suits.map((suit) => (
        <Suit key={suit} suit={suit} />
      ))}
    </span>
  )
}

/** Elegir la dificultad. Si hay que abandonar una partida, App pide confirmación después. */
export default function NewGameDialog({ onChoose, onCancel }) {
  return (
    <Modal title="Nueva partida" icon="newGame">
      <p>Elegí la dificultad.</p>
      <div className="menu-list">
        {OPTIONS.map((option, i) => (
          <MenuAction
            key={option.id}
            icon={<Suits difficulty={option.id} />}
            label={option.name}
            detail={option.detail}
            onClick={() => onChoose(option.id)}
            autoFocus={i === 0}
          />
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
