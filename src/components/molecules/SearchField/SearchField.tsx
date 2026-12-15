import { Icon } from '../../atoms/Icon/Icon'
import styles from './SearchField.module.css'

interface SearchFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

export function SearchField({ value, onChange, placeholder }: SearchFieldProps) {
  return (
    <label className={styles.field}>
      <Icon name="search" strokeWidth={1.8} />
      <input type="text" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}
