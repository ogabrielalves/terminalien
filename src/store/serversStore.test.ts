import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from '../api/types'

const api = vi.hoisted(() => ({
  listServers: vi.fn(),
  saveServer: vi.fn(),
  deleteServer: vi.fn(),
  forgetServerSecret: vi.fn(),
  probeServer: vi.fn(),
}))
vi.mock('../api/client', () => ({ api }))

import { useServersStore } from './serversStore'

const server = (id: string, name = id): Server => ({
  id,
  name,
  host: `${id}.local`,
  port: 22,
  username: 'gabriel',
  group: 'Produção',
  auth: { kind: 'agent' },
  initialDir: '~',
  pinnedDirs: [],
  lastAccess: null,
})

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  useServersStore.setState({ servers: [], statuses: {}, pendingRemoval: null })
})

describe('serversStore', () => {
  it('loads servers and probes each one', async () => {
    api.listServers.mockResolvedValue([server('a'), server('b')])
    api.probeServer.mockImplementation((host: string) => (host === 'a.local' ? Promise.resolve(12) : Promise.reject('Conexão recusada na porta 22.')))

    await useServersStore.getState().load()

    const { statuses } = useServersStore.getState()
    expect(statuses.a).toEqual({ state: 'online', latencyMs: 12, error: null })
    expect(statuses.b).toEqual({ state: 'offline', latencyMs: null, error: 'Conexão recusada na porta 22.' })
  })

  it('marks servers as connecting while probing', async () => {
    useServersStore.setState({ servers: [server('a')] })
    let finish: (latency: number) => void = () => {}
    api.probeServer.mockReturnValue(new Promise<number>((resolve) => (finish = resolve)))

    const refreshing = useServersStore.getState().refreshStatuses()
    expect(useServersStore.getState().statuses.a.state).toBe('connecting')
    finish(5)
    await refreshing
    expect(useServersStore.getState().statuses.a.state).toBe('online')
  })

  it('adds new servers and replaces existing ones on save', async () => {
    api.probeServer.mockResolvedValue(1)
    api.saveServer.mockResolvedValueOnce(server('a', 'first')).mockResolvedValueOnce(server('a', 'renamed'))
    const draft = { name: 'x', host: 'h', port: 22, username: 'u', group: 'g', auth: { kind: 'agent' as const }, initialDir: '~' }

    await useServersStore.getState().save(draft)
    await useServersStore.getState().save(draft)

    expect(useServersStore.getState().servers.map((item) => item.name)).toEqual(['renamed'])
  })

  it('removes servers but keeps the secret until the removal is finalized', async () => {
    useServersStore.setState({ servers: [server('a'), server('b')] })
    await useServersStore.getState().remove('a')

    expect(api.deleteServer).toHaveBeenCalledWith('a')
    expect(useServersStore.getState().servers.map((item) => item.id)).toEqual(['b'])
    expect(useServersStore.getState().pendingRemoval?.server.id).toBe('a')
    expect(api.forgetServerSecret).not.toHaveBeenCalled()

    await useServersStore.getState().finalizeRemoval()
    expect(api.forgetServerSecret).toHaveBeenCalledWith('a')
    expect(useServersStore.getState().pendingRemoval).toBeNull()
  })

  it('restores a removed server at its previous position', async () => {
    api.probeServer.mockResolvedValue(1)
    api.saveServer.mockImplementation(async (value: Server) => value)
    useServersStore.setState({ servers: [server('a'), server('b'), server('c')] })
    await useServersStore.getState().remove('b')

    await useServersStore.getState().undoRemoval()

    expect(useServersStore.getState().servers.map((item) => item.id)).toEqual(['a', 'b', 'c'])
    expect(useServersStore.getState().pendingRemoval).toBeNull()
    expect(api.forgetServerSecret).not.toHaveBeenCalled()
  })

  it('finalizes the previous removal before starting another', async () => {
    useServersStore.setState({ servers: [server('a'), server('b')] })
    await useServersStore.getState().remove('a')
    await useServersStore.getState().remove('b')

    expect(api.forgetServerSecret).toHaveBeenCalledWith('a')
    expect(useServersStore.getState().pendingRemoval?.server.id).toBe('b')
  })

  it('ignores undo and finalize without a pending removal and unknown ids', async () => {
    await useServersStore.getState().undoRemoval()
    await useServersStore.getState().finalizeRemoval()
    await useServersStore.getState().remove('missing')
    expect(api.saveServer).not.toHaveBeenCalled()
    expect(api.deleteServer).not.toHaveBeenCalled()
  })
})
