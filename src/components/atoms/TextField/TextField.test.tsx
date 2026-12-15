import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TextField } from './TextField'

describe('TextField', () => {
  it('forwards input props and change events', async () => {
    const onChange = vi.fn()
    render(<TextField aria-label="Nome" placeholder="api" onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Nome'), 'ab')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('switches to the mono variant', () => {
    render(<TextField aria-label="Host" isMono />)
    expect(screen.getByLabelText('Host').className).toContain('mono')
  })
})
