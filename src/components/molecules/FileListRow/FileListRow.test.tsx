import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { FileEntry } from '../../../api/types'
import { FileListRow } from './FileListRow'

const entry = (overrides: Partial<FileEntry>): FileEntry => ({
  name: 'application.yml',
  path: '/app/application.yml',
  isDir: false,
  isHidden: false,
  size: 2150,
  modified: null,
  permissions: '-rw-r--r--',
  ...overrides,
})

describe('FileListRow', () => {
  it('shows name and size for files', () => {
    render(<FileListRow entry={entry({})} isSelected={false} onClick={() => {}} onDoubleClick={() => {}} />)
    expect(screen.getByText('application.yml')).toBeInTheDocument()
    expect(screen.getByText('2,1 KB')).toBeInTheDocument()
  })

  it('shows a dash instead of the size for folders', () => {
    render(<FileListRow entry={entry({ name: 'logs', isDir: true, size: 0 })} isSelected={false} onClick={() => {}} onDoubleClick={() => {}} />)
    expect(screen.getAllByText('—')).toHaveLength(2)
  })

  it('reports click and double click', async () => {
    const onClick = vi.fn()
    const onDoubleClick = vi.fn()
    render(<FileListRow entry={entry({})} isSelected onClick={onClick} onDoubleClick={onDoubleClick} />)
    await userEvent.dblClick(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalled()
    expect(onDoubleClick).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the permissions', () => {
    render(<FileListRow entry={entry({ permissions: '-rwxr-xr-x' })} isSelected={false} onClick={() => {}} onDoubleClick={() => {}} />)
    expect(screen.getByText('-rwxr-xr-x')).toBeInTheDocument()
  })
})
