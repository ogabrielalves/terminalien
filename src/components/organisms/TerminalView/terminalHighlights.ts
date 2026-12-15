import { ANIMATION_CLASSES, HIGHLIGHT_COLORS, compileRules, findMatches, terminalColors, type HighlightRule } from '../../../domain/highlight'

export const TERMINAL_BACKGROUND = '#0d0e10'

interface Marker {
  readonly line: number
  readonly isDisposed: boolean
  dispose(): void
}

interface Decoration {
  onRender(listener: (element: HTMLElement) => void): unknown
}

export interface HighlightableTerminal {
  buffer: {
    active: {
      baseY: number
      cursorY: number
      getLine(y: number): { translateToString(trimRight?: boolean): string } | undefined
    }
  }
  registerMarker(cursorYOffset?: number): Marker | undefined
  registerDecoration(options: { marker: Marker; x: number; width: number; foregroundColor: string; backgroundColor?: string }): Decoration | undefined
}

export function styleDecorationElement(element: HTMLElement, rule: HighlightRule) {
  const color = HIGHLIGHT_COLORS[rule.colorKey]
  element.style.setProperty('--c', `rgba(${color.rgb},0.6)`)
  element.style.pointerEvents = 'none'
  const animationClass = ANIMATION_CLASSES[rule.animation]
  if (animationClass) element.classList.add(animationClass)
  if (rule.isUnderline) element.style.borderBottom = `1px solid ${color.hex}`
  if (rule.animation === 'blink') element.style.background = `rgba(${color.rgb},0.3)`
}

export function attachHighlights(terminal: HighlightableTerminal, getRules: () => HighlightRule[]) {
  let scanFrom: Marker | undefined

  const scan = () => {
    const buffer = terminal.buffer.active
    const cursorLine = buffer.baseY + buffer.cursorY
    const firstLine = scanFrom && !scanFrom.isDisposed ? scanFrom.line : 0
    const compiled = compileRules(getRules())
    for (let line = firstLine; line < cursorLine; line += 1) {
      const text = buffer.getLine(line)?.translateToString(true) ?? ''
      for (const match of findMatches(text, compiled)) {
        const marker = terminal.registerMarker(line - cursorLine)
        if (!marker) continue
        const colors = terminalColors(match.rule, TERMINAL_BACKGROUND)
        const decoration = terminal.registerDecoration({
          marker,
          x: match.start,
          width: match.end - match.start,
          foregroundColor: colors.foreground,
          backgroundColor: colors.background,
        })
        decoration?.onRender((element) => styleDecorationElement(element, match.rule))
      }
    }
    scanFrom?.dispose()
    scanFrom = terminal.registerMarker(0)
  }

  return { scan, dispose: () => scanFrom?.dispose() }
}
