import type { Server } from '../api/types'

export type ConnectionState = 'online' | 'connecting' | 'offline'

export interface ServerStatus {
  state: ConnectionState
  latencyMs: number | null
  error: string | null
}

export interface ServerGroup {
  name: string
  servers: Server[]
}

export const DEFAULT_GROUPS = ['Produção', 'Staging', 'Pessoal']
export const LOCAL_PINNED_DIRS = ['~/Downloads']

const matchesQuery = (server: Server, query: string): boolean => {
  const haystack = [server.name, server.host, server.username, ...server.pinnedDirs].join(' ').toLowerCase()
  return haystack.includes(query.trim().toLowerCase())
}

export function groupServers(servers: Server[], query = ''): ServerGroup[] {
  const groups = new Map<string, Server[]>()
  for (const server of servers) {
    if (!matchesQuery(server, query)) continue
    groups.set(server.group, [...(groups.get(server.group) ?? []), server])
  }
  return [...groups].map(([name, members]) => ({ name, servers: members }))
}

export function groupOptions(servers: Server[]): string[] {
  return [...new Set([...DEFAULT_GROUPS, ...servers.map((server) => server.group)])]
}

export function formatServerAddress(server: Server, withPort = false): string {
  const base = `${server.username}@${server.host}`
  return withPort ? `${base}:${server.port}` : base
}

export function formatStatusLabel(status: ServerStatus): string {
  if (status.state === 'connecting') return 'Conectando'
  if (status.state === 'offline') return 'Offline'
  return status.latencyMs === null ? 'Online' : `Online · ${status.latencyMs} ms`
}

export function countOnline(servers: Server[], statuses: Record<string, ServerStatus>): number {
  return servers.filter((server) => statuses[server.id]?.state === 'online').length
}
