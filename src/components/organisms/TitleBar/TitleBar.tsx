import { api } from '../../../api/client'
import alienIcon from '../../../assets/alien.svg'
import { toDisplayPath } from '../../../domain/paths'
import { useServersStore } from '../../../store/serversStore'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import { Icon } from '../../atoms/Icon/Icon'
import styles from './TitleBar.module.css'

export function TitleBar() {
  const { view, tabs, activeTabId, locations } = useWorkspaceStore()
  const servers = useServersStore((state) => state.servers)
  const tab = tabs.find((item) => item.id === activeTabId)
  const server = servers.find((item) => item.id === tab?.serverId)
  const directory = tab ? toDisplayPath(locations[`remote:${tab.id}`] ?? '', tab.home) : ''
  const context = view === 'workspace' && tab && server ? `${server.username}@${tab.title}: ${directory}` : ''

  return (
    <div role="group" aria-label="Barra de título" className={styles.bar} data-tauri-drag-region>
      <div className={styles.brand} data-tauri-drag-region>
        <img src={alienIcon} alt="" width={22} height={22} />
        Terminal Alien
      </div>
      <div className={styles.context} data-tauri-drag-region>
        {context}
      </div>
      <div className={styles.controls}>
        <button type="button" className={styles.control} aria-label="Minimizar" title="Minimizar" onClick={() => void api.minimizeWindow()}>
          <Icon name="minus" size={14} strokeWidth={1.7} />
        </button>
        <button type="button" className={styles.control} aria-label="Maximizar" title="Maximizar" onClick={() => void api.toggleMaximizeWindow()}>
          <Icon name="square" size={14} strokeWidth={1.7} />
        </button>
        <button type="button" className={`${styles.control} ${styles.close}`} aria-label="Fechar janela" title="Fechar janela" onClick={() => void api.closeWindow()}>
          <Icon name="close" size={14} strokeWidth={1.7} />
        </button>
      </div>
    </div>
  )
}
