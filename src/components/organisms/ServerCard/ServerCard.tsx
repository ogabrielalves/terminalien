import type { Server } from '../../../api/types'
import { formatLastAccess } from '../../../domain/format'
import { formatServerAddress, formatStatusLabel, type ServerStatus } from '../../../domain/servers'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import { StatusDot } from '../../atoms/StatusDot/StatusDot'
import styles from './ServerCard.module.css'

interface ServerCardProps {
  server: Server
  status: ServerStatus
  onOpenTerminal: () => void
  onOpenFiles: () => void
  onRetry: () => void
}

export function ServerCard({ server, status, onOpenTerminal, onOpenFiles, onRetry }: ServerCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <span className={styles.badge}>
          <Icon name="server" size={18} />
        </span>
        <div className={styles.titles}>
          <h2 className={styles.name}>{server.name}</h2>
          <div className={styles.address}>{formatServerAddress(server, true)}</div>
        </div>
        <span className={`${styles.pill} ${styles[status.state]}`}>
          <StatusDot state={status.state} size={7} />
          {formatStatusLabel(status)}
        </span>
      </div>
      <div className={styles.pinned}>
        <span className={styles.sectionLabel}>Pastas fixadas</span>
        <div className={styles.chips}>
          {server.pinnedDirs.map((directory) => (
            <span key={directory} className={styles.chip}>
              <Icon name="folder" size={13} strokeWidth={1.8} color="#7ba7ff" />
              {directory}
            </span>
          ))}
        </div>
      </div>
      {status.state === 'offline' && status.error && <div className={styles.error}>{status.error}</div>}
      <div className={styles.meta}>
        {server.group} · último acesso {formatLastAccess(server.lastAccess)}
      </div>
      <div className={styles.actions}>
        {status.state === 'offline' ? (
          <Button size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        ) : (
          <>
            <Button size="sm" icon="terminal" onClick={onOpenTerminal}>
              Terminal
            </Button>
            <Button size="sm" icon="folder" onClick={onOpenFiles}>
              Arquivos
            </Button>
          </>
        )}
      </div>
    </article>
  )
}
