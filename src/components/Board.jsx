// El tablero: las 10 columnas, la selección de "tocar y tocar" y el arrastre.

import { memo, useImperativeHandle, useLayoutEffect, useState } from 'react'
import { canMove, isWon } from '../game/game.js'
import { canPickUp } from '../game/rules.js'
import { resolveTap } from '../game/selection.js'
import { useBoardAnimations } from '../hooks/useBoardAnimations.js'
import { useCardDrag } from '../hooks/useCardDrag.js'
import { useElementSize } from '../hooks/useElementSize.js'
import Card from './Card.jsx'
import Column from './Column.jsx'
import { boardMetrics, columnLayout, tableWidth } from './layout.js'
import { shake } from './motion.js'

/**
 * change: qué cambió en la última jugada (useGameChanges), para animarlo.
 * onSound(name): toca un sonido ('pick' al levantar, 'invalid' si no se puede).
 * onTableWidth(px): avisa el ancho que ocupan las columnas, para alinear con
 *   ellas la barra de arriba y la franja de abajo.
 * speed: velocidad de las animaciones (1, 0.5 o 0). fourColor: baraja de 4 colores.
 * ref: App lo usa para cancelar la selección con Esc (ver useImperativeHandle abajo).
 */
function Board({ game, change, onMove, onSound, onTableWidth, speed = 1, fourColor = false, ref }) {
  const [boardRef, { width, height }] = useElementSize()
  const measured = width > 0 && height > 0
  const leavingRuns = useBoardAnimations(boardRef, change, {
    ready: measured,
    resetKey: `${width} ${height}`,
    speed,
  })

  // La selección recuerda a qué partida pertenece. Si la partida cambia
  // (movimiento, reparto, deshacer, partida nueva) queda vieja y se ignora
  // sola, sin tener que limpiarla a mano en cada acción.
  const [stored, setStored] = useState(null)
  const selection = stored && stored.game === game ? stored : null
  const select = (col, index) => setStored({ game, col, index })
  const clear = () => setStored(null)

  // Normalmente los datos van de padre a hijo por props. useImperativeHandle
  // es la excepción: le da al padre (App), a través de ref, unas funciones
  // del hijo. Acá, saber si hay cartas elegidas y cancelar la selección
  // cuando se aprieta Esc.
  useImperativeHandle(ref, () => ({
    hasSelection: () => selection !== null,
    cancelSelection: clear,
  }))

  const shakeCards = (col, index) => {
    const cards = boardRef.current.querySelectorAll(`[data-col="${col}"] [data-index]`)
    shake([...cards].filter((el) => Number(el.dataset.index) >= index), speed)
  }

  const handleTap = (target) => {
    const result = resolveTap(game, selection, target)
    switch (result.type) {
      case 'select':
        onSound('pick')
        return select(result.col, result.index)
      case 'clear':
        return clear()
      case 'move':
        clear()
        return onMove(result.from, result.index, result.to)
      case 'invalid':
        onSound('invalid')
        return shakeCards(result.col, result.index)
      default:
    }
  }

  const { drag, overlayRef, onPointerDown } = useCardDrag({
    canDrag: (t) => !isWon(game) && canPickUp(game.columns[t.col], t.index),
    onDragStart: () => {
      clear()
      onSound('pick')
    },
    onTap: handleTap,
    onDrop: (t, to) => {
      if (!canMove(game, t.col, t.index, to)) {
        // Soltar en su misma columna es arrepentirse, no un error.
        if (to !== t.col) onSound('invalid')
        return false
      }
      onMove(t.col, t.index, to)
      return true
    },
  })

  const metrics = boardMetrics(width, height)
  const { cardW, cardH, gap, upGaps } = metrics
  const table = measured ? tableWidth(metrics) : null
  useLayoutEffect(() => {
    if (table !== null) onTableWidth?.(table)
  }, [table, onTableWidth])
  // Variables CSS con las medidas: el CSS dimensiona todo a partir de acá.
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

  // Las escaleras que se van se dibujan donde estarían, al final de su columna.
  const leavingByColumn = {}
  for (const run of leavingRuns) {
    const base = game.columns[run.col]
    const { offsets } = columnLayout([...base, ...run.cards], metrics, height)
    const entry = { slot: run.slot, cards: run.cards, offsets: offsets.slice(base.length) }
    ;(leavingByColumn[run.col] ??= []).push(entry)
  }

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
              fourColor={fourColor}
              selectedFrom={selection?.col === col ? selection.index : null}
              hiddenFrom={drag?.col === col ? drag.index : null}
              onKeyTap={handleTap}
              leaving={leavingByColumn[col]}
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
              face={metrics.compact ? 'simple' : 'full'}
              fourColor={fourColor}
              top={dragOffsets[drag.index + i] - dragOffsets[drag.index]}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// memo: si las props (game, change y las funciones) no cambiaron, React reutiliza el dibujo
// anterior. Así el reloj, que se actualiza cada segundo, no redibuja las cartas.
export default memo(Board)
