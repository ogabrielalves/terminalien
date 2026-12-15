import { useEffect } from 'react'
import { useWorkspaceStore } from '../store/workspaceStore'

export function useShortcuts() {
  const toggleSidebar = useWorkspaceStore((state) => state.toggleSidebar)
  const toggleFilesPanel = useWorkspaceStore((state) => state.toggleFilesPanel)
  const toggleFocus = useWorkspaceStore((state) => state.toggleFocus)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey) return
      const key = event.key.toLowerCase()
      if (key === 'b' && !event.shiftKey) toggleSidebar()
      else if (key === 'j' && !event.shiftKey) toggleFilesPanel()
      else if (key === 'f' && event.shiftKey) toggleFocus()
      else return
      event.preventDefault()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [toggleSidebar, toggleFilesPanel, toggleFocus])
}

export function isShortcutKey(event: KeyboardEvent): boolean {
  if (!event.ctrlKey) return false
  const key = event.key.toLowerCase()
  return (key === 'b' || key === 'j') && !event.shiftKey || (key === 'f' && event.shiftKey)
}
