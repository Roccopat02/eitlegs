// Componente raíz: junta el estado de la partida con las piezas de la pantalla.
//
// Ventanas: se apilan (stack). La de arriba es la única que se dibuja, y al
// cerrarla vuelve la de abajo: por ejemplo, Pausa → Opciones → Listo vuelve a
// Pausa. La pantalla de inicio es la primera de la pila al abrir el juego.
// Con cualquier ventana abierta el reloj se para.
//
// Al abrir o cerrar una ventana, la pantalla cambia con un fundido corto
// (View Transitions, ver changeStack).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import AppearanceDialog from './components/AppearanceDialog.jsx'
import Board from './components/Board.jsx'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import HelpDialog from './components/HelpDialog.jsx'
import HomeScreen from './components/HomeScreen.jsx'
import Hud, { ThumbBar } from './components/Hud.jsx'
import NewGameDialog from './components/NewGameDialog.jsx'
import Notice from './components/Notice.jsx'
import OptionsDialog from './components/OptionsDialog.jsx'
import PauseMenu from './components/PauseMenu.jsx'
import StatsDialog from './components/StatsDialog.jsx'
import StuckDialog from './components/StuckDialog.jsx'
import Tray from './components/Tray.jsx'
import UpdateNotice from './components/UpdateNotice.jsx'
import VictoryScreen from './components/VictoryScreen.jsx'
import { ALWAYS_ACTIVE, escapeAction, isTypingTarget, shortcutFor } from './components/shortcuts.js'
import { canDeal, canUndo, dealsLeft, getScore, isInProgress, isStuck, isWon } from './game/game.js'
import { compareWithRecords } from './game/stats.js'
import { ANIMATION_FACTOR } from './hooks/options.js'
import { useAppUpdate } from './hooks/useAppUpdate.js'
import { useAppearance } from './hooks/useAppearance.js'
import { useGame } from './hooks/useGame.js'
import { useGameChanges } from './hooks/useGameChanges.js'
import { useOptions } from './hooks/useOptions.js'
import { useSound } from './hooks/useSound.js'
import { applyUpdate } from './offline/register.js'
import './styles/fonts.css'
import './styles/moderno.css'

const CONFIRM_TEXTS = {
  new: {
    icon: 'newGame',
    title: '¿Abandonar la partida?',
    text: 'La partida en curso va a contar como perdida en las estadísticas.',
    confirmLabel: 'Abandonar',
  },
  restart: {
    icon: 'restart',
    title: '¿Reiniciar el reparto?',
    text: 'Volvés a empezar con las mismas cartas, desde cero. La partida en curso va a contar como perdida.',
    confirmLabel: 'Reiniciar',
  },
}

/**
 * Cambia la pila de ventanas con un fundido corto entre la pantalla de antes y
 * la de después. startViewTransition saca una foto de la pantalla, aplica el
 * cambio y funde una en la otra. flushSync hace que React dibuje el cambio en
 * el acto, para que la foto de "después" ya lo tenga. Sin soporte del
 * navegador, o sin animaciones, el cambio es directo.
 */
function changeStack(setStack, update, animate) {
  if (!animate || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setStack(update)
    return
  }
  document.startViewTransition(() => flushSync(() => setStack(update)))
}

function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else document.documentElement.requestFullscreen?.()?.catch?.(() => {})
  } catch {
    // Sin pantalla completa (iPhone, por ejemplo): no pasa nada.
  }
}

