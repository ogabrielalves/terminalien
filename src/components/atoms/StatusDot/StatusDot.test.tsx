import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusDot } from './StatusDot'

describe('StatusDot', () => {
  it.each([
    ['online', 'online'],
    ['connecting', 'conectando'],
    ['offline', 'offline'],
    ['closed', 'encerrado'],
  ] as const)('describes the %s state', (state, label) => {
    render(<StatusDot state={state} />)
    expect(screen.getByRole('img', { name: label })).toBeInTheDocument()
  })

  it('uses the requested size', () => {
    render(<StatusDot state="online" size={7} />)
    expect(screen.getByRole('img')).toHaveStyle({ width: '7px', height: '7px' })
  })
})
