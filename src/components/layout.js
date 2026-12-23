// Cálculos de tamaño y posición de las cartas. Funciones puras, sin React.

const BASE_ASPECT = 1.4 // alto / ancho de una carta común
const MAX_ASPECT = 1.9 // en celular, cartas más altas para aprovechar el alto de la pantalla
// En pantallas grandes las cartas crecen hasta acá, para aprovechar el ancho
// y el alto. Más allá ya no hace falta: se ven bien y sobra mesa alrededor.
const MAX_CARD_WIDTH = 280
// Parte del alto del tablero que puede ocupar una carta. Así una columna
// común entra sin juntarse y una larga se junta sin salirse.
const HEIGHT_SHARE = 0.27
export const COMPACT_WIDTH = 56 // por debajo de este ancho, cartas de celular

const DOWN_GAP = 0.12 // cuánto asoma una carta boca abajo, en altos de carta
const ROW_GAP = 0.27 // cuánto asoma una boca arriba en PC, en altos de carta
const COMPACT_ROW_GAP = 0.5 // en celular, con valor y palo en una fila, en anchos de carta
const COMPACT_STACK_GAP = 1.12 // en celular, con el palo debajo del valor, en anchos de carta

// Columna de referencia para decidir el alto de las cartas en celular:
// tiene que entrar entera sin juntarse.
const REF_DOWN = 5
const REF_UP = 10

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/**
 * Tamaño de carta, separación entre columnas y cuánto asoma cada carta,
 * para un tablero de width × height. Las 10 columnas siempre entran a lo ancho.
 *
 * labels dice cómo se puede mostrar el valor y el palo, de más a menos espacio:
 * 'stack' (palo debajo del valor, solo en celular) y 'row' (en una fila).
 */
export function boardMetrics(width, height) {
  const gap = Math.max(2, Math.min(20, width * 0.008))
  const byWidth = (width - gap * 9) / 10
  const byHeight = (height * HEIGHT_SHARE) / BASE_ASPECT
  const cardW = Math.max(10, Math.floor(Math.min(byWidth, byHeight, MAX_CARD_WIDTH)))
  const compact = cardW < COMPACT_WIDTH

  if (!compact) {
    const cardH = Math.round(cardW * BASE_ASPECT)
    return {
      cardW,
      cardH,
      gap,
      compact,
      downGap: Math.round(cardH * DOWN_GAP),
      upGaps: { row: Math.round(cardH * ROW_GAP) },
    }
  }

  // En celular sobra alto: las cartas se estiran mientras la columna de
  // referencia siga entrando con el palo debajo del valor.
  const stack = Math.round(cardW * COMPACT_STACK_GAP)
  const room = height - (REF_UP - 1) * stack
  const aspect = clamp(room / (cardW * (1 + REF_DOWN * DOWN_GAP)), BASE_ASPECT, MAX_ASPECT)
  const cardH = Math.round(cardW * aspect)
  return {
    cardW,
    cardH,
    gap,
    compact,
    downGap: Math.max(4, Math.round(cardH * DOWN_GAP)),
    upGaps: { stack, row: Math.round(cardW * COMPACT_ROW_GAP) },
  }
}

/** Ancho que ocupan las 10 columnas: la barra de arriba y la franja de abajo se alinean con él. */
export function tableWidth({ cardW, gap }) {
  return Math.round(cardW * 10 + gap * 9)
}

/**
 * Posición vertical (en px enteros, así los dibujos de píxeles quedan nítidos)
 * de cada carta de una columna, y qué forma de etiqueta usa.
 * Prueba primero la etiqueta más espaciosa; si la columna no entra en
 * maxHeight ni con la más chica, junta las cartas.
 */
export function columnLayout(column, metrics, maxHeight) {
  const { cardH, downGap, upGaps } = metrics
  const available = Math.max(0, maxHeight - cardH)
  const modes = Object.keys(upGaps) // de más a menos espacio

  let labels = modes.at(-1)
  for (const mode of modes) {
    if (totalHeight(column, downGap, upGaps[mode]) <= available) {
      labels = mode
      break
    }
  }

  const upGap = upGaps[labels]
  const total = totalHeight(column, downGap, upGap)
  const scale = total > available ? available / total : 1

  let top = 0
  const offsets = column.map((card, i) => {
    if (i > 0) top += (column[i - 1].faceUp ? upGap : downGap) * scale
    return Math.round(top)
  })
  return { offsets, labels }
}

function totalHeight(column, downGap, upGap) {
  let total = 0
  for (let i = 1; i < column.length; i++) total += column[i - 1].faceUp ? upGap : downGap
  return total
}
