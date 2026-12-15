import { useState } from 'react'
import { Button } from '../../atoms/Button/Button'
import { TextField } from '../../atoms/TextField/TextField'
import styles from './ActionDialog.module.css'

interface ActionDialogProps {
  title: string
  message?: string
  initialValue?: string
  confirmLabel: string
  isDanger?: boolean
  onConfirm: (value: string) => void
  onCancel: () => void
}

export function ActionDialog({ title, message, initialValue, confirmLabel, isDanger = false, onConfirm, onCancel }: ActionDialogProps) {
  const [value, setValue] = useState(initialValue ?? '')
  const hasInput = initialValue !== undefined
  const canConfirm = !hasInput || value.trim() !== ''
  const confirm = () => canConfirm && onConfirm(value.trim())

  return (
    <div className={styles.backdrop} onKeyDown={(event) => event.key === 'Escape' && onCancel()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={styles.dialog}
        onSubmit={(event) => {
          event.preventDefault()
          confirm()
        }}
      >
        <h2 className={styles.title}>{title}</h2>
        {message && <p className={styles.message}>{message}</p>}
        {hasInput && <TextField autoFocus isMono aria-label="Novo nome" value={value} onChange={(event) => setValue(event.target.value)} onFocus={(event) => event.target.select()} />}
        <div className={styles.actions}>
          <Button variant="ghost" type="button" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant={isDanger ? 'danger' : 'primary'} type="submit" disabled={!canConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </div>
  )
}
