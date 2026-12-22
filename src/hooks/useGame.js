// Estado de la partida con useReducer.
//
// useReducer es como useState, pero el cambio de estado lo hace una función
// "reductora": recibe (estado, acción) y devuelve el estado nuevo. Las reglas
// de src/game/ ya tienen esa forma, así que el reductor solo las reparte.
// Si una regla devuelve el mismo estado (acción inválida), React no vuelve a dibujar.

import { useEffect, useMemo, useReducer } from 'react'
import { deal, hasStarted, isWon, moveCards, newGame, undo } from '../game/game.js'

// Sesión = la partida + el tiempo jugado. El tiempo va aparte de la partida
// porque deshacer no lo tiene que tocar.
const initialSession = { game: null, elapsedMs: 0 }

function withGame(session, game) {
  return game === session.game ? session : { ...session, game }
}

function reducer(session, action) {
  const { game } = session
  switch (action.type) {
    case 'new':
      return { game: newGame(action.difficulty, action.seed), elapsedMs: 0 }
    case 'move':
      return game ? withGame(session, moveCards(game, action.from, action.index, action.to)) : session
    case 'deal':
      return game ? withGame(session, deal(game)) : session
    case 'undo':
      return game ? withGame(session, undo(game)) : session
    case 'tick':
      // Un tick que llega tarde de una partida anterior se descarta.
      if (!game || game.seed !== action.seed) return session
      return { ...session, elapsedMs: session.elapsedMs + action.ms }
    default:
      return session
  }
}

function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32)
}

export function useGame() {
  const [session, dispatch] = useReducer(reducer, initialSession)
  const { game } = session

  // useMemo con [] crea el objeto una sola vez: las funciones mantienen su
  // identidad entre dibujos y los componentes que las reciben no se redibujan de más.
  const actions = useMemo(
    () => ({
      newGame: (difficulty) => dispatch({ type: 'new', difficulty, seed: randomSeed() }),
      move: (from, index, to) => dispatch({ type: 'move', from, index, to }),
      deal: () => dispatch({ type: 'deal' }),
      undo: () => dispatch({ type: 'undo' }),
    }),
    [],
  )

  // El reloj corre desde la primera acción hasta ganar, y se pausa con la pestaña oculta.
  const running = Boolean(game && hasStarted(game) && !isWon(game))
  const seed = game?.seed
  useGameClock(running, seed, dispatch)

  return { game, elapsedMs: session.elapsedMs, ...actions }
}

// useEffect corre código después de dibujar, para "sincronizarse" con algo
// externo a React (acá: setInterval y el evento de visibilidad). La función que
// devuelve es la limpieza: React la llama antes de volver a correr el efecto
// o cuando el componente desaparece.
function useGameClock(running, seed, dispatch) {
  useEffect(() => {
    if (!running) return

    let last = 0
    let timer = null
    const flush = () => {
      const now = performance.now()
      dispatch({ type: 'tick', seed, ms: now - last })
      last = now
    }
    const start = () => {
      if (timer !== null) return
      last = performance.now()
      timer = setInterval(flush, 1000)
    }
    const stop = () => {
      if (timer === null) return
      flush()
      clearInterval(timer)
      timer = null
    }
    const onVisibility = () => (document.hidden ? stop() : start())

    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [running, seed, dispatch])
}
