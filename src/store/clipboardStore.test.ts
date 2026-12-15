import { beforeEach, describe, expect, it } from 'vitest'
import { useClipboardStore } from './clipboardStore'

beforeEach(() => useClipboardStore.setState({ copied: null }))

describe('clipboardStore', () => {
  it('starts empty and remembers the last copied entry', () => {
    expect(useClipboardStore.getState().copied).toBeNull()
    useClipboardStore.getState().copy({ sessionId: null, name: 'a', path: '/a', isDir: true })
    useClipboardStore.getState().copy({ sessionId: 's1', name: 'b', path: '/b', isDir: false })
    expect(useClipboardStore.getState().copied).toEqual({ sessionId: 's1', name: 'b', path: '/b', isDir: false })
  })
})
