import { Icon, type IconName } from '../Icon/Icon'
import styles from './IconButton.module.css'

interface IconButtonProps {
  label: string
  icon: IconName
  onClick?: () => void
  size?: number
  iconSize?: number
  strokeWidth?: number
  radius?: number
  disabled?: boolean
}

export function IconButton({ label, icon, onClick, size = 32, iconSize = 16, strokeWidth, radius = 8, disabled }: IconButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      style={{ width: size, height: size, borderRadius: radius }}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon name={icon} size={iconSize} strokeWidth={strokeWidth} />
    </button>
  )
}
