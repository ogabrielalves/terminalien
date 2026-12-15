import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SegmentedControl } from './SegmentedControl'

const options = [
  { value: 'remote', label: 'Servidor' },
  { value: 'local', label: 'Meu PC' },
] as const

describe('SegmentedControl', () => {
  it('marks the selected option as pressed', () => {
    render(<SegmentedControl options={[...options]} value="local" onChange={() => {}} ariaLabel="Origem" />)
    expect(screen.getByRole('group', { name: 'Origem' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Meu PC' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Servidor' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('reports the chosen value', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl options={[...options]} value="local" onChange={onChange} ariaLabel="Origem" />)
    await userEvent.click(screen.getByRole('button', { name: 'Servidor' }))
    expect(onChange).toHaveBeenCalledWith('remote')
  })
})
