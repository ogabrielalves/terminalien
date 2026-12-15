import type { FileEntry } from '../api/types'

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB']
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

const pad = (value: number) => String(value).padStart(2, '0')

export function formatBytes(bytes: number): string {
  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  if (unitIndex === 0) return `${Math.round(value)} B`
  const digits = value < 10 ? 1 : 0
  return `${value.toFixed(digits).replace('.', ',')} ${UNITS[unitIndex]}`
}

export function formatSpeed(bytesPerSecond: number): string {
  return `${formatBytes(bytesPerSecond)}/s`
}

export function formatModified(seconds: number | null, now: Date = new Date()): string {
  if (seconds === null) return '—'
  const date = new Date(seconds * 1000)
  const day = `${pad(date.getDate())} ${MONTHS[date.getMonth()]}`
  if (date.getFullYear() !== now.getFullYear()) return `${day} ${date.getFullYear()}`
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatLastAccess(seconds: number | null, now: Date = new Date()): string {
  if (seconds === null) return 'nunca'
  const date = new Date(seconds * 1000)
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const dayInMs = 24 * 60 * 60 * 1000
  if (date.getTime() >= startOfToday) return `hoje, ${time}`
  if (date.getTime() >= startOfToday - dayInMs) return `ontem, ${time}`
  return `${pad(date.getDate())} ${MONTHS[date.getMonth()]}, ${time}`
}

export function summarizeSelection(entries: FileEntry[]): string {
  if (entries.length === 0) return ''
  const totalSize = entries.reduce((sum, entry) => sum + (entry.isDir ? 0 : entry.size), 0)
  const label = entries.length === 1 ? 'item selecionado' : 'itens selecionados'
  const hasFiles = entries.some((entry) => !entry.isDir)
  return `${entries.length} ${label}${hasFiles ? ` · ${formatBytes(totalSize)}` : ''}`
}
