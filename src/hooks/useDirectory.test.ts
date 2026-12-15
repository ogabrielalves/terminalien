import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ remoteList: vi.fn(), localList: vi.fn(), remoteCreateDir: vi.fn(), localCreateDir: vi.fn() }))
vi.mock('../api/client', () => ({ api }))

import { initialWorkspaceState, useWorkspaceStore } from '../store/workspaceStore'
import { useDirectory } from './useDirectory'

const listing = (path: string, names: string[] = []) => ({
  path,
  entries: names.map((name) => ({ name, path: `${path}/${name}`, isDir: false, isHidden: false, size: 1, modified: null, permissions: '-rw-r--r--' })),
})

const remote = { key: 'remote:t1', sessionId: 's1' }
const local = { key: 'local', sessionId: null }

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  useWorkspaceStore.setState(initialWorkspaceState)
})

describe('useDirectory', () => {
  it('lists remote directories through the session and stores the resolved path', async () => {
    api.remoteList.mockResolvedValue(listing('/home/g/apps', ['a.txt']))
    const { result } = renderHook(() => useDirectory(remote, '~/apps'))

    await waitFor(() => expect(result.current.entries).toHaveLength(1))

    expect(api.remoteList).toHaveBeenCalledWith('s1', '~/apps')
    expect(result.current.path).toBe('/home/g/apps')
    expect(useWorkspaceStore.getState().locations['remote:t1']).toBe('/home/g/apps')
  })

  it('lists local directories without a session', async () => {
    api.localList.mockResolvedValue(listing('/home/g', ['x']))
    const { result } = renderHook(() => useDirectory(local, '~'))
    await waitFor(() => expect(result.current.entries).toHaveLength(1))
    expect(api.localList).toHaveBeenCalledWith('~')
  })

  it('navigates into a directory and back up', async () => {
    api.localList.mockImplementation(async (path: string) => listing(path))
    const { result } = renderHook(() => useDirectory(local, '/home/g'))
    await waitFor(() => expect(api.localList).toHaveBeenCalledWith('/home/g'))

    act(() => result.current.openDirectory('/home/g/projects'))
    await waitFor(() => expect(result.current.path).toBe('/home/g/projects'))

    act(() => result.current.goUp())
    await waitFor(() => expect(result.current.path).toBe('/home/g'))
  })

  it('exposes load errors and clears entries', async () => {
    api.localList.mockRejectedValue('Erro de arquivo: negado')
    const { result } = renderHook(() => useDirectory(local, '/root'))
    await waitFor(() => expect(result.current.error).toBe('Erro de arquivo: negado'))
    expect(result.current.entries).toEqual([])
  })

  it('reloads on refresh', async () => {
    api.localList.mockResolvedValue(listing('/home/g'))
    const { result } = renderHook(() => useDirectory(local, '/home/g'))
    await waitFor(() => expect(api.localList).toHaveBeenCalledTimes(1))

    act(() => result.current.refresh())

    await waitFor(() => expect(api.localList).toHaveBeenCalledTimes(2))
  })

  it('creates remote folders inside the current path and reloads', async () => {
    api.remoteList.mockResolvedValue(listing('/home/g/apps'))
    api.remoteCreateDir.mockResolvedValue(undefined)
    const { result } = renderHook(() => useDirectory(remote, '/home/g/apps'))
    await waitFor(() => expect(api.remoteList).toHaveBeenCalledTimes(1))

    await act(() => result.current.createFolder('logs'))

    expect(api.remoteCreateDir).toHaveBeenCalledWith('s1', '/home/g/apps/logs')
    await waitFor(() => expect(api.remoteList).toHaveBeenCalledTimes(2))
  })

  it('creates local folders and reports failures', async () => {
    api.localList.mockResolvedValue(listing('/home/g'))
    api.localCreateDir.mockRejectedValue('Erro de arquivo: existe')
    const { result } = renderHook(() => useDirectory(local, '/home/g'))
    await waitFor(() => expect(api.localList).toHaveBeenCalled())

    await act(() => result.current.createFolder('x'))

    expect(api.localCreateDir).toHaveBeenCalledWith('/home/g/x')
    expect(result.current.error).toBe('Erro de arquivo: existe')
  })

  it('does nothing without a source', () => {
    renderHook(() => useDirectory(null, '~'))
    expect(api.localList).not.toHaveBeenCalled()
    expect(api.remoteList).not.toHaveBeenCalled()
  })

  it('walks back through visited folders', async () => {
    api.localList.mockImplementation(async (path: string) => listing(path))
    const { result } = renderHook(() => useDirectory(local, '/home/g'))
    await waitFor(() => expect(result.current.path).toBe('/home/g'))
    expect(result.current.canGoBack).toBe(false)

    act(() => result.current.openDirectory('/home/g/projects'))
    await waitFor(() => expect(result.current.path).toBe('/home/g/projects'))
    expect(result.current.canGoBack).toBe(true)

    act(() => result.current.goBack())
    await waitFor(() => expect(result.current.path).toBe('/home/g'))
    expect(result.current.canGoBack).toBe(false)
  })

  it('cannot go up from the root', async () => {
    api.localList.mockImplementation(async (path: string) => listing(path))
    const { result } = renderHook(() => useDirectory(local, '/'))
    await waitFor(() => expect(api.localList).toHaveBeenCalled())
    expect(result.current.canGoUp).toBe(false)
  })

  it('sorts entries and flips the direction', async () => {
    api.localList.mockResolvedValue({
      path: '/home/g',
      entries: [
        { name: 'a', path: '/home/g/a', isDir: false, isHidden: false, size: 1, modified: null, permissions: '-rw-r--r--' },
        { name: 'b', path: '/home/g/b', isDir: false, isHidden: false, size: 9, modified: null, permissions: '-rw-r--r--' },
      ],
    })
    const { result } = renderHook(() => useDirectory(local, '/home/g'))
    await waitFor(() => expect(result.current.entries).toHaveLength(2))
    expect(result.current.entries.map((item) => item.name)).toEqual(['a', 'b'])

    act(() => result.current.toggleSort('size'))
    expect(result.current.entries.map((item) => item.name)).toEqual(['b', 'a'])
    act(() => result.current.toggleSort('size'))
    expect(result.current.entries.map((item) => item.name)).toEqual(['a', 'b'])
  })
})
