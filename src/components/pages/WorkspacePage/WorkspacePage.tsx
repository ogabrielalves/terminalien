import { useMemo, useState } from 'react'
import type { FileEntry } from '../../../api/types'
import { platformLabel } from '../../../domain/platform'
import { toDisplayPath } from '../../../domain/paths'
import { formatServerAddress } from '../../../domain/servers'
import { useServersStore } from '../../../store/serversStore'
import { useTransfersStore } from '../../../store/transfersStore'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import { SegmentedControl } from '../../molecules/SegmentedControl/SegmentedControl'
import { ToggleButton } from '../../molecules/ToggleButton/ToggleButton'
import { FilePane } from '../../organisms/FilePane/FilePane'
import { FilesTreePanel } from '../../organisms/FilesTreePanel/FilesTreePanel'
import { TabBar } from '../../organisms/TabBar/TabBar'
import { TerminalView } from '../../organisms/TerminalView/TerminalView'
import { TransferBar } from '../../organisms/TransferBar/TransferBar'
import styles from './WorkspacePage.module.css'

const MODE_OPTIONS = [
  { value: 'terminal', label: 'Terminal', icon: 'terminal' },
  { value: 'files', label: 'Arquivos', icon: 'folder' },
] as const

export function WorkspacePage() {
  const workspace = useWorkspaceStore()
  const { mode, setMode, isSidebarOpen, isFilesPanelOpen, isLocalPaneOpen, isRemotePaneOpen } = workspace
  const isFocusMode = !isSidebarOpen && !isFilesPanelOpen

  return (
    <>
      <TabBar>
        <div className={styles.modes}>
          <SegmentedControl options={[...MODE_OPTIONS]} value={mode} onChange={setMode} ariaLabel="Modo de visualização" size="sm" />
        </div>
        <div role="group" aria-label="Mostrar ou ocultar painéis" className={styles.toggles}>
          <ToggleButton label="Servidores" icon="panelLeft" isPressed={isSidebarOpen} title="Mostrar ou ocultar servidores (Ctrl+B)" onClick={workspace.toggleSidebar} />
          {mode === 'terminal' ? (
            <>
              <ToggleButton label="Arquivos" icon="panelRight" isPressed={isFilesPanelOpen} title="Mostrar ou ocultar arquivos (Ctrl+J)" onClick={workspace.toggleFilesPanel} />
              <ToggleButton label="Foco" icon="focus" isPressed={isFocusMode} title="Só o terminal (Ctrl+Shift+F)" onClick={workspace.toggleFocus} />
            </>
          ) : (
            <>
              <ToggleButton label="Meu PC" icon="monitor" isPressed={isLocalPaneOpen} title="Mostrar ou ocultar o painel do meu PC" onClick={workspace.toggleLocalPane} />
              <ToggleButton label="Servidor" icon="server" isPressed={isRemotePaneOpen} title="Mostrar ou ocultar o painel do servidor" onClick={workspace.toggleRemotePane} />
            </>
          )}
        </div>
      </TabBar>
      {mode === 'terminal' ? <TerminalArea /> : <DualPaneArea />}
    </>
  )
}

function TerminalArea() {
  const { tabs, activeTabId, isFilesPanelOpen, openNewServer } = useWorkspaceStore()

  return (
    <div className={styles.terminalArea}>
      {tabs.length === 0 ? (
        <div className={styles.empty}>
          <Icon name="terminal" size={28} />
          <p>Nenhuma sessão aberta.</p>
          <p className={styles.hint}>Escolha um servidor na lista ou adicione um novo.</p>
          <Button variant="primary" icon="plus" onClick={openNewServer}>
            Novo servidor
          </Button>
        </div>
      ) : (
        tabs.map((tab) => <TerminalView key={tab.id} tab={tab} isActive={tab.id === activeTabId} />)
      )}
      {isFilesPanelOpen && <FilesTreePanel />}
    </div>
  )
}

