import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_HIGHLIGHT_RULES } from '../../../domain/highlightDefaults'
import { useHighlightStore } from '../../../store/highlightStore'
import { HighlightPreview } from './HighlightPreview'

beforeEach(() => {
  localStorage.clear()
  useHighlightStore.setState({ rules: DEFAULT_HIGHLIGHT_RULES, selectedId: 'destructive' })
})

describe('HighlightPreview', () => {
  it('styles matches with the rule colors and animation', () => {
    render(<HighlightPreview />)
    const destructive = screen.getByText('rm -rf')
    expect(destructive).toHaveClass('an-pulse')
    expect(destructive).toHaveStyle({ background: '#f87171' })
  })

  it('leaves text plain when its rule is disabled', () => {
    render(<HighlightPreview />)
    expect(screen.queryByText('/var/log/auth.log')).not.toBeInTheDocument()
  })

  it('reacts to rule changes', () => {
    render(<HighlightPreview />)
    act(() => useHighlightStore.getState().patch('warning', { colorKey: 'blue' }))
    expect(screen.getByText('WARN')).toHaveStyle({ color: '#7ba7ff' })
  })
})
