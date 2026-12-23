// Dibujo de un palo: una máscara SVG (el mismo dibujo que las cartas del
// mazo, ver src/cards/suits/) pintada con el color del texto. La forma la
// pone el CSS (moderno.css), así este componente solo pone la clase.

export default function Suit({ suit, className = '' }) {
  return <span className={`suit suit--${suit} ${className}`} aria-hidden="true" />
}
