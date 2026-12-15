import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormField } from './FormField'

describe('FormField', () => {
  it('labels its control', () => {
    render(
      <FormField label="Host ou IP">
        <input />
      </FormField>,
    )
    expect(screen.getByLabelText('Host ou IP')).toBeInTheDocument()
  })

  it('supports a fixed width', () => {
    const { container } = render(
      <FormField label="Porta" width={96}>
        <input />
      </FormField>,
    )
    expect(container.querySelector('label')).toHaveStyle({ width: '96px' })
  })
})
