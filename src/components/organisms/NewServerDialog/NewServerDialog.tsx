import { useState } from 'react'
import { api } from '../../../api/client'
import { errorMessage } from '../../../domain/errors'
import { EMPTY_SERVER_FORM, isFormValid, toDraft, type AuthKind, type ServerForm } from '../../../domain/serverForm'
import { groupOptions } from '../../../domain/servers'
import { useServersStore } from '../../../store/serversStore'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import { IconButton } from '../../atoms/IconButton/IconButton'
import { TextField } from '../../atoms/TextField/TextField'
import { FormField } from '../../molecules/FormField/FormField'
import { SegmentedControl } from '../../molecules/SegmentedControl/SegmentedControl'
import styles from './NewServerDialog.module.css'

type TestResult = { kind: 'idle' } | { kind: 'running' } | { kind: 'ok'; milliseconds: number } | { kind: 'error'; message: string }

const AUTH_OPTIONS = [
  { value: 'password', label: 'Senha' },
  { value: 'privateKey', label: 'Chave privada' },
  { value: 'agent', label: 'Agente SSH' },
] as const

export function NewServerDialog() {
  const isOpen = useWorkspaceStore((state) => state.isNewServerOpen)
  return isOpen ? <NewServerForm /> : null
}

function NewServerForm() {
  const servers = useServersStore((state) => state.servers)
  const saveServer = useServersStore((state) => state.save)
  const closeNewServer = useWorkspaceStore((state) => state.closeNewServer)
  const openServerTab = useWorkspaceStore((state) => state.openServerTab)
  const [form, setForm] = useState<ServerForm>(EMPTY_SERVER_FORM)
  const [result, setResult] = useState<TestResult>({ kind: 'idle' })
  const [isSaving, setIsSaving] = useState(false)
  const isValid = isFormValid(form)

  const update = (patch: Partial<ServerForm>) => {
    setForm((current) => ({ ...current, ...patch }))
    setResult({ kind: 'idle' })
  }

  const testConnection = async () => {
    setResult({ kind: 'running' })
    try {
      const milliseconds = await api.testConnection(toDraft(form), form.secret || undefined)
      setResult({ kind: 'ok', milliseconds })
    } catch (error) {
      setResult({ kind: 'error', message: errorMessage(error) })
    }
  }

  const saveAndConnect = async () => {
    setIsSaving(true)
    try {
      const saved = await saveServer(toDraft(form), form.secret || undefined)
      closeNewServer()
      void openServerTab(saved.id)
    } catch (error) {
      setResult({ kind: 'error', message: errorMessage(error) })
      setIsSaving(false)
    }
  }

  const pickKey = async () => {
    const path = await api.pickKeyFile()
    if (path) update({ keyPath: path })
  }

  const initialDirField = (
    <FormField label="Pasta inicial">
      <TextField isMono value={form.initialDir} onChange={(event) => update({ initialDir: event.target.value })} />
    </FormField>
  )

  return (
    <div className={styles.backdrop} onKeyDown={(event) => event.key === 'Escape' && closeNewServer()}>
      <div role="dialog" aria-modal="true" aria-label="Novo servidor" className={styles.dialog}>
        <div className={styles.header}>
          <span className={styles.title}>Novo servidor</span>
          <IconButton label="Fechar" icon="close" iconSize={15} strokeWidth={2.2} onClick={closeNewServer} />
        </div>
        <div className={styles.body}>
          <FormField label="Nome">
            <TextField autoFocus value={form.name} onChange={(event) => update({ name: event.target.value })} />
          </FormField>
          <div className={styles.row}>
            <FormField label="Host ou IP">
              <TextField isMono value={form.host} onChange={(event) => update({ host: event.target.value })} />
            </FormField>
            <FormField label="Porta" width={96}>
              <TextField isMono inputMode="numeric" value={form.port} onChange={(event) => update({ port: event.target.value })} />
            </FormField>
          </div>
          <div className={styles.row}>
            <FormField label="Usuário">
              <TextField value={form.username} onChange={(event) => update({ username: event.target.value })} />
            </FormField>
            <FormField label="Grupo">
              <span className={styles.select}>
                <select value={form.group} onChange={(event) => update({ group: event.target.value })}>
                  {groupOptions(servers).map((group) => (
                    <option key={group}>{group}</option>
                  ))}
                </select>
                <Icon name="chevronDown" size={14} strokeWidth={2.2} color="#9a9ca4" />
              </span>
            </FormField>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Autenticação</span>
            <SegmentedControl options={[...AUTH_OPTIONS]} value={form.authKind} onChange={(authKind: AuthKind) => update({ authKind })} ariaLabel="Autenticação" />
          </div>
          {form.authKind === 'privateKey' && (
            <>
              <div className={styles.keyRow}>
                <FormField label="Arquivo da chave">
                  <TextField isMono placeholder="~/.ssh/id_ed25519" value={form.keyPath} onChange={(event) => update({ keyPath: event.target.value })} />
                </FormField>
                <Button onClick={() => void pickKey()}>Escolher</Button>
              </div>
              <div className={styles.row}>
                <FormField label="Frase secreta (opcional)">
                  <TextField type="password" autoComplete="off" value={form.secret} onChange={(event) => update({ secret: event.target.value })} />
                </FormField>
                {initialDirField}
              </div>
            </>
          )}
          {form.authKind === 'password' && (
            <div className={styles.row}>
              <FormField label="Senha">
                <TextField type="password" autoComplete="off" value={form.secret} onChange={(event) => update({ secret: event.target.value })} />
              </FormField>
              {initialDirField}
            </div>
          )}
          {form.authKind === 'agent' && <div className={styles.row}>{initialDirField}</div>}
          {result.kind === 'ok' && (
            <div className={styles.success} role="status">
              <Icon name="check" strokeWidth={2.2} />
              Conexão estabelecida em {result.milliseconds} ms.
            </div>
          )}
          {result.kind === 'error' && (
            <div className={styles.failure} role="alert">
              {result.message}
            </div>
          )}
        </div>
        <div className={styles.footer}>
          <Button onClick={() => void testConnection()} disabled={!isValid || result.kind === 'running'}>
            {result.kind === 'running' ? 'Testando…' : 'Testar conexão'}
          </Button>
          <span className={styles.spacer} />
          <Button variant="ghost" onClick={closeNewServer}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={() => void saveAndConnect()} disabled={!isValid || isSaving}>
            Salvar e conectar
          </Button>
        </div>
      </div>
    </div>
  )
}
