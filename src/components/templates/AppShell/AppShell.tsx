import type { ReactNode } from 'react'
import styles from './AppShell.module.css'

interface AppShellProps {
  titleBar?: ReactNode
  sidebar: ReactNode
  children: ReactNode
}

export function AppShell({ titleBar, sidebar, children }: AppShellProps) {
  return (
    <div className={styles.shell}>
      {titleBar}
      {sidebar}
      <section className={styles.main}>{children}</section>
    </div>
  )
}
