import { formatBytes, formatSpeed } from '../../../domain/format'
import { progressPercent } from '../../../domain/transfer'
import { useTransfersStore } from '../../../store/transfersStore'
import { Icon } from '../../atoms/Icon/Icon'
import { IconButton } from '../../atoms/IconButton/IconButton'
import styles from './TransferBar.module.css'

export function TransferBar() {
  const { active, error, cancel, dismissError } = useTransfersStore()

  if (error) {
    return (
      <div className={styles.bar} role="alert">
        <span className={styles.error}>{error}</span>
        <IconButton label="Fechar aviso" icon="close" size={28} iconSize={13} strokeWidth={2.2} radius={7} onClick={dismissError} />
      </div>
    )
  }
  if (!active) return null

  const isUpload = active.direction === 'upload'
  const counter = active.count > 1 ? ` (${active.index + 1} de ${active.count})` : ''

  return (
    <div className={styles.bar}>
      <span className={styles.icon}>
        <Icon name={isUpload ? 'upload' : 'download'} size={15} strokeWidth={1.9} />
      </span>
      <div className={styles.body}>
        <div className={styles.line}>
          <span className={styles.title}>
            {isUpload ? 'Enviando' : 'Baixando'} {active.fileName} para {active.destinationLabel}
            {counter}
          </span>
          <span className={styles.amount}>
            {formatBytes(active.transferred)} de {formatBytes(active.total)} · {formatSpeed(active.bytesPerSecond)}
          </span>
        </div>
        <div className={styles.track} role="progressbar" aria-valuenow={progressPercent(active.transferred, active.total)} aria-valuemin={0} aria-valuemax={100}>
          <div className={styles.fill} style={{ width: `${progressPercent(active.transferred, active.total)}%` }} />
        </div>
      </div>
      <IconButton label={isUpload ? 'Cancelar envio' : 'Cancelar download'} icon="close" size={28} iconSize={13} strokeWidth={2.2} radius={7} onClick={cancel} />
    </div>
  )
}
