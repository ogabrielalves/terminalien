import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchField } from './SearchField'

describe('SearchField', () => {
  it('reports typed text', async () => {
    const onChange = vi.fn()
    render(<SearchField value="" onChange={onChange} placeholder="Buscar servidor ou pasta" />)
    await userEvent.type(screen.getByLabelText('Buscar servidor ou pasta'), 'a')
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('shows the current value', () => {
    render(<SearchField value="api" onChange={() => {}} placeholder="Buscar" />)
    expect(screen.getByLabelText('Buscar')).toHaveValue('api')
  })
})
