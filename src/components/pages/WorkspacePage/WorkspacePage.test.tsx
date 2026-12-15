import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ closeWindow: vi.fn(), minimizeWindow: vi.fn(), toggleMaximizeWindow: vi.fn(), connectServer: vi.fn(), disconnectSession: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))
vi.mock('../../organisms/TerminalView/TerminalView', () => ({ TerminalView: ({ tab, isActive }: { tab: { title: string }; isActive: boolean }) => <div data-testid="terminal">{tab.title}:{String(isActive)}</div> }))
vi.mock('../../organisms/FilesTreePanel/FilesTreePanel', () => ({ FilesTreePanel: () => <aside>painel de arquivos</aside> }))
vi.mock('../../organisms/FilePane/FilePane', () => ({
  FilePane: ({ title, onSelectionChange }: { title: string; onSelectionChange: (entries: unknown[]) => void }) => (
    <div>
      <span>{title}</span>
      <button onClick={() => onSelectionChange([{ name: 'a.jar', path: `/${title}/a.jar`, isDir: false }])}>selecionar {title}</button>
    </div>
  ),
}))

import { useServersStore } from '../../../store/serversStore'
import { useTransfersStore } from '../../../store/transfersStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { WorkspacePage } from './WorkspacePage'

const connectedTab = { id: 't1', serverId: 's1', title: 'api-prod-01', status: 'connected' as const, sessionId: 'x1', home: '/home/g', error: null }

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  useTransfersStore.setState({ active: null, error: null, completedCount: 0 })
  useServersStore.setState({
    servers: [{ id: 's1', name: 'api-prod-01', host: 'h', port: 22, username: 'gabriel', group: 'g', auth: { kind: 'agent' }, initialDir: '~/apps', pinnedDirs: [], lastAccess: null }],
    statuses: {},
  })
  useWorkspaceStore.setState({ ...initialWorkspaceState, tabs: [connectedTab], activeTabId: 't1' })
})

describe('WorkspacePage', () => {
  it('shows the terminal and the files panel by default', () => {
    render(<WorkspacePage />)
    expect(screen.getByTestId('terminal')).toHaveTextContent('api-prod-01:true')
    expect(screen.getByText('painel de arquivos')).toBeInTheDocument()
  })

  it('invites the user to open a session when there are none', async () => {
    useWorkspaceStore.setState({ tabs: [], activeTabId: null })
    render(<WorkspacePage />)
    expect(screen.getByText('Nenhuma sessão aberta.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Novo servidor' }))
    expect(useWorkspaceStore.getState().isNewServerOpen).toBe(true)
  })

  it('toggles panels and focus mode from the header', async () => {
    render(<WorkspacePage />)
    const toggles = within(screen.getByRole('group', { name: 'Mostrar ou ocultar painéis' }))
    await userEvent.click(toggles.getByRole('button', { name: 'Arquivos' }))
    expect(screen.queryByText('painel de arquivos')).not.toBeInTheDocument()

    await userEvent.click(toggles.getByRole('button', { name: 'Servidores' }))
    expect(toggles.getByRole('button', { name: 'Foco' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches to the dual pane view with its own toggles', async () => {
    render(<WorkspacePage />)
    await userEvent.click(screen.getByRole('button', { name: 'Arquivos', pressed: false }))
    expect(screen.getAllByText('Meu PC').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Enviar selecionados do meu PC para o servidor' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Servidor' }))
    expect(screen.queryByRole('button', { name: 'Enviar selecionados do meu PC para o servidor' })).not.toBeInTheDocument()
  })

  it('uploads the local selection to the server folder', async () => {
    const run = vi.fn().mockResolvedValue(undefined)
    useTransfersStore.setState({ run })
    useWorkspaceStore.setState({ mode: 'files' })
    render(<WorkspacePage />)

    await userEvent.click(screen.getByRole('button', { name: 'selecionar Meu PC' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enviar selecionados do meu PC para o servidor' }))

    expect(run).toHaveBeenCalledWith(expect.objectContaining({ sessionId: 'x1', direction: 'upload', destinationDir: '~/apps', destinationLabel: 'api-prod-01:~/apps', items: [{ name: 'a.jar', path: '/Meu PC/a.jar' }] }))
  })

  it('downloads the server selection to the local folder', async () => {
    const run = vi.fn().mockResolvedValue(undefined)
    useTransfersStore.setState({ run })
    useWorkspaceStore.setState({ mode: 'files' })
    render(<WorkspacePage />)

    await userEvent.click(screen.getByRole('button', { name: 'selecionar api-prod-01' }))
    await userEvent.click(screen.getByRole('button', { name: 'Baixar selecionados do servidor para o meu PC' }))

    expect(run).toHaveBeenCalledWith(expect.objectContaining({ direction: 'download', destinationDir: '~', destinationLabel: 'Meu PC' }))
  })

  it('shows a placeholder when both panes are closed', () => {
    useWorkspaceStore.setState({ mode: 'files', isLocalPaneOpen: false, isRemotePaneOpen: false })
    render(<WorkspacePage />)
    expect(screen.getByText(/Nenhum painel aberto/)).toBeInTheDocument()
  })
})
