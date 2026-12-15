import type { ServerDraft } from '../api/types'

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
}

const isValidPort = (port: string) => /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535

export function isFormValid(form: ServerForm): boolean {
  const hasIdentity = [form.name, form.host, form.username].every((value) => value.trim() !== '')
  if (!hasIdentity || !isValidPort(form.port)) return false
  if (form.authKind === 'password') return form.secret !== ''
  if (form.authKind === 'privateKey') return form.keyPath.trim() !== ''
  return true
}

export function toDraft(form: ServerForm): ServerDraft {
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
  }
}
