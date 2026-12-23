// Estado de la partida con useReducer.
//
// useReducer es como useState, pero el cambio de estado lo hace una función
// "reductora": recibe (estado, acción) y devuelve el estado nuevo. Las reglas
// de src/game/ ya tienen esa forma, así que el reductor solo las reparte.
// Si una regla devuelve el mismo estado (acción inválida), React no vuelve a dibujar.

import { useEffect, useMemo, useReducer, useRef } from 'react'
import { deal, moveCards, newGame, restartGame, undo } from '../game/game.js'
import { clearStats, recordBeforeWin, syncStats } from '../game/stats.js'
import { clockRunning } from './clock.js'
import { loadSession, loadStats, saveSession, saveStats } from './storage.js'

// Sesión = la partida + el tiempo jugado + las estadísticas. El tiempo va
// aparte de la partida porque deshacer no lo tiene que tocar.
// - active: si ya se jugó en esta visita. Una partida retomada no corre el
//   reloj hasta la primera acción.
// - round: cambia con cada partida nueva o reiniciada, para descartar los
//   tics del reloj que lleguen tarde de la anterior.
// - recordsBefore: al ganar, los récords de esa dificultad como estaban antes
//   de la victoria, para compararlos en la pantalla de victoria. No se guarda:
//   si se vuelve a abrir una partida ya ganada, la pantalla no compara.

/** Estado inicial: la partida guardada (si hay y está sana) y las estadísticas. */
function loadInitialSession() {
  const saved = loadSession()
  const game = saved?.game ?? null
  const elapsedMs = saved?.elapsedMs ?? 0
  return { game, elapsedMs, stats: syncStats(loadStats(), game, elapsedMs), active: false, round: 0, recordsBefore: null }
}

/** Una jugada que cambió la partida también pone en marcha el reloj. */
function withGame(session, game) {
  return game === session.game ? session : { ...session, game, active: true }
}

function freshGame(session, game) {
  return { ...session, game, elapsedMs: 0, active: false, round: session.round + 1, recordsBefore: null }
}

// Después de cada cambio de la partida se ponen al día las estadísticas.
// syncStats no cuenta dos veces la misma partida, así que se puede llamar siempre.
function reducer(session, action) {
  if (action.type === 'clear-stats') return { ...session, stats: clearStats(session.game) }
  const next = gameReducer(session, action)
  if (next === session) return session
  const stats = syncStats(next.stats, next.game, next.elapsedMs)
  if (stats === next.stats) return next
  const recordsBefore = recordBeforeWin(next.stats, stats)
  return recordsBefore ? { ...next, stats, recordsBefore } : { ...next, stats }
}

function gameReducer(session, action) {
  const { game } = session
  switch (action.type) {
    case 'new':
      return freshGame(session, newGame(action.difficulty, action.seed))
    case 'restart':
      return game ? freshGame(session, restartGame(game)) : session
    case 'move':
      return game ? withGame(session, moveCards(game, action.from, action.index, action.to)) : session
    case 'deal':
      return game ? withGame(session, deal(game)) : session
    case 'undo':
      return game ? withGame(session, undo(game)) : session
    case 'tick':
      // Un tick que llega tarde de una partida anterior se descarta.
      if (!game || session.round !== action.round) return session
      return { ...session, elapsedMs: session.elapsedMs + action.ms }
    default:
      return session
  }
}

function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32)
}

/**
 * paused: si hay alguna ventana abierta (el reloj se para mientras tanto).
 */
export function useGame({ paused = false } = {}) {
  // El tercer argumento de useReducer es una función que arma el estado
  // inicial; React la llama una sola vez, al montar.
  const [session, dispatch] = useReducer(reducer, null, loadInitialSession)
  const { game } = session

  // useMemo con [] crea el objeto una sola vez: las funciones mantienen su
  // identidad entre dibujos y los componentes que las reciben no se redibujan de más.
  const actions = useMemo(
    () => ({
      newGame: (difficulty) => dispatch({ type: 'new', difficulty, seed: randomSeed() }),
      move: (from, index, to) => dispatch({ type: 'move', from, index, to }),
      deal: () => dispatch({ type: 'deal' }),
      restart: () => dispatch({ type: 'restart' }),
      undo: () => dispatch({ type: 'undo' }),
      clearStats: () => dispatch({ type: 'clear-stats' }),
    }),
    [],
  )

  // El reloj corre desde la primera acción hasta ganar (ver clock.js), y se
  // pausa con una ventana abierta o con la pestaña oculta.
  const running = clockRunning(game, { active: session.active, paused })
  useGameClock(running, session.round, dispatch)
  useAutoSave(session)

  return { game, elapsedMs: session.elapsedMs, stats: session.stats, recordsBefore: session.recordsBefore, ...actions }
}

// Guarda después de cada cambio: cada acción y cada tic del reloj (así el
// tiempo también se recuerda). useRef guarda un valor que sobrevive entre
// dibujos pero que, al cambiarlo, no hace dibujar de nuevo: acá, qué fue lo
// último que se guardó.
function useAutoSave(session) {
  const saved = useRef({ game: undefined, elapsedMs: undefined, stats: undefined, maxHistory: Infinity })

  useEffect(() => {
    const last = saved.current
    let gameChanged = session.game !== last.game || session.elapsedMs !== last.elapsedMs

    if (session.stats !== last.stats) {
      const { madeRoom } = saveStats(session.stats)
      last.stats = session.stats
      if (madeRoom) gameChanged = true // Se borró la partida para hacer lugar.
    }

    if (gameChanged && session.game) {
      // Con una partida nueva se vuelve a probar con todo el historial.
      if (last.game && (last.game.seed !== session.game.seed || last.game.attempt !== session.game.attempt)) {
        last.maxHistory = Infinity
      }
      const kept = saveSession(session, { maxHistory: last.maxHistory })
      // Si no entró todo, las próximas veces se arranca desde lo que sí entró.
      if (kept < 0) last.maxHistory = 0
      else if (kept < session.game.history.length) last.maxHistory = kept
      else last.maxHistory = Infinity
    }
    last.game = session.game
    last.elapsedMs = session.elapsedMs
  }, [session])
}

// useEffect corre código después de dibujar, para "sincronizarse" con algo
// externo a React (acá: setInterval y el evento de visibilidad). La función que
// devuelve es la limpieza: React la llama antes de volver a correr el efecto
// o cuando el componente desaparece.
function useGameClock(running, round, dispatch) {
  useEffect(() => {
    if (!running) return

    let last = 0
    let timer = null
    const flush = () => {
      const now = performance.now()
      dispatch({ type: 'tick', round, ms: now - last })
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
  }, [running, round, dispatch])
}
