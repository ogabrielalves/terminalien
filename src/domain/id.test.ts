import { describe, expect, it } from 'vitest'
import { newId } from './id'

describe('newId', () => {
  it('generates distinct non-empty ids', () => {
    const first = newId()
    expect(first).not.toBe('')
    expect(first).not.toBe(newId())
  })
})
