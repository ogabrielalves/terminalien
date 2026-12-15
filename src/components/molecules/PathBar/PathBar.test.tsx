import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PathBar } from './PathBar'

describe('PathBar', () => {
  it('shows the path and refreshes', async () => {
    const onRefresh = vi.fn()
    render(<PathBar path="~/apps/pagamentos" onRefresh={onRefresh} />)
    expect(screen.getByText('~/apps/pagamentos')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar' }))
    expect(onRefresh).toHaveBeenCalled()
  })

  it('only shows optional actions when handlers exist', () => {
    render(<PathBar path="/" />)
    expect(screen.queryByRole('button', { name: 'Voltar para a pasta anterior' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Atualizar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Subir uma pasta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nova pasta' })).not.toBeInTheDocument()
  })

  it('goes up', async () => {
    const onUp = vi.fn()
    render(<PathBar path="/a/b" onRefresh={() => {}} onUp={onUp} />)
    await userEvent.click(screen.getByRole('button', { name: 'Subir uma pasta' }))
    expect(onUp).toHaveBeenCalled()
  })

  it('creates a folder with the typed name on Enter', async () => {
    const onCreateFolder = vi.fn()
    render(<PathBar path="/a" onRefresh={() => {}} onCreateFolder={onCreateFolder} />)
    await userEvent.click(screen.getByRole('button', { name: 'Nova pasta' }))
    await userEvent.type(screen.getByLabelText('Nome da nova pasta'), 'logs{Enter}')
    expect(onCreateFolder).toHaveBeenCalledWith('logs')
    expect(screen.queryByLabelText('Nome da nova pasta')).not.toBeInTheDocument()
  })

  it('cancels folder creation with Escape', async () => {
    const onCreateFolder = vi.fn()
    render(<PathBar path="/a" onRefresh={() => {}} onCreateFolder={onCreateFolder} />)
    await userEvent.click(screen.getByRole('button', { name: 'Nova pasta' }))
    await userEvent.type(screen.getByLabelText('Nome da nova pasta'), 'x{Escape}')
    expect(onCreateFolder).not.toHaveBeenCalled()
    expect(screen.getByText('/a')).toBeInTheDocument()
  })

  it('goes back and disables back and up when they are unavailable', async () => {
    const onBack = vi.fn()
    const { rerender } = render(<PathBar path="/a" onBack={onBack} onUp={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Voltar para a pasta anterior' }))
    expect(onBack).toHaveBeenCalled()

    rerender(<PathBar path="/a" onBack={onBack} canGoBack={false} onUp={() => {}} canGoUp={false} />)
    expect(screen.getByRole('button', { name: 'Voltar para a pasta anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Subir uma pasta' })).toBeDisabled()
  })

  it('lets the path be typed and navigates on Enter', async () => {
    const onNavigate = vi.fn()
    render(<PathBar path="~/apps" onNavigate={onNavigate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Editar caminho' }))
    const input = screen.getByLabelText('Caminho da pasta')
    expect(input).toHaveValue('~/apps')

    await userEvent.clear(input)
    await userEvent.type(input, '/var/log{Enter}')

    expect(onNavigate).toHaveBeenCalledWith('/var/log')
    expect(screen.queryByLabelText('Caminho da pasta')).not.toBeInTheDocument()
  })

  it('cancels path editing with Escape and ignores unchanged or empty paths', async () => {
    const onNavigate = vi.fn()
    render(<PathBar path="/a" onNavigate={onNavigate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Editar caminho' }))
    await userEvent.type(screen.getByLabelText('Caminho da pasta'), 'x{Escape}')
    expect(screen.queryByLabelText('Caminho da pasta')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Editar caminho' }))
    await userEvent.type(screen.getByLabelText('Caminho da pasta'), '{Enter}')
    await userEvent.click(screen.getByRole('button', { name: 'Editar caminho' }))
    await userEvent.clear(screen.getByLabelText('Caminho da pasta'))
    await userEvent.type(screen.getByLabelText('Caminho da pasta'), '   {Enter}')
    expect(onNavigate).not.toHaveBeenCalled()
  })

  it('keeps the path read-only without a navigate handler', () => {
    render(<PathBar path="/a" />)
    expect(screen.queryByRole('button', { name: 'Editar caminho' })).not.toBeInTheDocument()
  })
})
