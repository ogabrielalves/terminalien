import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ uploadFile: vi.fn(), downloadFile: vi.fn(), cancelTransfer: vi.fn() }))
vi.mock('../api/client', () => ({ api }))

import { useTransfersStore } from './transfersStore'

const state = () => useTransfersStore.getState()

const request = (direction: 'upload' | 'download' = 'upload') => ({
  sessionId: 's1',
  direction,
  items: [
    { name: 'a.jar', path: '/a.jar' },
    { name: 'b.yml', path: '/b.yml' },
  ],
  destinationDir: '/dest',
  destinationLabel: 'api-prod-01:~/apps',
})

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.cancelTransfer.mockResolvedValue(undefined)
  useTransfersStore.setState({ active: null, error: null, completedCount: 0 })
})

describe('transfersStore', () => {
  it('uploads items sequentially and bumps the completion counter', async () => {
    const seen: string[] = []
    api.uploadFile.mockImplementation(async (args: { localPath: string }) => {
      seen.push(`${args.localPath}:${state().active?.index}`)
    })

    await state().run(request('upload'))

    expect(seen).toEqual(['/a.jar:0', '/b.yml:1'])
    expect(api.uploadFile.mock.calls[0][0]).toMatchObject({ sessionId: 's1', remoteDir: '/dest' })
    expect(state().active).toBeNull()
    expect(state().completedCount).toBe(1)
  })

  it('downloads into the local destination', async () => {
    api.downloadFile.mockResolvedValue(undefined)
    await state().run(request('download'))
    expect(api.downloadFile.mock.calls[0][0]).toMatchObject({ remotePath: '/a.jar', localDir: '/dest' })
  })

  it('tracks progress of the active transfer', async () => {
    let report: (progress: { transferred: number; total: number }) => void = () => {}
    let finish: () => void = () => {}
    api.uploadFile.mockImplementation((_args: unknown, onProgress: typeof report) => {
      report = onProgress
      return new Promise<void>((resolve) => (finish = resolve))
    })

    const running = state().run({ ...request(), items: [{ name: 'a.jar', path: '/a.jar' }] })
    report({ transferred: 10, total: 40 })

    expect(state().active).toMatchObject({ fileName: 'a.jar', transferred: 10, total: 40, count: 1 })
    finish()
    await running
  })

  it('stops at the first failure and exposes the message', async () => {
    api.uploadFile.mockRejectedValue('Permissão negada.')
    await state().run(request())
    expect(api.uploadFile).toHaveBeenCalledTimes(1)
    expect(state().error).toBe('Permissão negada.')
    expect(state().active).toBeNull()
  })

  it('does not report an error after a user cancellation', async () => {
    let fail: (reason: string) => void = () => {}
    api.uploadFile.mockImplementation(() => new Promise<void>((_resolve, reject) => (fail = reject)))

    const running = state().run(request())
    state().cancel()
    fail('Transferência cancelada.')
    await running

    expect(api.cancelTransfer).toHaveBeenCalledWith(expect.any(String))
    expect(state().error).toBeNull()
  })

  it('dismisses errors', () => {
    useTransfersStore.setState({ error: 'x' })
    state().dismissError()
    expect(state().error).toBeNull()
  })
})
