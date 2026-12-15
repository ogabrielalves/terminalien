import { useEffect, useMemo, useState } from 'react'
import { api } from '../../../api/client'
import { toDisplayPath } from '../../../domain/paths'
import { LOCAL_PINNED_DIRS, groupServers } from '../../../domain/servers'
import { useServersStore } from '../../../store/serversStore'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import { Icon } from '../../atoms/Icon/Icon'
import { IconButton } from '../../atoms/IconButton/IconButton'
import { ContextMenu } from '../../molecules/ContextMenu/ContextMenu'
import { FolderItem } from '../../molecules/FolderItem/FolderItem'
import { SearchField } from '../../molecules/SearchField/SearchField'
import { ServerItem } from '../../molecules/ServerItem/ServerItem'
import { TrafficLights } from '../../molecules/TrafficLights/TrafficLights'
import styles from './ServerSidebar.module.css'

export function ServerSidebar() {
  const servers = useServersStore((state) => state.servers)
  const statuses = useServersStore((state) => state.statuses)
  const { view, tabs, activeTabId, filesTarget, locations } = useWorkspaceStore()
  const { setView, setFilesTarget, setLocation, openServerTab, openFilesPanel, openNewServer, openEditServer, openDeleteServer, toggleSidebar } = useWorkspaceStore()
  const [query, setQuery] = useState('')
  const [localHome, setLocalHome] = useState('')
  const [menu, setMenu] = useState<{ serverId: string; x: number; y: number } | null>(null)
  const groups = useMemo(() => groupServers(servers, query), [servers, query])
  const activeTab = tabs.find((tab) => tab.id === activeTabId)
  const isWorkspace = view === 'workspace'

  useEffect(() => {
    void api.localHome().then(setLocalHome, () => undefined)
  }, [])

  const selectLocal = (directory?: string) => {
    if (directory) setLocation('local', directory)
    setFilesTarget('local')
    openFilesPanel()
    setView('workspace')
  }

  const selectRemoteFolder = (serverId: string, directory: string) => {
    const tab = tabs.find((item) => item.serverId === serverId)
    if (tab) setLocation(`remote:${tab.id}`, directory)
    setFilesTarget('remote')
    openFilesPanel()
    void openServerTab(serverId)
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header} data-tauri-drag-region>
        <TrafficLights />
        <button type="button" className={styles.title} onClick={() => setView('servers')}>
          Servidores
        </button>
        <IconButton label="Novo servidor" icon="plus" iconSize={18} strokeWidth={1.8} onClick={openNewServer} />
        <IconButton label="Minimizar painel de servidores" icon="panelLeft" onClick={toggleSidebar} />
      </div>
      <SearchField value={query} onChange={setQuery} placeholder="Buscar servidor ou pasta" />
      <nav className={styles.list} aria-label="Servidores">
        {servers.length === 0 && <p className={styles.empty}>Nenhum servidor ainda. Use o botão + para adicionar.</p>}
        {groups.map((group) => (
          <section key={group.name} aria-label={group.name}>
            <div className={styles.groupLabel}>{group.name}</div>
            {group.servers.map((server) => {
              const status = statuses[server.id]
              const tab = tabs.find((item) => item.serverId === server.id)
              const currentDirectory = tab ? toDisplayPath(locations[`remote:${tab.id}`] ?? '', tab.home) : ''
              return (
                <div key={server.id} className={styles.serverBlock}>
                  <button
                    type="button"
                    className={styles.moreButton}
                    aria-label="Mais ações"
                    onClick={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect()
                      setMenu({ serverId: server.id, x: rect.left, y: rect.bottom + 4 })
                    }}
                  >
                    <Icon name="more" size={16} />
                  </button>
                  <ServerItem
                    onContextMenu={(event) => setMenu({ serverId: server.id, x: event.clientX, y: event.clientY })}
                    name={server.name}
                    subtitle={`${server.username}@${server.host}`}
                    trailing={status?.state === 'online' && status.latencyMs !== null ? `${status.latencyMs} ms` : undefined}
                    state={status?.state}
                    isSelected={isWorkspace && filesTarget === 'remote' && activeTab?.serverId === server.id}
                    onClick={() => {
                      setFilesTarget('remote')
                      void openServerTab(server.id)
                    }}
                  />
                  {tab &&
                    server.pinnedDirs.map((directory) => (
                      <FolderItem
                        key={directory}
                        label={directory}
                        isActive={isWorkspace && filesTarget === 'remote' && activeTab?.id === tab.id && currentDirectory === directory}
                        onClick={() => selectRemoteFolder(server.id, directory)}
                      />
                    ))}
                </div>
              )
            })}
          </section>
        ))}
        <section aria-label="Este computador">
          <div className={styles.groupLabel}>Este computador</div>
          <ServerItem name="Meu PC" subtitle={localHome} isLocal isSelected={isWorkspace && filesTarget === 'local'} onClick={() => selectLocal()} />
          {LOCAL_PINNED_DIRS.map((directory) => (
            <FolderItem key={directory} label={directory} isActive={isWorkspace && filesTarget === 'local' && locations.local === `${localHome}${directory.slice(1)}`} onClick={() => selectLocal(directory)} />
          ))}
        </section>
      </nav>
      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={[
            { label: 'Editar servidor', icon: 'edit', onSelect: () => openEditServer(menu.serverId) },
            { label: 'Excluir servidor', icon: 'trash', onSelect: () => openDeleteServer(menu.serverId), isDanger: true, hasDividerBefore: true },
          ]}
        />
      )}
      <div className={styles.footer}>
        <button type="button" className={styles.footerButton} disabled title="Em breve">
          <Icon name="key" />
          Chaves SSH
        </button>
        <button type="button" className={styles.footerButton} onClick={() => setView('highlights')}>
          <Icon name="sliders" />
          Ajustes
        </button>
      </div>
    </aside>
  )
}
