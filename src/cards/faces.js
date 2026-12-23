// Caras de las cartas: los SVG de src/cards/faces/, generados con
// scripts/optimize-cards.mjs a partir del mazo de RevK (CC0, ver
// assets-src/revk-cards/ORIGEN.md).
//
// import.meta.glob es de Vite: junta todos los archivos que coinciden con el
// patrón. Con query '?url' cada uno llega como la dirección final del archivo
// (con un hash en el nombre, así el navegador lo puede guardar sin miedo).

const files = import.meta.glob('./faces/*.svg', { eager: true, query: '?url', import: 'default' })

const RANK_LETTERS = { 1: 'A', 10: 'T', 11: 'J', 12: 'Q', 13: 'K' }
const SUIT_LETTERS = { spades: 'S', hearts: 'H', diamonds: 'D', clubs: 'C' }

/** Nombre del archivo de una carta, ej. "KS" para el rey de picas. */
export function faceName(card) {
  return `${RANK_LETTERS[card.rank] ?? card.rank}${SUIT_LETTERS[card.suit]}`
}

/** Dirección del SVG de la cara de una carta. */
export function faceUrl(card) {
  return files[`./faces/${faceName(card)}.svg`]
}

/** Todas las caras, para guardarlas y que el juego ande sin conexión. */
export const ALL_FACE_URLS = Object.values(files)
