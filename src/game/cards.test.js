import { describe, expect, it } from 'vitest'
import { DIFFICULTIES, createDeck, createRng, shuffle } from './cards.js'

describe('createDeck', () => {
  const cases = [
    ['easy', { spades: 104 }],
    ['medium', { spades: 52, hearts: 52 }],
    ['hard', { spades: 26, hearts: 26, diamonds: 26, clubs: 26 }],
  ]

  it.each(cases)('en %s arma 104 cartas con los palos correctos', (difficulty, expected) => {
    const deck = createDeck(difficulty)
    expect(deck).toHaveLength(104)

    const bySuit = {}
    for (const card of deck) bySuit[card.suit] = (bySuit[card.suit] ?? 0) + 1
    expect(bySuit).toEqual(expected)
  })

  it.each(Object.keys(DIFFICULTIES))('en %s hay 8 copias de cada valor', (difficulty) => {
    const deck = createDeck(difficulty)
    for (let rank = 1; rank <= 13; rank++) {
      expect(deck.filter((card) => card.rank === rank)).toHaveLength(8)
    }
  })

  it('da ids únicos y deja todo boca abajo', () => {
    const deck = createDeck('hard')
    expect(new Set(deck.map((card) => card.id)).size).toBe(104)
    expect(deck.every((card) => !card.faceUp)).toBe(true)
  })

  it('rechaza una dificultad desconocida', () => {
    expect(() => createDeck('imposible')).toThrow()
  })
})

describe('shuffle', () => {
  it('con la misma semilla da la misma mezcla', () => {
    const deck = createDeck('hard')
    expect(shuffle(deck, createRng(42))).toEqual(shuffle(deck, createRng(42)))
    expect(shuffle(deck, createRng(42))).not.toEqual(shuffle(deck, createRng(43)))
  })

  it('no pierde cartas ni modifica el original', () => {
    const deck = createDeck('hard')
    const copy = [...deck]
    const mixed = shuffle(deck, createRng(7))
    expect(deck).toEqual(copy)
    expect(mixed.map((card) => card.id).sort((a, b) => a - b)).toEqual(deck.map((card) => card.id))
  })
})
