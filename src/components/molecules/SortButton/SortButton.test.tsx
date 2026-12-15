import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SortButton } from './SortButton'

describe('SortButton', () => {
  it('shows the label and reports clicks', async () => {
    const onClick = vi.fn()
    render(<SortButton label="Nome" isActive={false} direction="asc" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ordenar por Nome' }))
    expect(onClick).toHaveBeenCalled()
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows the arrow only while active and flips it with the direction', () => {
    const { container, rerender } = render(<SortButton label="Nome" isActive={false} direction="asc" onClick={() => {}} />)
    expect(container.querySelector('[data-direction]')).toBeNull()

    rerender(<SortButton label="Nome" isActive direction="asc" onClick={() => {}} />)
    expect(container.querySelector('[data-direction="asc"]')).toHaveStyle({ transform: 'rotate(180deg)' })

    rerender(<SortButton label="Nome" isActive direction="desc" onClick={() => {}} />)
    expect(container.querySelector('[data-direction="desc"]')).toHaveStyle({ transform: 'none' })
  })
})
