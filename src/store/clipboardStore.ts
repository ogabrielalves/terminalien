import { create } from 'zustand'

export interface CopiedEntry {
  sessionId: string | null
  name: string
  path: string
  isDir: boolean
}

interface ClipboardState {
  copied: CopiedEntry | null
  copy: (entry: CopiedEntry) => void
}

export const useClipboardStore = create<ClipboardState>((set) => ({
  copied: null,
  copy: (entry) => set({ copied: entry }),
}))
