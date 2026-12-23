// Íconos de Eitlegs: una sola familia, dibujada para este juego. Todos en una
// grilla de 24 × 24, con trazo de 2 px, puntas y esquinas redondeadas, y el
// color del texto (currentColor). Así combinan entre sí y con cualquier botón.

const PATHS = {
  pause: (
    <>
      <rect x="6" y="5" width="4" height="14" rx="1.2" />
      <rect x="14" y="5" width="4" height="14" rx="1.2" />
    </>
  ),
  undo: (
    <>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  restart: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5" />
      <path d="M3.5 3.5v5h5" />
    </>
  ),
  // Una carta con un más: partida nueva.
  newGame: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M12 9v6M9 12h6" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.8-.5-1.2 0-1 .8-1.8 1.8-1.8h2.1a4.1 4.1 0 0 0 4.1-4.1c0-4.2-3.9-7.5-8.8-7.5z" />
      <path d="M7.5 11.5h.01M9.8 7.4h.01M14.4 7.2h.01" strokeWidth="2.8" />
    </>
  ),
  stats: <path d="M4 20h16M7 16v-4M12 16V6M17 16V9" />,
  options: (
    <>
      <path d="M4 7h9M19 7h1M4 17h3M13 17h7" />
      <circle cx="16" cy="7" r="2.6" />
      <circle cx="10" cy="17" r="2.6" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.7.3-1.2.9-1.2 1.7v.3" />
      <path d="M12 16.9h.01" strokeWidth="2.6" />
    </>
  ),
  home: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M6 9.4V20h12V9.4" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  // Flecha hacia abajo sobre una línea: una versión nueva para bajar.
  update: <path d="M12 4v10M7.5 9.5 12 14l4.5-4.5M5 19h14" />,
  look: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  // Datos de la partida.
  score: <path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" />,
  moves: <path d="M7 20V4M3.8 7.2 7 4l3.2 3.2M17 4v16M13.8 16.8 17 20l3.2-3.2" />,
  time: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  deals: (
    <>
      <rect x="8.5" y="3" width="11" height="15" rx="2" />
      <path d="M5 7v10.5A3.5 3.5 0 0 0 8.5 21H15" />
    </>
  ),
  runs: <path d="M4 8.5 8 12l4-6.5 4 6.5 4-3.5-1.6 10H5.6zM6 21h12" />,
  trophy: (
    <>
      <path d="M8 4h8v5.5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5.6a2.6 2.6 0 0 0 2.6 4.3M16 6h2.4a2.6 2.6 0 0 1-2.6 4.3" />
      <path d="M12 13.5V17M8.5 20h7M9.5 17h5" />
    </>
  ),
  streak: <path d="M12 3c.6 3.2 4.8 5 4.8 9.6A4.8 4.8 0 0 1 12 17.4a4.8 4.8 0 0 1-4.8-4.8c0-2 1-3.3 2.1-4.2.2 1.6 1 2.5 2 2.7C11 8.8 11 5.6 12 3zM8 21h8" />,
}

/** Parlante con ondas, o tachado si está en silencio. */
function sound(muted) {
  return (
    <>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.6 7.6 0 0 1 0 10.8" />
      )}
    </>
  )
}

/** name: uno de los de PATHS, o 'sound' / 'soundOff'. */
export default function Icon({ name, className = '' }) {
  const shape = name === 'sound' ? sound(false) : name === 'soundOff' ? sound(true) : PATHS[name]
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {shape}
    </svg>
  )
}
