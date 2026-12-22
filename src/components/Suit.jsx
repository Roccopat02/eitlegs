// Dibujo de un palo. El componente solo pone la clase: la forma la elige cada
// estilo en su CSS (una máscara SVG pintada con el color del texto), así los
// cuatro estilos usan las mismas cartas con dibujos distintos.

export default function Suit({ suit, className = '' }) {
  return <span className={`suit suit--${suit} ${className}`} aria-hidden="true" />
}
