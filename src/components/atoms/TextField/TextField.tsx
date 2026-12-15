import type { InputHTMLAttributes } from 'react'
import styles from './TextField.module.css'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  isMono?: boolean
}

export function TextField({ isMono = false, className, ...props }: TextFieldProps) {
  return <input {...props} className={`${styles.field} ${isMono ? styles.mono : ''} ${className ?? ''}`} />
}
