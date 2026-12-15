import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ServerItem } from './ServerItem'

describe('ServerItem', () => {
  it('shows name, address, latency and status', () => {
    render(<ServerItem name="api-prod-01" subtitle="gabriel@10.0.4.21" trailing="12 ms" state="online" isSelected={false} onClick={() => {}} />)
    expect(screen.getByText('api-prod-01')).toBeInTheDocument()
    expect(screen.getByText('gabriel@10.0.4.21')).toBeInTheDocument()
    expect(screen.getByText('12 ms')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'online' })).toBeInTheDocument()
  })

  it('omits the status dot for the local computer', () => {
    render(<ServerItem name="Meu PC" subtitle="/home/g" isLocal isSelected onClick={() => {}} />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'true')
  })

  it('fires onClick', async () => {
    const onClick = vi.fn()
    render(<ServerItem name="a" subtitle="b" isSelected={false} onClick={onClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalled()
  })
})
