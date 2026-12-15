import { Icon, type IconName } from '../../atoms/Icon/Icon'
import styles from './ToggleButton.module.css'

interface ToggleButtonProps {
  label: string
  icon: IconName
  isPressed: boolean
  title: string
  onClick: () => void
}

export function ToggleButton({ label, icon, isPressed, title, onClick }: ToggleButtonProps) {
  return (
    <button type="button" aria-pressed={isPressed} title={title} className={`${styles.toggle} ${isPressed ? styles.on : ''}`} onClick={onClick}>
      <Icon name={icon} size={15} />
      {label}
    </button>
  )
}
