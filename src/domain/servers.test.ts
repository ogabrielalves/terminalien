import { describe, expect, it } from 'vitest'
import type { Server } from '../api/types'
import {
  countOnline,
  formatServerAddress,
  formatStatusLabel,
  groupOptions,
  groupServers,
  type ServerStatus,
} from './servers'

const server = (overrides: Partial<Server>): Server => ({
  id: 'id',
  name: 'api-prod-01',
  host: '10.0.4.21',
  port: 22,
  username: 'gabriel',
  group: 'Produção',
  auth: { kind: 'agent' },
  initialDir: '~',
  pinnedDirs: [],
  lastAccess: null,
  ...overrides,
})

describe('groupServers', () => {
  const servers = [
    server({ id: '1', name: 'api-prod-01', group: 'Produção', pinnedDirs: ['~/apps/pagamentos'] }),
    server({ id: '2', name: 'staging-api', group: 'Staging', host: '10.0.8.14' }),
    server({ id: '3', name: 'db-prod-01', group: 'Produção' }),
  ]

  it('groups by first appearance preserving order', () => {
    const groups = groupServers(servers)
    expect(groups.map((group) => group.name)).toEqual(['Produção', 'Staging'])
    expect(groups[0].servers.map((item) => item.id)).toEqual(['1', '3'])
  })

  it('filters by name, host or pinned folder ignoring case', () => {
    expect(groupServers(servers, 'STAGING')[0].servers[0].id).toBe('2')
    expect(groupServers(servers, '10.0.8')[0].servers[0].id).toBe('2')
    expect(groupServers(servers, 'pagamentos')[0].servers[0].id).toBe('1')
  })

  it('returns no groups when nothing matches', () => {
    expect(groupServers(servers, 'zzz')).toEqual([])
  })
})

describe('groupOptions', () => {
  it('merges defaults with custom groups without duplicates', () => {
    expect(groupOptions([server({ group: 'Produção' }), server({ group: 'Cliente X' })])).toEqual([
      'Produção',
      'Staging',
      'Pessoal',
      'Cliente X',
    ])
  })
})

describe('formatServerAddress', () => {
  it('builds user@host with optional port', () => {
    expect(formatServerAddress(server({}))).toBe('gabriel@10.0.4.21')
    expect(formatServerAddress(server({}), true)).toBe('gabriel@10.0.4.21:22')
  })
})

describe('formatStatusLabel', () => {
  it('describes each state', () => {
    expect(formatStatusLabel({ state: 'online', latencyMs: 12, error: null })).toBe('Online · 12 ms')
    expect(formatStatusLabel({ state: 'online', latencyMs: null, error: null })).toBe('Online')
    expect(formatStatusLabel({ state: 'connecting', latencyMs: null, error: null })).toBe('Conectando')
    expect(formatStatusLabel({ state: 'offline', latencyMs: null, error: 'x' })).toBe('Offline')
  })
})

describe('countOnline', () => {
  it('counts only online servers', () => {
    const statuses: Record<string, ServerStatus> = {
      '1': { state: 'online', latencyMs: 1, error: null },
      '2': { state: 'offline', latencyMs: null, error: 'x' },
    }
    expect(countOnline([server({ id: '1' }), server({ id: '2' }), server({ id: '3' })], statuses)).toBe(1)
  })
})
