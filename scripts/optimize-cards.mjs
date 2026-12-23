// Prepara las caras de las cartas para el juego a partir del mazo SVG de RevK
// (assets-src/revk-cards/, ver assets-src/revk-cards/ORIGEN.md).
//
//   node scripts/optimize-cards.mjs
//
// Qué hace con cada carta:
// - Las figuras pasan de rojo, amarillo y azul a rojo, amarillo y negro: el
//   azul (#44F) de los rellenos, las líneas y el marco se cambia por negro.
// - Agranda el palo central de los ases: mucho el de picas, un poco los demás.
// - Valores de las esquinas más gruesos y más grandes, para leerlos de lejos.
// - Quita el contorno de la carta: el fondo blanco, el borde redondeado y la
//   sombra los pone el CSS del juego.
// - Achica el archivo: redondea las coordenadas a un decimal, compacta los
//   trazados y saca atributos que el navegador no necesita.
// Además genera los cuatro palos sueltos (src/cards/suits/), con el mismo
// dibujo que las cartas, para las cartas de celular y la franja inferior, y
// las caras de la baraja de 4 colores (src/cards/faces4/): diamantes azules y
// tréboles verdes. Ahí solo cambian el valor y los palos dibujados; las
// figuras quedan como están.
//
// Sin dependencias: solo Node.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(root, 'assets-src', 'revk-cards')
const FACES = join(root, 'src', 'cards', 'faces')
const SUITS = join(root, 'src', 'cards', 'suits')
const FACES4 = join(root, 'src', 'cards', 'faces4')

const BLACK = '#000'
const RED = '#c8102e' // un rojo de naipe, más profundo que el "red" puro del original
const YELLOW = '#fc4'

const SUIT_FILES = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' }

// Baraja de 4 colores. Los mismos tonos usa el CSS (--four-diamonds, --four-clubs).
export const FOUR_COLORS = { D: '#1559c4', C: '#127a3a' }

// Valor de las esquinas: tamaño y posición (en el original, 32 en x -114.4, y -156).
// Se agranda desde el mismo centro horizontal; el palo de abajo baja de -119 a -116.
const INDEX = { size: 42, x: -119.4, y: -161, suitY: -116 }

// Tamaño del palo central de los ases (en el original, 70 de 240 de ancho).
const ACE_PIP = { S: 150, H: 90, D: 90, C: 90 }

// ---------- Números y trazados ----------

const NUMBER = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g

/** Número redondeado a `digits` decimales, en su forma más corta: 0.5 → .5, -0.5 → -.5. */
function formatNumber(value, digits) {
  const factor = 10 ** digits
  let n = Math.round(value * factor) / factor
  if (Object.is(n, -0)) n = 0
  return String(n).replace(/^(-?)0\./, '$1.')
}

// Cuántos números lleva cada comando de trazado.
const ARGS = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 }

/**
 * Reescribe un trazado (atributo d) con los números redondeados a `digits`
 * decimales y sin separadores de más. Los comandos se mantienen.
 *
 * Los puntos se redondean en coordenadas absolutas y los comandos relativos
 * se escriben desde el punto anterior ya redondeado: así el error de redondeo
 * no se acumula a lo largo del trazado, nunca pasa de medio paso.
 */
