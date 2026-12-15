import { create } from 'zustand'
import { api } from '../api/client'
import type { TransferProgress } from '../api/types'
import { errorMessage } from '../domain/errors'
import { newId } from '../domain/id'
import { computeSpeed } from '../domain/transfer'

export type TransferDirection = 'upload' | 'download'

export interface TransferRequest {
  sessionId: string
  direction: TransferDirection
  items: { name: string; path: string }[]
  destinationDir: string
  destinationLabel: string
}

export interface ActiveTransfer {
  id: string
  fileName: string
  direction: TransferDirection
  destinationLabel: string
  transferred: number
  total: number
  bytesPerSecond: number
  index: number
  count: number
}

interface TransfersState {
  active: ActiveTransfer | null
  error: string | null
  completedCount: number
  run: (request: TransferRequest) => Promise<void>
  cancel: () => void
  dismissError: () => void
}

const SPEED_WINDOW_MS = 250
let isCancelRequested = false

export const useTransfersStore = create<TransfersState>((set, get) => ({
  active: null,
  error: null,
  completedCount: 0,

  run: async (request) => {
    isCancelRequested = false
    for (const [index, item] of request.items.entries()) {
      const id = newId()
      set({
        error: null,
        active: {
          id,
          fileName: item.name,
          direction: request.direction,
          destinationLabel: request.destinationLabel,
          transferred: 0,
          total: 0,
          bytesPerSecond: 0,
          index,
          count: request.items.length,
        },
      })
      let sample = { bytes: 0, time: Date.now() }
      const onProgress = (progress: TransferProgress) => {
        const now = Date.now()
        let bytesPerSecond = get().active?.bytesPerSecond ?? 0
        if (now - sample.time >= SPEED_WINDOW_MS) {
          bytesPerSecond = computeSpeed(sample.bytes, sample.time, progress.transferred, now)
          sample = { bytes: progress.transferred, time: now }
        }
        set((state) => ({
          active: state.active && { ...state.active, transferred: progress.transferred, total: progress.total, bytesPerSecond },
        }))
      }
      try {
        if (request.direction === 'upload') {
          await api.uploadFile({ sessionId: request.sessionId, transferId: id, localPath: item.path, remoteDir: request.destinationDir }, onProgress)
        } else {
          await api.downloadFile({ sessionId: request.sessionId, transferId: id, remotePath: item.path, localDir: request.destinationDir }, onProgress)
        }
      } catch (error) {
        set((state) => ({
          active: null,
          error: isCancelRequested ? null : errorMessage(error),
          completedCount: state.completedCount + 1,
        }))
        return
      }
    }
    set((state) => ({ active: null, completedCount: state.completedCount + 1 }))
  },

  cancel: () => {
    const active = get().active
    if (!active) return
    isCancelRequested = true
    void api.cancelTransfer(active.id)
  },

  dismissError: () => set({ error: null }),
}))
