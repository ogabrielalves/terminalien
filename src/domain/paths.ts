function separatorOf(path: string): string {
  return path.includes('\\') && !path.includes('/') ? '\\' : '/'
}

export function parentPath(path: string): string {
  const separator = separatorOf(path)
  if (/^[A-Za-z]:[\\/]?$/.test(path)) return `${path.slice(0, 2)}${separator}`
  const trimmed = path.length > 1 ? path.replace(/[\\/]+$/, '') : path
  const index = trimmed.lastIndexOf(separator)
  if (index < 0) return trimmed
  if (index === 0) return separator
  const parent = trimmed.slice(0, index)
  return /^[A-Za-z]:$/.test(parent) ? `${parent}${separator}` : parent
}

export function toDisplayPath(path: string, home: string): string {
  if (!home) return path
  if (path === home) return '~'
  return path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path
}

export function baseName(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, '')
  return trimmed.slice(Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\')) + 1) || path
}

export function joinPath(base: string, name: string): string {
  const separator = separatorOf(base)
  return base.endsWith(separator) ? `${base}${name}` : `${base}${separator}${name}`
}
