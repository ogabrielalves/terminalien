import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { IconButton } from './IconButton'

describe('IconButton', () => {
  it('is named by its label and fires onClick', async () => {
    const onClick = vi.fn()
    render(<IconButton label="Atualizar" icon="refresh" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not fire when disabled', async () => {
    const onClick = vi.fn()
    render(<IconButton label="Atualizar" icon="refresh" onClick={onClick} disabled />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('applies the requested size', () => {
    render(<IconButton label="x" icon="close" size={22} />)
    expect(screen.getByRole('button')).toHaveStyle({ width: '22px', height: '22px' })
  })
})
