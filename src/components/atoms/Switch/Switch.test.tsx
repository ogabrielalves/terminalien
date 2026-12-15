import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Switch } from './Switch'

describe('Switch', () => {
  it('exposes its checked state', () => {
    render(<Switch checked label="Ativar Erros" onChange={() => {}} />)
    expect(screen.getByRole('switch', { name: 'Ativar Erros' })).toBeChecked()
  })

  it('calls onChange when clicked', async () => {
    const onChange = vi.fn()
    render(<Switch checked={false} label="Ativar Erros" onChange={onChange} />)
    await userEvent.click(screen.getByRole('switch'))
    expect(onChange).toHaveBeenCalled()
  })
})
