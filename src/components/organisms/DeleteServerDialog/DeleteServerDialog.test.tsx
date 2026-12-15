import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ deleteServer: vi.fn(), forgetServerSecret: vi.fn(), disconnectSession: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import type { Server } from '../../../api/types'
import { useServersStore } from '../../../store/serversStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { DeleteServerDialog } from './DeleteServerDialog'

const server: Server = {
  id: 's1',
  name: 'api-prod-01',
  host: '10.0.4.21',
  port: 22,
  username: 'gabriel',
  group: 'Produção',
  auth: { kind: 'agent' },
  initialDir: '~',
  pinnedDirs: ['~/apps', '/var/log', '/etc/nginx'],
  lastAccess: null,
}

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.disconnectSession.mockResolvedValue(undefined)
  useServersStore.setState({ servers: [server], statuses: {}, pendingRemoval: null })
  useWorkspaceStore.setState({ ...initialWorkspaceState, deletingServerId: 's1', editingServerId: 's1' })
})

describe('DeleteServerDialog', () => {
  it('renders nothing without a target', () => {
    useWorkspaceStore.setState({ deletingServerId: null })
    render(<DeleteServerDialog />)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('describes what will be lost', () => {
    render(<DeleteServerDialog />)
    expect(screen.getByText('Excluir api-prod-01?')).toBeInTheDocument()
    expect(screen.getByText('gabriel@10.0.4.21:22')).toBeInTheDocument()
    expect(screen.getByText('3 pastas fixadas deixam de aparecer na barra lateral')).toBeInTheDocument()
    expect(screen.queryByText('A sessão aberta no terminal é encerrada')).not.toBeInTheDocument()
  })

  it('mentions the open session when the server has a tab', () => {
    useWorkspaceStore.setState({ tabs: [{ id: 't1', serverId: 's1', title: 'api-prod-01', status: 'connected', sessionId: 'x1', home: '/h', error: null }] })
    render(<DeleteServerDialog />)
    expect(screen.getByText('A sessão aberta no terminal é encerrada')).toBeInTheDocument()
  })

  it('only enables deletion after typing the exact name', async () => {
    render(<DeleteServerDialog />)
    const button = screen.getByRole('button', { name: 'Excluir servidor' })
    expect(button).toBeDisabled()

    await userEvent.type(screen.getByLabelText('Confirmar nome do servidor'), 'api-prod-0')
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Confirmar nome do servidor'), '1')
    expect(button).toBeEnabled()
  })

  it('deletes, closes the open tab and both dialogs', async () => {
    api.deleteServer.mockResolvedValue(undefined)
    useWorkspaceStore.setState({ tabs: [{ id: 't1', serverId: 's1', title: 'api-prod-01', status: 'connected', sessionId: 'x1', home: '/h', error: null }], activeTabId: 't1' })
    render(<DeleteServerDialog />)
    await userEvent.type(screen.getByLabelText('Confirmar nome do servidor'), 'api-prod-01{Enter}')

    await waitFor(() => expect(api.deleteServer).toHaveBeenCalledWith('s1'))
    expect(api.disconnectSession).toHaveBeenCalledWith('x1')
    await waitFor(() => expect(useWorkspaceStore.getState().deletingServerId).toBeNull())
    expect(useWorkspaceStore.getState().editingServerId).toBeNull()
    expect(useWorkspaceStore.getState().tabs).toEqual([])
    expect(useServersStore.getState().servers).toEqual([])
  })

  it('does not delete on Enter with the wrong name, and cancels with Escape', async () => {
    render(<DeleteServerDialog />)
    await userEvent.type(screen.getByLabelText('Confirmar nome do servidor'), 'outro{Enter}')
    expect(api.deleteServer).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Confirmar nome do servidor'), '{Escape}')
    expect(useWorkspaceStore.getState().deletingServerId).toBeNull()
  })
})
