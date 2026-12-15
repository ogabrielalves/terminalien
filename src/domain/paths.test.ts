import { describe, expect, it } from 'vitest'
import { baseName, joinPath, parentPath, toDisplayPath } from './paths'

describe('parentPath', () => {
  it('goes up one level on unix paths', () => {
    expect(parentPath('/home/gabriel/apps')).toBe('/home/gabriel')
  })

  it('stays at the root', () => {
    expect(parentPath('/')).toBe('/')
    expect(parentPath('/home')).toBe('/')
  })

  it('ignores trailing separators', () => {
    expect(parentPath('/home/gabriel/')).toBe('/home')
  })

  it('handles windows paths and drive roots', () => {
    expect(parentPath('C:\\Users\\gabriel')).toBe('C:\\Users')
    expect(parentPath('C:\\Users')).toBe('C:\\')
    expect(parentPath('C:\\')).toBe('C:\\')
  })
})

describe('toDisplayPath', () => {
  it('abbreviates the home directory', () => {
    expect(toDisplayPath('/home/gabriel', '/home/gabriel')).toBe('~')
    expect(toDisplayPath('/home/gabriel/apps', '/home/gabriel')).toBe('~/apps')
  })

  it('keeps other paths and unknown homes untouched', () => {
    expect(toDisplayPath('/var/log', '/home/gabriel')).toBe('/var/log')
    expect(toDisplayPath('/home/gabriel2', '/home/gabriel')).toBe('/home/gabriel2')
    expect(toDisplayPath('/var/log', '')).toBe('/var/log')
  })
})

describe('baseName', () => {
  it('returns the last segment', () => {
    expect(baseName('/var/log/')).toBe('log')
    expect(baseName('C:\\Users\\gabriel')).toBe('gabriel')
    expect(baseName('/')).toBe('/')
  })
})

describe('joinPath', () => {
  it('joins with the separator of the base', () => {
    expect(joinPath('/home/a', 'b')).toBe('/home/a/b')
    expect(joinPath('/', 'b')).toBe('/b')
    expect(joinPath('C:\\Users', 'b')).toBe('C:\\Users\\b')
  })
})
