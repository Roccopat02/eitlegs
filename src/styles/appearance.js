// Opciones de personalización: la madera de la mesa y el color del dorso.
// Solo datos: los colores y las texturas de cada una están en moderno.css,
// que los aplica según data-wood y data-back del contenedor principal.

export const WOODS = [
  { id: 'ebano', name: 'Ébano' },
  { id: 'nogal', name: 'Nogal' },
  { id: 'roble', name: 'Roble' },
  { id: 'caoba', name: 'Caoba' },
]

export const BACKS = [
  { id: 'marino', name: 'Azul marino' },
  { id: 'bordo', name: 'Bordó' },
  { id: 'verde', name: 'Verde' },
  { id: 'negro', name: 'Negro' },
]

export const DEFAULT_APPEARANCE = Object.freeze({ wood: 'ebano', back: 'marino' })

const isWood = (id) => WOODS.some((wood) => wood.id === id)
const isBack = (id) => BACKS.some((back) => back.id === id)

/** Apariencia válida a partir de lo que haya guardado: lo desconocido vuelve al valor por defecto. */
export function readAppearance(data) {
  return {
    wood: isWood(data?.wood) ? data.wood : DEFAULT_APPEARANCE.wood,
    back: isBack(data?.back) ? data.back : DEFAULT_APPEARANCE.back,
  }
}
