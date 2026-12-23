// Ventana modal genérica. Esc no se maneja acá: lo maneja App, que sabe cuál
// es la ventana de arriba de todo y qué hacer al cerrarla.

export default function Modal({ title, children, className = '' }) {
  return (
    <div className={`modal-backdrop ${className}`}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h2 id="modal-title" className="modal__title">
          {title}
        </h2>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  )
}
