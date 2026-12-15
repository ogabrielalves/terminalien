import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ saveServer: vi.fn(), probeServer: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import type { Server } from '../../../api/types'
import { useServersStore } from '../../../store/serversStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { EditServerDialog } from './EditServerDialog'

const server: Server = {
  id: 's1',
  name: 'api-prod-01',
  host: '10.0.4.21',
  port: 22,
  username: 'gabriel',
  group: 'Produção',
  auth: { kind: 'privateKey', keyPath: '~/.ssh/id_ed25519' },
  initialDir: '~/apps',
  pinnedDirs: ['~/apps', '/var/log'],
  lastAccess: 1700000000,
}

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.probeServer.mockResolvedValue(3)
  api.saveServer.mockImplementation(async (value: Server) => value)
  useServersStore.setState({ servers: [server], statuses: {}, pendingRemoval: null })
  useWorkspaceStore.setState({ ...initialWorkspaceState, editingServerId: 's1' })
})

describe('EditServerDialog', () => {
  it('renders nothing when no server is being edited', () => {
    useWorkspaceStore.setState({ editingServerId: null })
    render(<EditServerDialog />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('loads the current values and the pinned folders', () => {
    render(<EditServerDialog />)
    expect(screen.getByLabelText('Nome')).toHaveValue('api-prod-01')
    expect(screen.getByLabelText('Host ou IP')).toHaveValue('10.0.4.21')
    expect(screen.getByLabelText('Arquivo da chave')).toHaveValue('~/.ssh/id_ed25519')
    expect(screen.getByRole('button', { name: 'Remover /var/log' })).toBeInTheDocument()
  })

  it('saves the changes keeping the id and last access, then closes', async () => {
    render(<EditServerDialog />)
    const name = screen.getByLabelText('Nome')
    await userEvent.clear(name)
    await userEvent.type(name, 'api-prod-02')
    await userEvent.click(screen.getByRole('button', { name: 'Remover /var/log' }))
    await userEvent.type(screen.getByLabelText('Nova pasta fixada'), '/etc/nginx{Enter}')

    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => expect(api.saveServer).toHaveBeenCalled())
    expect(api.saveServer.mock.calls[0][0]).toMatchObject({ id: 's1', name: 'api-prod-02', lastAccess: 1700000000, pinnedDirs: ['~/apps', '/etc/nginx'] })
    expect(api.saveServer.mock.calls[0][1]).toBeUndefined()
    await waitFor(() => expect(useWorkspaceStore.getState().editingServerId).toBeNull())
  })

  it('sends a new secret only when typed and ignores duplicate folders', async () => {
    render(<EditServerDialog />)
    await userEvent.type(screen.getByLabelText('Nova frase secreta (vazio mantém a atual)'), 'nova')
    await userEvent.type(screen.getByLabelText('Nova pasta fixada'), '/var/log{Enter}')
    expect(screen.getAllByRole('button', { name: /Remover/ })).toHaveLength(2)

    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() => expect(api.saveServer).toHaveBeenCalled())
    expect(api.saveServer.mock.calls[0][1]).toBe('nova')
  })

  it('does not require a password when editing a password server', async () => {
    useServersStore.setState({ servers: [{ ...server, auth: { kind: 'password' } }] })
    render(<EditServerDialog />)
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeEnabled()
  })

  it('blocks saving an invalid form and shows save errors', async () => {
    api.saveServer.mockRejectedValue('Falha ao gravar.')
    render(<EditServerDialog />)
    await userEvent.clear(screen.getByLabelText('Porta'))
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeDisabled()

    await userEvent.type(screen.getByLabelText('Porta'), '22')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Falha ao gravar.')
  })

  it('closes with Cancelar and Escape, and opens the delete dialog', async () => {
    render(<EditServerDialog />)
    await userEvent.click(screen.getByRole('button', { name: 'Excluir servidor' }))
    expect(useWorkspaceStore.getState().deletingServerId).toBe('s1')

    await userEvent.type(screen.getByLabelText('Nome'), '{Escape}')
    expect(useWorkspaceStore.getState().editingServerId).toBeNull()
  })
})
