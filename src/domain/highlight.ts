import type { CSSProperties } from 'react'

export type HighlightColorKey = 'red' | 'orange' | 'amber' | 'green' | 'cyan' | 'blue' | 'magenta'
export type HighlightBackground = 'none' | 'soft' | 'solid'
export type HighlightAnimation = 'none' | 'pulse' | 'blink' | 'glow'

export interface HighlightRule {
  id: string
  group: string
  name: string
  pattern: string
  sample: string
  colorKey: HighlightColorKey
  background: HighlightBackground
  isBold: boolean
  isUnderline: boolean
  animation: HighlightAnimation
  isEnabled: boolean
}

export interface CompiledRule {
  rule: HighlightRule
  regex: RegExp
}

export interface HighlightMatch {
  start: number
  end: number
  rule: HighlightRule
}

export const HIGHLIGHT_COLORS: Record<HighlightColorKey, { label: string; hex: string; rgb: string }> = {
  red: { label: 'vermelho', hex: '#f87171', rgb: '248,113,113' },
  orange: { label: 'laranja', hex: '#fb923c', rgb: '251,146,60' },
  amber: { label: 'âmbar', hex: '#fbbf24', rgb: '251,191,36' },
  green: { label: 'verde', hex: '#4ade80', rgb: '74,222,128' },
  cyan: { label: 'ciano', hex: '#5fd4e8', rgb: '95,212,232' },
  blue: { label: 'azul', hex: '#7ba7ff', rgb: '123,167,255' },
  magenta: { label: 'magenta', hex: '#e879f9', rgb: '232,121,249' },
}

export const ANIMATION_LABELS: Record<HighlightAnimation, string> = {
  none: 'Sem animação',
  pulse: 'Pulsar',
  blink: 'Piscar',
  glow: 'Brilho',
}

export const ANIMATION_CLASSES: Record<HighlightAnimation, string> = {
  none: '',
  pulse: 'an-pulse',
  blink: 'an-blink',
  glow: 'an-glow',
}

const SOLID_TEXT_COLOR = '#16090a'
const SOFT_ALPHA = 0.18

export function ruleChipStyle(rule: HighlightRule): CSSProperties {
  const color = HIGHLIGHT_COLORS[rule.colorKey]
  const isSolid = rule.background === 'solid'
  const background = isSolid ? color.hex : rule.background === 'soft' ? `rgba(${color.rgb},${SOFT_ALPHA})` : 'transparent'
  return {
    color: isSolid ? SOLID_TEXT_COLOR : color.hex,
    background,
    fontWeight: rule.isBold ? 600 : 400,
    textDecoration: rule.isUnderline ? 'underline' : 'none',
    ['--c' as string]: `rgba(${color.rgb},0.6)`,
    padding: '1px 6px',
    borderRadius: 5,
  }
}

export function blendHex(foregroundRgb: string, alpha: number, backgroundHex: string): string {
  const foreground = foregroundRgb.split(',').map(Number)
  const background = [1, 3, 5].map((index) => parseInt(backgroundHex.slice(index, index + 2), 16))
  const mixed = foreground.map((channel, index) => Math.round(channel * alpha + background[index] * (1 - alpha)))
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

export function terminalColors(rule: HighlightRule, terminalBackground: string): { foreground: string; background?: string } {
  const color = HIGHLIGHT_COLORS[rule.colorKey]
  if (rule.background === 'solid') return { foreground: SOLID_TEXT_COLOR, background: color.hex }
  if (rule.background === 'soft') return { foreground: color.hex, background: blendHex(color.rgb, SOFT_ALPHA, terminalBackground) }
  return { foreground: color.hex }
}

export function compileRules(rules: HighlightRule[]): CompiledRule[] {
  const compiled: CompiledRule[] = []
  for (const rule of rules) {
    if (!rule.isEnabled || !rule.pattern) continue
    try {
      compiled.push({ rule, regex: new RegExp(rule.pattern, 'g') })
    } catch {
      continue
    }
  }
  return compiled
}

export function findMatches(text: string, compiled: CompiledRule[]): HighlightMatch[] {
  const matches: HighlightMatch[] = []
  const overlaps = (start: number, end: number) => matches.some((match) => start < match.end && end > match.start)
  for (const { rule, regex } of compiled) {
    regex.lastIndex = 0
    for (let found = regex.exec(text); found; found = regex.exec(text)) {
      if (found[0].length === 0) {
        regex.lastIndex += 1
        continue
      }
      const start = found.index
      const end = start + found[0].length
      if (!overlaps(start, end)) matches.push({ start, end, rule })
    }
  }
  return matches.sort((a, b) => a.start - b.start)
}

export function isValidPattern(pattern: string): boolean {
  try {
    new RegExp(pattern)
    return true
  } catch {
    return false
  }
}
