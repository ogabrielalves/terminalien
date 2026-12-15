import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import type { FileEntry } from '../../../api/types'
import type { SortKey } from '../../../domain/sort'
import { summarizeSelection } from '../../../domain/format'
import { useDirectory, type DirectorySource } from '../../../hooks/useDirectory'
import { useEntryActions } from '../../../hooks/useEntryActions'
import { useOpenInEditor } from '../../../hooks/useOpenInEditor'
import { Icon, type IconName } from '../../atoms/Icon/Icon'
import { IconButton } from '../../atoms/IconButton/IconButton'
import { FileListRow } from '../../molecules/FileListRow/FileListRow'
import { SortButton } from '../../molecules/SortButton/SortButton'
import { PathBar } from '../../molecules/PathBar/PathBar'
import styles from './FilePane.module.css'

interface FilePaneProps {
  title: string
  subtitle: string
  icon: IconName
  source: DirectorySource | null
  initialPath: string
  formatPath: (path: string) => string
  emptyNotice: string
  permissionsLabel: string
  onCollapse: () => void
  onSelectionChange: (entries: FileEntry[]) => void
}

const columnsFor = (permissionsLabel: string): [string, SortKey][] => [
  ['Nome', 'name'],
  ['Tamanho', 'size'],
  ['Modificado', 'modified'],
  [permissionsLabel, 'permissions'],
]

export function FilePane({ title, subtitle, icon, source, initialPath, formatPath, emptyNotice, permissionsLabel, onCollapse, onSelectionChange }: FilePaneProps) {
  const directory = useDirectory(source, initialPath)
  const columns = columnsFor(permissionsLabel)
  const openInEditor = useOpenInEditor({ sessionId: source?.sessionId ?? null, placeLabel: title, dirLabel: formatPath(directory.path) })
  const actions = useEntryActions({ sessionId: source?.sessionId ?? null, currentDir: directory.path, onChanged: directory.refresh, onError: directory.reportError })
  const [selectedPaths, setSelectedPaths] = useState<string[]>([])
  const selectedEntries = useMemo(() => directory.entries.filter((entry) => selectedPaths.includes(entry.path)), [directory.entries, selectedPaths])

  useEffect(() => setSelectedPaths([]), [directory.path])
  useEffect(() => onSelectionChange(selectedEntries), [selectedEntries, onSelectionChange])

  const select = (entry: FileEntry, event: MouseEvent) =>
    setSelectedPaths((current) =>
      event.ctrlKey || event.metaKey ? (current.includes(entry.path) ? current.filter((path) => path !== entry.path) : [...current, entry.path]) : [entry.path],
    )

  return (
    <div className={styles.pane}>
      <div className={styles.header}>
        <span className={styles.badge}>
          <Icon name={icon} />
        </span>
        <div className={styles.titles}>
          <div className={styles.title}>{title}</div>
          <div className={styles.subtitle}>{subtitle}</div>
        </div>
        <IconButton label={`Minimizar painel ${title}`} icon="minus" iconSize={16} strokeWidth={2} onClick={onCollapse} />
      </div>
      <PathBar path={formatPath(directory.path)} onBack={directory.goBack} canGoBack={directory.canGoBack} onNavigate={source ? directory.openDirectory : undefined} onUp={directory.goUp} canGoUp={directory.canGoUp} onRefresh={directory.refresh} onCreateFolder={source ? (name) => void directory.createFolder(name) : undefined} isCompact />
      <div className={styles.columns}>
        {columns.map(([label, key]) => (
          <SortButton key={key} label={label} isActive={directory.sort.key === key} direction={directory.sort.direction} onClick={() => directory.toggleSort(key)} />
        ))}
      </div>
      <div className={styles.rows} onContextMenu={source ? actions.openBackgroundMenu : undefined}>
        {!source && <p className={styles.notice}>{emptyNotice}</p>}
        {source && directory.error && <p className={styles.error}>{directory.error}</p>}
        {source && !directory.error && !directory.isLoading && directory.entries.length === 0 && <p className={styles.notice}>Pasta vazia.</p>}
        {directory.entries.map((entry) => (
          <FileListRow
            key={entry.path}
            entry={entry}
            isSelected={selectedPaths.includes(entry.path)}
            onClick={(event) => select(entry, event)}
            onDoubleClick={() => (entry.isDir ? directory.openDirectory(entry.path) : openInEditor(entry))}
            onContextMenu={(event) => actions.openEntryMenu(entry, event)}
          />
        ))}
      </div>
      <div className={styles.footer}>{summarizeSelection(selectedEntries) || `${directory.entries.length} itens`}</div>
      {actions.overlay}
    </div>
  )
}
