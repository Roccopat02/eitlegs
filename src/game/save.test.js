import { describe, expect, it } from 'vitest'
import { deal, moveCards, newGame, restartGame, undo } from './game.js'
import { SAVE_VERSION, deserializeSession, serializeSession } from './save.js'
import { playRandom } from './testPlay.js'

/** Guarda y lee como lo haría la app: pasando por JSON. */
function roundTrip(game, elapsedMs = 0, historyLimit) {
  const text = JSON.stringify(serializeSession({ game, elapsedMs }, historyLimit))
  return deserializeSession(JSON.parse(text))
}

/** Deshace todo lo posible y devuelve cada mesa intermedia. */
function undoAll(state) {
  const boards = []
  let current = state
  while (current.history.length > 0) {
    current = undo(current)
    boards.push({ columns: current.columns, stock: current.stock, completed: current.completed })
  }
  return boards
}

describe('guardar y volver a abrir', () => {
  it('una partida recién empezada vuelve igual', () => {
    const game = newGame('medium', 42)
    expect(roundTrip(game, 0)).toEqual({ game, elapsedMs: 0 })
  })

  it.each(['easy', 'medium', 'hard'])('en %s, una partida larga vuelve con su tiempo y todo su historial', (difficulty) => {
    const game = playRandom({ difficulty, seed: 9, steps: 300 })
    expect(game.history.length).toBeGreaterThan(50)

    const loaded = roundTrip(game, 123456)
    expect(loaded.elapsedMs).toBe(123456)
    expect(loaded.game).toEqual(game)
    // Deshacer en la partida leída da exactamente las mismas mesas, hasta el inicio.
    expect(undoAll(loaded.game)).toEqual(undoAll(game))
  })

  it('un reinicio guarda su número de intento', () => {
    const game = deal(restartGame(deal(newGame('hard', 8))))
    expect(game.attempt).toBe(1)
    expect(roundTrip(game, 50).game).toEqual(game)
  })

  it('una partida guardada antes de existir los intentos se lee como intento 0', () => {
    const data = JSON.parse(JSON.stringify(serializeSession({ game: newGame('easy', 3), elapsedMs: 0 })))
    delete data.attempt
    expect(deserializeSession(data).game.attempt).toBe(0)
  })

  it('el historial incluye los repartos', () => {
    const game = deal(newGame('easy', 3))
    const loaded = roundTrip(game)
    expect(loaded.game).toEqual(game)
    expect(undo(loaded.game)).toEqual(undo(game))
  })

  it('retirar una escalera y deshacerlo sobrevive al guardado', () => {
    // Se busca, con varias semillas, una partida que llegue a retirar una escalera.
    let game = null
    for (let seed = 1; seed < 60 && !game; seed++) {
      const played = playRandom({ difficulty: 'easy', seed, steps: 400 })
      if (played.completed.length > 0) game = played
    }
    expect(game).not.toBeNull()
    const loaded = roundTrip(game)
    expect(loaded.game).toEqual(game)
    expect(undoAll(loaded.game)).toEqual(undoAll(game))
  })

  it('es compacto: una carta ocupa un carácter y cada jugada unos pocos', () => {
    const game = playRandom({ difficulty: 'hard', seed: 5, steps: 300 })
    const data = serializeSession({ game, elapsedMs: 0 })
    expect(data.v).toBe(SAVE_VERSION)
    expect(data.columns.join('').length + data.stock.length).toBe(
      game.columns.flat().length + game.stock.length,
    )
    const historyChars = data.history.join('').length
    expect(historyChars / game.history.length).toBeLessThan(40)

    // Comparado con guardar las fotos enteras, entra más de 20 veces en el mismo lugar.
    const naive = JSON.stringify(game.history).length
    expect(JSON.stringify(data).length * 20).toBeLessThan(naive)
  })

  it('con un límite guarda solo las fotos más recientes, y se puede deshacer hasta ahí', () => {
    const game = playRandom({ difficulty: 'easy', seed: 11, steps: 120 })
    const loaded = roundTrip(game, 0, 10)
    expect(loaded.game.history).toHaveLength(10)
    expect(loaded.game.history).toEqual(game.history.slice(-10))
    expect(undoAll(loaded.game)).toEqual(undoAll(game).slice(0, 10))

    const none = roundTrip(game, 0, 0)
    expect(none.game.history).toEqual([])
    expect(none.game.columns).toEqual(game.columns)
    expect(none.game.moves).toBe(game.moves)
  })

  it('guardar dos veces seguidas da lo mismo (la memoria de diferencias no cambia el resultado)', () => {
    const game = playRandom({ seed: 2, steps: 80 })
    const first = serializeSession({ game, elapsedMs: 0 })
    const next = moveCards(game, 0, game.columns[0].length - 1, 1)
    serializeSession({ game: next, elapsedMs: 0 })
    expect(serializeSession({ game, elapsedMs: 0 })).toEqual(first)
  })
})

