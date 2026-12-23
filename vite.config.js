import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Archivos de public/ (se copian tal cual al compilar), con rutas relativas. */
function publicFiles(dir, base = dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? publicFiles(path, base) : [relative(base, path).split(sep).join('/')]
  })
}

// Los íconos grandes los pide el sistema al instalar, y la imagen para
// compartir el link la piden las redes: no hace falta guardarlos.
const SKIP_OFFLINE = ['icons/icon-512.png', 'icons/icon-maskable-512.png', 'og-image.jpg']

/**
 * Juego sin conexión: al compilar, arma el service worker (src/offline/) con
 * la lista de todos los archivos que salieron (código, cartas, maderas,
 * tipografía, íconos) y una versión que cambia cuando cambian ellos.
 */
function offline() {
  return {
    name: 'eitlegs-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle)
      const files = ['./', ...built, ...publicFiles('public')].filter((file) => !SKIP_OFFLINE.includes(file))
      const version = createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 12)
      const source = readFileSync('src/offline/serviceWorker.js', 'utf8')
        .replace("const VERSION = '__VERSION__'", `const VERSION = ${JSON.stringify(version)}`)
        .replace('const FILES = __FILES__', `const FILES = ${JSON.stringify(files.filter((file) => file !== 'index.html'))}`)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

/**
 * Seguridad: una política de contenido (CSP) que solo deja cargar código,
 * estilos, imágenes y tipografía del propio sitio (y las imágenes chicas que
 * Vite mete adentro del código como data:). Si alguna vez entrara algo
 * malicioso en la página, el navegador no ejecutaría scripts de otro lado.
 * Solo al compilar: en desarrollo Vite usa scripts en línea.
 * GitHub Pages no deja poner encabezados, por eso va como <meta>.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

function contentSecurityPolicy() {
  return {
    name: 'eitlegs-csp',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
  }
}

// https://vite.dev/config/
// base: la carpeta donde se publica. En GitHub Pages el sitio queda en
// usuario.github.io/eitlegs/, así que todas las direcciones del juego empiezan
// con /eitlegs/. Para publicarlo en otro lado: BASE_PATH=/ npm run build.
// En desarrollo (npm run dev) se usa la raíz; npm run preview usa la misma que al compilar.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? (process.env.BASE_PATH ?? '/eitlegs/') : '/',
  plugins: [react(), offline(), contentSecurityPolicy()],
}))
