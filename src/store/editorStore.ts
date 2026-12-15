import { create } from 'zustand'

export interface EditorFile {
  sessionId: string | null
  path: string
  name: string
  placeLabel: string
  dirLabel: string
}

interface EditorState {
  file: EditorFile | null
  open: (file: EditorFile) => void
  close: () => void
}

export const useEditorStore = create<EditorState>((set) => ({
  file: null,
  open: (file) => set({ file }),
  close: () => set({ file: null }),
}))
