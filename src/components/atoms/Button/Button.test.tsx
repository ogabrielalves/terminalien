import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renders its label and handles clicks', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Testar conexão</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Testar conexão' }))
    expect(onClick).toHaveBeenCalled()
  })

  it('shows an icon when requested', () => {
    const { container } = render(<Button icon="plus">Novo servidor</Button>)
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('is inert when disabled', async () => {
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} disabled>
        Salvar
      </Button>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('supports the danger variant', () => {
    render(<Button variant="danger">Excluir</Button>)
    expect(screen.getByRole('button', { name: 'Excluir' }).className).toContain('danger')
  })
})
