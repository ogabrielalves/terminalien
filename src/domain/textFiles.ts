const TEXT_EXTENSIONS = new Set([
  'txt', 'log', 'env', 'md', 'markdown', 'json', 'yml', 'yaml', 'toml', 'ini', 'cfg', 'conf', 'config', 'properties', 'xml', 'html', 'htm', 'css', 'scss',
  'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'rb', 'php', 'java', 'kt', 'go', 'rs', 'c', 'h', 'cpp', 'hpp', 'cs', 'sh', 'bash', 'zsh', 'fish', 'ps1',
  'bat', 'cmd', 'sql', 'csv', 'tsv', 'service', 'timer', 'socket', 'lock', 'gradle', 'tf', 'vue', 'svelte',
])

const TEXT_NAMES = new Set(['dockerfile', 'makefile', 'readme', 'license', 'authors', 'changelog', 'hosts', 'fstab', 'crontab', 'passwd', 'profile'])

export function isEditableTextFile(name: string): boolean {
  const lower = name.toLowerCase()
  if (TEXT_NAMES.has(lower)) return true
  if (lower.startsWith('.')) return true
  const dot = lower.lastIndexOf('.')
  return dot > 0 && TEXT_EXTENSIONS.has(lower.slice(dot + 1))
}
