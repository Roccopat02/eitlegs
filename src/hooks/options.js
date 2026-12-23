// Opciones del juego, guardadas en localStorage (ver storage.js). Solo datos y
// la función que valida lo guardado; el hook está en useOptions.js.
// El silencio no está acá: tiene su propia clave desde antes (eitlegs:muted).

export const ANIMATION_SPEEDS = [
  { id: 'normal', name: 'Normal' },
  { id: 'rapida', name: 'Rápidas' },
  { id: 'sin', name: 'Sin animaciones' },
]

/** Cuánto duran las animaciones de cartas en cada velocidad (1 = normal, 0 = no hay). */
export const ANIMATION_FACTOR = { normal: 1, rapida: 0.5, sin: 0 }

export const STOCK_SIDES = [
  { id: 'right', name: 'Derecha' },
  { id: 'left', name: 'Izquierda' },
]

export const DEFAULT_OPTIONS = Object.freeze({
  volume: 70, // de 0 a 100
  animations: 'normal',
  showTime: true,
  showScore: true,
  stockSide: 'right',
  fourColor: false,
})

const isOneOf = (list, id) => list.some((item) => item.id === id)
const isBool = (value) => typeof value === 'boolean'

/** Opciones válidas a partir de lo guardado: lo que falte o esté mal vuelve al valor por defecto. */
export function readOptions(data) {
  const d = DEFAULT_OPTIONS
  const volume = Number.isFinite(data?.volume) ? Math.round(Math.min(100, Math.max(0, data.volume))) : d.volume
  return {
    volume,
    animations: isOneOf(ANIMATION_SPEEDS, data?.animations) ? data.animations : d.animations,
    showTime: isBool(data?.showTime) ? data.showTime : d.showTime,
    showScore: isBool(data?.showScore) ? data.showScore : d.showScore,
    stockSide: isOneOf(STOCK_SIDES, data?.stockSide) ? data.stockSide : d.stockSide,
    fourColor: isBool(data?.fourColor) ? data.fourColor : d.fourColor,
  }
}
