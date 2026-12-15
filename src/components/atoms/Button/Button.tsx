import type { ReactNode } from 'react'
import { Icon, type IconName } from '../Icon/Icon'
import styles from './Button.module.css'

interface ButtonProps {
  children: ReactNode
  variant?: 'primary' | 'outline' | 'ghost' | 'danger'
  size?: 'md' | 'sm'
  icon?: IconName
  onClick?: () => void
  disabled?: boolean
  type?: 'button' | 'submit'
}

export function Button({ children, variant = 'outline', size = 'md', icon, onClick, disabled, type = 'button' }: ButtonProps) {
  return (
    <button type={type} className={`${styles.button} ${styles[variant]} ${styles[size]}`} onClick={onClick} disabled={disabled}>
      {icon && <Icon name={icon} size={size === 'md' ? 15 : 14} strokeWidth={1.9} />}
      {children}
    </button>
  )
}
