import type { ReactNode } from 'react'
import { useWorkspaceStore, type Tab } from '../../../store/workspaceStore'
import { IconButton } from '../../atoms/IconButton/IconButton'
import { StatusDot } from '../../atoms/StatusDot/StatusDot'
import { TrafficLights } from '../../molecules/TrafficLights/TrafficLights'
import styles from './TabBar.module.css'

interface TabBarProps {
  children?: ReactNode
}

const dotState = (tab: Tab) => (tab.status === 'connected' ? 'online' : tab.status === 'connecting' ? 'connecting' : 'offline')

export function TabBar({ children }: TabBarProps) {
  const { tabs, activeTabId, isSidebarOpen, view } = useWorkspaceStore()
  const { activateTab, closeTab, openServerTab, setView } = useWorkspaceStore()
  const activeTab = tabs.find((tab) => tab.id === activeTabId)

  const addTab = () => (activeTab ? void openServerTab(activeTab.serverId, { forceNew: true }) : setView('servers'))

  return (
    <div className={styles.bar} data-tauri-drag-region>
      {!isSidebarOpen && (
        <div className={styles.lights}>
          <TrafficLights />
        </div>
      )}
      {tabs.map((tab) => {
        const isActive = view === 'workspace' && tab.id === activeTabId
        return (
          <div key={tab.id} className={`${styles.tab} ${isActive ? styles.active : ''}`}>
            <button type="button" className={styles.tabButton} aria-label={tab.title} aria-current={isActive} onClick={() => activateTab(tab.id)}>
              <StatusDot state={dotState(tab)} size={7} />
              {tab.title}
            </button>
            <IconButton label={`Fechar aba ${tab.title}`} icon="close" size={22} iconSize={12} strokeWidth={2.2} radius={6} onClick={() => closeTab(tab.id)} />
          </div>
        )
      })}
      <IconButton label="Nova aba" icon="plus" size={34} strokeWidth={1.9} radius={9} onClick={addTab} />
      <span className={styles.spacer} data-tauri-drag-region />
      {children}
    </div>
  )
}
