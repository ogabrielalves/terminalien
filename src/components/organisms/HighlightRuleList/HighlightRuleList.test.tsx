import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_HIGHLIGHT_RULES } from '../../../domain/highlightDefaults'
import { useHighlightStore } from '../../../store/highlightStore'
import { HighlightRuleList } from './HighlightRuleList'

beforeEach(() => {
  localStorage.clear()
  useHighlightStore.setState({ rules: DEFAULT_HIGHLIGHT_RULES, selectedId: 'destructive' })
})

describe('HighlightRuleList', () => {
  it('groups rules and counts the active ones', () => {
    render(<HighlightRuleList />)
    expect(screen.getByText('Erros e alertas')).toBeInTheDocument()
    expect(screen.getByText('Comandos perigosos')).toBeInTheDocument()
    expect(screen.getByText('10 ativas')).toBeInTheDocument()
  })

  it('selects a rule', async () => {
    render(<HighlightRuleList />)
    await userEvent.click(screen.getByRole('button', { name: /Avisos/ }))
    expect(useHighlightStore.getState().selectedId).toBe('warning')
  })

  it('toggles a rule and updates the counter', async () => {
    render(<HighlightRuleList />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar Caminhos' }))
    expect(screen.getByText('11 ativas')).toBeInTheDocument()
  })

  it('shows the animation of each rule', () => {
    render(<HighlightRuleList />)
    expect(screen.getAllByText('Pulsar').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Sem animação').length).toBeGreaterThan(0)
  })
})
