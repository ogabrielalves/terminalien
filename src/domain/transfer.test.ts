import { describe, expect, it } from 'vitest'
import { computeSpeed, progressPercent } from './transfer'

describe('computeSpeed', () => {
  it('divides transferred bytes by elapsed seconds', () => {
    expect(computeSpeed(0, 1000, 2_000_000, 2000)).toBe(2_000_000)
  })

  it('returns zero without elapsed time', () => {
    expect(computeSpeed(0, 1000, 500, 1000)).toBe(0)
  })
})

describe('progressPercent', () => {
  it('rounds and clamps', () => {
    expect(progressPercent(29, 46)).toBe(63)
    expect(progressPercent(10, 0)).toBe(0)
    expect(progressPercent(60, 50)).toBe(100)
  })
})
