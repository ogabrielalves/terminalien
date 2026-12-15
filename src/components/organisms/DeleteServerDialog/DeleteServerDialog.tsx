import { useState } from 'react'
import type { Server } from '../../../api/types'
import { formatServerAddress } from '../../../domain/servers'
import { useServersStore } from '../../../store/serversStore'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import { Icon } from '../../atoms/Icon/Icon'
import { Button } from '../../atoms/Button/Button'
import { TextField } from '../../atoms/TextField/TextField'
import styles from './DeleteServerDialog.module.css'

export function DeleteServerDialog() {
  const deletingId = useWorkspaceStore((state) => state.deletingServerId)
  const server = useServersStore((state) => state.servers.find((item) => item.id === deletingId))
  return server ? <DeleteServerForm key={server.id} server={server} /> : null
}

function DeleteServerForm({ server }: { server: Server }) {
  const removeServer = useServersStore((state) => state.remove)
  const { tabs, closeTab, closeDeleteServer, closeEditServer } = useWorkspaceStore()
  const [typed, setTyped] = useState('')
  const openTabs = tabs.filter((tab) => tab.serverId === server.id)
  const isConfirmed = typed === server.name
  const pinnedCount = server.pinnedDirs.length

  const impacts = [
    `${pinnedCount} ${pinnedCount === 1 ? 'pasta fixada deixa' : 'pastas fixadas deixam'} de aparecer na barra lateral`,
    'O histórico de acesso deste servidor é apagado',
    ...(openTabs.length > 0 ? ['A sessão aberta no terminal é encerrada'] : []),
  ]

  const confirm = async () => {
    if (!isConfirmed) return
    openTabs.forEach((tab) => closeTab(tab.id))
    await removeServer(server.id)
    closeDeleteServer()
    closeEditServer()
  }

  return (
    <div className={styles.backdrop} onKeyDown={(event) => event.key === 'Escape' && closeDeleteServer()}>
      <div role="alertdialog" aria-modal="true" aria-label="Excluir servidor" className={styles.dialog}>
        <div className={styles.top}>
          <span className={styles.badge}>
            <Icon name="trash" size={19} strokeWidth={1.8} />
          </span>
          <div className={styles.titles}>
            <div className={styles.title}>Excluir {server.name}?</div>
            <div className={styles.address}>{formatServerAddress(server, true)}</div>
          </div>
        </div>
        <p className={styles.message}>
          O servidor sai da sua lista. Nada é alterado na máquina remota, e as chaves em <span className={styles.mono}>~/.ssh</span> continuam no seu PC.
        </p>
        <ul className={styles.impacts}>
          {impacts.map((impact) => (
            <li key={impact}>{impact}</li>
          ))}
        </ul>
        <label className={styles.confirm}>
          <span className={styles.confirmLabel}>
            Digite <span className={styles.name}>{server.name}</span> para confirmar
          </span>
          <TextField
            autoFocus
            isMono
            aria-label="Confirmar nome do servidor"
            spellCheck={false}
            value={typed}
            style={{ borderColor: isConfirmed ? '#4ade80' : undefined }}
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              void confirm()
            }}
          />
        </label>
        <div className={styles.actions}>
          <Button onClick={closeDeleteServer}>Cancelar</Button>
          <Button variant="danger" onClick={() => void confirm()} disabled={!isConfirmed}>
            Excluir servidor
          </Button>
        </div>
      </div>
    </div>
  )
}
