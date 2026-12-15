import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_HIGHLIGHT_RULES } from '../../../domain/highlightDefaults'
import { useHighlightStore } from '../../../store/highlightStore'
import { HighlightEditor } from './HighlightEditor'

const rule = () => useHighlightStore.getState().rules.find((item) => item.id === 'destructive')!

beforeEach(() => {
  localStorage.clear()
  useHighlightStore.setState({ rules: DEFAULT_HIGHLIGHT_RULES, selectedId: 'destructive' })
})

describe('HighlightEditor', () => {
  it('shows the selected rule', () => {
    render(<HighlightEditor />)
    expect(screen.getByRole('heading', { name: 'Comandos destrutivos' })).toBeInTheDocument()
    expect(screen.getByLabelText('Termos ou expressão regular')).toHaveValue('rm -rf|dd if=|mkfs|chmod -R 777')
    expect(screen.getByRole('button', { name: 'Cor vermelho' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Sólido' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Pulsar' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('changes color, background and animation', async () => {
    render(<HighlightEditor />)
    await userEvent.click(screen.getByRole('button', { name: 'Cor azul' }))
    await userEvent.click(screen.getByRole('button', { name: 'Suave' }))
    await userEvent.click(screen.getByRole('button', { name: 'Brilho' }))
    expect(rule()).toMatchObject({ colorKey: 'blue', background: 'soft', animation: 'glow' })
  })

  it('toggles bold and underline', async () => {
    render(<HighlightEditor />)
    await userEvent.click(screen.getByRole('button', { name: 'Negrito' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sublinhado' }))
    expect(rule()).toMatchObject({ isBold: false, isUnderline: true })
  })

  it('edits the pattern and flags invalid expressions', async () => {
    render(<HighlightEditor />)
    const field = screen.getByLabelText('Termos ou expressão regular')
    await userEvent.clear(field)
    await userEvent.type(field, '(')
    expect(rule().pattern).toBe('(')
    expect(field).toHaveAttribute('aria-invalid', 'true')
  })

  it('renders nothing without a selected rule', () => {
    useHighlightStore.setState({ selectedId: 'missing' })
    const { container } = render(<HighlightEditor />)
    expect(container).toBeEmptyDOMElement()
  })
})
