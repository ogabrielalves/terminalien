import { describe, expect, it } from 'vitest'
import type { FileEntry } from '../api/types'
import { DEFAULT_SORT, nextSort, sortEntries } from './sort'

const entry = (name: string, overrides: Partial<FileEntry> = {}): FileEntry => ({
  name,
  path: `/${name}`,
  isDir: false,
  isHidden: false,
  size: 0,
  modified: null,
  permissions: '-rw-r--r--',
  ...overrides,
})

const names = (entries: FileEntry[]) => entries.map((item) => item.name)

describe('sortEntries', () => {
  const entries = [
    entry('b.txt', { size: 10, modified: 300 }),
    entry('docs', { isDir: true, modified: 100, permissions: 'drwx------' }),
    entry('A.txt', { size: 500, modified: 100 }),
    entry('app', { isDir: true, modified: 200 }),
  ]

  it('keeps folders first and orders names ignoring case', () => {
    expect(names(sortEntries(entries, DEFAULT_SORT))).toEqual(['app', 'docs', 'A.txt', 'b.txt'])
  })

  it('reverses within folders and files separately', () => {
    expect(names(sortEntries(entries, { key: 'name', direction: 'desc' }))).toEqual(['docs', 'app', 'b.txt', 'A.txt'])
  })

  it('sorts by size', () => {
    expect(names(sortEntries(entries, { key: 'size', direction: 'desc' }))).toEqual(['app', 'docs', 'A.txt', 'b.txt'])
    expect(names(sortEntries(entries, { key: 'size', direction: 'asc' }))).toEqual(['app', 'docs', 'b.txt', 'A.txt'])
  })

  it('sorts by modified date, breaking ties by name', () => {
    expect(names(sortEntries(entries, { key: 'modified', direction: 'desc' }))).toEqual(['app', 'docs', 'b.txt', 'A.txt'])
    expect(names(sortEntries(entries, { key: 'modified', direction: 'asc' }))).toEqual(['docs', 'app', 'A.txt', 'b.txt'])
  })

  it('sorts by permissions', () => {
    expect(names(sortEntries(entries, { key: 'permissions', direction: 'asc' }))).toEqual(['app', 'docs', 'A.txt', 'b.txt'])
  })

  it('does not mutate the input', () => {
    const copy = [...entries]
    sortEntries(entries, { key: 'size', direction: 'desc' })
    expect(entries).toEqual(copy)
  })
})

describe('nextSort', () => {
  it('toggles the direction of the active column', () => {
    expect(nextSort({ key: 'name', direction: 'asc' }, 'name')).toEqual({ key: 'name', direction: 'desc' })
    expect(nextSort({ key: 'name', direction: 'desc' }, 'name')).toEqual({ key: 'name', direction: 'asc' })
  })

  it('starts size and date descending and the others ascending', () => {
    expect(nextSort(DEFAULT_SORT, 'size')).toEqual({ key: 'size', direction: 'desc' })
    expect(nextSort(DEFAULT_SORT, 'modified')).toEqual({ key: 'modified', direction: 'desc' })
    expect(nextSort({ key: 'size', direction: 'desc' }, 'permissions')).toEqual({ key: 'permissions', direction: 'asc' })
  })
})
