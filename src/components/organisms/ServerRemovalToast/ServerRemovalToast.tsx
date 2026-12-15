import { useEffect } from 'react'
import { useServersStore } from '../../../store/serversStore'
import { IconButton } from '../../atoms/IconButton/IconButton'
import styles from './ServerRemovalToast.module.css'

const TOAST_DURATION_MS = 10_000

export function ServerRemovalToast() {
  const pending = useServersStore((state) => state.pendingRemoval)
  const undoRemoval = useServersStore((state) => state.undoRemoval)
  const finalizeRemoval = useServersStore((state) => state.finalizeRemoval)
  const pendingId = pending?.server.id

  useEffect(() => {
    if (!pendingId) return
    const timer = setTimeout(() => void finalizeRemoval(), TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [pendingId, finalizeRemoval])

  if (!pending) return null

  return (
    <div role="status" className={styles.toast}>
      <span>{pending.server.name} foi excluído</span>
      <button type="button" className={styles.undo} onClick={() => void undoRemoval()}>
        Desfazer
      </button>
      <IconButton label="Dispensar" icon="close" size={28} iconSize={12} strokeWidth={2.2} radius={7} onClick={() => void finalizeRemoval()} />
    </div>
  )
}
