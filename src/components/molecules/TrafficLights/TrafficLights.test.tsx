import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ closeWindow: vi.fn(), minimizeWindow: vi.fn(), toggleMaximizeWindow: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import { TrafficLights } from './TrafficLights'

describe('TrafficLights', () => {
  it('closes, minimizes and maximizes the window', async () => {
    render(<TrafficLights />)
    await userEvent.click(screen.getByRole('button', { name: 'Fechar janela' }))
    await userEvent.click(screen.getByRole('button', { name: 'Minimizar janela' }))
    await userEvent.click(screen.getByRole('button', { name: 'Maximizar janela' }))
    expect(api.closeWindow).toHaveBeenCalled()
    expect(api.minimizeWindow).toHaveBeenCalled()
    expect(api.toggleMaximizeWindow).toHaveBeenCalled()
  })
})
