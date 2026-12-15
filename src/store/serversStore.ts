import { create } from 'zustand'
import { api } from '../api/client'
import type { Server, ServerDraft } from '../api/types'
import { errorMessage } from '../domain/errors'
import type { ServerStatus } from '../domain/servers'

export interface PendingRemoval {
  server: Server
  index: number
}

interface ServersState {
  servers: Server[]
  pendingRemoval: PendingRemoval | null
  statuses: Record<string, ServerStatus>
  load: () => Promise<void>
  save: (draft: ServerDraft, secret?: string) => Promise<Server>
  remove: (id: string) => Promise<void>
  undoRemoval: () => Promise<void>
  finalizeRemoval: () => Promise<void>
  refreshStatuses: (ids?: string[]) => Promise<void>
}

const CONNECTING: ServerStatus = { state: 'connecting', latencyMs: null, error: null }

export const useServersStore = create<ServersState>((set, get) => ({
  servers: [],
  statuses: {},
  pendingRemoval: null,

  load: async () => {
    set({ servers: await api.listServers() })
    await get().refreshStatuses()
  },

  save: async (draft, secret) => {
    const saved = await api.saveServer(draft, secret)
    set((state) => ({
      servers: state.servers.some((server) => server.id === saved.id)
        ? state.servers.map((server) => (server.id === saved.id ? saved : server))
        : [...state.servers, saved],
    }))
    void get().refreshStatuses([saved.id])
    return saved
  },

  remove: async (id) => {
    await get().finalizeRemoval()
    const index = get().servers.findIndex((server) => server.id === id)
    if (index < 0) return
    const server = get().servers[index]
    await api.deleteServer(id)
    set((state) => ({ servers: state.servers.filter((item) => item.id !== id), pendingRemoval: { server, index } }))
  },

  undoRemoval: async () => {
    const pending = get().pendingRemoval
    if (!pending) return
    const restored = await api.saveServer(pending.server)
    set((state) => {
      const servers = [...state.servers]
      servers.splice(pending.index, 0, restored)
      return { servers, pendingRemoval: null }
    })
    void get().refreshStatuses([restored.id])
  },

  finalizeRemoval: async () => {
    const pending = get().pendingRemoval
    if (!pending) return
    set({ pendingRemoval: null })
    try {
      await api.forgetServerSecret(pending.server.id)
    } catch {
      return
    }
  },

  refreshStatuses: async (ids) => {
    const targets = get().servers.filter((server) => !ids || ids.includes(server.id))
    set((state) => ({
      statuses: { ...state.statuses, ...Object.fromEntries(targets.map((server) => [server.id, CONNECTING])) },
    }))
    await Promise.all(
      targets.map(async (server) => {
        const status = await api.probeServer(server.host, server.port).then(
          (latencyMs): ServerStatus => ({ state: 'online', latencyMs, error: null }),
          (error): ServerStatus => ({ state: 'offline', latencyMs: null, error: errorMessage(error) }),
        )
        set((state) => ({ statuses: { ...state.statuses, [server.id]: status } }))
      }),
    )
  },
}))
