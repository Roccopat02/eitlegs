// Componente raíz: junta el estado de la partida con las piezas de la pantalla.

import { useCallback, useEffect, useState } from 'react'
import Board from './components/Board.jsx'
import Hud from './components/Hud.jsx'
import NewGameDialog from './components/NewGameDialog.jsx'
import Notice from './components/Notice.jsx'
import StatsDialog from './components/StatsDialog.jsx'
import ThemeDialog from './components/ThemeDialog.jsx'
import Tray from './components/Tray.jsx'
import WinDialog from './components/WinDialog.jsx'
import { canDeal, canUndo, dealsLeft, getScore, hasStarted, isWon } from './game/game.js'
import { useGame } from './hooks/useGame.js'
import { useTheme } from './hooks/useTheme.js'
import './themes/fonts.css'
import './themes/pixel.css'
import './themes/escritorio.css'
import './themes/terminal.css'
import './themes/arcade.css'

export default function App() {
  const { game, elapsedMs, stats, newGame, move, deal, undo, clearStats } = useGame()
  const [theme, setTheme] = useTheme()
  // useState guarda un valor propio del componente; al cambiarlo con su
  // función (setX), React vuelve a dibujar el componente con el valor nuevo.
  const [dialog, setDialog] = useState(null) // null, 'new-game', 'theme' o 'stats'
  const [notice, setNotice] = useState(null)
  const clearNotice = useCallback(() => setNotice(null), [])
  const closeDialog = useCallback(() => setDialog(null), [])

  const handleDeal = () => {
    const check = canDeal(game)
    if (check.ok) deal()
    else if (check.reason === 'empty-column') {
      setNotice({ text: 'No se puede repartir con columnas vacías.', id: Date.now() })
    }
  }

  const handleChoose = (difficulty) => {
    newGame(difficulty)
    setDialog(null)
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
    <div className="app" data-theme={theme}>
      {game && (
        <>
          <Hud
            score={getScore(game)}
            record={stats.byDifficulty[game.difficulty].bestScore}
            moves={game.moves}
            elapsedMs={elapsedMs}
            dealsLeft={dealsLeft(game)}
            runs={game.completed.length}
            canUndo={canUndo(game)}
            onUndo={undo}
            onNewGame={() => setDialog('new-game')}
            onTheme={() => setDialog('theme')}
            onStats={() => setDialog('stats')}
          />
          <Board game={game} onMove={move} />
          <Tray completed={game.completed} dealsLeft={dealsLeft(game)} onDeal={handleDeal} />
        </>
      )}

      <Notice notice={notice} onDone={clearNotice} />

      {dialog === 'theme' && <ThemeDialog current={theme} onChoose={setTheme} onClose={closeDialog} />}

      {dialog === 'stats' && (
        <StatsDialog
          stats={stats}
          initialDifficulty={game?.difficulty}
          onClear={clearStats}
          onClose={closeDialog}
        />
      )}

      {(game === null || dialog === 'new-game') && (
        <NewGameDialog
          onChoose={handleChoose}
          onCancel={game ? closeDialog : undefined}
          abandoning={game !== null && hasStarted(game) && !won}
        />
      )}

      {won && dialog === null && (
        <WinDialog
          score={getScore(game)}
          moves={game.moves}
          elapsedMs={elapsedMs}
          onNewGame={() => setDialog('new-game')}
        />
      )}
    </div>
  )
}
