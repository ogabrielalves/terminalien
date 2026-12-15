import { useMemo, useState } from 'react'
import type { FileEntry } from '../../../api/types'
import { formatBytes, formatModified } from '../../../domain/format'
import { toDisplayPath } from '../../../domain/paths'
import type { SortKey } from '../../../domain/sort'
import { useDirectory } from '../../../hooks/useDirectory'
import { useEntryActions } from '../../../hooks/useEntryActions'
import { useOpenInEditor } from '../../../hooks/useOpenInEditor'
import { useServersStore } from '../../../store/serversStore'
import { useTransfersStore } from '../../../store/transfersStore'
import { useWorkspaceStore, type FilesTarget } from '../../../store/workspaceStore'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import { IconButton } from '../../atoms/IconButton/IconButton'
import { PathBar } from '../../molecules/PathBar/PathBar'
import { SegmentedControl } from '../../molecules/SegmentedControl/SegmentedControl'
import { SortButton } from '../../molecules/SortButton/SortButton'
import styles from './FilesTreePanel.module.css'

const TARGET_OPTIONS = [
  { value: 'remote', label: 'Servidor', icon: 'server' },
  { value: 'local', label: 'Meu PC', icon: 'monitor' },
] as const

const SORT_OPTIONS: [string, SortKey][] = [
  ['Nome', 'name'],
  ['Tamanho', 'size'],
  ['Data', 'modified'],
  ['Perm.', 'permissions'],
]

export function FilesTreePanel() {
  const { tabs, activeTabId, filesTarget, locations, setFilesTarget, toggleFilesPanel } = useWorkspaceStore()
  const run = useTransfersStore((state) => state.run)
  const activeTab = tabs.find((tab) => tab.id === activeTabId)
  const server = useServersStore((state) => state.servers.find((item) => item.id === activeTab?.serverId))
  const isRemote = filesTarget === 'remote'
  const sessionId = isRemote ? (activeTab?.sessionId ?? null) : null
  const key = isRemote ? `remote:${activeTab?.id}` : 'local'
  const hasSource = !isRemote || sessionId !== null
  const source = useMemo(() => (hasSource ? { key, sessionId } : null), [hasSource, key, sessionId])
  const directory = useDirectory(source, isRemote ? (server?.initialDir ?? '~') : '~')
  const [selected, setSelected] = useState<FileEntry | null>(null)
  const actions = useEntryActions({
    sessionId,
    currentDir: directory.path,
    onChanged: () => {
      setSelected(null)
      directory.refresh()
    },
    onError: directory.reportError,
  })

  const remoteLocation = server ? (locations[`remote:${activeTab?.id}`] ?? server.initialDir) : ''
  const destinationDir = isRemote ? (locations.local ?? '~') : remoteLocation
  const destinationLabel = isRemote ? destinationDir : `${activeTab?.title}:${toDisplayPath(destinationDir, activeTab?.home ?? '')}`
  const canTransfer = selected !== null && !selected.isDir && activeTab?.sessionId != null
  const displayPath = isRemote ? toDisplayPath(directory.path, activeTab?.home ?? '') : directory.path
  const openInEditor = useOpenInEditor({ sessionId, placeLabel: isRemote ? (activeTab?.title ?? 'Servidor') : 'Meu PC', dirLabel: displayPath })
  const visibleSelection = selected && directory.entries.some((entry) => entry.path === selected.path) ? selected : null

  const transfer = () => {
    if (!visibleSelection || !activeTab?.sessionId) return
    void run({
      sessionId: activeTab.sessionId,
      direction: isRemote ? 'download' : 'upload',
      items: [{ name: visibleSelection.name, path: visibleSelection.path }],
      destinationDir,
      destinationLabel,
    })
  }

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.target}>
          <SegmentedControl options={[...TARGET_OPTIONS]} value={filesTarget} onChange={(value: FilesTarget) => setFilesTarget(value)} ariaLabel="Origem dos arquivos" size="sm" />
        </div>
        <IconButton label="Minimizar painel de arquivos" icon="panelRight" onClick={toggleFilesPanel} />
      </div>
      <PathBar
        path={displayPath}
        onBack={hasSource ? directory.goBack : undefined}
        canGoBack={directory.canGoBack}
        onNavigate={hasSource ? directory.openDirectory : undefined}
        onUp={hasSource ? directory.goUp : undefined}
        canGoUp={directory.canGoUp}
        onCreateFolder={hasSource ? (name) => void directory.createFolder(name) : undefined}
      />
      <div role="group" aria-label="Ordenar por" className={styles.sort}>
        <span className={styles.sortLabel}>Ordenar</span>
        {SORT_OPTIONS.map(([label, sortKey]) => (
          <SortButton key={sortKey} variant="chip" label={label} isActive={directory.sort.key === sortKey} direction={directory.sort.direction} onClick={() => directory.toggleSort(sortKey)} />
        ))}
      </div>
      <div className={styles.list} onContextMenu={hasSource ? actions.openBackgroundMenu : undefined}>
        {!hasSource && <p className={styles.notice}>Conecte-se a um servidor para ver os arquivos.</p>}
        {hasSource && directory.error && <p className={styles.error}>{directory.error}</p>}
        {hasSource && !directory.error && !directory.isLoading && directory.entries.length === 0 && <p className={styles.empty}>Pasta vazia</p>}
        {hasSource &&
          directory.entries.map((entry) => (
            <button
              key={entry.path}
              type="button"
              className={`${styles.row} ${visibleSelection?.path === entry.path ? styles.selected : ''}`}
              onClick={() => (entry.isDir ? directory.openDirectory(entry.path) : setSelected(entry))}
              onDoubleClick={() => openInEditor(entry)}
              onContextMenu={(event) => actions.openEntryMenu(entry, event)}
            >
              {entry.isDir ? <Icon name="folder" strokeWidth={1.6} fill="rgba(123,167,255,0.18)" color="#7ba7ff" /> : <Icon name="file" strokeWidth={1.6} color="#9a9ca4" />}
              <span className={styles.texts}>
                <span className={`${styles.name} ${entry.isDir ? styles.folder : ''} ${entry.isHidden ? styles.hidden : ''}`}>{entry.name}</span>
                <span className={styles.details}>
                  {entry.permissions} · {formatModified(entry.modified)}
                </span>
              </span>
              {entry.isDir ? <Icon name="chevronRight" size={14} strokeWidth={2.2} color="#8e9098" /> : <span className={styles.size}>{formatBytes(entry.size)}</span>}
            </button>
          ))}
      </div>
      <div className={styles.transfer}>
        <div className={styles.transferInfo}>
          <div className={styles.fileName}>{visibleSelection?.name ?? 'Nenhum arquivo selecionado'}</div>
          <div className={styles.label}>Destino</div>
          <div className={styles.destination}>{destinationLabel}</div>
        </div>
        <Button variant="primary" icon={isRemote ? 'download' : 'upload'} onClick={transfer} disabled={!canTransfer}>
          {isRemote ? 'Baixar para o meu PC' : 'Enviar para o servidor'}
        </Button>
      </div>
      {actions.overlay}
    </aside>
  )
}
