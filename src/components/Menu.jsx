// Piezas de menú que comparten el inicio, la pausa y los avisos: así todas
// las pantallas tienen el mismo diseño. El aspecto está en moderno.css.

import Icon from './Icon.jsx'

/** El panel de vidrio que agrupa las opciones. */
export function MenuPanel({ children, className = '' }) {
  return <div className={`menu-panel ${className}`}>{children}</div>
}

/**
 * Una opción ancha: ícono en un cuadradito, nombre y un detalle opcional.
 * primary: la acción principal (dorada). icon puede ser el nombre de un ícono
 * o cualquier dibujo (por ejemplo, los palos de una dificultad).
 */
export function MenuAction({ icon, label, detail, primary = false, danger = false, onClick, autoFocus = false }) {
  const classes = ['btn', 'menu-action']
  if (primary) classes.push('btn--primary', 'menu-action--main')
  if (danger) classes.push('menu-action--danger')
  return (
    <button type="button" className={classes.join(' ')} onClick={onClick} autoFocus={autoFocus}>
      <span className="menu-action__icon">{typeof icon === 'string' ? <Icon name={icon} /> : icon}</span>
      <span className="menu-action__text">
        <span className="menu-action__label">{label}</span>
        {detail && <span className="menu-action__detail">{detail}</span>}
      </span>
    </button>
  )
}

/** Opciones chicas de a dos por fila, con el ícono arriba del nombre. items: [[label, icon, onClick]]. */
export function MenuGrid({ items }) {
  return (
    <div className="menu-grid">
      {items.map(([label, icon, onClick]) => (
        <button key={label} type="button" className="btn menu-tile" onClick={onClick}>
          <Icon name={icon} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}
