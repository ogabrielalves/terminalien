import type { Server, ServerDraft } from '../api/types'

export type AuthKind = 'password' | 'privateKey' | 'agent'

export interface ServerForm {
  name: string
  host: string
  port: string
  username: string
  group: string
  authKind: AuthKind
  keyPath: string
  secret: string
  initialDir: string
  pinnedDirs: string[]
}

export const EMPTY_SERVER_FORM: ServerForm = {
  name: '',
  host: '',
  port: '22',
  username: '',
  group: 'Produção',
  authKind: 'privateKey',
  keyPath: '',
  secret: '',
  initialDir: '~',
  pinnedDirs: [],
}

const isValidPort = (port: string) => /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535

export function isFormValid(form: ServerForm, isEditing = false): boolean {
  const hasIdentity = [form.name, form.host, form.username].every((value) => value.trim() !== '')
  if (!hasIdentity || !isValidPort(form.port)) return false
  if (form.authKind === 'password') return isEditing || form.secret !== ''
  if (form.authKind === 'privateKey') return form.keyPath.trim() !== ''
  return true
}

export function formFromServer(server: Server): ServerForm {
  return {
    name: server.name,
    host: server.host,
    port: String(server.port),
    username: server.username,
    group: server.group,
    authKind: server.auth.kind,
    keyPath: server.auth.kind === 'privateKey' ? server.auth.keyPath : '',
    secret: '',
    initialDir: server.initialDir,
    pinnedDirs: server.pinnedDirs,
  }
}

export function toDraft(form: ServerForm, existing?: Server): ServerDraft {
  const auth =
    form.authKind === 'password'
      ? ({ kind: 'password' } as const)
      : form.authKind === 'privateKey'
        ? ({ kind: 'privateKey', keyPath: form.keyPath.trim() } as const)
        : ({ kind: 'agent' } as const)
  return {
    name: form.name.trim(),
    host: form.host.trim(),
    port: Number(form.port),
    username: form.username.trim(),
    group: form.group,
    auth,
    initialDir: form.initialDir.trim() || '~',
    ...(existing && { id: existing.id, lastAccess: existing.lastAccess, pinnedDirs: form.pinnedDirs }),
  }
}
