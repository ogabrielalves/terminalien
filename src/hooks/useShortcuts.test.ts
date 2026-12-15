import { fireEvent, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { initialWorkspaceState, useWorkspaceStore } from '../store/workspaceStore'
import { isShortcutKey, useShortcuts } from './useShortcuts'

const state = () => useWorkspaceStore.getState()

beforeEach(() => useWorkspaceStore.setState(initialWorkspaceState))

describe('useShortcuts', () => {
  it('toggles the sidebar with Ctrl+B', () => {
    renderHook(() => useShortcuts())
    fireEvent.keyDown(document, { key: 'b', ctrlKey: true })
    expect(state().isSidebarOpen).toBe(false)
  })

  it('toggles the files panel with Ctrl+J', () => {
    renderHook(() => useShortcuts())
    fireEvent.keyDown(document, { key: 'j', ctrlKey: true })
    expect(state().isFilesPanelOpen).toBe(false)
  })

  it('toggles focus mode with Ctrl+Shift+F', () => {
    renderHook(() => useShortcuts())
    fireEvent.keyDown(document, { key: 'F', ctrlKey: true, shiftKey: true })
    expect(state()).toMatchObject({ isSidebarOpen: false, isFilesPanelOpen: false })
  })

  it('ignores keys without Ctrl and unrelated combinations', () => {
    renderHook(() => useShortcuts())
    fireEvent.keyDown(document, { key: 'b' })
    fireEvent.keyDown(document, { key: 'x', ctrlKey: true })
    expect(state()).toMatchObject({ isSidebarOpen: true, isFilesPanelOpen: true })
  })

  it('stops listening after unmount', () => {
    const { unmount } = renderHook(() => useShortcuts())
    unmount()
    fireEvent.keyDown(document, { key: 'b', ctrlKey: true })
    expect(state().isSidebarOpen).toBe(true)
  })
})

describe('isShortcutKey', () => {
  it('recognizes the app shortcuts so the terminal can let them through', () => {
    expect(isShortcutKey(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }))).toBe(true)
    expect(isShortcutKey(new KeyboardEvent('keydown', { key: 'F', ctrlKey: true, shiftKey: true }))).toBe(true)
    expect(isShortcutKey(new KeyboardEvent('keydown', { key: 'c', ctrlKey: true }))).toBe(false)
  })
})