export function minifyPath(d, digits = 1) {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []
  const factor = 10 ** digits
  const round = (v) => Math.round(v * factor) / factor

  let out = ''
  let prev = '' // último número escrito, para saber si hace falta un espacio
  const write = (value) => {
    const num = formatNumber(value, digits)
    // Hace falta separar dos números salvo que el segundo empiece con "-", o
    // con "." después de un número que ya tiene punto.
    const needsSpace = prev !== '' && !num.startsWith('-') && !(num.startsWith('.') && prev.includes('.'))
    out += (needsSpace ? ' ' : '') + num
    prev = num
  }
  const writeCommand = (letter) => {
    out += letter
    prev = ''
  }

  // Punto actual (exacto y redondeado) y comienzo del subtrazado.
  let x = 0
  let y = 0
  let rx = 0
  let ry = 0
  let startX = 0
  let startY = 0
  let startRX = 0
  let startRY = 0

  let i = 0
  let command = null
  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) {
      command = tokens[i++]
      writeCommand(command)
      if (command.toUpperCase() === 'Z') {
        ;[x, y, rx, ry] = [startX, startY, startRX, startRY]
        command = null
      }
      continue
    }
    if (!command) throw new Error(`Trazado sin comando: ${d.slice(0, 40)}`)
    const upper = command.toUpperCase()
    const relative = command !== upper
    const args = tokens.slice(i, i + ARGS[upper]).map(Number)
    i += ARGS[upper]

    // Un número de coordenada: se pasa a absoluto, se redondea y se escribe
    // relativo al punto redondeado si el comando es relativo.
    const coord = (value, base, roundedBase) => {
      const abs = relative ? base + value : value
      const r = round(abs)
      write(relative ? r - roundedBase : r)
      return [abs, r]
    }
    let nx = x
    let ny = y
    let nrx = rx
    let nry = ry
    if (upper === 'H') {
      ;[nx, nrx] = coord(args[0], x, rx)
    } else if (upper === 'V') {
      ;[ny, nry] = coord(args[0], y, ry)
    } else if (upper === 'A') {
      // Radios y giro no son coordenadas; las banderas se escriben tal cual.
      write(round(args[0]))
      write(round(args[1]))
      write(round(args[2]))
      write(args[3])
      write(args[4])
      ;[nx, nrx] = coord(args[5], x, rx)
      ;[ny, nry] = coord(args[6], y, ry)
    } else {
      for (let k = 0; k < args.length; k += 2) {
        ;[nx, nrx] = coord(args[k], x, rx)
        ;[ny, nry] = coord(args[k + 1], y, ry)
      }
    }
    ;[x, y, rx, ry] = [nx, ny, nrx, nry]
    if (upper === 'M') {
      ;[startX, startY, startRX, startRY] = [x, y, rx, ry]
      // Los pares que siguen a un M son líneas.
      command = relative ? 'l' : 'L'
    }
  }
  return out
}

function roundNumbersIn(text, digits) {
  return text.replace(NUMBER, (n) => formatNumber(Number(n), digits))
}

// ---------- Cartas ----------

