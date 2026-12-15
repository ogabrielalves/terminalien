import { useMemo, useState } from 'react'
import { countOnline, groupServers } from '../../../domain/servers'
import { useServersStore } from '../../../store/serversStore'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import { Button } from '../../atoms/Button/Button'
import { ServerCard } from '../../organisms/ServerCard/ServerCard'
import styles from './ServersPage.module.css'

const ALL = 'Todos'

export function ServersPage() {
  const { servers, statuses, refreshStatuses } = useServersStore()
  const { openServerTab, openNewServer, openEditServer, openDeleteServer } = useWorkspaceStore()
  const [filter, setFilter] = useState(ALL)
  const groups = useMemo(() => groupServers(servers), [servers])
  const visible = filter === ALL ? servers : servers.filter((server) => server.group === filter)
  const online = countOnline(servers, statuses)

  return (
    <>
      <header className={styles.header} data-tauri-drag-region>
        <div className={styles.titles}>
          <h1>Todos os servidores</h1>
          <div className={styles.summary}>
            {servers.length} {servers.length === 1 ? 'servidor' : 'servidores'}, {online} online
          </div>
        </div>
        <Button variant="primary" icon="plus" onClick={openNewServer}>
          Novo servidor
        </Button>
      </header>
      <div className={styles.filters} role="group" aria-label="Filtrar por grupo">
        {[{ name: ALL, count: servers.length }, ...groups.map((group) => ({ name: group.name, count: group.servers.length }))].map((item) => (
          <button key={item.name} type="button" aria-pressed={filter === item.name} className={`${styles.chip} ${filter === item.name ? styles.active : ''}`} onClick={() => setFilter(item.name)}>
            {item.name}
            <span className={styles.count}>{item.count}</span>
          </button>
        ))}
      </div>
      <div className={styles.grid}>
        {visible.map((server) => (
          <ServerCard
            key={server.id}
            server={server}
            status={statuses[server.id] ?? { state: 'connecting', latencyMs: null, error: null }}
            onOpenTerminal={() => void openServerTab(server.id, { mode: 'terminal' })}
            onOpenFiles={() => void openServerTab(server.id, { mode: 'files' })}
            onRetry={() => void refreshStatuses([server.id])}
            onEdit={() => openEditServer(server.id)}
            onDelete={() => openDeleteServer(server.id)}
          />
        ))}
      </div>
    </>
  )
}
