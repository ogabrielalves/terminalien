import { create } from 'zustand'
import { api } from '../api/client'
import type { Server, ServerDraft } from '../api/types'
import { errorMessage } from '../domain/errors'
import type { ServerStatus } from '../domain/servers'

interface ServersState {
  servers: Server[]
  statuses: Record<string, ServerStatus>
  load: () => Promise<void>
  save: (draft: ServerDraft, secret?: string) => Promise<Server>
  remove: (id: string) => Promise<void>
  refreshStatuses: (ids?: string[]) => Promise<void>
}

const CONNECTING: ServerStatus = { state: 'connecting', latencyMs: null, error: null }

export const useServersStore = create<ServersState>((set, get) => ({
  servers: [],
  statuses: {},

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
    await api.deleteServer(id)
    set((state) => ({ servers: state.servers.filter((server) => server.id !== id) }))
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
