import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  connectServer: vi.fn(),
  disconnectSession: vi.fn(),
  closeWindow: vi.fn(),
  minimizeWindow: vi.fn(),
  toggleMaximizeWindow: vi.fn(),
}))
vi.mock('../../../api/client', () => ({ api }))

import { initialWorkspaceState, useWorkspaceStore, type Tab } from '../../../store/workspaceStore'
import { TabBar } from './TabBar'

const tab = (id: string, title: string, status: Tab['status'] = 'connected'): Tab => ({ id, serverId: `server-${id}`, title, status, sessionId: `session-${id}`, home: '', error: null })

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.connectServer.mockResolvedValue({ sessionId: 'new', home: '' })
  api.disconnectSession.mockResolvedValue(undefined)
  useWorkspaceStore.setState({ ...initialWorkspaceState, tabs: [tab('1', 'api-prod-01'), tab('2', 'db-prod-01', 'connecting')], activeTabId: '1' })
})

describe('TabBar', () => {
  it('shows one tab per session and marks the active one', () => {
    render(<TabBar />)
    expect(screen.getByRole('button', { name: 'api-prod-01' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'db-prod-01' })).toHaveAttribute('aria-current', 'false')
  })

  it('activates a tab on click', async () => {
    render(<TabBar />)
    await userEvent.click(screen.getByRole('button', { name: 'db-prod-01' }))
    expect(useWorkspaceStore.getState().activeTabId).toBe('2')
  })

  it('closes a tab and disconnects its session', async () => {
    render(<TabBar />)
    await userEvent.click(screen.getByRole('button', { name: 'Fechar aba api-prod-01' }))
    expect(useWorkspaceStore.getState().tabs.map((item) => item.id)).toEqual(['2'])
    expect(api.disconnectSession).toHaveBeenCalledWith('session-1')
  })

  it('opens another session of the active server with the plus button', async () => {
    render(<TabBar />)
    await userEvent.click(screen.getByRole('button', { name: 'Nova aba' }))
    expect(api.connectServer).toHaveBeenCalledWith('server-1')
    expect(useWorkspaceStore.getState().tabs).toHaveLength(3)
  })

  it('sends the user to the overview when there is no active tab', async () => {
    useWorkspaceStore.setState({ tabs: [], activeTabId: null })
    render(<TabBar />)
    await userEvent.click(screen.getByRole('button', { name: 'Nova aba' }))
    expect(useWorkspaceStore.getState().view).toBe('servers')
  })

  it('shows the window controls only when the sidebar is closed', () => {
    const { rerender } = render(<TabBar />)
    expect(screen.queryByRole('button', { name: 'Fechar janela' })).not.toBeInTheDocument()
    useWorkspaceStore.setState({ isSidebarOpen: false })
    rerender(<TabBar />)
    expect(screen.getByRole('button', { name: 'Fechar janela' })).toBeInTheDocument()
  })

  it('renders the controls passed as children', () => {
    render(
      <TabBar>
        <span>controles</span>
      </TabBar>,
    )
    expect(screen.getByText('controles')).toBeInTheDocument()
  })
})
