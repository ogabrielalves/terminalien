import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  remoteList: vi.fn(),
  localList: vi.fn(),
  remoteCreateDir: vi.fn(),
  localCreateDir: vi.fn(),
  uploadFile: vi.fn(),
  remoteDelete: vi.fn(),
  downloadFile: vi.fn(),
}))
vi.mock('../../../api/client', () => ({ api }))

import type { FileEntry } from '../../../api/types'
import { useEditorStore } from '../../../store/editorStore'
import { useServersStore } from '../../../store/serversStore'
import { useTransfersStore } from '../../../store/transfersStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { FilesTreePanel } from './FilesTreePanel'

const entry = (name: string, parent: string, isDir = false, size = 100): FileEntry => ({
  name,
  path: `${parent}/${name}`,
  isDir,
  isHidden: false,
  size,
  modified: null,
  permissions: '-rw-r--r--',
})

const remoteRoot = '/home/gabriel/apps'

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.downloadFile.mockResolvedValue(undefined)
  api.uploadFile.mockResolvedValue(undefined)
  api.remoteList.mockImplementation(async (_session: string, path: string) =>
    path === remoteRoot
      ? { path, entries: [entry('config', path, true), entry('deploy.sh', path, false, 612)] }
      : { path, entries: [entry('application.yml', path, false, 2150)] },
  )
  api.localList.mockResolvedValue({ path: '/home/gabriel', entries: [entry('build.jar', '/home/gabriel', false, 46 * 1024 * 1024)] })
  useTransfersStore.setState({ active: null, error: null, completedCount: 0 })
  useEditorStore.setState({ file: null })
  useServersStore.setState({
    servers: [{ id: 's1', name: 'api-prod-01', host: 'h', port: 22, username: 'u', group: 'g', auth: { kind: 'agent' }, initialDir: remoteRoot, pinnedDirs: [], lastAccess: null }],
    statuses: {},
  })
  useWorkspaceStore.setState({
    ...initialWorkspaceState,
    tabs: [{ id: 't1', serverId: 's1', title: 'api-prod-01', status: 'connected', sessionId: 'x1', home: '/home/gabriel', error: null }],
    activeTabId: 't1',
  })
})

describe('FilesTreePanel', () => {
  it('lists the current remote folder with permissions and the path', async () => {
    render(<FilesTreePanel />)
    expect(await screen.findByText('deploy.sh')).toBeInTheDocument()
    expect(screen.getByText('~/apps')).toBeInTheDocument()
    expect(screen.getAllByText(/-rw-r--r--/).length).toBeGreaterThan(0)
  })

  it('only selects a folder on single click', async () => {
    render(<FilesTreePanel />)
    await userEvent.click(await screen.findByRole('button', { name: /config/ }))
    expect(screen.getByText('deploy.sh')).toBeInTheDocument()
    expect(screen.queryByText('application.yml')).not.toBeInTheDocument()
  })

  it('opens a folder on double click and goes back to the previous one', async () => {
    render(<FilesTreePanel />)
    await userEvent.dblClick(await screen.findByRole('button', { name: /config/ }))
    expect(await screen.findByText('application.yml')).toBeInTheDocument()
    expect(screen.queryByText('deploy.sh')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Voltar para a pasta anterior' }))
    expect(await screen.findByText('deploy.sh')).toBeInTheDocument()
  })

  it('sorts with the chips', async () => {
    api.remoteList.mockImplementation(async (_session: string, path: string) => ({
      path,
      entries: [entry('a.log', path, false, 10), entry('b.log', path, false, 900)],
    }))
    render(<FilesTreePanel />)
    await screen.findByText('a.log')
    const order = () => screen.getAllByRole('button', { name: /\.log/ }).map((row) => row.textContent?.slice(0, 5))
    expect(order()).toEqual(['a.log', 'b.log'])

    await userEvent.click(screen.getByRole('button', { name: 'Ordenar por Tamanho' }))
    expect(order()).toEqual(['b.log', 'a.log'])
  })

  it('downloads the selected file to the local folder', async () => {
    render(<FilesTreePanel />)
    expect(screen.getByRole('button', { name: /Baixar para o meu PC/ })).toBeDisabled()

    await userEvent.click(await screen.findByRole('button', { name: /deploy.sh/ }))
    await userEvent.click(screen.getByRole('button', { name: /Baixar para o meu PC/ }))

    await waitFor(() => expect(api.downloadFile).toHaveBeenCalled())
    expect(api.downloadFile.mock.calls[0][0]).toMatchObject({ sessionId: 'x1', remotePath: `${remoteRoot}/deploy.sh`, localDir: '~' })
  })

  it('switches to the local computer and uploads to the server folder', async () => {
    render(<FilesTreePanel />)
    await userEvent.click(screen.getByRole('button', { name: 'Meu PC' }))
    await userEvent.click(await screen.findByRole('button', { name: /build.jar/ }))
    expect(screen.getByText('api-prod-01:~/apps')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Enviar para o servidor/ }))

    await waitFor(() => expect(api.uploadFile).toHaveBeenCalled())
    expect(api.uploadFile.mock.calls[0][0]).toMatchObject({ sessionId: 'x1', localPath: '/home/gabriel/build.jar', remoteDir: remoteRoot })
  })

  it('asks to connect when there is no session for the server target', () => {
    useWorkspaceStore.setState({ tabs: [], activeTabId: null })
    render(<FilesTreePanel />)
    expect(screen.getByText('Conecte-se a um servidor para ver os arquivos.')).toBeInTheDocument()
  })

  it('goes up to the parent folder', async () => {
    render(<FilesTreePanel />)
    await screen.findByText('deploy.sh')
    await userEvent.click(screen.getByRole('button', { name: 'Subir uma pasta' }))
    await waitFor(() => expect(api.remoteList).toHaveBeenCalledWith('x1', '/home/gabriel'))
  })

  it('deletes a remote item from its context menu after confirming', async () => {
    api.remoteDelete.mockResolvedValue(undefined)
    render(<FilesTreePanel />)
    fireEvent.contextMenu(await screen.findByRole('button', { name: /deploy.sh/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(api.remoteDelete).toHaveBeenCalledWith('x1', `${remoteRoot}/deploy.sh`, false))
    await waitFor(() => expect(api.remoteList.mock.calls.filter(([, path]) => path === remoteRoot).length).toBeGreaterThan(1))
  })

  it('opens editable files in the editor on double click', async () => {
    render(<FilesTreePanel />)
    await userEvent.dblClick(await screen.findByRole('button', { name: /deploy\.sh/ }))
    expect(useEditorStore.getState().file).toMatchObject({ sessionId: 'x1', name: 'deploy.sh', placeLabel: 'api-prod-01', dirLabel: '~/apps' })
  })

  it('collapses itself', async () => {
    render(<FilesTreePanel />)
    await userEvent.click(screen.getByRole('button', { name: 'Minimizar painel de arquivos' }))
    expect(useWorkspaceStore.getState().isFilesPanelOpen).toBe(false)
  })
})
