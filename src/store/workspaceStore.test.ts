import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ connectServer: vi.fn(), disconnectSession: vi.fn() }))
vi.mock('../api/client', () => ({ api }))

import { useServersStore } from './serversStore'
import { initialWorkspaceState, useWorkspaceStore } from './workspaceStore'

const state = () => useWorkspaceStore.getState()

beforeEach(() => {
  api.connectServer.mockReset()
  api.disconnectSession.mockReset().mockResolvedValue(undefined)
  useWorkspaceStore.setState(initialWorkspaceState)
  useServersStore.setState({
    servers: [
      { id: 's1', name: 'api-prod-01', host: 'h', port: 22, username: 'u', group: 'g', auth: { kind: 'agent' }, initialDir: '~', pinnedDirs: [], lastAccess: null },
    ],
    statuses: {},
  })
})

describe('panel toggles', () => {
  it('toggles sidebar, files panel and panes independently', () => {
    state().toggleSidebar()
    state().toggleFilesPanel()
    state().toggleLocalPane()
    state().toggleRemotePane()
    expect(state()).toMatchObject({ isSidebarOpen: false, isFilesPanelOpen: false, isLocalPaneOpen: false, isRemotePaneOpen: false })
  })

  it('enters focus mode by closing both panels and leaves it by reopening both', () => {
    state().toggleFocus()
    expect(state()).toMatchObject({ isSidebarOpen: false, isFilesPanelOpen: false })
    state().toggleFocus()
    expect(state()).toMatchObject({ isSidebarOpen: true, isFilesPanelOpen: true })
  })

  it('reopens the files panel on demand', () => {
    state().toggleFilesPanel()
    state().openFilesPanel()
    expect(state().isFilesPanelOpen).toBe(true)
  })

  it('treats one open panel as not focused and closes both', () => {
    state().toggleSidebar()
    state().toggleFocus()
    expect(state()).toMatchObject({ isSidebarOpen: false, isFilesPanelOpen: false })
  })
})

describe('openServerTab', () => {
  it('creates a connecting tab and fills it once connected', async () => {
    api.connectServer.mockResolvedValue({ sessionId: 'x1', home: '/home/u' })

    const opening = state().openServerTab('s1')
    expect(state().tabs[0]).toMatchObject({ title: 'api-prod-01', status: 'connecting' })
    await opening

    expect(state().tabs[0]).toMatchObject({ status: 'connected', sessionId: 'x1', home: '/home/u' })
    expect(state().activeTabId).toBe(state().tabs[0].id)
  })

  it('stores the error when connecting fails', async () => {
    api.connectServer.mockRejectedValue('Autenticação recusada pelo servidor.')
    await state().openServerTab('s1')
    expect(state().tabs[0]).toMatchObject({ status: 'error', error: 'Autenticação recusada pelo servidor.' })
  })

  it('reuses the existing tab unless a new one is forced', async () => {
    api.connectServer.mockResolvedValue({ sessionId: 'x', home: '' })
    await state().openServerTab('s1')
    await state().openServerTab('s1', { mode: 'files' })
    expect(state().tabs).toHaveLength(1)
    expect(state().mode).toBe('files')

    await state().openServerTab('s1', { forceNew: true })
    expect(state().tabs).toHaveLength(2)
  })
})

describe('closeTab', () => {
  it('disconnects the session and activates the neighbor', async () => {
    api.connectServer.mockResolvedValueOnce({ sessionId: 'x1', home: '' }).mockResolvedValueOnce({ sessionId: 'x2', home: '' })
    await state().openServerTab('s1')
    await state().openServerTab('s1', { forceNew: true })
    const [first, second] = state().tabs

    state().closeTab(second.id)

    expect(api.disconnectSession).toHaveBeenCalledWith('x2')
    expect(state().tabs.map((tab) => tab.id)).toEqual([first.id])
    expect(state().activeTabId).toBe(first.id)
  })

  it('clears the active tab when the last one closes and drops its location', async () => {
    api.connectServer.mockResolvedValue({ sessionId: 'x1', home: '' })
    await state().openServerTab('s1')
    const tabId = state().tabs[0].id
    state().setLocation(`remote:${tabId}`, '/var')

    state().closeTab(tabId)

    expect(state().activeTabId).toBeNull()
    expect(state().locations).toEqual({})
  })
})

describe('markSessionClosed', () => {
  it('flags only the matching tab', async () => {
    api.connectServer.mockResolvedValue({ sessionId: 'x1', home: '' })
    await state().openServerTab('s1')
    state().markSessionClosed('x1')
    expect(state().tabs[0].status).toBe('closed')
  })
})

describe('locations', () => {
  it('stores the current directory per key', () => {
    state().setLocation('local', '/home/g')
    expect(state().locations.local).toBe('/home/g')
  })

  it('records history when navigating and walks back through it', () => {
    state().navigate('local', '/home/g', '/home/g/docs')
    state().navigate('local', '/home/g/docs', '/home/g/docs/a')
    expect(state().locations.local).toBe('/home/g/docs/a')
    expect(state().history.local).toEqual(['/home/g', '/home/g/docs'])

    state().goBack('local')
    expect(state().locations.local).toBe('/home/g/docs')
    state().goBack('local')
    expect(state().locations.local).toBe('/home/g')
    expect(state().history.local).toEqual([])
  })

  it('ignores going back without history', () => {
    state().setLocation('local', '/home/g')
    state().goBack('local')
    expect(state().locations.local).toBe('/home/g')
  })

  it('drops the history of a closed tab', async () => {
    api.connectServer.mockResolvedValue({ sessionId: 'x1', home: '' })
    await state().openServerTab('s1')
    const tabId = state().tabs[0].id
    state().navigate(`remote:${tabId}`, '/a', '/b')
    state().closeTab(tabId)
    expect(state().history).toEqual({})
  })
})
