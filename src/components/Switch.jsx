// Interruptor de encendido y apagado. Es un botón con role="switch": los
// lectores de pantalla lo anuncian como interruptor y dicen si está prendido.

export default function Switch({ label, checked, onChange, detail }) {
  return (
    <button type="button" className="switch" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span className="switch__text">
        <span className="switch__label">{label}</span>
        {detail && <span className="switch__detail">{detail}</span>}
      </span>
      <span className="switch__track" aria-hidden="true">
        <span className="switch__thumb" />
      </span>
    </button>
  )
}
