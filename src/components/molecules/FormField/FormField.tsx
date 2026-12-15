import type { ReactNode } from 'react'
import styles from './FormField.module.css'

interface FormFieldProps {
  label: string
  children: ReactNode
  width?: number
}

export function FormField({ label, children, width }: FormFieldProps) {
  return (
    <label className={styles.field} style={width ? { width, flex: 'none' } : undefined}>
      <span className={styles.label}>{label}</span>
      {children}
    </label>
  )
}
