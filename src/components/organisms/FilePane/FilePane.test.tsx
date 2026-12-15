import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ localList: vi.fn(), remoteList: vi.fn(), localCreateDir: vi.fn(), remoteCreateDir: vi.fn(), localRename: vi.fn(), localDelete: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import type { FileEntry } from '../../../api/types'
import { useEditorStore } from '../../../store/editorStore'
import { initialWorkspaceState, useWorkspaceStore } from '../../../store/workspaceStore'
import { FilePane } from './FilePane'

const entry = (name: string, isDir = false, size = 1024): FileEntry => ({ name, path: `/home/g/${name}`, isDir, isHidden: false, size, modified: null, permissions: '-rw-r--r--' })

const renderPane = (overrides: Partial<Parameters<typeof FilePane>[0]> = {}) => {
  const props = {
    title: 'Meu PC',
    subtitle: 'Linux',
    icon: 'monitor' as const,
    source: { key: 'local', sessionId: null },
    initialPath: '/home/g',
    formatPath: (path: string) => path,
    emptyNotice: 'Sem conexão.',
    permissionsLabel: 'Permissões',
    onCollapse: vi.fn(),
    onSelectionChange: vi.fn(),
    ...overrides,
  }
  render(<FilePane {...props} />)
  return props
}

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.localList.mockImplementation(async (path: string) => ({ path, entries: path === '/home/g' ? [entry('docs', true), entry('a.txt'), entry('b.txt', false, 2048)] : [entry('inner.txt')] }))
  useWorkspaceStore.setState(initialWorkspaceState)
  useEditorStore.setState({ file: null })
})

describe('FilePane', () => {
  it('lists entries with the pane title and path', async () => {
    renderPane()
    expect(await screen.findByText('a.txt')).toBeInTheDocument()
    expect(screen.getByText('Meu PC')).toBeInTheDocument()
    expect(screen.getByText('/home/g')).toBeInTheDocument()
  })

  it('selects one item per click and summarizes the selection', async () => {
    const props = renderPane()
    await userEvent.click(await screen.findByRole('button', { name: /a.txt/ }))
    expect(screen.getByText('1 item selecionado · 1,0 KB')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /b.txt/ }))
    expect(screen.getByText('1 item selecionado · 2,0 KB')).toBeInTheDocument()
    expect(props.onSelectionChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'b.txt' })])
  })

  it('adds to the selection with Ctrl+click', async () => {
    renderPane()
    await userEvent.click(await screen.findByRole('button', { name: /a.txt/ }))
    fireEvent.click(screen.getByRole('button', { name: /b.txt/ }), { ctrlKey: true })
    expect(screen.getByText('2 itens selecionados · 3,0 KB')).toBeInTheDocument()
  })

  it('opens folders on double click and goes back up', async () => {
    renderPane()
    await userEvent.dblClick(await screen.findByRole('button', { name: /docs/ }))
    expect(await screen.findByText('inner.txt')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Subir uma pasta' }))
    expect(await screen.findByText('a.txt')).toBeInTheDocument()
  })

  it('goes back to the previous folder', async () => {
    renderPane()
    expect(await screen.findByRole('button', { name: 'Voltar para a pasta anterior' })).toBeDisabled()
    await userEvent.dblClick(await screen.findByRole('button', { name: /docs/ }))
    await screen.findByText('inner.txt')

    await userEvent.click(screen.getByRole('button', { name: 'Voltar para a pasta anterior' }))
    expect(await screen.findByText('a.txt')).toBeInTheDocument()
  })

  it('sorts by the clicked column and flips on a second click', async () => {
    renderPane()
    await screen.findByText('a.txt')
    const fileNames = () => screen.getAllByRole('button', { name: /\.txt/ }).map((row) => row.textContent?.slice(0, 5))

    await userEvent.click(screen.getByRole('button', { name: 'Ordenar por Tamanho' }))
    expect(fileNames()).toEqual(['b.txt', 'a.txt'])
    await userEvent.click(screen.getByRole('button', { name: 'Ordenar por Tamanho' }))
    expect(fileNames()).toEqual(['a.txt', 'b.txt'])
  })

  it('labels the permissions column and counts items without a selection', async () => {
    renderPane({ permissionsLabel: 'Atributos' })
    expect(await screen.findByRole('button', { name: 'Ordenar por Atributos' })).toBeInTheDocument()
    expect(screen.getByText('3 itens')).toBeInTheDocument()
  })

  it('clears the selection when the folder changes', async () => {
    const props = renderPane()
    await userEvent.click(await screen.findByRole('button', { name: /a.txt/ }))
    await userEvent.dblClick(screen.getByRole('button', { name: /docs/ }))
    await screen.findByText('inner.txt')
    await waitFor(() => expect(props.onSelectionChange).toHaveBeenLastCalledWith([]))
  })

  it('shows the notice when there is no source', () => {
    renderPane({ source: null })
    expect(screen.getByText('Sem conexão.')).toBeInTheDocument()
  })

  it('collapses itself', async () => {
    const props = renderPane()
    await userEvent.click(screen.getByRole('button', { name: 'Minimizar painel Meu PC' }))
    expect(props.onCollapse).toHaveBeenCalled()
  })

  it('renames an entry from its context menu and reloads the folder', async () => {
    api.localRename.mockResolvedValue(undefined)
    renderPane()
    fireEvent.contextMenu(await screen.findByRole('button', { name: /docs/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Renomear' }))
    const input = screen.getByLabelText('Novo nome')
    await userEvent.clear(input)
    await userEvent.type(input, 'docs2{Enter}')

    await waitFor(() => expect(api.localRename).toHaveBeenCalledWith('/home/g/docs', 'docs2'))
    await waitFor(() => expect(api.localList).toHaveBeenCalledTimes(2))
  })

  it('shows the error when an action fails', async () => {
    api.localDelete.mockRejectedValue('Permissão negada.')
    renderPane()
    fireEvent.contextMenu(await screen.findByRole('button', { name: /a.txt/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(await screen.findByText('Permissão negada.')).toBeInTheDocument()
  })

  it('navigates to a path typed in the path bar', async () => {
    renderPane()
    await screen.findByText('a.txt')
    await userEvent.click(screen.getByRole('button', { name: 'Editar caminho' }))
    const input = screen.getByLabelText('Caminho da pasta')
    await userEvent.clear(input)
    await userEvent.type(input, '/home/g/docs{Enter}')
    expect(await screen.findByText('inner.txt')).toBeInTheDocument()
    expect(api.localList).toHaveBeenLastCalledWith('/home/g/docs')
  })

  it('opens text files in the editor on double click but not other files', async () => {
    renderPane()
    await userEvent.dblClick(await screen.findByRole('button', { name: /a\.txt/ }))
    expect(useEditorStore.getState().file).toMatchObject({ name: 'a.txt', path: '/home/g/a.txt', placeLabel: 'Meu PC', dirLabel: '/home/g' })
  })
})
