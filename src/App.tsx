import { useEffect } from 'react'
import { api } from './api/client'
import { AppShell } from './components/templates/AppShell/AppShell'
import { HighlightsPage } from './components/pages/HighlightsPage/HighlightsPage'
import { ServersPage } from './components/pages/ServersPage/ServersPage'
import { WorkspacePage } from './components/pages/WorkspacePage/WorkspacePage'
import { DeleteServerDialog } from './components/organisms/DeleteServerDialog/DeleteServerDialog'
import { EditServerDialog } from './components/organisms/EditServerDialog/EditServerDialog'
import { NewServerDialog } from './components/organisms/NewServerDialog/NewServerDialog'
import { TextEditorDialog } from './components/organisms/TextEditorDialog/TextEditorDialog'
import { ServerRemovalToast } from './components/organisms/ServerRemovalToast/ServerRemovalToast'
import { TitleBar } from './components/organisms/TitleBar/TitleBar'
import { ServerSidebar } from './components/organisms/ServerSidebar/ServerSidebar'
import { useNativeContextMenuBlock } from './hooks/useNativeContextMenuBlock'
import { useShortcuts } from './hooks/useShortcuts'
import { useServersStore } from './store/serversStore'
import { useWorkspaceStore } from './store/workspaceStore'

const STATUS_REFRESH_MS = 30_000

export default function App() {
  const view = useWorkspaceStore((state) => state.view)
  const isSidebarOpen = useWorkspaceStore((state) => state.isSidebarOpen)
  useShortcuts()
  useNativeContextMenuBlock()

  useEffect(() => {
    const { load, refreshStatuses } = useServersStore.getState()
    void load().catch(() => undefined)
    const timer = setInterval(() => void refreshStatuses(), STATUS_REFRESH_MS)
    const unlisten = api.onShellClosed((sessionId) => useWorkspaceStore.getState().markSessionClosed(sessionId))
    return () => {
      clearInterval(timer)
      void unlisten.then((stop) => stop()).catch(() => undefined)
    }
  }, [])

  return (
    <>
      <AppShell titleBar={<TitleBar />} sidebar={isSidebarOpen ? <ServerSidebar /> : null}>
        {view === 'servers' ? <ServersPage /> : view === 'highlights' ? <HighlightsPage /> : <WorkspacePage />}
      </AppShell>
      <NewServerDialog />
      <EditServerDialog />
      <DeleteServerDialog />
      <ServerRemovalToast />
      <TextEditorDialog />
    </>
  )
}
