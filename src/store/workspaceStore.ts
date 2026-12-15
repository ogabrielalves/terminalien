import { create } from 'zustand'
import { api } from '../api/client'
import { errorMessage } from '../domain/errors'
import { newId } from '../domain/id'
import { useServersStore } from './serversStore'

export type View = 'workspace' | 'servers' | 'highlights'
export type WorkspaceMode = 'terminal' | 'files'
export type FilesTarget = 'remote' | 'local'
export type TabStatus = 'connecting' | 'connected' | 'closed' | 'error'

export interface Tab {
  id: string
  serverId: string
  title: string
  status: TabStatus
  sessionId: string | null
  home: string
  error: string | null
}

interface OpenTabOptions {
  mode?: WorkspaceMode
  forceNew?: boolean
}

interface WorkspaceState {
  view: View
  mode: WorkspaceMode
  isSidebarOpen: boolean
  isFilesPanelOpen: boolean
  isLocalPaneOpen: boolean
  isRemotePaneOpen: boolean
  isNewServerOpen: boolean
  editingServerId: string | null
  deletingServerId: string | null
  filesTarget: FilesTarget
  tabs: Tab[]
  activeTabId: string | null
  locations: Record<string, string>
  history: Record<string, string[]>
  setView: (view: View) => void
  setMode: (mode: WorkspaceMode) => void
  setFilesTarget: (target: FilesTarget) => void
  toggleSidebar: () => void
  toggleFilesPanel: () => void
  toggleLocalPane: () => void
  toggleRemotePane: () => void
  toggleFocus: () => void
  openFilesPanel: () => void
  openNewServer: () => void
  closeNewServer: () => void
  openEditServer: (id: string) => void
  closeEditServer: () => void
  openDeleteServer: (id: string) => void
  closeDeleteServer: () => void
  openServerTab: (serverId: string, options?: OpenTabOptions) => Promise<void>
  activateTab: (tabId: string) => void
  closeTab: (tabId: string) => void
  markSessionClosed: (sessionId: string) => void
  setLocation: (key: string, path: string) => void
  navigate: (key: string, from: string, target: string) => void
  goBack: (key: string) => void
}

export const initialWorkspaceState = {
  view: 'workspace' as View,
  mode: 'terminal' as WorkspaceMode,
  isSidebarOpen: true,
  isFilesPanelOpen: true,
  isLocalPaneOpen: true,
  isRemotePaneOpen: true,
  isNewServerOpen: false,
  editingServerId: null as string | null,
  deletingServerId: null as string | null,
  filesTarget: 'remote' as FilesTarget,
  tabs: [] as Tab[],
  activeTabId: null as string | null,
  locations: {} as Record<string, string>,
  history: {} as Record<string, string[]>,
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => {
  const patchTab = (tabId: string, patch: Partial<Tab>) =>
    set((state) => ({ tabs: state.tabs.map((tab) => (tab.id === tabId ? { ...tab, ...patch } : tab)) }))

  return {
    ...initialWorkspaceState,

    setView: (view) => set({ view }),
    setMode: (mode) => set({ mode }),
    setFilesTarget: (filesTarget) => set({ filesTarget }),
    toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
    toggleFilesPanel: () => set((state) => ({ isFilesPanelOpen: !state.isFilesPanelOpen })),
    toggleLocalPane: () => set((state) => ({ isLocalPaneOpen: !state.isLocalPaneOpen })),
    toggleRemotePane: () => set((state) => ({ isRemotePaneOpen: !state.isRemotePaneOpen })),
    toggleFocus: () =>
      set((state) => {
        const isFocusMode = !state.isSidebarOpen && !state.isFilesPanelOpen
        return { isSidebarOpen: isFocusMode, isFilesPanelOpen: isFocusMode }
      }),
    openFilesPanel: () => set({ isFilesPanelOpen: true }),
    openNewServer: () => set({ isNewServerOpen: true }),
    closeNewServer: () => set({ isNewServerOpen: false }),

    openServerTab: async (serverId, options = {}) => {
      const existing = get().tabs.find((tab) => tab.serverId === serverId)
      const mode = options.mode ?? get().mode
      if (existing && !options.forceNew) {
        set({ activeTabId: existing.id, view: 'workspace', mode })
        return
      }
      const server = useServersStore.getState().servers.find((item) => item.id === serverId)
      const tab: Tab = {
        id: newId(),
        serverId,
        title: server?.name ?? 'servidor',
        status: 'connecting',
        sessionId: null,
        home: '',
        error: null,
      }
      set((state) => ({ tabs: [...state.tabs, tab], activeTabId: tab.id, view: 'workspace', mode }))
      try {
        const { sessionId, home } = await api.connectServer(serverId)
        patchTab(tab.id, { status: 'connected', sessionId, home })
      } catch (error) {
        patchTab(tab.id, { status: 'error', error: errorMessage(error) })
      }
    },

    activateTab: (tabId) => set({ activeTabId: tabId, view: 'workspace' }),

    closeTab: (tabId) => {
      const { tabs, activeTabId } = get()
      const index = tabs.findIndex((tab) => tab.id === tabId)
      if (index < 0) return
      const closing = tabs[index]
      if (closing.sessionId) void api.disconnectSession(closing.sessionId).catch(() => undefined)
      const remaining = tabs.filter((tab) => tab.id !== tabId)
      const nextActive = activeTabId === tabId ? (remaining[Math.max(0, index - 1)]?.id ?? null) : activeTabId
      set((state) => {
        const { [`remote:${tabId}`]: _removedLocation, ...locations } = state.locations
        const { [`remote:${tabId}`]: _removedHistory, ...history } = state.history
        return { tabs: remaining, activeTabId: nextActive, locations, history }
      })
    },

    markSessionClosed: (sessionId) =>
      set((state) => ({
        tabs: state.tabs.map((tab) => (tab.sessionId === sessionId ? { ...tab, status: 'closed' } : tab)),
      })),

    openEditServer: (id) => set({ editingServerId: id }),
    closeEditServer: () => set({ editingServerId: null }),
    openDeleteServer: (id) => set({ deletingServerId: id }),
    closeDeleteServer: () => set({ deletingServerId: null }),

    setLocation: (key, path) => set((state) => ({ locations: { ...state.locations, [key]: path } })),

    navigate: (key, from, target) =>
      set((state) => ({
        locations: { ...state.locations, [key]: target },
        history: { ...state.history, [key]: [...(state.history[key] ?? []), from] },
      })),

    goBack: (key) =>
      set((state) => {
        const stack = state.history[key] ?? []
        if (stack.length === 0) return state
        return { locations: { ...state.locations, [key]: stack[stack.length - 1] }, history: { ...state.history, [key]: stack.slice(0, -1) } }
      }),
  }
})
