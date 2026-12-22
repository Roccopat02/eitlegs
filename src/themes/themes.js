// Lista de estilos. Cada uno tiene su archivo CSS en esta carpeta, que se
// activa con el atributo data-theme del contenedor principal.

export const THEMES = [
  { id: 'pixel', name: 'Pixel art', detail: 'Consola de 8 y 16 bits' },
  { id: 'escritorio', name: 'Escritorio 90', detail: 'Ventanas grises y paño verde' },
  { id: 'terminal', name: 'Terminal', detail: 'Fósforo verde sobre negro' },
  { id: 'arcade', name: 'Arcade 80', detail: 'Neón y récord a la vista' },
]

export const DEFAULT_THEME = 'pixel'

export function isTheme(id) {
  return THEMES.some((theme) => theme.id === id)
}