export default function App() {
  // useState guarda un valor propio del componente; al cambiarlo con su
  // función (setX), React vuelve a dibujar el componente con el valor nuevo.
  const [stack, rawSetStack] = useState([{ type: 'home' }])
  const top = stack.at(-1) ?? null
  // Versión nueva: el aviso se puede cerrar; al tocar "Actualizar" el reloj se
  // para (así el tiempo queda guardado) y la página se recarga con la partida.
  const updateReady = useAppUpdate()
  const [updateDismissed, setUpdateDismissed] = useState(false)
  const [updating, setUpdating] = useState(false)
  const { game, elapsedMs, stats, recordsBefore, newGame, restart, move, deal, undo, clearStats } = useGame({
    paused: stack.length > 0 || updating,
  })
  const [options, changeOptions] = useOptions()
  const [appearance, changeAppearance] = useAppearance()
  const { muted, toggleMuted, play } = useSound(options.volume)
  const change = useGameChanges(game)
  const [notice, setNotice] = useState(null)
  const clearNotice = useCallback(() => setNotice(null), [])
  const animate = options.animations !== 'sin'
  const setStack = (update) => changeStack(rawSetStack, update, animate)
  // Ancho de las columnas, para alinear con ellas la barra de arriba y la franja de abajo.
  const [tableW, setTableW] = useState(null)
  // useRef da una "caja" que sobrevive entre dibujos. Pasada como ref al
  // tablero, App puede preguntarle si hay cartas elegidas (ver Board.jsx).
  const boardRef = useRef(null)

  const won = game !== null && isWon(game)
  // useMemo recalcula solo cuando cambia la partida, no con cada tic del reloj.
  const stuck = useMemo(() => game !== null && isStuck(game), [game])
  // El aviso de "no quedan jugadas" se puede cerrar para mirar la mesa; vuelve
  // a salir si la partida cambia y sigue trabada.
  const [stuckDismissed, setStuckDismissed] = useState(null)
  const stuckOpen = stuck && stack.length === 0 && stuckDismissed !== game
  const winOpen = won && stack.length === 0
  // Con una ventana encima, lo de abajo queda "inerte": ni el mouse ni Tab
  // llegan ahí, y los lectores de pantalla leen solo la ventana.
  const tableCovered = stack.length > 0 || stuckOpen || winOpen
  const showUpdate = updateReady && !updateDismissed

  useEffect(() => {
    if (updating) applyUpdate()
  }, [updating])

  // ---------- Ventanas ----------

  const open = (entry) => setStack((current) => [...current, entry])
  const close = () => setStack((current) => current.slice(0, -1))
  const closeAll = () => setStack([])
  const goHome = () => setStack([{ type: 'home' }])

  const startNewGame = (difficulty) => {
    newGame(difficulty)
    closeAll()
  }

  const chooseDifficulty = (difficulty) => {
    if (isInProgress(game)) open({ type: 'confirm', action: 'new', difficulty })
    else startNewGame(difficulty)
  }

  const requestRestart = () => {
    if (isInProgress(game)) open({ type: 'confirm', action: 'restart' })
    else {
      restart()
      closeAll()
    }
  }

  const confirm = () => {
    if (top.action === 'new') startNewGame(top.difficulty)
    else {
      restart()
      closeAll()
    }
  }

  // ---------- Partida ----------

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
      setNotice({ text: 'Con columnas vacías no se puede repartir.', id: Date.now() })
    }
  }

  // ---------- Teclado ----------

  // El manejador cambia con cada dibujo (usa el estado de ahora), pero el
  // efecto se suscribe una sola vez: llama siempre a la última versión, que
  // se guarda en una ref después de cada dibujo.
  const onKey = useRef(null)
  const handleKey = (e) => {
    if (isTypingTarget(e.target)) return
    const action = shortcutFor(e)
    if (!action) return
    const windowOpen = stack.length > 0 || stuckOpen || winOpen
    if (windowOpen && !ALWAYS_ACTIVE.has(action)) return
    e.preventDefault()

    switch (action) {
      case 'escape': {
        const board = boardRef.current
        const what = escapeAction({
          top: top?.type ?? null,
          stuckOpen,
          winOpen,
          hasSelection: board?.hasSelection() ?? false,
          hasGame: game !== null,
        })
        if (what === 'close') close()
        else if (what === 'dismiss-stuck') setStuckDismissed(game)
        else if (what === 'cancel-selection') board.cancelSelection()
        else if (what === 'pause') open({ type: 'pause' })
        return
      }
      case 'undo':
        return undo()
      case 'deal':
        return game && handleDeal()
      case 'new':
        return open({ type: 'new-game' })
      case 'mute':
        return toggleMuted()
      case 'fullscreen':
        return toggleFullscreen()
      default:
    }
  }
  useLayoutEffect(() => {
    onKey.current = handleKey
  })
  useEffect(() => {
    const listener = (e) => onKey.current(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  // ---------- Dibujo ----------

  const resume = game && !won ? { difficulty: game.difficulty, elapsedMs, score: getScore(game) } : null

  const windows = {
    home: () => (
      <HomeScreen
        resume={resume}
        onContinue={closeAll}
        onNewGame={() => open({ type: 'new-game' })}
        onStats={() => open({ type: 'stats' })}
        onAppearance={() => open({ type: 'appearance' })}
        onOptions={() => open({ type: 'options' })}
        onHelp={() => open({ type: 'help' })}
      />
    ),
    pause: () => (
      <PauseMenu
        resume={resume}
        onResume={close}
        onRestart={requestRestart}
        onNewGame={() => open({ type: 'new-game' })}
        onAppearance={() => open({ type: 'appearance' })}
        onStats={() => open({ type: 'stats' })}
        onOptions={() => open({ type: 'options' })}
        onHelp={() => open({ type: 'help' })}
        onHome={goHome}
      />
    ),
    'new-game': () => <NewGameDialog onChoose={chooseDifficulty} onCancel={close} />,
    confirm: () => <ConfirmDialog {...CONFIRM_TEXTS[top.action]} onConfirm={confirm} onCancel={close} />,
    stats: () => <StatsDialog stats={stats} initialDifficulty={game?.difficulty} onClear={clearStats} onClose={close} />,
    appearance: () => <AppearanceDialog appearance={appearance} onChange={changeAppearance} onClose={close} />,
    options: () => (
      <OptionsDialog options={options} onChange={changeOptions} muted={muted} onToggleMuted={toggleMuted} onClose={close} />
    ),
    help: () => <HelpDialog fourColor={options.fourColor} onClose={close} />,
  }

  return (
    <div
      className="app"
      data-wood={appearance.wood}
      data-back={appearance.back}
      data-stock={options.stockSide}
      data-motion={options.animations}
      data-four-color={options.fourColor ? '' : undefined}
      data-update={showUpdate ? '' : undefined}
      style={tableW ? { '--table-w': `${tableW}px` } : undefined}
    >
      {game && (
        <div className="layer" inert={tableCovered}>
          <Hud
            difficulty={game.difficulty}
            score={getScore(game)}
            moves={game.moves}
            elapsedMs={elapsedMs}
            dealsLeft={dealsLeft(game)}
            runs={game.completed.length}
            showScore={options.showScore}
            showTime={options.showTime}
            canUndo={canUndo(game)}
            onUndo={undo}
            onPause={() => open({ type: 'pause' })}
          />
          <Board
            ref={boardRef}
            game={game}
            change={change}
            onMove={move}
            onSound={play}
            onTableWidth={setTableW}
            speed={ANIMATION_FACTOR[options.animations]}
            fourColor={options.fourColor}
          />
          <Tray
            completed={game.completed}
            dealsLeft={dealsLeft(game)}
            onDeal={handleDeal}
            muted={muted}
            onToggleMuted={toggleMuted}
            fourColor={options.fourColor}
          />
          <ThumbBar canUndo={canUndo(game)} onUndo={undo} onPause={() => open({ type: 'pause' })} />
        </div>
      )}

      <Notice notice={notice} onDone={clearNotice} />

      {/* La pantalla de inicio queda debajo de las ventanas que se abren desde ella. */}
      {stack[0]?.type === 'home' && (
        <div className="layer" inert={stack.length > 1}>
          {windows.home()}
        </div>
      )}
      {top && top.type !== 'home' && windows[top.type]()}

      {stuckOpen && (
        <StuckDialog
          canUndo={canUndo(game)}
          onUndo={undo}
          onRestart={requestRestart}
          onNewGame={() => open({ type: 'new-game' })}
          onLook={() => setStuckDismissed(game)}
        />
      )}

      {winOpen && (
        <VictoryScreen
          difficulty={game.difficulty}
          score={getScore(game)}
          moves={game.moves}
          elapsedMs={elapsedMs}
          records={
            recordsBefore &&
            compareWithRecords({ score: getScore(game), time: Math.round(elapsedMs), moves: game.moves }, recordsBefore)
          }
          // Recién ganada: chispas, y el resultado entra un momento después.
          celebrate={change.won && animate}
          onPlayAgain={() => startNewGame(game.difficulty)}
          onHome={goHome}
        />
      )}

      {showUpdate && (
        <UpdateNotice updating={updating} onUpdate={() => setUpdating(true)} onDismiss={() => setUpdateDismissed(true)} />
      )}
    </div>
  )
}
