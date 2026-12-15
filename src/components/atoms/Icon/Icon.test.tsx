import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Icon } from './Icon'

describe('Icon', () => {
  it('renders a decorative svg with the requested size', () => {
    const { container } = render(<Icon name="server" size={18} />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('width', '18')
    expect(svg.querySelectorAll('rect')).toHaveLength(2)
  })

  it('applies fill, color and stroke width', () => {
    const { container } = render(<Icon name="folder" fill="rgba(123,167,255,0.18)" color="#7ba7ff" strokeWidth={1.6} />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('fill', 'rgba(123,167,255,0.18)')
    expect(svg).toHaveAttribute('stroke', '#7ba7ff')
    expect(svg).toHaveAttribute('stroke-width', '1.6')
  })
})
