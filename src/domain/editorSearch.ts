export type Range = [number, number]

export interface Mark {
  text: string
  isRegex: boolean
  isCase: boolean
  color: number
}

export interface Segment {
  text: string
  background: string
  color: string
}

export interface EditorRow {
  number: number
  segments: Segment[]
  hasMatch: boolean
  repeatCount: number
  isRepeated: boolean
}

export interface Match {
  line: number
  start: number
  end: number
}

export interface AnalysisOptions {
  query: string
  isRegex: boolean
  isCase: boolean
  isSearching: boolean
  marks: Mark[]
  smart: string
  showRepeats: boolean
  currentIndex: number
}

export interface Analysis {
  rows: EditorRow[]
  matches: Match[]
  isInvalid: boolean
  markCounts: number[]
  smartTotal: number
  lineCount: number
}

export const MARK_BACKGROUNDS = ['rgba(250,204,21,0.42)', 'rgba(74,222,128,0.38)', 'rgba(56,189,248,0.38)', 'rgba(244,114,182,0.38)', 'rgba(251,146,60,0.42)']
export const MARK_DOTS = ['#facc15', '#4ade80', '#38bdf8', '#f472b6', '#fb923c']

const MATCH_BACKGROUND = 'rgba(123,167,255,0.4)'
const SMART_BACKGROUND = 'rgba(255,255,255,0.2)'
const CURRENT_BACKGROUND = '#f59e0b'
const CURRENT_COLOR = '#1a1204'
const INHERIT = 'inherit'
const TRANSPARENT = 'transparent'

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function makeMatcher(query: string, isRegex: boolean, isCase: boolean): { re: RegExp | null; isInvalid: boolean } {
  if (!query) return { re: null, isInvalid: false }
  try {
    return { re: new RegExp(isRegex ? query : escapeRegex(query), isCase ? 'g' : 'gi'), isInvalid: false }
  } catch {
    return { re: null, isInvalid: true }
  }
}

export function findRanges(line: string, re: RegExp | null): Range[] {
  const ranges: Range[] = []
  if (!re) return ranges
  re.lastIndex = 0
  let found = re.exec(line)
  while (found !== null) {
    if (found[0].length === 0) re.lastIndex += 1
    else ranges.push([found.index, found.index + found[0].length])
    found = re.exec(line)
  }
  return ranges
}

export function normalizeLogLine(line: string): string {
  return line.replace(/^\[?\d{4}-\d{2}-\d{2}[ T][\d:.,]+\]?\s*/, '').trim()
}

export function suggestSelection(selected: string): string {
  const isUsable = selected.length >= 2 && selected.length <= 60 && !selected.includes('\n') && selected.trim() === selected
  return isUsable ? selected : ''
}

interface Layer {
  ranges: Range[]
  background: string
  color: string
}

function paintLine(line: string, layers: Layer[]): Segment[] {
  const paint: ({ background: string; color: string } | null)[] = new Array(line.length).fill(null)
  layers.forEach(({ ranges, background, color }) =>
    ranges.forEach(([start, end]) => {
      for (let index = start; index < end; index += 1) paint[index] = { background, color }
    }),
  )
  const segments: Segment[] = []
  for (let index = 0; index < line.length; index += 1) {
    const background = paint[index]?.background ?? TRANSPARENT
    const color = paint[index]?.color ?? INHERIT
    const last = segments[segments.length - 1]
    if (last && last.background === background && last.color === color) last.text += line[index]
    else segments.push({ text: line[index], background, color })
  }
  return segments.length > 0 ? segments : [{ text: ' ', background: TRANSPARENT, color: INHERIT }]
}

export function analyzeText(text: string, options: AnalysisOptions): Analysis {
  const lines = text.split('\n')
  const main = options.isSearching ? makeMatcher(options.query, options.isRegex, options.isCase) : { re: null, isInvalid: false }
  const lineHits = lines.map((line) => findRanges(line, main.re))
  const matches: Match[] = lineHits.flatMap((ranges, line) => ranges.map(([start, end]) => ({ line, start, end })))
  const current = matches.length === 0 ? undefined : matches[options.currentIndex % matches.length]
  const markers = options.marks.map((mark) => makeMatcher(mark.text, mark.isRegex, mark.isCase).re)
  const smartRe = options.smart ? makeMatcher(options.smart, false, false).re : null
  const markCounts = options.marks.map(() => 0)
  const repeatCounts = new Map<string, number>()
  if (options.showRepeats) {
    lines.forEach((line) => {
      const key = normalizeLogLine(line)
      if (key) repeatCounts.set(key, (repeatCounts.get(key) ?? 0) + 1)
    })
  }
  let smartTotal = 0

  const rows = lines.map((line, index): EditorRow => {
    const layers: Layer[] = []
    const smartRanges = findRanges(line, smartRe)
    smartTotal += smartRanges.length
    if (smartRanges.length > 0) layers.push({ ranges: smartRanges, background: SMART_BACKGROUND, color: INHERIT })
    options.marks.forEach((mark, markIndex) => {
      const ranges = findRanges(line, markers[markIndex])
      markCounts[markIndex] += ranges.length
      if (ranges.length > 0) layers.push({ ranges, background: MARK_BACKGROUNDS[mark.color % MARK_BACKGROUNDS.length], color: INHERIT })
    })
    if (lineHits[index].length > 0) layers.push({ ranges: lineHits[index], background: MATCH_BACKGROUND, color: INHERIT })
    if (current?.line === index) layers.push({ ranges: [[current.start, current.end]], background: CURRENT_BACKGROUND, color: CURRENT_COLOR })
    const repeatCount = repeatCounts.get(normalizeLogLine(line)) ?? 0
    return {
      number: index + 1,
      segments: paintLine(line, layers),
      hasMatch: lineHits[index].length > 0,
      repeatCount,
      isRepeated: options.showRepeats && repeatCount > 1,
    }
  })

  return { rows, matches, isInvalid: main.isInvalid, markCounts, smartTotal, lineCount: text.length === 0 ? 0 : lines.length }
}
