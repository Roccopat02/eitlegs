// Textos de las cartas. El ︎ pide la versión de texto del símbolo,
// así los celulares no lo dibujan como emoji de colores.

const RANK_LABELS = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }
const RANK_NAMES = { 1: 'As', 11: 'Jota', 12: 'Reina', 13: 'Rey' }

export const SUIT_SYMBOLS = {
  spades: '♠︎',
  hearts: '♥︎',
  diamonds: '♦︎',
  clubs: '♣︎',
}

const SUIT_NAMES = {
  spades: 'picas',
  hearts: 'corazones',
  diamonds: 'diamantes',
  clubs: 'tréboles',
}

export function rankLabel(rank) {
  return RANK_LABELS[rank] ?? String(rank)
}

/** Nombre para lectores de pantalla, ej. "Rey de picas". */
export function cardName(card) {
  return `${RANK_NAMES[card.rank] ?? card.rank} de ${SUIT_NAMES[card.suit]}`
}
