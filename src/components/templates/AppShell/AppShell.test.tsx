import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

describe('AppShell', () => {
  it('renders the sidebar next to the main content', () => {
    render(
      <AppShell sidebar={<aside>barra lateral</aside>}>
        <p>conteúdo</p>
      </AppShell>,
    )
    expect(screen.getByText('barra lateral')).toBeInTheDocument()
    expect(screen.getByText('conteúdo')).toBeInTheDocument()
  })

  it('works without a sidebar', () => {
    render(<AppShell sidebar={null}>principal</AppShell>)
    expect(screen.getByText('principal')).toBeInTheDocument()
  })

  it('renders the title bar above everything', () => {
    render(
      <AppShell titleBar={<div>barra de título</div>} sidebar={null}>
        principal
      </AppShell>,
    )
    expect(screen.getByText('barra de título')).toBeInTheDocument()
  })
})
