import { describe, expect, it, vi } from 'vitest'
import type { HighlightRule } from '../../../domain/highlight'
import { DEFAULT_HIGHLIGHT_RULES } from '../../../domain/highlightDefaults'
import { attachHighlights, styleDecorationElement, type HighlightableTerminal } from './terminalHighlights'

const rule = (id: string): HighlightRule => DEFAULT_HIGHLIGHT_RULES.find((item) => item.id === id)!

function fakeTerminal(lines: string[], cursorLine: number) {
  const decorations: { marker: { offset: number }; x: number; width: number; foregroundColor: string; backgroundColor?: string }[] = []
  const renderListeners: ((element: HTMLElement) => void)[] = []
  const terminal: HighlightableTerminal = {
    buffer: { active: { baseY: 0, cursorY: cursorLine, getLine: (y) => (lines[y] === undefined ? undefined : { translateToString: () => lines[y] }) } },
    registerMarker: (offset = 0) => ({ line: terminal.buffer.active.cursorY + offset, isDisposed: false, dispose: vi.fn(), offset }) as never,
    registerDecoration: (options) => {
      decorations.push(options as never)
      return { onRender: (listener: (element: HTMLElement) => void) => renderListeners.push(listener) }
    },
  }
  return { terminal, decorations, renderListeners }
}

describe('attachHighlights', () => {
  it('decorates matches on completed lines only', () => {
    const { terminal, decorations } = fakeTerminal(['ok', 'disk ERROR here', 'typing sudo'], 2)
    attachHighlights(terminal, () => [rule('error'), rule('superuser')]).scan()

    expect(decorations).toHaveLength(1)
    expect(decorations[0]).toMatchObject({ x: 5, width: 5 })
    expect(decorations[0].marker.offset).toBe(-1)
  })

  it('does not rescan lines that were already processed', () => {
    const lines = ['ERROR one', 'ERROR two', 'prompt']
    const { terminal, decorations } = fakeTerminal(lines, 1)
    const highlights = attachHighlights(terminal, () => [rule('error')])
    highlights.scan()
    expect(decorations).toHaveLength(1)

    terminal.buffer.active.cursorY = 2
    highlights.scan()
    expect(decorations).toHaveLength(2)

    highlights.scan()
    expect(decorations).toHaveLength(2)
  })

  it('uses the current rules on every scan and skips disabled ones', () => {
    const { terminal, decorations } = fakeTerminal(['ERROR', ''], 1)
    attachHighlights(terminal, () => [{ ...rule('error'), isEnabled: false }]).scan()
    expect(decorations).toHaveLength(0)
  })

  it('styles the overlay element when it renders', () => {
    const { terminal, renderListeners } = fakeTerminal(['ERROR', ''], 1)
    attachHighlights(terminal, () => [rule('error')]).scan()

    const element = document.createElement('div')
    renderListeners[0](element)
    expect(element.classList.contains('an-pulse')).toBe(true)
  })
})

describe('styleDecorationElement', () => {
  it('adds underline and blink fill', () => {
    const element = document.createElement('div')
    styleDecorationElement(element, { ...rule('error'), isUnderline: true, animation: 'blink' })
    expect(element.style.borderBottom).toContain('1px solid')
    expect(element.classList.contains('an-blink')).toBe(true)
    expect(element.style.background).not.toBe('')
  })

  it('leaves non animated rules without classes', () => {
    const element = document.createElement('div')
    styleDecorationElement(element, rule('warning'))
    expect(element.className).toBe('')
  })
})
