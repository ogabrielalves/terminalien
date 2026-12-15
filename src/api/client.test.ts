import { beforeEach, describe, expect, it, vi } from 'vitest'

const { invoke, FakeChannel } = vi.hoisted(() => ({
  invoke: vi.fn(),
  FakeChannel: class {
    onmessage: (message: unknown) => void = () => {}
  },
}))

vi.mock('@tauri-apps/api/core', () => ({ invoke, Channel: FakeChannel }))
vi.mock('@tauri-apps/api/event', () => ({ listen: vi.fn() }))
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: vi.fn() }))
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: vi.fn().mockResolvedValue('/home/g/.ssh/id_ed25519') }))

import { api } from './client'

beforeEach(() => {
  invoke.mockReset()
  invoke.mockResolvedValue(undefined)
})

describe('api', () => {
  it('maps simple commands to their backend names and arguments', async () => {
    await api.listServers()
    await api.probeServer('10.0.0.1', 22)
    await api.remoteList('s1', '~')

    expect(invoke).toHaveBeenNthCalledWith(1, 'list_servers')
    expect(invoke).toHaveBeenNthCalledWith(2, 'probe_server', { host: '10.0.0.1', port: 22 })
    expect(invoke).toHaveBeenNthCalledWith(3, 'remote_list', { sessionId: 's1', path: '~' })
  })

  it('sends the secret next to the server when saving', async () => {
    const draft = { name: 'a', host: 'h', port: 22, username: 'u', group: 'g', auth: { kind: 'password' as const }, initialDir: '~' }
    await api.saveServer(draft, 'segredo')
    expect(invoke).toHaveBeenCalledWith('save_server', { server: draft, secret: 'segredo' })
  })

  it('delivers shell output as bytes', async () => {
    const received: Uint8Array[] = []
    await api.openShell('s1', 80, 24, (bytes) => received.push(bytes))

    const [command, args] = invoke.mock.calls[0]
    expect(command).toBe('open_shell')
    expect(args).toMatchObject({ sessionId: 's1', columns: 80, rows: 24 })
    args.onOutput.onmessage(new Uint8Array([104, 105]).buffer)
    expect(Array.from(received[0])).toEqual([104, 105])
  })

  it('forwards transfer progress through a channel', async () => {
    const reports: unknown[] = []
    await api.downloadFile({ sessionId: 's1', transferId: 't1', remotePath: '/a', localDir: '/b' }, (progress) => reports.push(progress))

    const [command, args] = invoke.mock.calls[0]
    expect(command).toBe('download_file')
    expect(args).toMatchObject({ sessionId: 's1', transferId: 't1', remotePath: '/a', localDir: '/b' })
    args.onProgress.onmessage({ transferred: 5, total: 10 })
    expect(reports).toEqual([{ transferred: 5, total: 10 }])
  })

  it('opens the key picker inside the ssh folder', async () => {
    invoke.mockResolvedValue('/home/g')
    expect(await api.pickKeyFile()).toBe('/home/g/.ssh/id_ed25519')
  })
})
