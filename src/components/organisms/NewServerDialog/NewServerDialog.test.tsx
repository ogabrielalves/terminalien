import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  testConnection: vi.fn(),
  pickKeyFile: vi.fn(),
  saveServer: vi.fn(),
  probeServer: vi.fn(),
  connectServer: vi.fn(),
}))
vi.mock('../../../api/client', () => ({ api }))

import { useServersStore } from '../../../store/serversStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { NewServerDialog } from './NewServerDialog'

const fillIdentity = async () => {
  await userEvent.type(screen.getByLabelText('Nome'), 'api-prod-02')
  await userEvent.type(screen.getByLabelText('Host ou IP'), '10.0.4.22')
  await userEvent.type(screen.getByLabelText('Usuário'), 'gabriel')
}

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.probeServer.mockResolvedValue(3)
  api.connectServer.mockResolvedValue({ sessionId: 'x1', home: '/home/g' })
  useServersStore.setState({ servers: [], statuses: {} })
  useWorkspaceStore.setState({ ...initialWorkspaceState, isNewServerOpen: true })
})

describe('NewServerDialog', () => {
  it('renders nothing while closed', () => {
    useWorkspaceStore.setState({ isNewServerOpen: false })
    render(<NewServerDialog />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('disables actions until the form is valid', async () => {
    render(<NewServerDialog />)
    expect(screen.getByRole('button', { name: 'Salvar e conectar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Testar conexão' })).toBeDisabled()

    await fillIdentity()
    await userEvent.type(screen.getByLabelText('Arquivo da chave'), '~/.ssh/id_ed25519')

    expect(screen.getByRole('button', { name: 'Salvar e conectar' })).toBeEnabled()
  })

  it('switches the credential fields with the authentication method', async () => {
    render(<NewServerDialog />)
    expect(screen.getByLabelText('Arquivo da chave')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Senha' }))
    expect(screen.getByLabelText('Senha', { selector: 'input' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Arquivo da chave')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Agente SSH' }))
    expect(screen.queryByLabelText('Senha', { selector: 'input' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Pasta inicial')).toBeInTheDocument()
  })

  it('fills the key path from the file picker', async () => {
    api.pickKeyFile.mockResolvedValue('/home/g/.ssh/id_ed25519')
    render(<NewServerDialog />)
    await userEvent.click(screen.getByRole('button', { name: 'Escolher' }))
    expect(await screen.findByDisplayValue('/home/g/.ssh/id_ed25519')).toBeInTheDocument()
  })

  it('reports a successful connection test', async () => {
    api.testConnection.mockResolvedValue(184)
    render(<NewServerDialog />)
    await userEvent.click(screen.getByRole('button', { name: 'Agente SSH' }))
    await fillIdentity()

    await userEvent.click(screen.getByRole('button', { name: 'Testar conexão' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Conexão estabelecida em 184 ms.')
    expect(api.testConnection.mock.calls[0][0]).toMatchObject({ host: '10.0.4.22', port: 22, auth: { kind: 'agent' } })
  })

  it('shows the failure reason of a connection test', async () => {
    api.testConnection.mockRejectedValue('Autenticação recusada pelo servidor.')
    render(<NewServerDialog />)
    await userEvent.click(screen.getByRole('button', { name: 'Agente SSH' }))
    await fillIdentity()

    await userEvent.click(screen.getByRole('button', { name: 'Testar conexão' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Autenticação recusada pelo servidor.')
  })

  it('saves with the secret, closes and opens a tab for the new server', async () => {
    api.saveServer.mockResolvedValue({ id: 'new', name: 'api-prod-02', host: '10.0.4.22', port: 22, username: 'gabriel', group: 'Produção', auth: { kind: 'password' }, initialDir: '~', pinnedDirs: ['~'], lastAccess: null })
    render(<NewServerDialog />)
    await userEvent.click(screen.getByRole('button', { name: 'Senha' }))
    await fillIdentity()
    await userEvent.type(screen.getByLabelText('Senha', { selector: 'input' }), 'segredo')

    await userEvent.click(screen.getByRole('button', { name: 'Salvar e conectar' }))

    await waitFor(() => expect(api.saveServer).toHaveBeenCalled())
    expect(api.saveServer.mock.calls[0][1]).toBe('segredo')
    await waitFor(() => expect(api.connectServer).toHaveBeenCalledWith('new'))
    expect(useWorkspaceStore.getState().isNewServerOpen).toBe(false)
  })

  it('closes with Cancelar and Escape', async () => {
    render(<NewServerDialog />)
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(useWorkspaceStore.getState().isNewServerOpen).toBe(false)

    useWorkspaceStore.setState({ isNewServerOpen: true })
    render(<NewServerDialog />)
    await userEvent.type(screen.getAllByLabelText('Nome')[0], '{Escape}')
    expect(useWorkspaceStore.getState().isNewServerOpen).toBe(false)
  })
})
