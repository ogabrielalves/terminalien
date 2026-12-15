import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  listServers: vi.fn(),
  probeServer: vi.fn(),
  localHome: vi.fn(),
  localList: vi.fn(),
  onShellClosed: vi.fn(),
  closeWindow: vi.fn(),
  minimizeWindow: vi.fn(),
  toggleMaximizeWindow: vi.fn(),
}))
vi.mock('./api/client', () => ({ api }))

import App from './App'
import { useServersStore } from './store/serversStore'
import { initialWorkspaceState, useWorkspaceStore } from './store/workspaceStore'

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.listServers.mockResolvedValue([{ id: 'a', name: 'api-prod-01', host: 'h', port: 22, username: 'gabriel', group: 'Produção', auth: { kind: 'agent' }, initialDir: '~', pinnedDirs: [], lastAccess: null }])
  api.probeServer.mockResolvedValue(12)
  api.localHome.mockResolvedValue('/home/gabriel')
  api.localList.mockResolvedValue({ path: '/home/gabriel', entries: [] })
  api.onShellClosed.mockResolvedValue(() => {})
  useServersStore.setState({ servers: [], statuses: {} })
  useWorkspaceStore.setState(initialWorkspaceState)
})

describe('App', () => {
  it('loads the saved servers into the sidebar', async () => {
    render(<App />)
    expect(await screen.findByText('api-prod-01')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('12 ms')).toBeInTheDocument())
  })

  it('opens the server overview and the highlight settings from the sidebar', async () => {
    render(<App />)
    await userEvent.click(screen.getAllByRole('button', { name: 'Servidores' })[0])
    expect(screen.getByRole('heading', { name: 'Todos os servidores' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(screen.getByRole('heading', { name: 'Destaques do terminal' })).toBeInTheDocument()
  })

  it('hides the sidebar with Ctrl+B', async () => {
    render(<App />)
    expect(screen.getByRole('navigation', { name: 'Servidores' })).toBeInTheDocument()
    await userEvent.keyboard('{Control>}b{/Control}')
    expect(screen.queryByRole('navigation', { name: 'Servidores' })).not.toBeInTheDocument()
  })

  it('opens the new server dialog', async () => {
    render(<App />)
    await userEvent.click(screen.getAllByRole('button', { name: 'Novo servidor' })[0])
    expect(screen.getByRole('dialog', { name: 'Novo servidor' })).toBeInTheDocument()
  })
})
