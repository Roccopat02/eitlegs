// Nombres de las dificultades para mostrar en pantalla.

export const DIFFICULTY_OPTIONS = [
  { id: 'easy', name: 'Fácil', detail: '1 palo: picas' },
  { id: 'medium', name: 'Media', detail: '2 palos: picas y corazones' },
  { id: 'hard', name: 'Difícil', detail: 'Los 4 palos' },
]

export const DIFFICULTY_NAMES = Object.fromEntries(DIFFICULTY_OPTIONS.map((o) => [o.id, o.name]))
