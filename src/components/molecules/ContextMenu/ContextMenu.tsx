import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from '../../atoms/Icon/Icon'
import styles from './ContextMenu.module.css'

export interface ContextMenuItem {
  label: string
  icon?: IconName
  onSelect: () => void
  isDanger?: boolean
  isDisabled?: boolean
  hasDividerBefore?: boolean
}

interface ContextMenuProps {
  x: number
  y: number
  items: ContextMenuItem[]
  onClose: () => void
}

export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ left: x, top: y })

  useEffect(() => {
    const menu = menuRef.current
    if (!menu) return
    setPosition({
      left: Math.max(4, Math.min(x, window.innerWidth - menu.offsetWidth - 4)),
      top: Math.max(4, Math.min(y, window.innerHeight - menu.offsetHeight - 4)),
    })
  }, [x, y])

  useEffect(() => {
    const closeOnOutside = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose()
    }
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('mousedown', closeOnOutside)
    document.addEventListener('contextmenu', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('blur', onClose)
    return () => {
      document.removeEventListener('mousedown', closeOnOutside)
      document.removeEventListener('contextmenu', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('blur', onClose)
    }
  }, [onClose])

  return (
    <div ref={menuRef} role="menu" className={styles.menu} style={position}>
      {items.map((item) => (
        <div key={item.label}>
          {item.hasDividerBefore && <div className={styles.divider} role="separator" />}
          <button
            type="button"
            role="menuitem"
            disabled={item.isDisabled}
            className={`${styles.item} ${item.isDanger ? styles.danger : ''}`}
            onClick={() => {
              onClose()
              item.onSelect()
            }}
          >
            {item.icon && <Icon name={item.icon} size={15} strokeWidth={1.8} />}
            {item.label}
          </button>
        </div>
      ))}
    </div>
  )
}
