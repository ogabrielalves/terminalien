import { describe, expect, it } from 'vitest'
import type { FileEntry } from '../api/types'
import { formatBytes, formatLastAccess, formatModified, formatSpeed, summarizeSelection } from './format'

const entry = (overrides: Partial<FileEntry>): FileEntry => ({
  name: 'a',
  path: '/a',
  isDir: false,
  isHidden: false,
  size: 0,
  modified: null,
  permissions: '-rw-r--r--',
  ...overrides,
})

describe('formatBytes', () => {
  it('formats bytes without decimals', () => {
    expect(formatBytes(612)).toBe('612 B')
  })

  it('uses one decimal below ten and none above', () => {
    expect(formatBytes(2150)).toBe('2,1 KB')
    expect(formatBytes(46 * 1024 * 1024)).toBe('46 MB')
    expect(formatBytes(1.8 * 1024)).toBe('1,8 KB')
  })

  it('formats zero', () => {
    expect(formatBytes(0)).toBe('0 B')
  })
})

describe('formatSpeed', () => {
  it('appends per-second suffix', () => {
    expect(formatSpeed(8.2 * 1024 * 1024)).toBe('8,2 MB/s')
  })
})

describe('formatModified', () => {
  const now = new Date(2026, 11, 15, 12, 0)

  it('shows day, month and time within the current year', () => {
    expect(formatModified(new Date(2026, 11, 15, 8, 58).getTime() / 1000, now)).toBe('15 dez 08:58')
  })

  it('shows the year for older dates', () => {
    expect(formatModified(new Date(2024, 0, 2, 8, 0).getTime() / 1000, now)).toBe('02 jan 2024')
  })

  it('shows a dash when unknown', () => {
    expect(formatModified(null, now)).toBe('—')
  })
})

describe('formatLastAccess', () => {
  const now = new Date(2026, 11, 15, 12, 0)

  it('labels today, yesterday and older days', () => {
    expect(formatLastAccess(new Date(2026, 11, 15, 9, 2).getTime() / 1000, now)).toBe('hoje, 09:02')
    expect(formatLastAccess(new Date(2026, 11, 14, 17, 30).getTime() / 1000, now)).toBe('ontem, 17:30')
    expect(formatLastAccess(new Date(2026, 11, 8, 21, 15).getTime() / 1000, now)).toBe('08 dez, 21:15')
  })

  it('handles never accessed', () => {
    expect(formatLastAccess(null, now)).toBe('nunca')
  })
})

describe('summarizeSelection', () => {
  it('is empty without selection', () => {
    expect(summarizeSelection([])).toBe('')
  })

  it('summarizes one file with its size', () => {
    expect(summarizeSelection([entry({ size: 46 * 1024 * 1024 })])).toBe('1 item selecionado · 46 MB')
  })

  it('pluralizes and sums sizes', () => {
    expect(summarizeSelection([entry({ size: 1024 }), entry({ size: 1024 })])).toBe('2 itens selecionados · 2,0 KB')
  })

  it('omits size when only folders are selected', () => {
    expect(summarizeSelection([entry({ isDir: true })])).toBe('1 item selecionado')
  })
})
