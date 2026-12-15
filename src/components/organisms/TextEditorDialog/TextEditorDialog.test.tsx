import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ readTextFile: vi.fn(), writeTextFile: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import { useEditorStore } from '../../../store/editorStore'
import { TextEditorDialog } from './TextEditorDialog'

const LOG = [
  '2026-12-15 09:05:12 INFO  Payment POST /payments 201',
  '2026-12-15 09:05:40 WARN  Idempotency chave repetida',
  '2026-12-15 09:08:11 WARN  Idempotency chave repetida',
  '2026-12-15 09:08:55 ERROR Webhook timeout',
].join('\n')

const file = { sessionId: 's1', path: '/srv/app.log', name: 'app.log', placeLabel: 'api-prod-01', dirLabel: '~/srv' }

const openEditor = async (content = LOG) => {
  api.readTextFile.mockResolvedValue(content)
  useEditorStore.setState({ file })
  render(<TextEditorDialog />)
  await screen.findByLabelText('Conteúdo do arquivo')
}

const type = (value: string) => fireEvent.change(screen.getByLabelText('Conteúdo do arquivo'), { target: { value } })

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset())
  api.writeTextFile.mockResolvedValue(undefined)
  useEditorStore.setState({ file: null })
})

describe('TextEditorDialog', () => {
  it('renders nothing while no file is open', () => {
    render(<TextEditorDialog />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('loads the file and shows its place, line numbers and stats', async () => {
    await openEditor()
    expect(api.readTextFile).toHaveBeenCalledWith('s1', '/srv/app.log')
    expect(screen.getByText('app.log')).toBeInTheDocument()
    expect(screen.getByText('api-prod-01 · ~/srv')).toBeInTheDocument()
    expect(screen.getByText(`4 linhas · ${LOG.length} caracteres`)).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
  })

  it('shows a loading notice and then the read error', async () => {
    api.readTextFile.mockRejectedValue('Este arquivo não é um arquivo de texto.')
    useEditorStore.setState({ file })
    render(<TextEditorDialog />)
    expect(screen.getByText('Abrindo arquivo…')).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('Este arquivo não é um arquivo de texto.')
  })

  it('marks unsaved changes and saves them with the button', async () => {
    await openEditor()
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()

    type('novo conteúdo')
    expect(screen.getByText('Alterações não salvas', { selector: 'span:not([title])' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(api.writeTextFile).toHaveBeenCalledWith('s1', '/srv/app.log', 'novo conteúdo'))
    expect(await screen.findByText('Salvo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()
  })

  it('saves with Ctrl+S and reports write failures', async () => {
    api.writeTextFile.mockRejectedValue('Permissão negada.')
    await openEditor()
    type('x')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 's', ctrlKey: true })
    expect(await screen.findByRole('alert')).toHaveTextContent('Permissão negada.')
    expect(screen.queryByText('Salvo')).not.toBeInTheDocument()
  })

  it('closes right away when there are no changes', async () => {
    await openEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(useEditorStore.getState().file).toBeNull()
  })

  it('asks before discarding unsaved changes', async () => {
    await openEditor()
    type('mudou')
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.getByText('Descartar alterações?')).toBeInTheDocument()
    expect(useEditorStore.getState().file).not.toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(useEditorStore.getState().file).not.toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(useEditorStore.getState().file).toBeNull()
  })

  describe('find', () => {
    const openFind = async () => {
      await openEditor()
      await userEvent.click(screen.getByRole('button', { name: 'Localizar (Ctrl+F)' }))
    }

    it('opens with the button and Ctrl+F, and closes with Escape before the editor', async () => {
      await openEditor()
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'f', ctrlKey: true })
      expect(screen.getByLabelText('Localizar no arquivo')).toBeInTheDocument()

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
      expect(screen.queryByLabelText('Localizar no arquivo')).not.toBeInTheDocument()
      expect(useEditorStore.getState().file).not.toBeNull()

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
      expect(useEditorStore.getState().file).toBeNull()
    })

    it('counts results and steps through them with Enter and Shift+Enter', async () => {
      await openFind()
      const input = screen.getByLabelText('Localizar no arquivo')
      await userEvent.type(input, 'warn')
      expect(screen.getByText('1 de 2')).toBeInTheDocument()

      await userEvent.type(input, '{Enter}')
      expect(screen.getByText('2 de 2')).toBeInTheDocument()
      await userEvent.type(input, '{Enter}')
      expect(screen.getByText('1 de 2')).toBeInTheDocument()
      await userEvent.type(input, '{Shift>}{Enter}{/Shift}')
      expect(screen.getByText('2 de 2')).toBeInTheDocument()
    })

    it('says when nothing matches and when the regex is invalid', async () => {
      await openFind()
      await userEvent.type(screen.getByLabelText('Localizar no arquivo'), 'zzz')
      expect(screen.getByText('Sem resultados')).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: '.*' }))
      await userEvent.clear(screen.getByLabelText('Localizar no arquivo'))
      await userEvent.type(screen.getByLabelText('Localizar no arquivo'), '(')
      expect(screen.getByText('Regex inválida')).toBeInTheDocument()
    })

    it('filters to the lines found and turns the text read only', async () => {
      await openFind()
      await userEvent.type(screen.getByLabelText('Localizar no arquivo'), 'warn')
      await userEvent.click(screen.getByRole('button', { name: 'Filtrar' }))

      expect(screen.getByText('2 de 4 linhas · somente leitura')).toBeInTheDocument()
      expect(screen.queryByLabelText('Conteúdo do arquivo')).not.toBeInTheDocument()
      expect(screen.queryByText('Payment POST /payments 201')).not.toBeInTheDocument()
    })

    it('highlights repeated lines with their count', async () => {
      await openFind()
      await userEvent.click(screen.getByRole('button', { name: 'Repetidas' }))
      expect(screen.getAllByText('×2')).toHaveLength(2)
    })

    it('marks all occurrences, counts them and removes the mark', async () => {
      await openFind()
      await userEvent.type(screen.getByLabelText('Localizar no arquivo'), 'WARN')
      await userEvent.click(screen.getByRole('button', { name: 'Marcar tudo' }))
      await userEvent.click(screen.getByRole('button', { name: 'Marcar tudo' }))

      expect(screen.getByText('Marcações')).toBeInTheDocument()
      expect(screen.getAllByText('WARN')).not.toHaveLength(0)
      expect(screen.getAllByRole('button', { name: 'Remover marcação' })).toHaveLength(1)

      await userEvent.click(screen.getByRole('button', { name: 'Limpar marcações' }))
      expect(screen.queryByText('Marcações')).not.toBeInTheDocument()
    })

    it('shows how many times the selected text occurs', async () => {
      await openEditor()
      const area = screen.getByLabelText('Conteúdo do arquivo') as HTMLTextAreaElement
      const start = LOG.indexOf('Idempotency')
      area.setSelectionRange(start, start + 'Idempotency'.length)
      fireEvent.select(area)
      expect(screen.getByText('“Idempotency”: 2 ocorrências')).toBeInTheDocument()
    })
  })
})
