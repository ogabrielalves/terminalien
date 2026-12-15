import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ActionDialog } from './ActionDialog'

describe('ActionDialog', () => {
  it('asks for confirmation with a message and no input', async () => {
    const onConfirm = vi.fn()
    render(<ActionDialog title="Excluir arquivo" message="Cuidado." confirmLabel="Excluir" isDanger onConfirm={onConfirm} onCancel={vi.fn()} />)
    expect(screen.getByText('Cuidado.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Novo nome')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(onConfirm).toHaveBeenCalledWith('')
  })

  it('confirms a trimmed value with Enter', async () => {
    const onConfirm = vi.fn()
    render(<ActionDialog title="Renomear" initialValue="a" confirmLabel="Renomear" onConfirm={onConfirm} onCancel={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Novo nome'), 'b  {Enter}')
    expect(onConfirm).toHaveBeenCalledWith('ab')
  })

  it('blocks an empty value', async () => {
    const onConfirm = vi.fn()
    render(<ActionDialog title="Renomear" initialValue="a" confirmLabel="Renomear" onConfirm={onConfirm} onCancel={vi.fn()} />)
    await userEvent.clear(screen.getByLabelText('Novo nome'))
    await userEvent.keyboard('{Enter}')
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('cancels with the button and with Escape', async () => {
    const onCancel = vi.fn()
    render(<ActionDialog title="Renomear" initialValue="a" confirmLabel="Renomear" onConfirm={vi.fn()} onCancel={onCancel} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await userEvent.type(screen.getByLabelText('Novo nome'), '{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(2)
  })
})
