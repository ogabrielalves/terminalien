import { useState } from 'react'
import type { Server } from '../../../api/types'
import { formFromServer, isFormValid, toDraft, type AuthKind, type ServerForm } from '../../../domain/serverForm'
import { errorMessage } from '../../../domain/errors'
import { groupOptions } from '../../../domain/servers'
import { useServersStore } from '../../../store/serversStore'
import { useWorkspaceStore } from '../../../store/workspaceStore'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import { IconButton } from '../../atoms/IconButton/IconButton'
import { TextField } from '../../atoms/TextField/TextField'
import { FormField } from '../../molecules/FormField/FormField'
import { SegmentedControl } from '../../molecules/SegmentedControl/SegmentedControl'
import styles from './EditServerDialog.module.css'

const AUTH_OPTIONS = [
  { value: 'password', label: 'Senha' },
  { value: 'privateKey', label: 'Chave privada' },
  { value: 'agent', label: 'Agente SSH' },
] as const

const SECRET_LABELS: Record<AuthKind, string> = {
  password: 'Nova senha (vazio mantém a atual)',
  privateKey: 'Nova frase secreta (vazio mantém a atual)',
  agent: '',
}

export function EditServerDialog() {
  const editingId = useWorkspaceStore((state) => state.editingServerId)
  const server = useServersStore((state) => state.servers.find((item) => item.id === editingId))
  return server ? <EditServerForm key={server.id} server={server} /> : null
}

function EditServerForm({ server }: { server: Server }) {
  const servers = useServersStore((state) => state.servers)
  const saveServer = useServersStore((state) => state.save)
  const { closeEditServer, openDeleteServer } = useWorkspaceStore()
  const [form, setForm] = useState<ServerForm>(() => formFromServer(server))
  const [newDir, setNewDir] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const update = (patch: Partial<ServerForm>) => setForm((current) => ({ ...current, ...patch }))
  const groups = groupOptions(servers).map((group) => ({ value: group, label: group }))

  const addDir = () => {
    const path = newDir.trim()
    if (path && !form.pinnedDirs.includes(path)) update({ pinnedDirs: [...form.pinnedDirs, path] })
    setNewDir('')
  }

  const save = async () => {
    setIsSaving(true)
    try {
      await saveServer(toDraft(form, server), form.secret || undefined)
      closeEditServer()
    } catch (reason) {
      setError(errorMessage(reason))
      setIsSaving(false)
    }
  }

  return (
    <div className={styles.backdrop} onKeyDown={(event) => event.key === 'Escape' && closeEditServer()}>
      <div role="dialog" aria-modal="true" aria-label="Editar servidor" className={styles.dialog}>
        <div className={styles.header}>
          <div className={styles.titles}>
            <div className={styles.title}>Editar servidor</div>
            <div className={styles.original}>{server.name}</div>
          </div>
          <IconButton label="Fechar" icon="close" iconSize={14} strokeWidth={2.2} onClick={closeEditServer} />
        </div>
        <div className={styles.body}>
          <FormField label="Nome">
            <TextField value={form.name} onChange={(event) => update({ name: event.target.value })} spellCheck={false} />
          </FormField>
          <div className={styles.row}>
            <FormField label="Host ou IP">
              <TextField value={form.host} onChange={(event) => update({ host: event.target.value })} spellCheck={false} />
            </FormField>
            <FormField label="Porta" width={110}>
              <TextField value={form.port} onChange={(event) => update({ port: event.target.value })} spellCheck={false} />
            </FormField>
          </div>
          <FormField label="Usuário">
            <TextField value={form.username} onChange={(event) => update({ username: event.target.value })} spellCheck={false} />
          </FormField>
          <div className={styles.field}>
            <span className={styles.label}>Grupo</span>
            <SegmentedControl options={groups} value={form.group} onChange={(group: string) => update({ group })} ariaLabel="Grupo" />
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Autenticação</span>
            <SegmentedControl options={[...AUTH_OPTIONS]} value={form.authKind} onChange={(authKind: AuthKind) => update({ authKind })} ariaLabel="Autenticação" />
          </div>
          {form.authKind === 'privateKey' && (
            <FormField label="Arquivo da chave">
              <TextField isMono value={form.keyPath} onChange={(event) => update({ keyPath: event.target.value })} spellCheck={false} />
            </FormField>
          )}
          {form.authKind !== 'agent' && (
            <FormField label={SECRET_LABELS[form.authKind]}>
              <TextField type="password" autoComplete="off" value={form.secret} onChange={(event) => update({ secret: event.target.value })} />
            </FormField>
          )}
          <FormField label="Pasta inicial">
            <TextField isMono value={form.initialDir} onChange={(event) => update({ initialDir: event.target.value })} spellCheck={false} />
          </FormField>
          <div className={styles.field}>
            <span className={styles.label}>Pastas fixadas</span>
            <div className={styles.chips}>
              {form.pinnedDirs.map((path) => (
                <span key={path} className={styles.chip}>
                  {path}
                  <button type="button" aria-label={`Remover ${path}`} className={styles.chipRemove} onClick={() => update({ pinnedDirs: form.pinnedDirs.filter((item) => item !== path) })}>
                    <Icon name="close" size={11} strokeWidth={2.2} />
                  </button>
                </span>
              ))}
            </div>
            <div className={styles.addRow}>
              <TextField
                isMono
                aria-label="Nova pasta fixada"
                placeholder="/caminho/da/pasta"
                value={newDir}
                spellCheck={false}
                onChange={(event) => setNewDir(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return
                  event.preventDefault()
                  addDir()
                }}
              />
              <Button onClick={addDir}>Adicionar</Button>
            </div>
          </div>
          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}
        </div>
        <div className={styles.footer}>
          <button type="button" className={styles.deleteButton} onClick={() => openDeleteServer(server.id)}>
            <Icon name="trash" size={15} strokeWidth={1.8} />
            Excluir servidor
          </button>
          <span className={styles.spacer} />
          <Button onClick={closeEditServer}>Cancelar</Button>
          <Button variant="primary" onClick={() => void save()} disabled={!isFormValid(form, true) || isSaving}>
            Salvar alterações
          </Button>
        </div>
      </div>
    </div>
  )
}
