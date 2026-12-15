import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  remoteRename: vi.fn(),
  remoteDelete: vi.fn(),
  remoteCopy: vi.fn(),
  localRename: vi.fn(),
  localDelete: vi.fn(),
  localCopy: vi.fn(),
}))
vi.mock('../api/client', () => ({ api }))

import type { FileEntry } from '../api/types'
import { useClipboardStore } from '../store/clipboardStore'
import { useEntryActions } from './useEntryActions'

const folder: FileEntry = { name: 'logs', path: '/srv/logs', isDir: true, isHidden: false, size: 0, modified: null, permissions: '-rw-r--r--' }
const file: FileEntry = { name: 'a.txt', path: '/srv/a.txt', isDir: false, isHidden: false, size: 3, modified: null, permissions: '-rw-r--r--' }

const Harness = ({ sessionId, onChanged, onError }: { sessionId: string | null; onChanged: () => void; onError: (message: string) => void }) => {
  const { openEntryMenu, openBackgroundMenu, overlay } = useEntryActions({ sessionId, currentDir: '/srv', onChanged, onError })
  return (
    <div>
      <div data-testid="background" onContextMenu={openBackgroundMenu} />
      <button onContextMenu={(event) => openEntryMenu(folder, event)}>pasta</button>
      <button onContextMenu={(event) => openEntryMenu(file, event)}>arquivo</button>
      {overlay}
    </div>
  )
}

const setup = (sessionId: string | null = null) => {
  const onChanged = vi.fn()
  const onError = vi.fn()
  render(<Harness sessionId={sessionId} onChanged={onChanged} onError={onError} />)
  return { onChanged, onError }
}

const openMenuOf = (name: string) => fireEvent.contextMenu(screen.getByRole('button', { name }))

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset().mockResolvedValue(undefined))
  useClipboardStore.setState({ copied: null })
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
})

describe('useEntryActions', () => {
  it('offers paste into folders but not into files', () => {
    setup()
    openMenuOf('pasta')
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Renomear', 'Copiar nome', 'Copiar diretório', 'Copiar pasta', 'Colar na pasta', 'Excluir'])
  })

  it('labels the copy action for files', () => {
    setup()
    openMenuOf('arquivo')
    expect(screen.getByRole('menuitem', { name: 'Copiar arquivo' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Colar na pasta' })).not.toBeInTheDocument()
  })

  it('copies the name and the full path to the system clipboard', async () => {
    setup()
    openMenuOf('pasta')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Copiar nome' }))
    openMenuOf('pasta')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Copiar diretório' }))
    expect(navigator.clipboard.writeText).toHaveBeenNthCalledWith(1, 'logs')
    expect(navigator.clipboard.writeText).toHaveBeenNthCalledWith(2, '/srv/logs')
  })

  it('renames through the dialog and reports the change', async () => {
    const { onChanged } = setup()
    openMenuOf('pasta')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Renomear' }))
    const input = screen.getByLabelText('Novo nome')
    expect(input).toHaveValue('logs')
    await userEvent.clear(input)
    await userEvent.type(input, 'logs-old{Enter}')

    await waitFor(() => expect(api.localRename).toHaveBeenCalledWith('/srv/logs', 'logs-old'))
    expect(onChanged).toHaveBeenCalled()
  })

  it('does not rename to an empty name', async () => {
    setup()
    openMenuOf('pasta')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Renomear' }))
    await userEvent.clear(screen.getByLabelText('Novo nome'))
    expect(screen.getByRole('button', { name: 'Renomear' })).toBeDisabled()
  })

  it('asks for confirmation before deleting and uses the remote api for sessions', async () => {
    const { onChanged } = setup('s1')
    openMenuOf('pasta')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    expect(screen.getByText(/será excluído com todo o conteúdo/)).toBeInTheDocument()
    expect(api.remoteDelete).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    await waitFor(() => expect(api.remoteDelete).toHaveBeenCalledWith('s1', '/srv/logs', true))
    expect(onChanged).toHaveBeenCalled()
  })

  it('cancels a deletion', async () => {
    setup()
    openMenuOf('arquivo')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(api.localDelete).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('copies an entry and pastes it into a folder or the current directory', async () => {
    setup()
    openMenuOf('arquivo')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Copiar arquivo' }))

    openMenuOf('pasta')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Colar na pasta' }))
    await waitFor(() => expect(api.localCopy).toHaveBeenCalledWith('/srv/a.txt', '/srv/logs'))

    fireEvent.contextMenu(screen.getByTestId('background'))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Colar aqui' }))
    await waitFor(() => expect(api.localCopy).toHaveBeenLastCalledWith('/srv/a.txt', '/srv'))
  })

  it('pastes remote copies through the session', async () => {
    useClipboardStore.setState({ copied: { sessionId: 's1', name: 'a.txt', path: '/srv/a.txt', isDir: false } })
    setup('s1')
    fireEvent.contextMenu(screen.getByTestId('background'))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Colar aqui' }))
    await waitFor(() => expect(api.remoteCopy).toHaveBeenCalledWith('s1', '/srv/a.txt', '/srv'))
  })

  it('disables paste when nothing was copied on the same side', () => {
    useClipboardStore.setState({ copied: { sessionId: 'other', name: 'x', path: '/x', isDir: false } })
    setup('s1')
    fireEvent.contextMenu(screen.getByTestId('background'))
    expect(screen.getByRole('menuitem', { name: 'Colar aqui' })).toBeDisabled()
  })

  it('reports failures', async () => {
    api.localDelete.mockRejectedValue('Permissão negada.')
    const { onError, onChanged } = setup()
    openMenuOf('arquivo')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Permissão negada.'))
    expect(onChanged).not.toHaveBeenCalled()
  })
})