function DualPaneArea() {
  const { tabs, activeTabId, locations, isLocalPaneOpen, isRemotePaneOpen, toggleLocalPane, toggleRemotePane } = useWorkspaceStore()
  const run = useTransfersStore((state) => state.run)
  const activeTab = tabs.find((tab) => tab.id === activeTabId)
  const server = useServersStore((state) => state.servers.find((item) => item.id === activeTab?.serverId))
  const [localSelection, setLocalSelection] = useState<FileEntry[]>([])
  const [remoteSelection, setRemoteSelection] = useState<FileEntry[]>([])
  const sessionId = activeTab?.sessionId ?? null
  const localSource = useMemo(() => ({ key: 'local', sessionId: null }), [])
  const remoteSource = useMemo(() => (sessionId ? { key: `remote:${activeTab?.id}`, sessionId } : null), [sessionId, activeTab?.id])
  const home = activeTab?.home ?? ''
  const remoteDir = locations[`remote:${activeTab?.id}`] ?? server?.initialDir ?? '~'
  const localDir = locations.local ?? '~'
  const uploads = localSelection.filter((entry) => !entry.isDir)
  const downloads = remoteSelection.filter((entry) => !entry.isDir)

  const send = () =>
    sessionId &&
    void run({
      sessionId,
      direction: 'upload',
      items: uploads.map(({ name, path }) => ({ name, path })),
      destinationDir: remoteDir,
      destinationLabel: `${activeTab?.title}:${toDisplayPath(remoteDir, home)}`,
    })

  const download = () =>
    sessionId &&
    void run({
      sessionId,
      direction: 'download',
      items: downloads.map(({ name, path }) => ({ name, path })),
      destinationDir: localDir,
      destinationLabel: 'Meu PC',
    })

  return (
    <>
      <div className={styles.panes}>
        {isLocalPaneOpen && (
          <FilePane
            title="Meu PC"
            subtitle={platformLabel(navigator.userAgent)}
            icon="monitor"
            source={localSource}
            initialPath="~"
            formatPath={(path) => path}
            emptyNotice=""
            permissionsLabel={platformLabel(navigator.userAgent) === 'Windows' ? 'Atributos' : 'Permissões'}
            onCollapse={toggleLocalPane}
            onSelectionChange={setLocalSelection}
          />
        )}
        {isLocalPaneOpen && isRemotePaneOpen && (
          <div className={styles.transferButtons}>
            <button type="button" className={styles.transferButton} aria-label="Enviar selecionados do meu PC para o servidor" title="Enviar selecionados do meu PC para o servidor" disabled={!sessionId || uploads.length === 0} onClick={send}>
              <Icon name="arrowRight" size={18} strokeWidth={1.9} />
              Enviar
            </button>
            <button type="button" className={styles.transferButton} aria-label="Baixar selecionados do servidor para o meu PC" title="Baixar selecionados do servidor para o meu PC" disabled={!sessionId || downloads.length === 0} onClick={download}>
              <Icon name="arrowLeft" size={18} strokeWidth={1.9} />
              Baixar
            </button>
          </div>
        )}
        {isRemotePaneOpen && (
          <FilePane
            title={activeTab?.title ?? 'Servidor'}
            subtitle={server ? formatServerAddress(server) : 'sem conexão'}
            icon="server"
            source={remoteSource}
            initialPath={server?.initialDir ?? '~'}
            formatPath={(path) => toDisplayPath(path, home)}
            emptyNotice="Abra uma conexão pela lista de servidores para ver os arquivos."
            permissionsLabel="Permissões"
            onCollapse={toggleRemotePane}
            onSelectionChange={setRemoteSelection}
          />
        )}
        {!isLocalPaneOpen && !isRemotePaneOpen && <div className={styles.noPane}>Nenhum painel aberto. Use Meu PC ou Servidor na barra acima.</div>}
      </div>
      <TransferBar />
    </>
  )
}
