// El service worker real (src/offline/serviceWorker.js), cargado como lo deja
// la compilación, con un navegador de mentira. En el mismo dominio
// (usuario.github.io) hay otras apps con sus propias cachés: Eitlegs nunca
// las tiene que borrar ni leer.

import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'

const SCOPE = 'https://usuario.github.io/eitlegs/'
const SOURCE = readFileSync(new URL('./serviceWorker.js', import.meta.url), 'utf8')
  .replace("const VERSION = '__VERSION__'", "const VERSION = 'v2'")
  .replace('const FILES = __FILES__', "const FILES = ['./', 'assets/index.js']")

/** CacheStorage de mentira: { nombre: { url: respuesta } }, compartido por todo el dominio. */
function fakeCaches(initial) {
  const store = new Map(Object.entries(initial).map(([name, entries]) => [name, new Map(Object.entries(entries))]))
  const urlOf = (request) => (typeof request === 'string' ? request : request.url)
  const cacheFor = (entries) => ({
    match: async (request) => entries.get(urlOf(request)),
    addAll: async (requests) => requests.forEach((r) => entries.set(urlOf(r), `red:${urlOf(r)}`)),
  })
  return {
    store,
    keys: async () => [...store.keys()],
    delete: vi.fn(async (name) => store.delete(name)),
    open: async (name) => {
      if (!store.has(name)) store.set(name, new Map())
      return cacheFor(store.get(name))
    },
    // Busca en TODAS las cachés del dominio: Eitlegs no lo tiene que usar.
    match: vi.fn(async (request) => {
      for (const entries of store.values()) if (entries.has(urlOf(request))) return entries.get(urlOf(request))
    }),
  }
}

/** Carga el service worker y devuelve cómo dispararle eventos. */
function loadWorker(initialCaches) {
  const handlers = {}
  const caches = fakeCaches(initialCaches)
  const self = {
    registration: { scope: SCOPE },
    addEventListener: (type, fn) => (handlers[type] = fn),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(async () => {}) },
  }
  const fetch = vi.fn(async (request) => `red:${typeof request === 'string' ? request : request.url}`)
  class Request {
    constructor(url, init) {
      this.url = url
      Object.assign(this, init)
    }
  }
  new Function('self', 'caches', 'fetch', 'Request', SOURCE)(self, caches, fetch, Request)

  /** Dispara un evento y espera lo que el service worker pidió esperar. */
  const fire = async (type, data = {}) => {
    let pending = null
    const event = { ...data, waitUntil: (p) => (pending = p), respondWith: (p) => (pending = p) }
    handlers[type](event)
    return { responded: pending !== null, result: await pending }
  }
  return { caches, fetch, fire, self }
}

const OTHER_APPS = {
  'anotador-truco-v3': { 'https://usuario.github.io/truco/': 'página del truco' },
  'truco-v1': { 'https://usuario.github.io/truco/app.js': 'código del truco' },
  'workbox-precache-v2-https://usuario.github.io/otra/': { 'https://usuario.github.io/otra/': 'otra app' },
}

describe('service worker en un dominio compartido', () => {
  it('al actualizarse borra solo las cachés viejas de Eitlegs', async () => {
    const { caches, fire } = loadWorker({
      ...OTHER_APPS,
      'eitlegs-v1': { [SCOPE]: 'página vieja' },
      'eitlegs-v0': {},
      'eitlegs-v2': { [SCOPE]: 'página nueva' },
    })
    await fire('activate')
    expect(caches.delete.mock.calls.map(([name]) => name).sort()).toEqual(['eitlegs-v0', 'eitlegs-v1'])
    expect([...caches.store.keys()].sort()).toEqual([...Object.keys(OTHER_APPS), 'eitlegs-v2'].sort())
  })

  it('no borra nada de otras apps aunque no haya cachés viejas de Eitlegs', async () => {
    const { caches, fire } = loadWorker({ ...OTHER_APPS, 'eitlegs-v2': {} })
    await fire('activate')
    expect(caches.delete).not.toHaveBeenCalled()
  })

  it('al instalarse guarda sus archivos solo en su propia caché', async () => {
    const { caches, fire } = loadWorker({ ...OTHER_APPS })
    await fire('install')
    expect([...caches.store.get('eitlegs-v2').keys()]).toEqual([SCOPE, `${SCOPE}assets/index.js`])
    for (const name of Object.keys(OTHER_APPS)) expect(caches.store.get(name).size).toBe(1)
  })

  it('lee solo su propia caché: lo guardado por otra app no se sirve', async () => {
    const shared = `${SCOPE}assets/compartido.js`
    const { caches, fetch, fire } = loadWorker({ ...OTHER_APPS, 'truco-v1': { [shared]: 'del truco' }, 'eitlegs-v2': {} })
    const { result } = await fire('fetch', { request: { url: shared, method: 'GET', mode: 'cors' } })
    expect(result).toBe(`red:${shared}`)
    expect(fetch).toHaveBeenCalled()
    expect(caches.match).not.toHaveBeenCalled()
  })

  it('sirve el juego desde su caché, también al abrir la página', async () => {
    const { fire } = loadWorker({ 'eitlegs-v2': { [SCOPE]: 'página', [`${SCOPE}assets/index.js`]: 'código' } })
    expect((await fire('fetch', { request: { url: `${SCOPE}?desde=link`, method: 'GET', mode: 'navigate' } })).result).toBe('página')
    expect((await fire('fetch', { request: { url: `${SCOPE}assets/index.js`, method: 'GET', mode: 'cors' } })).result).toBe('código')
  })

  it('no atiende pedidos de otras carpetas del dominio ni de otros sitios', async () => {
    const { fire } = loadWorker({ ...OTHER_APPS, 'eitlegs-v2': {} })
    for (const url of ['https://usuario.github.io/truco/', 'https://usuario.github.io/eitlegs-otra/x.js', 'https://otro.sitio/x.js']) {
      expect((await fire('fetch', { request: { url, method: 'GET', mode: 'cors' } })).responded).toBe(false)
    }
  })
})
