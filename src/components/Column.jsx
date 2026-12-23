import Card from './Card.jsx'
import { columnLayout } from './layout.js'

/**
 * selectedFrom: índice desde el que las cartas están seleccionadas (o null).
 * hiddenFrom: índice desde el que se ocultan porque se están arrastrando (o null).
 * dropTarget: si el grupo que se arrastra puede caer acá (la columna se ilumina).
 * onKeyTap(target): para jugar con teclado (Enter o espacio).
 * leaving: escaleras que se están yendo de esta columna, [{ slot, cards, offsets }].
 *   Son solo dibujo: ya no están en la partida, no se pueden tocar y no tienen data-index.
 */
export default function Column({ column, col, metrics, maxHeight, fourColor, selectedFrom, hiddenFrom, dropTarget = false, onKeyTap, leaving }) {
  const { offsets, labels, gap } = columnLayout(column, metrics, maxHeight)
  // En celular, cartas simples: solo valor y palo, grandes.
  const face = metrics.compact ? 'simple' : 'full'
  const label = column.length === 0 ? `Columna ${col + 1}, vacía` : `Columna ${col + 1}`

  const handleEmptyKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onKeyTap({ col, index: null })
    }
  }

  return (
    <div
      className={`column labels-${labels}${dropTarget ? ' is-drop-target' : ''}`}
      data-col={col}
      // Cuánto asoma cada carta en esta columna: la etiqueta se ajusta a eso.
      style={{ '--gap-h': `${gap}px` }}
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
          face={face}
          fourColor={fourColor}
          top={offsets[i]}
          selected={selectedFrom !== null && i >= selectedFrom}
          hidden={hiddenFrom !== null && i >= hiddenFrom}
          onKeyTap={card.faceUp ? (index) => onKeyTap({ col, index }) : undefined}
        />
      ))}
      {leaving?.map((run) => (
        <div key={run.slot} className="column__leaving" data-run={run.slot} aria-hidden="true">
          {run.cards.map((card, i) => (
            <Card key={card.id} card={card} face={face} fourColor={fourColor} top={run.offsets[i]} />
          ))}
        </div>
      ))}
    </div>
  )
}
