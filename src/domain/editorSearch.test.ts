import { describe, expect, it } from 'vitest'
import { analyzeText, findRanges, makeMatcher, normalizeLogLine, suggestSelection, type AnalysisOptions } from './editorSearch'

const options = (overrides: Partial<AnalysisOptions> = {}): AnalysisOptions => ({
  query: '',
  isRegex: false,
  isCase: false,
  isSearching: true,
  marks: [],
  smart: '',
  showRepeats: false,
  currentIndex: 0,
  ...overrides,
})

const LOG = [
  '2026-12-15 09:05:12 INFO  Payment POST /payments 201',
  '2026-12-15 09:05:40 WARN  Idempotency chave repetida',
  '2026-12-15 09:08:11 WARN  Idempotency chave repetida',
  '2026-12-15 09:08:55 ERROR Webhook timeout',
].join('\n')

describe('makeMatcher', () => {
  it('escapes plain text and is case insensitive by default', () => {
    const { re } = makeMatcher('a.b', false, false)
    expect(findRanges('A.B axb', re)).toEqual([[0, 3]])
  })

  it('supports case sensitive and regular expressions', () => {
    expect(findRanges('Foo foo', makeMatcher('foo', false, true).re)).toEqual([[4, 7]])
    expect(findRanges('a1 b22', makeMatcher('\\d+', true, false).re)).toEqual([[1, 2], [4, 6]])
  })

  it('reports invalid regular expressions and ignores empty queries', () => {
    expect(makeMatcher('(', true, false)).toEqual({ re: null, isInvalid: true })
    expect(makeMatcher('', false, false)).toEqual({ re: null, isInvalid: false })
  })

  it('does not loop forever on empty matches', () => {
    expect(findRanges('abc', makeMatcher('x*', true, false).re)).toEqual([])
  })
})

describe('normalizeLogLine', () => {
  it('drops leading timestamps', () => {
    expect(normalizeLogLine('2026-12-15 09:05:40 WARN  x')).toBe('WARN  x')
    expect(normalizeLogLine('[2026-12-14 18:20:01] iniciando')).toBe('iniciando')
    expect(normalizeLogLine('sem data')).toBe('sem data')
  })
})

describe('suggestSelection', () => {
  it('accepts short single line selections without edge spaces', () => {
    expect(suggestSelection('OutboxPublisher')).toBe('OutboxPublisher')
  })

  it('rejects tiny, long, multiline and padded selections', () => {
    expect(suggestSelection('a')).toBe('')
    expect(suggestSelection('x'.repeat(61))).toBe('')
    expect(suggestSelection('a\nb')).toBe('')
    expect(suggestSelection(' ab')).toBe('')
  })
})

describe('analyzeText', () => {
  it('numbers lines and counts them', () => {
    const analysis = analyzeText(LOG, options())
    expect(analysis.rows.map((row) => row.number)).toEqual([1, 2, 3, 4])
    expect(analysis.lineCount).toBe(4)
    expect(analyzeText('', options()).lineCount).toBe(0)
  })

  it('finds matches across lines and flags the lines that contain them', () => {
    const analysis = analyzeText(LOG, options({ query: 'warn' }))
    expect(analysis.matches.map((match) => match.line)).toEqual([1, 2])
    expect(analysis.rows.map((row) => row.hasMatch)).toEqual([false, true, true, false])
  })

  it('highlights the current match differently', () => {
    const analysis = analyzeText(LOG, options({ query: 'warn', currentIndex: 1 }))
    const segment = (line: number) => analysis.rows[line].segments.find((item) => item.text === 'WARN')
    expect(segment(1)?.background).toBe('rgba(123,167,255,0.4)')
    expect(segment(2)?.background).toBe('#f59e0b')
  })

  it('wraps the current index around the match count', () => {
    const analysis = analyzeText(LOG, options({ query: 'warn', currentIndex: 3 }))
    expect(analysis.rows[2].segments.find((item) => item.text === 'WARN')?.background).toBe('#f59e0b')
  })

  it('ignores the query when the search bar is closed', () => {
    expect(analyzeText(LOG, options({ query: 'warn', isSearching: false })).matches).toEqual([])
  })

  it('flags invalid regular expressions', () => {
    expect(analyzeText(LOG, options({ query: '(', isRegex: true })).isInvalid).toBe(true)
  })

  it('paints marks with their color and counts them', () => {
    const analysis = analyzeText(LOG, options({ marks: [{ text: 'WARN', isRegex: false, isCase: false, color: 0 }, { text: 'ERROR', isRegex: false, isCase: false, color: 1 }] }))
    expect(analysis.markCounts).toEqual([2, 1])
    expect(analysis.rows[1].segments.find((item) => item.text === 'WARN')?.background).toBe('rgba(250,204,21,0.42)')
    expect(analysis.rows[3].segments.find((item) => item.text === 'ERROR')?.background).toBe('rgba(74,222,128,0.38)')
  })

  it('counts occurrences of the smart selection', () => {
    expect(analyzeText(LOG, options({ smart: 'Idempotency' })).smartTotal).toBe(2)
  })

  it('marks repeated lines ignoring the timestamp', () => {
    const analysis = analyzeText(LOG, options({ showRepeats: true }))
    expect(analysis.rows.map((row) => row.isRepeated)).toEqual([false, true, true, false])
    expect(analysis.rows[1].repeatCount).toBe(2)
    expect(analyzeText(LOG, options({ showRepeats: false })).rows[1].isRepeated).toBe(false)
  })

  it('keeps empty lines renderable', () => {
    const analysis = analyzeText('a\n\nb', options())
    expect(analysis.rows[1].segments).toEqual([{ text: ' ', background: 'transparent', color: 'inherit' }])
  })
})
