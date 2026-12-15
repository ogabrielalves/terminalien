import styles from './Switch.module.css'

interface SwitchProps {
  checked: boolean
  label: string
  onChange: () => void
}

export function Switch({ checked, label, onChange }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={styles.hitArea} onClick={onChange}>
      <span className={`${styles.track} ${checked ? styles.on : ''}`}>
        <span className={styles.knob} />
      </span>
    </button>
  )
}
