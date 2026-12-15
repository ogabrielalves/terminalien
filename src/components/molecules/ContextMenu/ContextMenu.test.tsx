import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContextMenu } from './ContextMenu'

const setup = () => {
  const onClose = vi.fn()
  const onRename = vi.fn()
  const onDelete = vi.fn()
  render(
    <ContextMenu
      x={10}
      y={20}
      onClose={onClose}
      items={[
        { label: 'Renomear', onSelect: onRename },
        { label: 'Colar aqui', onSelect: vi.fn(), isDisabled: true },
        { label: 'Excluir', onSelect: onDelete, isDanger: true, hasDividerBefore: true },
      ]}
    />,
  )
  return { onClose, onRename, onDelete }
}

describe('ContextMenu', () => {
  it('lists its items', () => {
    setup()
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Renomear', 'Colar aqui', 'Excluir'])
    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('runs an item and closes', async () => {
    const { onClose, onRename } = setup()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Renomear' }))
    expect(onRename).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('does not run disabled items', async () => {
    const { onClose } = setup()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Colar aqui' }))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes on Escape and on outside clicks', () => {
    const { onClose } = setup()
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.mouseDown(document.body)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('stays open when pressing inside the menu', () => {
    const { onClose } = setup()
    fireEvent.mouseDown(screen.getByRole('menu'))
    expect(onClose).not.toHaveBeenCalled()
  })
})
