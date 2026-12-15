import type { FileEntry } from '../api/types'

export type SortKey = 'name' | 'size' | 'modified' | 'permissions'
export type SortDirection = 'asc' | 'desc'

export interface SortState {
  key: SortKey
  direction: SortDirection
}

export const DEFAULT_SORT: SortState = { key: 'name', direction: 'asc' }

export function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key === key) return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
  return { key, direction: key === 'size' || key === 'modified' ? 'desc' : 'asc' }
}

const compareNames = (a: FileEntry, b: FileEntry) => a.name.localeCompare(b.name, 'pt', { sensitivity: 'base' })

function compareBy(key: SortKey, a: FileEntry, b: FileEntry): number {
  if (key === 'size') return a.size - b.size
  if (key === 'modified') return (a.modified ?? 0) - (b.modified ?? 0)
  if (key === 'permissions') return a.permissions.localeCompare(b.permissions)
  return compareNames(a, b)
}

export function sortEntries(entries: FileEntry[], sort: SortState): FileEntry[] {
  const factor = sort.direction === 'asc' ? 1 : -1
  return [...entries].sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
    return compareBy(sort.key, a, b) * factor || compareNames(a, b)
  })
}
