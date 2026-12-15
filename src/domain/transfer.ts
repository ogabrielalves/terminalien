export function computeSpeed(previousBytes: number, previousTime: number, currentBytes: number, currentTime: number): number {
  const elapsedSeconds = (currentTime - previousTime) / 1000
  if (elapsedSeconds <= 0) return 0
  return Math.max(0, (currentBytes - previousBytes) / elapsedSeconds)
}

export function progressPercent(transferred: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.round((transferred / total) * 100))
}
