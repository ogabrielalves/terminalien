import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FolderItem } from './FolderItem'

describe('FolderItem', () => {
  it('shows the folder label and handles clicks', async () => {
    const onClick = vi.fn()
    render(<FolderItem label="~/apps/pagamentos" isActive={false} onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: '~/apps/pagamentos' }))
    expect(onClick).toHaveBeenCalled()
  })

  it('highlights the active folder', () => {
    render(<FolderItem label="/var/log" isActive onClick={() => {}} />)
    expect(screen.getByRole('button').className).toContain('active')
  })
})
