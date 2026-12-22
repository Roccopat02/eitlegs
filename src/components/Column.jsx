import Card from './Card.jsx'
import { columnLayout } from './layout.js'

/**
 * selectedFrom: índice desde el que las cartas están seleccionadas (o null).
 * hiddenFrom: índice desde el que se ocultan porque se están arrastrando (o null).
 * onKeyTap(target): para jugar con teclado (Enter o espacio).
 */
export default function Column({ column, col, metrics, maxHeight, selectedFrom, hiddenFrom, onKeyTap }) {
  const { offsets, labels } = columnLayout(column, metrics, maxHeight)
  const label = column.length === 0 ? `Columna ${col + 1}, vacía` : `Columna ${col + 1}`

  const handleEmptyKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onKeyTap({ col, index: null })
    }
  }

  return (
    <div
      className={`column labels-${labels}`}
      data-col={col}
      role="group"
      aria-label={label}
      tabIndex={column.length === 0 ? 0 : undefined}
      onKeyDown={column.length === 0 ? handleEmptyKey : undefined}
    >
      <div className="column__slot" aria-hidden="true" />
      {column.map((card, i) => (
        <Card
          key={card.id}
          card={card}
          index={i}
          top={offsets[i]}
          selected={selectedFrom !== null && i >= selectedFrom}
          hidden={hiddenFrom !== null && i >= hiddenFrom}
          onKeyTap={card.faceUp ? (index) => onKeyTap({ col, index }) : undefined}
        />
      ))}
    </div>
  )
}
