import { describe, expect, it } from 'vitest'
import { EMPTY_SERVER_FORM, isFormValid, toDraft, type ServerForm } from './serverForm'

const filled = (overrides: Partial<ServerForm> = {}): ServerForm => ({
  ...EMPTY_SERVER_FORM,
  name: 'api-prod-02',
  host: '10.0.4.22',
  username: 'gabriel',
  keyPath: '~/.ssh/id_ed25519',
  ...overrides,
})

describe('isFormValid', () => {
  it('requires name, host and username', () => {
    expect(isFormValid(filled())).toBe(true)
    expect(isFormValid(filled({ name: ' ' }))).toBe(false)
    expect(isFormValid(filled({ host: '' }))).toBe(false)
    expect(isFormValid(filled({ username: '' }))).toBe(false)
  })

  it('validates the port range', () => {
    expect(isFormValid(filled({ port: '0' }))).toBe(false)
    expect(isFormValid(filled({ port: '65536' }))).toBe(false)
    expect(isFormValid(filled({ port: 'abc' }))).toBe(false)
    expect(isFormValid(filled({ port: '2222' }))).toBe(true)
  })

  it('requires the credential of the chosen method', () => {
    expect(isFormValid(filled({ authKind: 'privateKey', keyPath: '' }))).toBe(false)
    expect(isFormValid(filled({ authKind: 'password', secret: '' }))).toBe(false)
    expect(isFormValid(filled({ authKind: 'password', secret: 'x' }))).toBe(true)
    expect(isFormValid(filled({ authKind: 'agent', keyPath: '' }))).toBe(true)
  })
})

describe('toDraft', () => {
  it('maps a private key form', () => {
    expect(toDraft(filled({ name: ' api ' }))).toEqual({
      name: 'api',
      host: '10.0.4.22',
      port: 22,
      username: 'gabriel',
      group: 'Produção',
      auth: { kind: 'privateKey', keyPath: '~/.ssh/id_ed25519' },
      initialDir: '~',
    })
  })

  it('maps password and agent methods', () => {
    expect(toDraft(filled({ authKind: 'password', secret: 'x' })).auth).toEqual({ kind: 'password' })
    expect(toDraft(filled({ authKind: 'agent' })).auth).toEqual({ kind: 'agent' })
  })

  it('falls back to home when the initial folder is empty', () => {
    expect(toDraft(filled({ initialDir: ' ' })).initialDir).toBe('~')
  })
})
