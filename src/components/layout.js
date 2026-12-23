// Cálculos de tamaño y posición de las cartas. Funciones puras, sin React.

const BASE_ASPECT = 1.4 // alto / ancho de una carta común
const MAX_ASPECT = 2.4 // en celular, cartas más altas para aprovechar el alto de la pantalla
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
// En celular, con el palo debajo del valor: cuánto asoma cada carta, en anchos
// de carta. Cada columna usa todo el alto que tiene, entre el mínimo (donde
// el valor y el palo todavía entran uno arriba del otro) y el máximo.
const COMPACT_STACK_GAP = 1
const COMPACT_STACK_MAX = 2

// Celular acostado: tablero bajo y muy ancho. Ahí las cartas usan todo el
// ancho, aunque las columnas largas tengan que juntarse más.
const LANDSCAPE_MAX_HEIGHT = 460
const LANDSCAPE_RATIO = 1.6
const LANDSCAPE_ROW_GAP = 0.25

// Columna de referencia para decidir el alto de las cartas en celular: una
// columna común (5 boca abajo y 8 boca arriba) entra entera sin juntarse.
// Las más largas pasan a valor y palo en una fila, o se juntan.
const REF_DOWN = 5
const REF_UP = 8

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/**
 * Tamaño de carta, separación entre columnas y cuánto asoma cada carta,
 * para un tablero de width × height. Las 10 columnas siempre entran a lo ancho.
 *
 * upGaps dice cuánto puede asomar una carta boca arriba: en PC, row; en
 * celular, entre stack (lo más separadas) y row (valor y palo en una fila,
 * lo más juntas sin taparse), con stackMin como límite para poner el palo
 * debajo del valor.
 */
export function boardMetrics(width, height) {
  const gap = Math.max(2, Math.min(20, width * 0.008))
  const byWidth = (width - gap * 9) / 10
  const byHeight = (height * HEIGHT_SHARE) / BASE_ASPECT
  const landscape = height <= LANDSCAPE_MAX_HEIGHT && width >= height * LANDSCAPE_RATIO
  const cardW = Math.max(10, Math.floor(Math.min(byWidth, landscape ? byWidth : byHeight, MAX_CARD_WIDTH)))
  const compact = cardW < COMPACT_WIDTH

  if (!compact) {
    const cardH = Math.round(cardW * BASE_ASPECT)
    return {
      cardW,
      cardH,
      gap,
      compact,
      downGap: Math.round(cardH * DOWN_GAP),
      upGaps: { row: Math.round(cardH * (landscape ? LANDSCAPE_ROW_GAP : ROW_GAP)) },
    }
  }

  // En celular vertical sobra alto. Primero las cartas se estiran mientras la
  // columna de referencia siga entrando con el palo debajo del valor; después,
  // lo que sobre separa más las cartas entre sí.
  const minStack = Math.round(cardW * 1.12)
  const room = height - (REF_UP - 1) * minStack
  const aspect = clamp(room / (cardW * (1 + REF_DOWN * DOWN_GAP)), BASE_ASPECT, MAX_ASPECT)
  const cardH = Math.round(cardW * aspect)
  const downGap = Math.max(4, Math.round(cardH * DOWN_GAP))
  const spare = (height - cardH - REF_DOWN * downGap) / (REF_UP - 1)
  const stack = Math.floor(clamp(spare, minStack, cardW * COMPACT_STACK_MAX))
  return {
    cardW,
    cardH,
    gap,
    compact,
    downGap,
    upGaps: { stack, stackMin: Math.round(cardW * COMPACT_STACK_GAP), row: Math.round(cardW * COMPACT_ROW_GAP) },
  }
}

/** Ancho que ocupan las 10 columnas: la barra de arriba y la franja de abajo se alinean con él. */
export function tableWidth({ cardW, gap }) {
  return Math.round(cardW * 10 + gap * 9)
}

/**
 * Posición vertical (en px enteros, así los dibujos de píxeles quedan nítidos)
 * de cada carta de una columna, qué forma de etiqueta usa y cuánto asoma cada
 * carta boca arriba (gap).
 *
 * En celular la separación cambia de a poco: la columna se reparte todo el
 * alto disponible, sin pasar del máximo. Mientras entre, el palo va debajo
 * del valor ('stack'); si no, en una fila ('row'), todavía con la separación
 * que entre. Solo si ni así entra, las cartas se juntan más (también las
 * boca abajo).
 */
export function columnLayout(column, metrics, maxHeight) {
  const { cardH, downGap, upGaps } = metrics
  const available = Math.max(0, maxHeight - cardH)
  let ups = 0
  let downs = 0
  for (let i = 1; i < column.length; i++) {
    if (column[i - 1].faceUp) ups++
    else downs++
  }

  let labels = 'row'
  let upGap = upGaps.row
  if (upGaps.stack) {
    const fit = ups > 0 ? (available - downs * downGap) / ups : upGaps.stack
    upGap = Math.min(upGaps.stack, fit)
    labels = upGap >= upGaps.stackMin ? 'stack' : 'row'
    upGap = Math.max(upGap, upGaps.row)
  }

  const total = downs * downGap + ups * upGap
  const scale = total > available ? available / total : 1

  let top = 0
  const offsets = column.map((card, i) => {
    if (i > 0) top += (column[i - 1].faceUp ? upGap : downGap) * scale
    return Math.round(top)
  })
  return { offsets, labels, gap: Math.floor(upGap * scale) }
}
