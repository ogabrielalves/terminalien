import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { FileEntry } from '../api/types'
import { useEditorStore } from '../store/editorStore'
import { useOpenInEditor } from './useOpenInEditor'

const entry = (name: string, isDir = false): FileEntry => ({ name, path: `/srv/${name}`, isDir, isHidden: false, size: 1, modified: null, permissions: '-rw-r--r--' })
const place = { sessionId: 's1', placeLabel: 'api-prod-01', dirLabel: '~/srv' }

beforeEach(() => useEditorStore.setState({ file: null }))

describe('useOpenInEditor', () => {
  it('opens editable text files with their place', () => {
    const { result } = renderHook(() => useOpenInEditor(place))
    expect(result.current(entry('app.log'))).toBe(true)
    expect(useEditorStore.getState().file).toEqual({ sessionId: 's1', path: '/srv/app.log', name: 'app.log', placeLabel: 'api-prod-01', dirLabel: '~/srv' })
  })

  it('ignores folders and non text files', () => {
    const { result } = renderHook(() => useOpenInEditor(place))
    expect(result.current(entry('logs', true))).toBe(false)
    expect(result.current(entry('app.jar'))).toBe(false)
    expect(useEditorStore.getState().file).toBeNull()
  })
})
