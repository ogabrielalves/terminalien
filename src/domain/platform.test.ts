import { describe, expect, it } from 'vitest'
import { platformLabel } from './platform'

describe('platformLabel', () => {
  it('detects the operating system from the user agent', () => {
    expect(platformLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows')
    expect(platformLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)')).toBe('macOS')
    expect(platformLabel('Mozilla/5.0 (X11; Linux x86_64)')).toBe('Linux')
  })
})
