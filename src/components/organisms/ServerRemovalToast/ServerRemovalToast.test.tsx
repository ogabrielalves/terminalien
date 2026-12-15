import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ saveServer: vi.fn(), forgetServerSecret: vi.fn(), probeServer: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import type { Server } from '../../../api/types'
import { useServersStore } from '../../../store/serversStore'
import { ServerRemovalToast } from './ServerRemovalToast'

const server: Server = { id: 's1', name: 'homelab', host: 'h', port: 22, username: 'u', group: 'g', auth: { kind: 'agent' }, initialDir: '~', pinnedDirs: [], lastAccess: null }

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.saveServer.mockImplementation(async (value: Server) => value)
  api.probeServer.mockResolvedValue(1)
  api.forgetServerSecret.mockResolvedValue(undefined)
  useServersStore.setState({ servers: [], statuses: {}, pendingRemoval: { server, index: 0 } })
})

afterEach(() => vi.useRealTimers())

describe('ServerRemovalToast', () => {
  it('stays hidden without a pending removal', () => {
    useServersStore.setState({ pendingRemoval: null })
    render(<ServerRemovalToast />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('announces the removal and restores the server on Desfazer', async () => {
    render(<ServerRemovalToast />)
    expect(screen.getByRole('status')).toHaveTextContent('homelab foi excluído')
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(useServersStore.getState().servers).toHaveLength(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('forgets the secret when dismissed', async () => {
    render(<ServerRemovalToast />)
    await userEvent.click(screen.getByRole('button', { name: 'Dispensar' }))
    expect(api.forgetServerSecret).toHaveBeenCalledWith('s1')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('forgets the secret by itself after the toast expires', async () => {
    vi.useFakeTimers()
    render(<ServerRemovalToast />)
    await act(async () => {
      vi.advanceTimersByTime(10_000)
    })
    expect(api.forgetServerSecret).toHaveBeenCalledWith('s1')
  })
})
