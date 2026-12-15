import { useEffect } from 'react'

export function useNativeContextMenuBlock() {
  useEffect(() => {
    const block = (event: Event) => event.preventDefault()
    document.addEventListener('contextmenu', block)
    return () => document.removeEventListener('contextmenu', block)
  }, [])
}
