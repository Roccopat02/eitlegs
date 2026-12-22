// Cálculos de tamaño y posición de las cartas. Funciones puras, sin React.

const ASPECT = 1.4 // alto / ancho de una carta
const MAX_CARD_WIDTH = 110
const DOWN_GAP = 0.12 // cuánto asoma una carta boca abajo, en altos de carta
const UP_GAP = 0.27 // cuánto asoma una boca arriba: tiene que verse valor y palo

/**
 * Tamaño de carta y separación entre columnas para un tablero de width × height.
 * Las 10 columnas siempre entran a lo ancho.
 */
export function boardMetrics(width, height) {
  const gap = Math.max(2, Math.min(12, width * 0.008))
  const byWidth = (width - gap * 9) / 10
  // Que una carta no ocupe más de un tercio del alto, así las columnas largas entran.
  const byHeight = (height * 0.33) / ASPECT
  const cardW = Math.max(10, Math.floor(Math.min(byWidth, byHeight, MAX_CARD_WIDTH)))
  return { cardW, cardH: Math.round(cardW * ASPECT), gap }
}

/**
 * Posición vertical (en px) de cada carta de una columna.
 * Si la columna no entra en maxHeight, junta más las cartas.
 */
export function columnOffsets(column, cardH, maxHeight) {
  const gaps = column.map((card, i) => {
    if (i === 0) return 0
    return (column[i - 1].faceUp ? UP_GAP : DOWN_GAP) * cardH
  })
  const total = gaps.reduce((sum, g) => sum + g, 0)
  const available = Math.max(0, maxHeight - cardH)
  const scale = total > available ? available / total : 1

  let top = 0
  return gaps.map((g) => (top += g * scale))
}
