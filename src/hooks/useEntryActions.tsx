import { useCallback, useState, type MouseEvent } from 'react'
import { api } from '../api/client'
import type { FileEntry } from '../api/types'
import { ActionDialog } from '../components/molecules/ActionDialog/ActionDialog'
import { ContextMenu, type ContextMenuItem } from '../components/molecules/ContextMenu/ContextMenu'
import { errorMessage } from '../domain/errors'
import { useClipboardStore } from '../store/clipboardStore'

interface EntryActionsOptions {
  sessionId: string | null
  currentDir: string
  onChanged: () => void
  onError: (message: string) => void
}

type PendingAction = { kind: 'rename' | 'delete'; entry: FileEntry }

export function useEntryActions({ sessionId, currentDir, onChanged, onError }: EntryActionsOptions) {
  const copied = useClipboardStore((state) => state.copied)
  const copyEntry = useClipboardStore((state) => state.copy)
  const [menu, setMenu] = useState<{ x: number; y: number; items: ContextMenuItem[] } | null>(null)
  const [pending, setPending] = useState<PendingAction | null>(null)
  const closeMenu = useCallback(() => setMenu(null), [])

  const run = async (operation: () => Promise<void>) => {
    try {
      await operation()
      onChanged()
    } catch (error) {
      onError(errorMessage(error))
    }
  }

  const copyText = (text: string) => navigator.clipboard.writeText(text).catch((error) => onError(errorMessage(error)))

  const pasteInto = (destinationDir: string) => {
    if (!copied || copied.sessionId !== sessionId) return
    void run(() => (sessionId ? api.remoteCopy(sessionId, copied.path, destinationDir) : api.localCopy(copied.path, destinationDir)))
  }

  const canPaste = copied !== null && copied.sessionId === sessionId

  const openEntryMenu = (entry: FileEntry, event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const items: ContextMenuItem[] = [
      { label: 'Renomear', onSelect: () => setPending({ kind: 'rename', entry }) },
      { label: 'Copiar nome', onSelect: () => void copyText(entry.name) },
      { label: 'Copiar diretório', onSelect: () => void copyText(entry.path) },
      {
        label: entry.isDir ? 'Copiar pasta' : 'Copiar arquivo',
        onSelect: () => copyEntry({ sessionId, name: entry.name, path: entry.path, isDir: entry.isDir }),
        hasDividerBefore: true,
      },
    ]
    if (entry.isDir) items.push({ label: 'Colar na pasta', onSelect: () => pasteInto(entry.path), isDisabled: !canPaste })
    items.push({ label: 'Excluir', onSelect: () => setPending({ kind: 'delete', entry }), isDanger: true, hasDividerBefore: true })
    setMenu({ x: event.clientX, y: event.clientY, items })
  }

  const openBackgroundMenu = (event: MouseEvent) => {
    event.preventDefault()
    setMenu({ x: event.clientX, y: event.clientY, items: [{ label: 'Colar aqui', onSelect: () => pasteInto(currentDir), isDisabled: !canPaste }] })
  }

  const confirmPending = (value: string) => {
    if (!pending) return
    const { kind, entry } = pending
    setPending(null)
    if (kind === 'rename') {
      void run(() => (sessionId ? api.remoteRename(sessionId, entry.path, value) : api.localRename(entry.path, value)))
    } else {
      void run(() => (sessionId ? api.remoteDelete(sessionId, entry.path, entry.isDir) : api.localDelete(entry.path, entry.isDir)))
    }
  }

  const overlay = (
    <>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
      {pending?.kind === 'rename' && <ActionDialog title="Renomear" initialValue={pending.entry.name} confirmLabel="Renomear" onConfirm={confirmPending} onCancel={() => setPending(null)} />}
      {pending?.kind === 'delete' && (
        <ActionDialog
          title={pending.entry.isDir ? 'Excluir pasta' : 'Excluir arquivo'}
          message={`“${pending.entry.name}” será excluído${pending.entry.isDir ? ' com todo o conteúdo' : ''}. Essa ação não pode ser desfeita.`}
          confirmLabel="Excluir"
          isDanger
          onConfirm={confirmPending}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  )

  return { openEntryMenu, openBackgroundMenu, overlay }
}
