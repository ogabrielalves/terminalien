import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  localHome: vi.fn(),
  connectServer: vi.fn(),
  disconnectSession: vi.fn(),
  closeWindow: vi.fn(),
  minimizeWindow: vi.fn(),
  toggleMaximizeWindow: vi.fn(),
}))
vi.mock('../../../api/client', () => ({ api }))

import type { Server } from '../../../api/types'
import { useServersStore } from '../../../store/serversStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { ServerSidebar } from './ServerSidebar'

const server = (id: string, name: string, group: string, overrides: Partial<Server> = {}): Server => ({
  id,
  name,
  host: `${id}.host`,
  port: 22,
  username: 'gabriel',
  group,
  auth: { kind: 'agent' },
  initialDir: '~',
  pinnedDirs: [],
  lastAccess: null,
  ...overrides,
})

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.localHome.mockResolvedValue('/home/gabriel')
  api.connectServer.mockResolvedValue({ sessionId: 'x1', home: '/home/gabriel' })
  useWorkspaceStore.setState(initialWorkspaceState)
  useServersStore.setState({
    servers: [
      server('a', 'api-prod-01', 'Produção', { pinnedDirs: ['~/apps/pagamentos'] }),
      server('b', 'staging-api', 'Staging'),
    ],
    statuses: { a: { state: 'online', latencyMs: 12, error: null }, b: { state: 'offline', latencyMs: null, error: 'x' } },
  })
})

describe('ServerSidebar', () => {
  it('lists servers by group with latency and the local computer', async () => {
    render(<ServerSidebar />)
    expect(screen.getByRole('region', { name: 'Produção' })).toBeInTheDocument()
    expect(screen.getByText('12 ms')).toBeInTheDocument()
    expect(screen.getByText('staging-api')).toBeInTheDocument()
    expect(await screen.findByText('/home/gabriel')).toBeInTheDocument()
  })

  it('filters by the search text', async () => {
    render(<ServerSidebar />)
    await userEvent.type(screen.getByLabelText('Buscar servidor ou pasta'), 'staging')
    expect(screen.queryByText('api-prod-01')).not.toBeInTheDocument()
    expect(screen.getByText('staging-api')).toBeInTheDocument()
  })

  it('opens a tab when a server is clicked and then shows its pinned folders', async () => {
    render(<ServerSidebar />)
    expect(screen.queryByText('~/apps/pagamentos')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /api-prod-01/ }))

    expect(api.connectServer).toHaveBeenCalledWith('a')
    expect(await screen.findByText('~/apps/pagamentos')).toBeInTheDocument()
  })

  it('selects the local computer as the files target', async () => {
    render(<ServerSidebar />)
    await userEvent.click(screen.getByRole('button', { name: /Meu PC/ }))
    expect(useWorkspaceStore.getState().filesTarget).toBe('local')
  })

  it('opens the new server dialog and the overview', async () => {
    render(<ServerSidebar />)
    await userEvent.click(screen.getByRole('button', { name: 'Novo servidor' }))
    expect(useWorkspaceStore.getState().isNewServerOpen).toBe(true)

    await userEvent.click(screen.getByRole('button', { name: 'Servidores' }))
    expect(useWorkspaceStore.getState().view).toBe('servers')
  })

  it('opens the highlight settings and collapses itself', async () => {
    render(<ServerSidebar />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(useWorkspaceStore.getState().view).toBe('highlights')

    await userEvent.click(screen.getByRole('button', { name: 'Minimizar painel de servidores' }))
    expect(useWorkspaceStore.getState().isSidebarOpen).toBe(false)
  })

  it('guides the user when there are no servers', () => {
    useServersStore.setState({ servers: [], statuses: {} })
    render(<ServerSidebar />)
    expect(screen.getByText(/Nenhum servidor ainda/)).toBeInTheDocument()
  })

  it('opens the edit and delete dialogs from the server menu', async () => {
    render(<ServerSidebar />)
    const name = screen.getAllByRole('button', { name: 'Mais ações' })[0]
    await userEvent.click(name)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Editar servidor' }))
    expect(useWorkspaceStore.getState().editingServerId).not.toBeNull()

    fireEvent.contextMenu(screen.getAllByRole('button', { name: /@/ })[0])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir servidor' }))
    expect(useWorkspaceStore.getState().deletingServerId).not.toBeNull()
  })
})