describe('datos dañados', () => {
  const good = () => serializeSession({ game: playRandom({ seed: 4, steps: 60 }), elapsedMs: 5000 })

  // En el formato, el bit más bajo de cada carácter de carta indica "boca arriba".
  const faceUp = (char) => String.fromCharCode(char.charCodeAt(0) | 1)
  const faceDown = (char) => String.fromCharCode(char.charCodeAt(0) & ~1)

  it.each([
    ['nada', null],
    ['un número', 42],
    ['un texto', 'hola'],
    ['un arreglo', []],
    ['un objeto vacío', {}],
  ])('si lo guardado es %s, devuelve null', (_, data) => {
    expect(deserializeSession(data)).toBeNull()
  })

  it.each([
    ['otra versión', (d) => ({ ...d, v: 999 })],
    ['dificultad desconocida', (d) => ({ ...d, difficulty: 'imposible' })],
    ['dificultad heredada de Object', (d) => ({ ...d, difficulty: 'toString' })],
    ['semilla que no es número', (d) => ({ ...d, seed: 'x' })],
    ['movimientos negativos', (d) => ({ ...d, moves: -1 })],
    ['deshacer con decimales', (d) => ({ ...d, undos: 1.5 })],
    ['tiempo negativo', (d) => ({ ...d, elapsedMs: -10 })],
    ['tiempo infinito (llega como null)', (d) => JSON.parse(JSON.stringify({ ...d, elapsedMs: Infinity }))],
    ['menos columnas', (d) => ({ ...d, columns: d.columns.slice(1) })],
    ['columna que no es texto', (d) => ({ ...d, columns: [1, ...d.columns.slice(1)] })],
    ['carta desconocida', (d) => ({ ...d, columns: ['@', ...d.columns.slice(1)] })],
    ['carta repetida', (d) => ({ ...d, columns: [d.columns[0] + d.columns[0].slice(-1), ...d.columns.slice(1)] })],
    ['falta una carta', (d) => ({ ...d, stock: d.stock.slice(1) })],
    ['carta del mazo boca arriba', (d) => ({ ...d, stock: faceUp(d.stock[0]) + d.stock.slice(1) })],
    ['escalera de un palo que no está en juego', (d) => ({ ...d, completed: 'h' })],
    ['historial que no es arreglo', (d) => ({ ...d, history: 'abc' })],
    ['diferencia con formato roto', (d) => ({ ...d, history: [...d.history.slice(0, -1), 'basura'] })],
    ['diferencia que apunta fuera de la columna', (d) => ({ ...d, history: [...d.history.slice(0, -1), '0.999.'] })],
    ['diferencia con columna inexistente', (d) => ({ ...d, history: [...d.history.slice(0, -1), '12.0.'] })],
    ['diferencia que deja una mesa imposible', (d) => {
      const full = d.columns.findIndex((text) => text.length > 0)
      return { ...d, history: [...d.history.slice(0, -1), `${full}.0.`] }
    }],
  ])('con %s, devuelve null', (_, damage) => {
    const data = good()
    expect(deserializeSession(data)).not.toBeNull()
    expect(deserializeSession(damage(data))).toBeNull()
  })

  it('una mesa con una carta boca abajo arriba de todo es inválida', () => {
    const data = good()
    const column = data.columns.findIndex((text) => text.length > 0)
    const text = data.columns[column]
    data.columns[column] = text.slice(0, -1) + faceDown(text.at(-1))
    expect(deserializeSession(data)).toBeNull()
  })
})
