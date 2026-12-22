// Una carta. Es un componente: una función que recibe "props" (sus datos de
// entrada) y devuelve JSX, la descripción de lo que se dibuja.

import { isRed } from '../game/cards.js'
import { SUIT_SYMBOLS, cardName, rankLabel } from './cardLabels.js'

export default function Card({ card, top = 0, index, selected = false, hidden = false, onKeyTap }) {
  const style = { top: `${top}px` }

  if (!card.faceUp) {
    return (
      <div
        className={`card card--down${hidden ? ' is-hidden' : ''}`}
        style={style}
        data-index={index}
        aria-label="Carta boca abajo"
      />
    )
  }

  const color = isRed(card.suit) ? 'is-red' : 'is-black'
  const classes = ['card', 'card--up', `suit-${card.suit}`, color]
  if (selected) classes.push('is-selected')
  if (hidden) classes.push('is-hidden')
  const symbol = SUIT_SYMBOLS[card.suit]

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
      data-index={index}
      role="button"
      tabIndex={onKeyTap ? 0 : -1}
      aria-label={cardName(card)}
      aria-pressed={selected}
      onKeyDown={onKeyTap ? handleKey : undefined}
    >
      <span className="card__corner" aria-hidden="true">
        <span className="card__rank">{rankLabel(card.rank)}</span>
        <span className="card__suit">{symbol}</span>
      </span>
      <span className="card__center" aria-hidden="true">
        {symbol}
      </span>
    </div>
  )
}
