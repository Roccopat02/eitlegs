// Una carta. Es un componente: una función que recibe "props" (sus datos de
// entrada) y devuelve JSX, la descripción de lo que se dibuja.

import { faceUrl } from '../cards/faces.js'
import { isRed } from '../game/cards.js'
import { cardName, rankLabel } from './cardLabels.js'
import Suit from './Suit.jsx'

/**
 * data-card identifica la carta para las animaciones; data-index (su lugar en
 * la columna) es lo que usan el arrastre y el toque.
 *
 * face: 'full' dibuja la carta completa (el SVG del mazo, con figuras y
 * pintas); 'simple', en celular, solo el valor y un solo palo, grandes.
 * fourColor: baraja de 4 colores (diamantes azules, tréboles verdes).
 */
export default function Card({ card, top = 0, index, face = 'full', fourColor = false, selected = false, hidden = false, onKeyTap }) {
  const style = { top: `${top}px` }

  if (!card.faceUp) {
    return (
      <div
        className={`card card--down${hidden ? ' is-hidden' : ''}`}
        style={style}
        data-card={card.id}
        data-index={index}
        // tabIndex -1: no se llega con Tab, pero si Deshacer tapa la carta
        // que tenía el foco, el foco no se pierde y Board lo pasa a la de arriba.
        tabIndex={-1}
        aria-label="Carta boca abajo"
      />
    )
  }

  const color = isRed(card.suit) ? 'is-red' : 'is-black'
  const classes = ['card', 'card--up', `card--${face}`, `suit-${card.suit}`, color]
  if (selected) classes.push('is-selected')
  if (hidden) classes.push('is-hidden')
  const rank = rankLabel(card.rank)

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onKeyTap?.(index)
    }
  }

  return (
    <div
      className={classes.join(' ')}
      style={style}
      data-card={card.id}
      data-index={index}
      role="button"
      tabIndex={onKeyTap ? 0 : -1}
      aria-label={cardName(card)}
      aria-pressed={selected}
      onKeyDown={onKeyTap ? handleKey : undefined}
    >
      {face === 'full' ? (
        // El SVG ya trae el valor y el palo en la esquina, que es lo que asoma
        // cuando otra carta la tapa.
        <img className="card__face" src={faceUrl(card, fourColor)} alt="" draggable="false" decoding="async" />
      ) : (
        // Valor y palo arriba: es lo que asoma cuando otra carta la tapa.
        <span className="card__label" aria-hidden="true">
          <span className={`card__rank${rank.length > 1 ? ' is-wide' : ''}`}>{rank}</span>
          <Suit suit={card.suit} className="card__suit" />
        </span>
      )}
      {/* Dorso que tapa la carta mientras sale del mazo (ver useBoardAnimations.js). */}
      <span className="card__cover" aria-hidden="true" />
    </div>
  )
}
