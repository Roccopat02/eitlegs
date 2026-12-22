// Componente raíz: junta el estado de la partida con las piezas de la pantalla.

import { useCallback, useEffect, useState } from 'react'
import Board from './components/Board.jsx'
import Hud from './components/Hud.jsx'
import NewGameDialog from './components/NewGameDialog.jsx'
import Notice from './components/Notice.jsx'
import Tray from './components/Tray.jsx'
import WinDialog from './components/WinDialog.jsx'
import { canDeal, canUndo, dealsLeft, getScore, hasStarted, isWon } from './game/game.js'
import { useGame } from './hooks/useGame.js'
import './themes/basico.css'

export default function App() {
  const { game, elapsedMs, newGame, move, deal, undo } = useGame()
  // useState guarda un valor propio del componente; al cambiarlo con su
  // función (setX), React vuelve a dibujar el componente con el valor nuevo.
  const [choosing, setChoosing] = useState(false)
  const [notice, setNotice] = useState(null)
  const clearNotice = useCallback(() => setNotice(null), [])

  const handleDeal = () => {
    const check = canDeal(game)
    if (check.ok) deal()
    else if (check.reason === 'empty-column') {
      setNotice({ text: 'No se puede repartir con columnas vacías.', id: Date.now() })
    }
  }

  const handleChoose = (difficulty) => {
    newGame(difficulty)
    setChoosing(false)
  }

  // Ctrl+Z (o Cmd+Z) deshace.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo])

  const won = game !== null && isWon(game)

  return (
    <div className="app" data-theme="basico">
      {game && (
        <>
          <Hud
            score={getScore(game)}
            moves={game.moves}
            elapsedMs={elapsedMs}
            dealsLeft={dealsLeft(game)}
            runs={game.completed.length}
            canUndo={canUndo(game)}
            onUndo={undo}
            onNewGame={() => setChoosing(true)}
          />
          <Board game={game} onMove={move} />
          <Tray completed={game.completed} dealsLeft={dealsLeft(game)} onDeal={handleDeal} />
        </>
      )}

      <Notice notice={notice} onDone={clearNotice} />

      {(game === null || choosing) && (
        <NewGameDialog
          onChoose={handleChoose}
          onCancel={game ? () => setChoosing(false) : undefined}
          abandoning={game !== null && hasStarted(game) && !won}
        />
      )}

      {won && !choosing && (
        <WinDialog
          score={getScore(game)}
          moves={game.moves}
          elapsedMs={elapsedMs}
          onNewGame={() => setChoosing(true)}
        />
      )}
    </div>
  )
}
