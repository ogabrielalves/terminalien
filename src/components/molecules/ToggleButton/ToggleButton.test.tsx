import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ToggleButton } from './ToggleButton'

describe('ToggleButton', () => {
  it('reflects the pressed state and title', () => {
    render(<ToggleButton label="Servidores" icon="panelLeft" isPressed title="Mostrar ou ocultar servidores (Ctrl+B)" onClick={() => {}} />)
    const button = screen.getByRole('button', { name: 'Servidores' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveAttribute('title', 'Mostrar ou ocultar servidores (Ctrl+B)')
  })

  it('fires onClick', async () => {
    const onClick = vi.fn()
    render(<ToggleButton label="Arquivos" icon="panelRight" isPressed={false} title="t" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalled()
  })
})
