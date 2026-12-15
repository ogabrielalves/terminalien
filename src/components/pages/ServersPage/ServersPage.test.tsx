import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ connectServer: vi.fn(), probeServer: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import type { Server } from '../../../api/types'
import { useServersStore } from '../../../store/serversStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { ServersPage } from './ServersPage'

const server = (id: string, name: string, group: string): Server => ({ id, name, host: `${id}.h`, port: 22, username: 'gabriel', group, auth: { kind: 'agent' }, initialDir: '~', pinnedDirs: ['~'], lastAccess: null })

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.connectServer.mockResolvedValue({ sessionId: 'x', home: '/h' })
  api.probeServer.mockResolvedValue(5)
  useWorkspaceStore.setState(initialWorkspaceState)
  useServersStore.setState({
    servers: [server('a', 'api-prod-01', 'Produção'), server('b', 'staging-api', 'Staging'), server('c', 'vps', 'Pessoal')],
    statuses: {
      a: { state: 'online', latencyMs: 12, error: null },
      b: { state: 'online', latencyMs: 41, error: null },
      c: { state: 'offline', latencyMs: null, error: 'Tempo esgotado ao conectar na porta 22.' },
    },
  })
})

describe('ServersPage', () => {
  it('summarizes how many servers are online', () => {
    render(<ServersPage />)
    expect(screen.getByRole('heading', { name: 'Todos os servidores' })).toBeInTheDocument()
    expect(screen.getByText('3 servidores, 2 online')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(3)
  })

  it('filters cards by group', async () => {
    render(<ServersPage />)
    await userEvent.click(screen.getByRole('button', { name: /Staging/ }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'staging-api' })).toBeInTheDocument()
  })

  it('opens a server in terminal or files mode', async () => {
    render(<ServersPage />)
    const [terminal] = screen.getAllByRole('button', { name: 'Terminal' })
    await userEvent.click(terminal)
    expect(api.connectServer).toHaveBeenCalledWith('a')
    expect(useWorkspaceStore.getState().mode).toBe('terminal')

    const [files] = screen.getAllByRole('button', { name: 'Arquivos' })
    await userEvent.click(files)
    expect(useWorkspaceStore.getState().mode).toBe('files')
  })

  it('retries an offline server', async () => {
    render(<ServersPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(api.probeServer).toHaveBeenCalledWith('c.h', 22)
  })

  it('opens the new server dialog', async () => {
    render(<ServersPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Novo servidor' }))
    expect(useWorkspaceStore.getState().isNewServerOpen).toBe(true)
  })
})
