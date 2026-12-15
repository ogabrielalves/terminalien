import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_HIGHLIGHT_RULES } from '../domain/highlightDefaults'
import { DEFAULT_SELECTED_RULE_ID, useHighlightStore } from './highlightStore'

const state = () => useHighlightStore.getState()

beforeEach(() => {
  localStorage.clear()
  useHighlightStore.setState({ rules: DEFAULT_HIGHLIGHT_RULES, selectedId: DEFAULT_SELECTED_RULE_ID })
})

describe('highlightStore', () => {
  it('starts with the default rules and the destructive rule selected', () => {
    expect(state().rules).toHaveLength(DEFAULT_HIGHLIGHT_RULES.length)
    expect(state().selectedId).toBe('destructive')
  })

  it('selects a rule', () => {
    state().select('error')
    expect(state().selectedId).toBe('error')
  })

  it('patches only the targeted rule', () => {
    state().patch('error', { colorKey: 'blue', isBold: false })
    expect(state().rules.find((rule) => rule.id === 'error')).toMatchObject({ colorKey: 'blue', isBold: false })
    expect(state().rules.find((rule) => rule.id === 'warning')?.colorKey).toBe('amber')
  })

  it('toggles a rule on and off', () => {
    state().toggle('path')
    expect(state().rules.find((rule) => rule.id === 'path')?.isEnabled).toBe(true)
    state().toggle('path')
    expect(state().rules.find((rule) => rule.id === 'path')?.isEnabled).toBe(false)
  })

  it('adds a numbered custom rule and selects it', () => {
    state().add()
    state().add()
    const custom = state().rules.filter((rule) => rule.group === 'Personalizados')
    expect(custom.map((rule) => rule.name)).toEqual(['Destaque 1', 'Destaque 2'])
    expect(state().selectedId).toBe(custom[1].id)
  })
})
