// Logo de Eitlegs: una pica con ocho patas doradas. "Eitlegs" suena a
// "eight legs" (ocho patas), como la araña que le da nombre al Spider.
// El mismo dibujo está en public/icon.svg, el ícono de la app.
//
// Para tamaños chicos (la barra del celular, la pestaña del navegador en
// public/favicon.svg) hay una versión simplificada: patas más gruesas y una
// pica más grande, que se siguen leyendo a 16 px.

import { useId } from 'react'

const SPADE =
  'M0-500C100-250 355-100 355 185A150 150 0 0 1 55 185A10 10 0 0 0 35 185C35 385 85 400 130 500L-130 500C-85 400-35 385-35 185A10 10 0 0 0-55 185A150 150 0 0 1-355 185C-355-100-100-250 0-500Z'

const LEGS = {
  normal: {
    width: 4,
    left: 'M42 45 31 31 25 21M41 50 25 41 14 41M41 55 25 58 16 67M43 59 32 71 28 81',
    right: 'M58 45 69 31 75 21M59 50 75 41 86 41M59 55 75 58 84 67M57 59 68 71 72 81',
    spade: 'translate(50 52) scale(.05)',
  },
  small: {
    width: 8,
    left: 'M40 40 28 26 24 13M36 50 19 42 8 45M36 60 19 63 10 74M40 68 30 80 27 91',
    right: 'M60 40 72 26 76 13M64 50 81 42 92 45M64 60 81 63 90 74M60 68 70 80 73 91',
    spade: 'translate(50 53) scale(.064)',
  },
}

/** Solo el dibujo. Se dimensiona con CSS (ancho y alto). small: la versión para tamaños chicos. */
export function LogoMark({ className = '', small = false }) {
  const shape = LEGS[small ? 'small' : 'normal']
  // useId da un id único por cada logo dibujado: el degradé de uno no pisa al de otro.
  const gold = useId()
  return (
    <svg className={`logo-mark${small ? ' logo-mark--small' : ''} ${className}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7d88a" />
          <stop offset="1" stopColor="#d9a43c" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${gold})`} strokeWidth={shape.width} strokeLinecap="round" strokeLinejoin="round">
        <path d={shape.left} />
        <path d={shape.right} />
      </g>
      <path transform={shape.spade} d={SPADE} fill="#f6f1ea" />
    </svg>
  )
}
