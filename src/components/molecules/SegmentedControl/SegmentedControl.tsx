import { Icon, type IconName } from '../../atoms/Icon/Icon'
import styles from './SegmentedControl.module.css'

interface Option<T extends string> {
  value: T
  label: string
  icon?: IconName
}

interface SegmentedControlProps<T extends string> {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  size?: 'sm' | 'md'
}

export function SegmentedControl<T extends string>({ options, value, onChange, ariaLabel, size = 'md' }: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={ariaLabel} className={styles.track}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          className={`${styles.segment} ${styles[size]} ${option.value === value ? styles.active : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.icon && <Icon name={option.icon} size={14} />}
          {option.label}
        </button>
      ))}
    </div>
  )
}
