import type { ConnectionState } from '../../../domain/servers'
import styles from './StatusDot.module.css'

interface StatusDotProps {
  state: ConnectionState | 'closed'
  size?: number
}

const LABELS: Record<StatusDotProps['state'], string> = {
  online: 'online',
  connecting: 'conectando',
  offline: 'offline',
  closed: 'encerrado',
}

export function StatusDot({ state, size = 8 }: StatusDotProps) {
  return <span role="img" aria-label={LABELS[state]} className={`${styles.dot} ${styles[state]}`} style={{ width: size, height: size }} />
}
