import { describe, expect, it } from 'vitest'
import {
  blendHex,
  compileRules,
  findMatches,
  isValidPattern,
  ruleChipStyle,
  terminalColors,
  type HighlightRule,
} from './highlight'
import { DEFAULT_HIGHLIGHT_RULES } from './highlightDefaults'

const rule = (overrides: Partial<HighlightRule>): HighlightRule => ({
  id: 'r',
  group: 'g',
  name: 'n',
  pattern: 'ERROR',
  sample: 'ERROR',
  colorKey: 'red',
  background: 'none',
  isBold: false,
  isUnderline: false,
  animation: 'none',
  isEnabled: true,
  ...overrides,
})

describe('ruleChipStyle', () => {
  it('uses the color as text on transparent background by default', () => {
    const style = ruleChipStyle(rule({}))
    expect(style.color).toBe('#f87171')
    expect(style.background).toBe('transparent')
    expect(style.fontWeight).toBe(400)
    expect(style.textDecoration).toBe('none')
  })

  it('builds soft and solid backgrounds', () => {
    expect(ruleChipStyle(rule({ background: 'soft' })).background).toBe('rgba(248,113,113,0.18)')
    const solid = ruleChipStyle(rule({ background: 'solid' }))
    expect(solid.background).toBe('#f87171')
    expect(solid.color).toBe('#16090a')
  })

  it('applies bold and underline', () => {
    const style = ruleChipStyle(rule({ isBold: true, isUnderline: true }))
    expect(style.fontWeight).toBe(600)
    expect(style.textDecoration).toBe('underline')
  })
})

describe('blendHex', () => {
  it('mixes a color over a background', () => {
    expect(blendHex('255,255,255', 0.5, '#000000')).toBe('#808080')
    expect(blendHex('248,113,113', 0, '#0d0e10')).toBe('#0d0e10')
  })
})

describe('terminalColors', () => {
  it('returns only a foreground without background', () => {
    expect(terminalColors(rule({}), '#0d0e10')).toEqual({ foreground: '#f87171' })
  })

  it('returns a blended background for soft and the color for solid', () => {
    expect(terminalColors(rule({ background: 'soft' }), '#0d0e10').background).toMatch(/^#[0-9a-f]{6}$/)
    expect(terminalColors(rule({ background: 'solid' }), '#0d0e10')).toEqual({ foreground: '#16090a', background: '#f87171' })
  })
})

describe('compileRules', () => {
  it('skips disabled, empty and invalid patterns', () => {
    const compiled = compileRules([
      rule({ id: 'a' }),
      rule({ id: 'b', isEnabled: false }),
      rule({ id: 'c', pattern: '' }),
      rule({ id: 'd', pattern: '(' }),
    ])
    expect(compiled.map((item) => item.rule.id)).toEqual(['a'])
  })
})

describe('findMatches', () => {
  it('finds every occurrence of every rule sorted by position', () => {
    const compiled = compileRules([rule({ id: 'warn', pattern: 'WARN' }), rule({ id: 'error', pattern: 'ERROR' })])
    const matches = findMatches('WARN a ERROR b WARN', compiled)
    expect(matches.map((match) => [match.rule.id, match.start, match.end])).toEqual([
      ['warn', 0, 4],
      ['error', 7, 12],
      ['warn', 15, 19],
    ])
  })

  it('lets earlier rules win overlaps', () => {
    const compiled = compileRules([rule({ id: 'first', pattern: 'active \\(running\\)' }), rule({ id: 'second', pattern: 'running' })])
    expect(findMatches('active (running)', compiled).map((match) => match.rule.id)).toEqual(['first'])
  })

  it('ignores zero-length matches', () => {
    expect(findMatches('abc', compileRules([rule({ pattern: 'x*' })]))).toEqual([])
  })

  it('works with the default rules', () => {
    const compiled = compileRules(DEFAULT_HIGHLIGHT_RULES)
    const ids = findMatches('sudo tail 203.0.113.45 Failed password ERROR', compiled).map((match) => match.rule.id)
    expect(ids).toEqual(['superuser', 'ip-address', 'ssh-failure', 'error'])
  })
})

describe('isValidPattern', () => {
  it('detects invalid regular expressions', () => {
    expect(isValidPattern('a|b')).toBe(true)
    expect(isValidPattern('(')).toBe(false)
  })
})