export function optimizeCard(svg) {
  let out = svg
    .replace(/<\?xml[^>]*\?>\s*/, '')
    // Raíz: solo lo necesario. Sin ancho ni alto fijos (los pone el CSS).
    .replace(/<svg\b[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -168 240 336">')
    // El contorno de la carta lo dibuja el CSS.
    .replace(/<rect width="239" height="335"[^>]*><\/rect>/, '')
    .replace(/xlink:href=/g, 'href=')
    // Colores: el azul de las figuras pasa a negro.
    .replace(/"#44F"/gi, `"${BLACK}"`)
    .replace(/"black"/g, `"${BLACK}"`)
    .replace(/"red"/g, `"${RED}"`)
    .replace(/"#FC4"/gi, `"${YELLOW}"`)
    // Atributos que repiten el valor por defecto.
    .replace(/ preserveAspectRatio="xMinYMid"/g, '')
    .replace(/ stroke-miterlimit="1.5"/g, '')
    // Etiquetas vacías: <x ...></x> → <x .../>
    .replace(/<(\w+)([^<>]*)><\/\1>/g, '<$1$2/>')
    // Valores de las esquinas más gruesos: el trazo pasa de 80 a 125. El
    // dibujo se achica un 10 % dentro de su símbolo para que el trazo más
    // grueso no se corte en el borde.
    .replace(
      /(<symbol id="V\w+" viewBox="-500 -500 1000 1000">)(<path [^>]*?)stroke-width="80"([^>]*\/>)/g,
      '$1<g transform="scale(.9)">$2stroke-width="125"$3</g>',
    )
    // …y más grandes: de 32 a 42 unidades. El palo de la esquina baja un poco
    // para dejarles lugar, y los dos siguen entrando en lo que asoma de una
    // carta tapada.
    .replace(/(<use href="#V\w+") height="32" width="32" x="-114.4" y="-156"\/>/g, `$1 height="${INDEX.size}" width="${INDEX.size}" x="${INDEX.x}" y="${INDEX.y}"/>`)
    .replace(/(<use href="#S\w+") height="26.769" width="26.769" x="-111.784" y="-119"\/>/g, `$1 height="26.769" width="26.769" x="-111.784" y="${INDEX.suitY}"/>`)

  // Los dibujos de las figuras están en una grilla de 1300 × 2000 que se
  // muestra a menos de 170 unidades de carta: ahí alcanza con números enteros.
  // El resto (índices, palos) va con un decimal.
  out = out.replace(/(<symbol [^>]*viewBox="0 0 1300 2000">)(.*?)(<\/symbol>)/g, (_, open, body, close) =>
    open + body.replace(/ d="([^"]*)"/g, (__, d) => ` data-d="${minifyPath(d, 0)}"`) + close,
  )
  // Palo central de los ases, centrado en la carta.
  out = out.replace(/<use href="#S([SHDC])A" height="70" width="70" x="-35" y="-35"\/>/, (_, suit) => {
    const size = ACE_PIP[suit]
    return `<use href="#S${suit}A" height="${size}" width="${size}" x="${-size / 2}" y="${-size / 2}"/>`
  })

  out = out.replace(/ d="([^"]*)"/g, (_, d) => ` d="${minifyPath(d, 1)}"`).replace(/ data-d="/g, ' d="')
  out = out.replace(/ (x|y|width|height|viewBox)="([^"]*)"/g, (_, name, value) => ` ${name}="${roundNumbersIn(value, 1)}"`)
  // En las transformaciones hay escalas como 0.972: necesitan más decimales.
  out = out.replace(/ transform="([^"]*)"/g, (_, value) => ` transform="${roundNumbersIn(value, 3)}"`)
  return out
}

/**
 * Versión de 4 colores de una carta ya optimizada. Pinta solo los símbolos del
 * valor (V..) y del palo (S..) de ese palo; las figuras no se tocan.
 */
export function recolorCard(svg, letter) {
  const color = FOUR_COLORS[letter]
  return svg.replace(new RegExp(`<symbol id="[SV]${letter}[A2-9TJQK]"[^>]*>.*?</symbol>`, 'g'), (symbol) =>
    symbol.replace(/(fill|stroke)="(#000|#c8102e)"/g, `$1="${color}"`),
  )
}

/** El dibujo de un palo, sacado del as (símbolo "S?A"), como SVG suelto. */
export function extractSuit(aceSvg, letter) {
  const match = aceSvg.match(new RegExp(`<symbol id="S${letter}A"[^>]*><path d="([^"]+)"`))
  if (!match) throw new Error(`No encontré el palo ${letter} en el as`)
  // Los palos ocupan de -500 a 500 en su dibujo original.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000"><path d="${minifyPath(match[1], 0)}"/></svg>\n`
}

function main() {
  mkdirSync(FACES, { recursive: true })
  mkdirSync(SUITS, { recursive: true })
  mkdirSync(FACES4, { recursive: true })
  let before = 0
  let after = 0
  for (const file of readdirSync(SOURCE).filter((f) => f.endsWith('.svg')).sort()) {
    const svg = readFileSync(join(SOURCE, file), 'utf8')
    const optimized = optimizeCard(svg)
    writeFileSync(join(FACES, file), optimized)
    const letter = file.at(-5)
    if (FOUR_COLORS[letter]) writeFileSync(join(FACES4, file), recolorCard(optimized, letter))
    before += svg.length
    after += optimized.length
  }
  for (const [letter, name] of Object.entries(SUIT_FILES)) {
    const ace = readFileSync(join(SOURCE, `A${letter}.svg`), 'utf8')
    writeFileSync(join(SUITS, `${name}.svg`), extractSuit(ace, letter))
  }
  console.log(`Caras: ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
