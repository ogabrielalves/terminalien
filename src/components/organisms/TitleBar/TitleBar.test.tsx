import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ closeWindow: vi.fn(), minimizeWindow: vi.fn(), toggleMaximizeWindow: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import type { Server } from '../../../api/types'
import { useServersStore } from '../../../store/serversStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { TitleBar } from './TitleBar'

const server: Server = { id: 's1', name: 'api-prod-01', host: 'h', port: 22, username: 'gabriel', group: 'g', auth: { kind: 'agent' }, initialDir: '~', pinnedDirs: [], lastAccess: null }

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  useServersStore.setState({ servers: [server], statuses: {} })
  useWorkspaceStore.setState(initialWorkspaceState)
})

describe('TitleBar', () => {
  it('shows the app name and no context without a session', () => {
    render(<TitleBar />)
    expect(screen.getByText('Terminal Alien')).toBeInTheDocument()
    expect(screen.queryByText(/@/)).not.toBeInTheDocument()
  })

  it('shows user, server and folder of the active session', () => {
    useWorkspaceStore.setState({
      view: 'workspace',
      tabs: [{ id: 't1', serverId: 's1', title: 'api-prod-01', status: 'connected', sessionId: 'x1', home: '/home/gabriel', error: null }],
      activeTabId: 't1',
      locations: { 'remote:t1': '/home/gabriel/apps/pagamentos' },
    })
    render(<TitleBar />)
    expect(screen.getByText('gabriel@api-prod-01: ~/apps/pagamentos')).toBeInTheDocument()
  })

  it('minimizes, maximizes and closes the window', async () => {
    render(<TitleBar />)
    await userEvent.click(screen.getByRole('button', { name: 'Minimizar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Maximizar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fechar janela' }))
    expect(api.minimizeWindow).toHaveBeenCalled()
    expect(api.toggleMaximizeWindow).toHaveBeenCalled()
    expect(api.closeWindow).toHaveBeenCalled()
  })
})
