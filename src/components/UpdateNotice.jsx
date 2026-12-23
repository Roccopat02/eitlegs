// Aviso discreto de versión nueva. No interrumpe: se puede seguir jugando y
// actualizar cuando convenga, o cerrarlo (la versión nueva se usa la próxima
// vez que se abra el juego).

import Icon from './Icon.jsx'

export default function UpdateNotice({ onUpdate, onDismiss, updating = false }) {
  return (
    <div className="update-notice" role="status">
      <Icon name="update" className="update-notice__icon" />
      <span className="update-notice__text">Hay una versión nueva</span>
      <button type="button" className="btn update-notice__action" onClick={onUpdate} disabled={updating}>
        {updating ? 'Actualizando…' : 'Actualizar'}
      </button>
      <button type="button" className="btn btn--icon update-notice__close" onClick={onDismiss} aria-label="Más tarde" title="Más tarde">
        <Icon name="close" />
      </button>
    </div>
  )
}
