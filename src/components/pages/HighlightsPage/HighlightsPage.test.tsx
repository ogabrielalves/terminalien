import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_HIGHLIGHT_RULES } from '../../../domain/highlightDefaults'
import { useHighlightStore } from '../../../store/highlightStore'
import { HighlightsPage } from './HighlightsPage'

beforeEach(() => {
  localStorage.clear()
  useHighlightStore.setState({ rules: DEFAULT_HIGHLIGHT_RULES, selectedId: 'destructive' })
})

describe('HighlightsPage', () => {
  it('composes the rule list, editor and live preview', () => {
    render(<HighlightsPage />)
    expect(screen.getByRole('heading', { name: 'Destaques do terminal' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Regras de destaque' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Editar regra' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Pré-visualização ao vivo' })).toBeInTheDocument()
  })

  it('adds and selects a new rule', async () => {
    render(<HighlightsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Novo destaque' }))
    expect(screen.getByRole('heading', { name: 'Destaque 1' })).toBeInTheDocument()
  })
})
