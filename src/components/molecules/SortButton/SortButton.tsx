import type { SortDirection } from '../../../domain/sort'
import { Icon } from '../../atoms/Icon/Icon'
import styles from './SortButton.module.css'

interface SortButtonProps {
  label: string
  isActive: boolean
  direction: SortDirection
  variant?: 'column' | 'chip'
  onClick: () => void
}

export function SortButton({ label, isActive, direction, variant = 'column', onClick }: SortButtonProps) {
  return (
    <button type="button" className={`${styles.button} ${styles[variant]} ${isActive ? styles.active : ''}`} aria-label={`Ordenar por ${label}`} aria-pressed={isActive} onClick={onClick}>
      <span className={styles.label}>{label}</span>
      {isActive && (
        <span className={styles.arrow} data-direction={direction} style={{ transform: direction === 'asc' ? 'rotate(180deg)' : 'none' }}>
          <Icon name="chevronDown" size={variant === 'chip' ? 11 : 12} strokeWidth={2.2} color="#8e9098" />
        </span>
      )}
    </button>
  )
}
