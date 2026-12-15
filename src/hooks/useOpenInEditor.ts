import { useCallback } from 'react'
import type { FileEntry } from '../api/types'
import { isEditableTextFile } from '../domain/textFiles'
import { useEditorStore } from '../store/editorStore'

interface EditorPlace {
  sessionId: string | null
  placeLabel: string
  dirLabel: string
}

export function useOpenInEditor({ sessionId, placeLabel, dirLabel }: EditorPlace) {
  const open = useEditorStore((state) => state.open)
  return useCallback(
    (entry: FileEntry) => {
      if (entry.isDir || !isEditableTextFile(entry.name)) return false
      open({ sessionId, path: entry.path, name: entry.name, placeLabel, dirLabel })
      return true
    },
    [open, sessionId, placeLabel, dirLabel],
  )
}
