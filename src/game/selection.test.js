import { describe, expect, it } from 'vitest'
import { resolveTap } from './selection.js'
import { c, makeState, run } from './testUtils.js'

// Mesa de ejemplo:
// col 0: 9♠ boca abajo, 8♠      (se puede levantar el 8)
// col 1: 9♥                      (el 8♠ entra acá)
// col 2: 5♣, 3♥                  (el 5 no se puede levantar: no llega al final)
// col 3: vacía
// col 4: 7♠ 6♠ 5♠                (escalera)
function table() {
  return makeState({
    columns: [[c(9, 'spades', false), c(8)], [c(9, 'hearts')], [c(5, 'clubs'), c(3, 'hearts')], [], run(7, 5)],
  })
}

describe('tocar y tocar', () => {
  it('el primer toque sobre una carta movible la selecciona', () => {
    expect(resolveTap(table(), null, { col: 0, index: 1 })).toEqual({ type: 'select', col: 0, index: 1 })
  })

  it('el primer toque sobre una carta no movible tiembla y no selecciona', () => {
    expect(resolveTap(table(), null, { col: 2, index: 0 })).toEqual({ type: 'invalid', col: 2, index: 0 })
    expect(resolveTap(table(), null, { col: 0, index: 0 })).toEqual({ type: 'invalid', col: 0, index: 0 })
  })

  it('tocar el fondo o una columna vacía sin selección no hace nada', () => {
    expect(resolveTap(table(), null, null)).toEqual({ type: 'none' })
    expect(resolveTap(table(), null, { col: 3, index: null })).toEqual({ type: 'none' })
  })

  it('el segundo toque sobre un destino válido mueve', () => {
    const sel = { col: 0, index: 1 }
    expect(resolveTap(table(), sel, { col: 1, index: 0 })).toEqual({ type: 'move', from: 0, index: 1, to: 1 })
  })

  it('se puede tocar el espacio libre de la columna destino o una columna vacía', () => {
    const sel = { col: 0, index: 1 }
    expect(resolveTap(table(), sel, { col: 1, index: null })).toEqual({ type: 'move', from: 0, index: 1, to: 1 })
    expect(resolveTap(table(), sel, { col: 3, index: null })).toEqual({ type: 'move', from: 0, index: 1, to: 3 })
  })

  it('tocar la misma carta, el fondo o el resto de la propia columna cancela', () => {
    const sel = { col: 0, index: 1 }
    expect(resolveTap(table(), sel, { col: 0, index: 1 })).toEqual({ type: 'clear' })
    expect(resolveTap(table(), sel, null)).toEqual({ type: 'clear' })
    expect(resolveTap(table(), sel, { col: 0, index: null })).toEqual({ type: 'clear' })
  })

  it('si el destino no es válido pero ahí hay una carta movible, la selección pasa a esa', () => {
    const sel = { col: 0, index: 1 }
    expect(resolveTap(table(), sel, { col: 4, index: 1 })).toEqual({ type: 'select', col: 4, index: 1 })
  })

  it('si el destino no es válido y no se puede mover, tiembla la selección y se mantiene', () => {
    const sel = { col: 0, index: 1 }
    expect(resolveTap(table(), sel, { col: 2, index: 0 })).toEqual({ type: 'invalid', col: 0, index: 1 })
  })

  it('dentro de la misma escalera se puede cambiar qué parte se selecciona', () => {
    const sel = { col: 4, index: 0 }
    expect(resolveTap(table(), sel, { col: 4, index: 2 })).toEqual({ type: 'select', col: 4, index: 2 })
  })
})
