import { beforeEach, describe, expect, it } from 'vitest'
import { useEditorStore } from './editorStore'

beforeEach(() => useEditorStore.setState({ file: null }))

describe('editorStore', () => {
  it('opens and closes a file', () => {
    const file = { sessionId: 's1', path: '/a/app.log', name: 'app.log', placeLabel: 'api-prod-01', dirLabel: '~/a' }
    useEditorStore.getState().open(file)
    expect(useEditorStore.getState().file).toEqual(file)
    useEditorStore.getState().close()
    expect(useEditorStore.getState().file).toBeNull()
  })
})
