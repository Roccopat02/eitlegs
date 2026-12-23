import { describe, expect, it } from 'vitest'
import { escapeAction, isTypingTarget, shortcutFor } from './shortcuts.js'

const key = (k, mods = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: false, ...mods })

describe('atajos de teclado', () => {
  it('reconoce cada atajo, en mayúscula o minúscula', () => {
    expect(shortcutFor(key('z', { ctrlKey: true }))).toBe('undo')
    expect(shortcutFor(key('Z', { metaKey: true }))).toBe('undo')
    expect(shortcutFor(key('d'))).toBe('deal')
    expect(shortcutFor(key('N'))).toBe('new')
    expect(shortcutFor(key('m'))).toBe('mute')
    expect(shortcutFor(key('f'))).toBe('fullscreen')
    expect(shortcutFor(key('Escape'))).toBe('escape')
  })

  it('no pisa los atajos del navegador', () => {
    expect(shortcutFor(key('n', { ctrlKey: true }))).toBeNull() // ventana nueva
    expect(shortcutFor(key('f', { ctrlKey: true }))).toBeNull() // buscar
    expect(shortcutFor(key('d', { altKey: true }))).toBeNull()
    expect(shortcutFor(key('z', { ctrlKey: true, shiftKey: true }))).toBeNull() // rehacer
  })

  it('Z sola no deshace, y otras teclas no hacen nada', () => {
    expect(shortcutFor(key('z'))).toBeNull()
    expect(shortcutFor(key('x'))).toBeNull()
    expect(shortcutFor(key('Enter'))).toBeNull()
  })

  it('dejar apretada D no reparte varias veces', () => {
    expect(shortcutFor(key('d', { repeat: true }))).toBeNull()
  })

  it('en un campo de texto las letras se escriben', () => {
    expect(isTypingTarget({ tagName: 'INPUT', type: 'text' })).toBe(true)
    expect(isTypingTarget({ tagName: 'TEXTAREA' })).toBe(true)
    expect(isTypingTarget({ tagName: 'INPUT', type: 'range' })).toBe(false)
    expect(isTypingTarget({ tagName: 'BUTTON' })).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})

describe('Esc', () => {
  const playing = { hasGame: true }

  it('primero cierra la ventana abierta, aunque haya cartas elegidas', () => {
    expect(escapeAction({ ...playing, top: 'options', hasSelection: true })).toBe('close')
    expect(escapeAction({ ...playing, top: 'pause' })).toBe('close')
    expect(escapeAction({ ...playing, top: 'confirm' })).toBe('close')
  })

  it('la pantalla de inicio no se cierra con Esc', () => {
    expect(escapeAction({ ...playing, top: 'home' })).toBeNull()
  })

  it('cierra el aviso de que no quedan jugadas', () => {
    expect(escapeAction({ ...playing, stuckOpen: true, hasSelection: true })).toBe('dismiss-stuck')
  })

  it('sin ventanas, cancela la selección', () => {
    expect(escapeAction({ ...playing, hasSelection: true })).toBe('cancel-selection')
  })

  it('sin ventanas ni selección, pausa', () => {
    expect(escapeAction(playing)).toBe('pause')
  })

  it('con la partida ganada o sin partida no hace nada', () => {
    expect(escapeAction({ ...playing, winOpen: true })).toBeNull()
    expect(escapeAction({})).toBeNull()
  })
})
