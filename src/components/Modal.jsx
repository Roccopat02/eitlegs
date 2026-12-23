// Ventana modal genérica: panel de vidrio con un ícono y el título arriba,
// igual que los menús. Entra con una transición corta (moderno.css).
// Esc no se maneja acá: lo maneja App, que sabe cuál es la ventana de arriba
// de todo y qué hacer al cerrarla.

import { useOpenAtTop } from '../hooks/useOpenAtTop.js'
import Icon from './Icon.jsx'

export default function Modal({ title, icon, children, className = '' }) {
  const scrollRef = useOpenAtTop()
  return (
    <div className={`modal-backdrop ${className}`}>
      <div className="modal" ref={scrollRef} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal__header">
          {icon && (
            <span className="modal__icon">
              <Icon name={icon} />
            </span>
          )}
          <h2 id="modal-title" className="modal__title">
            {title}
          </h2>
        </header>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  )
}
