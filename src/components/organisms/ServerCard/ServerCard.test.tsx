import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Server } from '../../../api/types'
import { ServerCard } from './ServerCard'

const server: Server = {
  id: 'a',
  name: 'api-prod-01',
  host: '10.0.4.21',
  port: 22,
  username: 'gabriel',
  group: 'Produção',
  auth: { kind: 'agent' },
  initialDir: '~',
  pinnedDirs: ['~/apps/pagamentos', '/var/log'],
  lastAccess: null,
}

const handlers = () => ({ onOpenTerminal: vi.fn(), onOpenFiles: vi.fn(), onRetry: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() })

describe('ServerCard', () => {
  it('shows identity, status and pinned folders', () => {
    render(<ServerCard server={server} status={{ state: 'online', latencyMs: 12, error: null }} {...handlers()} />)
    expect(screen.getByRole('heading', { name: 'api-prod-01' })).toBeInTheDocument()
    expect(screen.getByText('gabriel@10.0.4.21:22')).toBeInTheDocument()
    expect(screen.getByText('Online · 12 ms')).toBeInTheDocument()
    expect(screen.getByText('~/apps/pagamentos')).toBeInTheDocument()
    expect(screen.getByText('Produção · último acesso nunca')).toBeInTheDocument()
  })

  it('opens the terminal and the files for reachable servers', async () => {
    const callbacks = handlers()
    render(<ServerCard server={server} status={{ state: 'online', latencyMs: 12, error: null }} {...callbacks} />)
    await userEvent.click(screen.getByRole('button', { name: 'Terminal' }))
    await userEvent.click(screen.getByRole('button', { name: 'Arquivos' }))
    expect(callbacks.onOpenTerminal).toHaveBeenCalled()
    expect(callbacks.onOpenFiles).toHaveBeenCalled()
  })

  it('offers a retry with the error when the server is offline', async () => {
    const callbacks = handlers()
    render(<ServerCard server={server} status={{ state: 'offline', latencyMs: null, error: 'Tempo esgotado ao conectar na porta 22.' }} {...callbacks} />)
    expect(screen.getByText('Tempo esgotado ao conectar na porta 22.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Terminal' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(callbacks.onRetry).toHaveBeenCalled()
  })

  it('opens the actions menu and edits the server', async () => {
    const callbacks = handlers()
    render(<ServerCard server={server} status={{ state: 'online', latencyMs: 12, error: null }} {...callbacks} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mais ações de api-prod-01' }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Editar servidor', 'Excluir servidor'])

    await userEvent.click(screen.getByRole('menuitem', { name: 'Editar servidor' }))
    expect(callbacks.onEdit).toHaveBeenCalled()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('asks to delete from the menu and closes it when the button is pressed again', async () => {
    const callbacks = handlers()
    render(<ServerCard server={server} status={{ state: 'offline', latencyMs: null, error: null }} {...callbacks} />)
    const button = screen.getByRole('button', { name: 'Mais ações de api-prod-01' })
    await userEvent.click(button)
    await userEvent.click(button)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await userEvent.click(button)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir servidor' }))
    expect(callbacks.onDelete).toHaveBeenCalled()
  })
})
