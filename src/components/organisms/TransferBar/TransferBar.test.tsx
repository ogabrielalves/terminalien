import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ cancelTransfer: vi.fn() }))
vi.mock('../../../api/client', () => ({ api }))

import { useTransfersStore, type ActiveTransfer } from '../../../store/transfersStore'
import { TransferBar } from './TransferBar'

const active = (overrides: Partial<ActiveTransfer> = {}): ActiveTransfer => ({
  id: 't1',
  fileName: 'pagamentos-2.4.2.jar',
  direction: 'upload',
  destinationLabel: 'api-prod-01:~/apps/pagamentos',
  transferred: 29 * 1024 * 1024,
  total: 46 * 1024 * 1024,
  bytesPerSecond: 8.2 * 1024 * 1024,
  index: 0,
  count: 1,
  ...overrides,
})

beforeEach(() => {
  api.cancelTransfer.mockReset().mockResolvedValue(undefined)
  useTransfersStore.setState({ active: null, error: null, completedCount: 0 })
})

describe('TransferBar', () => {
  it('renders nothing when idle', () => {
    const { container } = render(<TransferBar />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows progress, size and speed of an upload', () => {
    useTransfersStore.setState({ active: active() })
    render(<TransferBar />)
    expect(screen.getByText('Enviando pagamentos-2.4.2.jar para api-prod-01:~/apps/pagamentos')).toBeInTheDocument()
    expect(screen.getByText('29 MB de 46 MB · 8,2 MB/s')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '63')
  })

  it('describes downloads and queues', () => {
    useTransfersStore.setState({ active: active({ direction: 'download', index: 1, count: 3 }) })
    render(<TransferBar />)
    expect(screen.getByText(/Baixando pagamentos-2.4.2.jar/)).toHaveTextContent('(2 de 3)')
  })

  it('cancels the running transfer', async () => {
    useTransfersStore.setState({ active: active() })
    render(<TransferBar />)
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar envio' }))
    expect(api.cancelTransfer).toHaveBeenCalledWith('t1')
  })

  it('shows and dismisses errors', async () => {
    useTransfersStore.setState({ error: 'Permissão negada.' })
    render(<TransferBar />)
    expect(screen.getByRole('alert')).toHaveTextContent('Permissão negada.')
    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }))
    expect(useTransfersStore.getState().error).toBeNull()
  })
})
