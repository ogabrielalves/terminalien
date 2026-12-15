import { Icon } from '../../atoms/Icon/Icon'
import styles from './FolderItem.module.css'

interface FolderItemProps {
  label: string
  isActive: boolean
  onClick: () => void
}

export function FolderItem({ label, isActive, onClick }: FolderItemProps) {
  return (
    <button type="button" className={`${styles.item} ${isActive ? styles.active : ''}`} onClick={onClick}>
      <Icon name="folder" size={15} />
      <span className={styles.label}>{label}</span>
    </button>
  )
}
