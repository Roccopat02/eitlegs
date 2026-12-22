// El tablero: las 10 columnas, la selección de "tocar y tocar" y el arrastre.

import { memo, useState } from 'react'
import { canMove, isWon } from '../game/game.js'
import { canPickUp } from '../game/rules.js'
import { resolveTap } from '../game/selection.js'
import { useCardDrag } from '../hooks/useCardDrag.js'
import { useElementSize } from '../hooks/useElementSize.js'
import Card from './Card.jsx'
import Column from './Column.jsx'
import { boardMetrics, columnLayout } from './layout.js'
import { shake } from './motion.js'

function Board({ game, onMove }) {
  const [boardRef, { width, height }] = useElementSize()

  // La selección recuerda a qué partida pertenece. Si la partida cambia
  // (movimiento, reparto, deshacer, partida nueva) queda vieja y se ignora
  // sola, sin tener que limpiarla a mano en cada acción.
  const [stored, setStored] = useState(null)
  const selection = stored && stored.game === game ? stored : null
  const select = (col, index) => setStored({ game, col, index })
  const clear = () => setStored(null)

  const shakeCards = (col, index) => {
    const cards = boardRef.current.querySelectorAll(`[data-col="${col}"] [data-index]`)
    shake([...cards].filter((el) => Number(el.dataset.index) >= index))
  }

  const handleTap = (target) => {
    const result = resolveTap(game, selection, target)
    switch (result.type) {
      case 'select':
        return select(result.col, result.index)
      case 'clear':
        return clear()
      case 'move':
        clear()
        return onMove(result.from, result.index, result.to)
      case 'invalid':
        return shakeCards(result.col, result.index)
      default:
    }
  }

  const { drag, overlayRef, onPointerDown } = useCardDrag({
    canDrag: (t) => !isWon(game) && canPickUp(game.columns[t.col], t.index),
    onDragStart: clear,
    onTap: handleTap,
    onDrop: (t, to) => {
      if (!canMove(game, t.col, t.index, to)) return false
      onMove(t.col, t.index, to)
      return true
    },
  })

  const metrics = boardMetrics(width, height)
  const { cardW, cardH, gap, upGaps } = metrics
  const measured = width > 0 && height > 0
  // Variables CSS con las medidas: los estilos dimensionan todo a partir de acá.
  const style = {
    '--card-w': `${cardW}px`,
    '--card-h': `${cardH}px`,
    '--col-gap': `${gap}px`,
    '--row-h': `${upGaps.row}px`,
    '--stack-h': `${upGaps.stack ?? upGaps.row}px`,
  }

  const dragColumn = drag ? game.columns[drag.col] : null
  const dragLayout = dragColumn ? columnLayout(dragColumn, metrics, height) : null
  const dragOffsets = dragLayout?.offsets ?? []
  const dragGroup = dragColumn ? dragColumn.slice(drag.index) : []

  return (
    <div
      ref={boardRef}
      className={`board${metrics.compact ? ' is-compact' : ''}`}
      style={style}
      onPointerDown={onPointerDown}
    >
      {measured && (
        <div className="board__columns">
          {game.columns.map((column, col) => (
            <Column
              key={col}
              col={col}
              column={column}
              metrics={metrics}
              maxHeight={height}
              selectedFrom={selection?.col === col ? selection.index : null}
              hiddenFrom={drag?.col === col ? drag.index : null}
              onKeyTap={handleTap}
            />
          ))}
        </div>
      )}

      {dragGroup.length > 0 && (
        <div className={`drag-group labels-${dragLayout.labels}`} ref={overlayRef} aria-hidden="true">
          {dragGroup.map((card, i) => (
            <Card
              key={card.id}
              card={card}
              top={dragOffsets[drag.index + i] - dragOffsets[drag.index]}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// memo: si las props (game y onMove) no cambiaron, React reutiliza el dibujo
// anterior. Así el reloj, que se actualiza cada segundo, no redibuja las cartas.
export default memo(Board)
