// Aviso de versión nueva, con un service worker de mentira: cuándo se avisa,
// cuándo no, y qué pasa al tocar "Actualizar".

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Un objeto con addEventListener que se puede disparar a mano. */
function emitter(props = {}) {
  const listeners = {}
  return {
    ...props,
    addEventListener: (type, fn) => (listeners[type] ??= []).push(fn),
    emit: (type) => (listeners[type] ?? []).forEach((fn) => fn()),
  }
}

let sw, reg, reload

async function setup({ controller = {}, waiting = null } = {}) {
  vi.resetModules() // register.js guarda estado propio: uno nuevo por prueba.
  reg = emitter({ waiting, installing: null, update: vi.fn(() => Promise.resolve()) })
  sw = emitter({ controller, register: vi.fn(() => Promise.resolve(reg)) })
  reload = vi.fn()
  vi.stubGlobal('navigator', { serviceWorker: sw })
  vi.stubGlobal('document', emitter({ hidden: false }))
  vi.stubGlobal('window', { location: { reload } })
  const mod = await import('./register.js')
  const onUpdate = vi.fn()
  mod.registerServiceWorker('/eitlegs/sw.js', onUpdate)
  await Promise.resolve() // Que termine register().
  await Promise.resolve()
  return { ...mod, onUpdate }
}

/** Simula que el navegador bajó un service worker nuevo y terminó de instalarlo. */
function installNew() {
  const installing = emitter({ state: 'installing', postMessage: vi.fn() })
  reg.installing = installing
  reg.emit('updatefound')
  installing.state = 'installed'
  reg.waiting = installing
  installing.emit('statechange')
  return installing
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('aviso de versión nueva', () => {
  it('registra el service worker en la carpeta del sitio', async () => {
    await setup()
    expect(sw.register).toHaveBeenCalledWith('/eitlegs/sw.js', { updateViaCache: 'none' })
  })

  it('avisa cuando se instala una versión nueva y hay una vieja en uso', async () => {
    const { onUpdate } = await setup()
    expect(onUpdate).not.toHaveBeenCalled()
    installNew()
    expect(onUpdate).toHaveBeenCalledTimes(1)
  })

  it('en la primera visita no avisa: no hay versión vieja', async () => {
    const { onUpdate } = await setup({ controller: null })
    installNew()
    sw.controller = {}
    sw.emit('controllerchange') // El primero toma el control: no es una versión nueva.
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('avisa al abrir si ya había una versión nueva esperando', async () => {
    const { onUpdate } = await setup({ waiting: emitter({ postMessage: vi.fn() }) })
    expect(onUpdate).toHaveBeenCalledTimes(1)
  })

  it('Actualizar activa la versión que espera y recarga recién cuando tomó el control', async () => {
    const { applyUpdate } = await setup()
    const nuevo = installNew()
    applyUpdate()
    expect(nuevo.postMessage).toHaveBeenCalledWith({ type: 'skip-waiting' })
    expect(reload).not.toHaveBeenCalled()
    sw.emit('controllerchange')
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('si otra pestaña ya actualizó, esta avisa en vez de recargarse sola', async () => {
    const { onUpdate } = await setup()
    sw.emit('controllerchange')
    expect(onUpdate).toHaveBeenCalledTimes(1)
    expect(reload).not.toHaveBeenCalled()
  })

  it('Actualizar sin versión esperando (ya activa) solo recarga', async () => {
    const { applyUpdate } = await setup()
    applyUpdate()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('busca versiones nuevas al volver a la pestaña y cada hora', async () => {
    await setup()
    document.emit('visibilitychange')
    expect(reg.update).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(60 * 60 * 1000)
    expect(reg.update).toHaveBeenCalledTimes(2)
  })

  it('sin service workers no hace nada', async () => {
    vi.resetModules()
    vi.stubGlobal('navigator', {})
    const { registerServiceWorker } = await import('./register.js')
    expect(() => registerServiceWorker('/sw.js', vi.fn())).not.toThrow()
  })
})
