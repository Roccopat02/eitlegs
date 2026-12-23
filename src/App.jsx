// Componente raíz: junta el estado de la partida con las piezas de la pantalla.

import { useCallback, useEffect, useState } from 'react'
import AppearanceDialog from './components/AppearanceDialog.jsx'
import Board from './components/Board.jsx'
import Celebration from './components/Celebration.jsx'
import Hud from './components/Hud.jsx'
import NewGameDialog from './components/NewGameDialog.jsx'
import Notice from './components/Notice.jsx'
import StatsDialog from './components/StatsDialog.jsx'
import Tray from './components/Tray.jsx'
import WinDialog from './components/WinDialog.jsx'
import { canDeal, canUndo, dealsLeft, getScore, hasStarted, isWon } from './game/game.js'
import { useAppearance } from './hooks/useAppearance.js'
import { useGame } from './hooks/useGame.js'
import { useGameChanges } from './hooks/useGameChanges.js'
import { useSound } from './hooks/useSound.js'
import './styles/fonts.css'
import './styles/moderno.css'

export default function App() {
  const { game, elapsedMs, stats, newGame, move, deal, undo, clearStats } = useGame()
  const [appearance, changeAppearance] = useAppearance()
  const { muted, toggleMuted, play } = useSound()
  const change = useGameChanges(game)
  // useState guarda un valor propio del componente; al cambiarlo con su
  // función (setX), React vuelve a dibujar el componente con el valor nuevo.
  const [dialog, setDialog] = useState(null) // null, 'new-game', 'appearance' o 'stats'
  const [notice, setNotice] = useState(null)
  const clearNotice = useCallback(() => setNotice(null), [])
  const closeDialog = useCallback(() => setDialog(null), [])
  // La celebración se muestra una vez por victoria, hasta que termina sola.
  const [celebrated, setCelebrated] = useState(null)
  const endCelebration = useCallback(() => setCelebrated(change), [change])
  // Ancho de las columnas, para alinear con ellas la barra de arriba y la franja de abajo.
  const [tableW, setTableW] = useState(null)

  // Cada cambio de la partida suena según lo que pasó (ver transitions.js).
  // Levantar y el movimiento inválido los toca el tablero, que es donde se ven.
  useEffect(() => {
    if (change.type === 'new' || change.type === 'deal') play('deal')
    else if (change.type === 'move') play('drop')
    else if (change.type === 'undo') play('pick')
    if (change.leaving.length > 0) play('run', 120)
    if (change.won) play('win', 450)
  }, [change, play])

  const handleDeal = () => {
    const check = canDeal(game)
    if (check.ok) deal()
    else if (check.reason === 'empty-column') {
      play('invalid')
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
    <div
      className="app"
      data-wood={appearance.wood}
      data-back={appearance.back}
      style={tableW ? { '--table-w': `${tableW}px` } : undefined}
    >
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
            onNewGame={() => setDialog('new-game')}
            onAppearance={() => setDialog('appearance')}
            onStats={() => setDialog('stats')}
          />
          <Board game={game} change={change} onMove={move} onSound={play} onTableWidth={setTableW} />
          <Tray
            completed={game.completed}
            dealsLeft={dealsLeft(game)}
            onDeal={handleDeal}
            muted={muted}
            onToggleMuted={toggleMuted}
          />
        </>
      )}

      {change.won && celebrated !== change && <Celebration onDone={endCelebration} />}

      <Notice notice={notice} onDone={clearNotice} />

      {dialog === 'appearance' && (
        <AppearanceDialog appearance={appearance} onChange={changeAppearance} onClose={closeDialog} />
      )}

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
          // Recién ganada, la ventana espera un momento para dejar ver la celebración.
          delayed={change.won && celebrated !== change}
          onNewGame={() => setDialog('new-game')}
        />
      )}
    </div>
  )
}
