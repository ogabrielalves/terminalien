import type { MouseEvent } from 'react'
import { Icon } from '../../atoms/Icon/Icon'
import { StatusDot } from '../../atoms/StatusDot/StatusDot'
import type { ConnectionState } from '../../../domain/servers'
import styles from './ServerItem.module.css'

interface ServerItemProps {
  name: string
  subtitle: string
  trailing?: string
  state?: ConnectionState
  isLocal?: boolean
  isSelected: boolean
  onClick: () => void
  onContextMenu?: (event: MouseEvent) => void
}

export function ServerItem({ name, subtitle, trailing, state, isLocal = false, isSelected, onClick, onContextMenu }: ServerItemProps) {
  return (
    <button type="button" className={`${styles.item} ${isSelected ? styles.selected : ''}`} aria-current={isSelected} onClick={onClick} onContextMenu={onContextMenu}>
      <span className={styles.icon}>
        <Icon name={isLocal ? 'monitor' : 'server'} />
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.subtitle}>{subtitle}</span>
      </span>
      <span className={styles.status}>
        {trailing}
        {state && <StatusDot state={state} />}
      </span>
    </button>
  )
}
