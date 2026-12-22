// Una carta. Es un componente: una función que recibe "props" (sus datos de
// entrada) y devuelve JSX, la descripción de lo que se dibuja.

import { isRed } from '../game/cards.js'
import { cardName, rankLabel } from './cardLabels.js'
import Suit from './Suit.jsx'

// data-card identifica la carta para las animaciones; data-index (su lugar en
// la columna) es lo que usan el arrastre y el toque.
export default function Card({ card, top = 0, index, selected = false, hidden = false, onKeyTap }) {
  const style = { top: `${top}px` }

  if (!card.faceUp) {
    return (
      <div
        className={`card card--down${hidden ? ' is-hidden' : ''}`}
        style={style}
        data-card={card.id}
        data-index={index}
        aria-label="Carta boca abajo"
      />
    )
  }

  const color = isRed(card.suit) ? 'is-red' : 'is-black'
  const classes = ['card', 'card--up', `suit-${card.suit}`, color]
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
      {/* La etiqueta es lo que asoma cuando otra carta la tapa. */}
      <span className="card__label" aria-hidden="true">
        <span className={`card__rank${rank.length > 1 ? ' is-wide' : ''}`}>{rank}</span>
        <Suit suit={card.suit} className="card__suit" />
      </span>
      <span className="card__center" aria-hidden="true">
        <Suit suit={card.suit} />
      </span>
    </div>
  )
}
