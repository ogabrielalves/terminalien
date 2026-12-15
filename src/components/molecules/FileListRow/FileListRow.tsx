import type { MouseEvent } from 'react'
import type { FileEntry } from '../../../api/types'
import { formatBytes, formatModified } from '../../../domain/format'
import { Icon } from '../../atoms/Icon/Icon'
import styles from './FileListRow.module.css'

interface FileListRowProps {
  entry: FileEntry
  isSelected: boolean
  onClick: (event: MouseEvent) => void
  onDoubleClick: () => void
  onContextMenu?: (event: MouseEvent) => void
}

export function FileListRow({ entry, isSelected, onClick, onDoubleClick, onContextMenu }: FileListRowProps) {
  return (
    <button
      type="button"
      className={`${styles.row} ${isSelected ? styles.selected : ''}`}
      aria-pressed={isSelected}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
    >
      <span className={styles.name}>
        {entry.isDir ? <Icon name="folder" size={18} strokeWidth={1.6} fill="rgba(123,167,255,0.18)" color="#7ba7ff" /> : <Icon name="file" size={18} strokeWidth={1.6} color="#9a9ca4" />}
        <span className={`${styles.label} ${entry.isDir ? styles.folder : ''} ${entry.isHidden ? styles.hidden : ''}`}>{entry.name}</span>
      </span>
      <span className={styles.meta}>{entry.isDir ? '—' : formatBytes(entry.size)}</span>
      <span className={styles.meta}>{formatModified(entry.modified)}</span>
      <span className={styles.permissions}>{entry.permissions}</span>
    </button>
  )
}
