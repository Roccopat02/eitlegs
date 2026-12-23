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

// Los íconos grandes los pide el sistema al instalar; no hace falta guardarlos.
const SKIP_OFFLINE = ['icons/icon-512.png', 'icons/icon-maskable-512.png']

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), offline()],
})
