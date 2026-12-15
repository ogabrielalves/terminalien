import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const terminal = vi.hoisted(() => ({
  instances: [] as { selection: string; paste: ReturnType<typeof vi.fn>; clearSelection: ReturnType<typeof vi.fn>; write: ReturnType<typeof vi.fn>; dispose: ReturnType<typeof vi.fn>; emitData: (data: string) => void }[],
}))

vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    cols = 100
    rows = 30
    buffer = { active: { baseY: 0, cursorY: 0, getLine: () => undefined } }
    private dataListener: (data: string) => void = () => {}
    selection = ''
    hasSelection = () => this.selection !== ''
    getSelection = () => this.selection
    clearSelection = vi.fn()
    paste = vi.fn()
    write = vi.fn()
    dispose = vi.fn()
    focus = vi.fn()
    open = vi.fn()
    loadAddon = vi.fn()
    attachCustomKeyEventHandler = vi.fn()
    registerMarker = vi.fn(() => ({ line: 0, isDisposed: false, dispose: vi.fn() }))
    registerDecoration = vi.fn()
    onResize = vi.fn(() => ({ dispose: vi.fn() }))
    onData = (listener: (data: string) => void) => {
      this.dataListener = listener
      return { dispose: vi.fn() }
    }
    emitData = (data: string) => this.dataListener(data)
    constructor() {
      terminal.instances.push(this as never)
    }
  },
}))
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit = vi.fn() } }))
vi.mock('@xterm/xterm/css/xterm.css', () => ({}))

const api = vi.hoisted(() => ({
  openShell: vi.fn(),
  shellWrite: vi.fn(),
  shellResize: vi.fn(),
  pingSession: vi.fn(),
}))
vi.mock('../../../api/client', () => ({ api }))

import { useServersStore } from '../../../store/serversStore'
import type { Tab } from '../../../store/workspaceStore'
import { TerminalView } from './TerminalView'

const tab = (overrides: Partial<Tab> = {}): Tab => ({
  id: 't1',
  serverId: 's1',
  title: 'api-prod-01',
  status: 'connected',
  sessionId: 'x1',
  home: '/home/gabriel',
  error: null,
  ...overrides,
})

beforeEach(() => {
  terminal.instances.length = 0
  Object.values(api).forEach((mock) => mock.mockReset())
  api.openShell.mockResolvedValue(undefined)
  api.pingSession.mockResolvedValue(12)
  useServersStore.setState({
    servers: [{ id: 's1', name: 'api-prod-01', host: '10.0.4.21', port: 22, username: 'gabriel', group: 'g', auth: { kind: 'agent' }, initialDir: '~', pinnedDirs: [], lastAccess: null }],
    statuses: {},
  })
})

describe('TerminalView', () => {
  it('shows the connection and the measured latency', async () => {
    render(<TerminalView tab={tab()} isActive />)
    expect(screen.getByText('Conectado a gabriel@10.0.4.21:22')).toBeInTheDocument()
    expect(await screen.findByText('12 ms')).toBeInTheDocument()
  })

  it('opens the shell with the terminal size and forwards typed data', async () => {
    render(<TerminalView tab={tab()} isActive />)
    await waitFor(() => expect(api.openShell).toHaveBeenCalledWith('x1', 100, 30, expect.any(Function)))

    terminal.instances[0].emitData('ls\r')
    expect(api.shellWrite).toHaveBeenCalledWith('x1', 'ls\r')
  })

  it('writes shell output into the terminal', async () => {
    render(<TerminalView tab={tab()} isActive />)
    await waitFor(() => expect(api.openShell).toHaveBeenCalled())

    const onData = api.openShell.mock.calls[0][3] as (bytes: Uint8Array) => void
    const bytes = new Uint8Array([104, 105])
    onData(bytes)

    expect(terminal.instances[0].write).toHaveBeenCalledWith(bytes, expect.any(Function))
  })

  it('disposes the terminal when unmounted', () => {
    const { unmount } = render(<TerminalView tab={tab()} isActive />)
    unmount()
    expect(terminal.instances[0].dispose).toHaveBeenCalled()
  })

  it('shows a connecting notice without creating a terminal', () => {
    render(<TerminalView tab={tab({ status: 'connecting', sessionId: null })} isActive />)
    expect(screen.getByText('Conectando a gabriel@10.0.4.21:22…')).toBeInTheDocument()
    expect(terminal.instances).toHaveLength(0)
  })

  it('shows the connection error', () => {
    render(<TerminalView tab={tab({ status: 'error', sessionId: null, error: 'Autenticação recusada pelo servidor.' })} isActive />)
    expect(screen.getByText('Autenticação recusada pelo servidor.')).toBeInTheDocument()
    expect(screen.getByText('Falha na conexão')).toBeInTheDocument()
  })

  it('announces a closed session inside the terminal', () => {
    const { rerender } = render(<TerminalView tab={tab()} isActive />)
    rerender(<TerminalView tab={tab({ status: 'closed' })} isActive />)
    expect(terminal.instances[0].write).toHaveBeenCalledWith(expect.stringContaining('sessão encerrada'))
  })

  describe('context menu', () => {
    beforeEach(() => {
      Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined), readText: vi.fn().mockResolvedValue('ls -la') } })
    })

    const openMenu = async (selection: string) => {
      const { container } = render(<TerminalView tab={tab()} isActive />)
      await waitFor(() => expect(terminal.instances).toHaveLength(1))
      const instance = terminal.instances[0]
      instance.selection = selection
      fireEvent.contextMenu(container.querySelector('[class*="host"]') as HTMLElement)
      return instance
    }

    it('shows copy and paste', async () => {
      await openMenu('')
      expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Copiar', 'Colar'])
    })

    it('copies the selected text', async () => {
      const instance = await openMenu('hello')
      await userEvent.click(screen.getByRole('menuitem', { name: 'Copiar' }))
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('hello')
      expect(instance.clearSelection).toHaveBeenCalled()
    })

    it('disables copy without a selection', async () => {
      await openMenu('')
      expect(screen.getByRole('menuitem', { name: 'Copiar' })).toBeDisabled()
    })

    it('pastes the clipboard into the terminal', async () => {
      const instance = await openMenu('')
      await userEvent.click(screen.getByRole('menuitem', { name: 'Colar' }))
      await waitFor(() => expect(instance.paste).toHaveBeenCalledWith('ls -la'))
    })
  })
})
