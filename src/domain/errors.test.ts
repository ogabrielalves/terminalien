import { describe, expect, it } from 'vitest'
import { errorMessage } from './errors'

describe('errorMessage', () => {
  it('reads strings, errors and unknown values', () => {
    expect(errorMessage('Falhou')).toBe('Falhou')
    expect(errorMessage(new Error('Quebrou'))).toBe('Quebrou')
    expect(errorMessage(42)).toBe('Erro desconhecido.')
  })
})
