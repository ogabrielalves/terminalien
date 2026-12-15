import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useNativeContextMenuBlock } from './useNativeContextMenuBlock'

const Probe = () => {
  useNativeContextMenuBlock()
  return <div data-testid="area" />
}

describe('useNativeContextMenuBlock', () => {
  it('cancels the browser context menu while mounted', () => {
    const { getByTestId, unmount } = render(<Probe />)
    expect(fireEvent.contextMenu(getByTestId('area'))).toBe(false)
    unmount()
    expect(fireEvent.contextMenu(document.body)).toBe(true)
  })
})
