import { useState } from 'react'
import { IconButton } from '../../atoms/IconButton/IconButton'
import styles from './PathBar.module.css'

interface PathBarProps {
  path: string
  onRefresh?: () => void
  onBack?: () => void
  canGoBack?: boolean
  onUp?: () => void
  canGoUp?: boolean
  onCreateFolder?: (name: string) => void
  onNavigate?: (path: string) => void
  isCompact?: boolean
}

export function PathBar({ path, onRefresh, onBack, canGoBack = true, onUp, canGoUp = true, onCreateFolder, onNavigate, isCompact = false }: PathBarProps) {
  const [folderName, setFolderName] = useState<string | null>(null)
  const [pathDraft, setPathDraft] = useState<string | null>(null)
  const buttonSize = isCompact ? 28 : 26
  const navigationSize = isCompact ? 28 : 26

  const submitFolder = () => {
    const name = folderName?.trim()
    if (name) onCreateFolder?.(name)
    setFolderName(null)
  }

  const submitPath = () => {
    const target = pathDraft?.trim()
    if (target && target !== path) onNavigate?.(target)
    setPathDraft(null)
  }

  const pathView = onNavigate ? (
    <button type="button" className={`${styles.path} ${styles.editable}`} title={path} aria-label="Editar caminho" onClick={() => setPathDraft(path)}>
      {path}
    </button>
  ) : (
    <span className={styles.path} title={path}>
      {path}
    </span>
  )

  return (
    <div className={`${styles.bar} ${isCompact ? styles.compact : ''}`}>
      {onBack && <IconButton label="Voltar para a pasta anterior" icon="chevronLeft" size={navigationSize} iconSize={isCompact ? 16 : 15} radius={6} strokeWidth={1.9} disabled={!canGoBack} onClick={onBack} />}
      {onUp && <IconButton label="Subir uma pasta" icon="chevronUp" size={navigationSize} iconSize={isCompact ? 16 : 15} radius={6} strokeWidth={1.9} disabled={!canGoUp} onClick={onUp} />}
      {pathDraft !== null ? (
        <input
          autoFocus
          className={styles.nameInput}
          aria-label="Caminho da pasta"
          spellCheck={false}
          value={pathDraft}
          onChange={(event) => setPathDraft(event.target.value)}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submitPath()
            if (event.key === 'Escape') setPathDraft(null)
          }}
          onBlur={() => setPathDraft(null)}
        />
      ) : folderName === null ? (
        pathView
      ) : (
        <input
          autoFocus
          className={styles.nameInput}
          aria-label="Nome da nova pasta"
          placeholder="Nome da nova pasta"
          value={folderName}
          onChange={(event) => setFolderName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submitFolder()
            if (event.key === 'Escape') setFolderName(null)
          }}
          onBlur={() => setFolderName(null)}
        />
      )}
      {onCreateFolder && <IconButton label="Nova pasta" icon="folderPlus" size={buttonSize} iconSize={15} radius={6} onClick={() => setFolderName('')} />}
      {onRefresh && <IconButton label="Atualizar" icon="refresh" size={buttonSize} iconSize={15} radius={6} onClick={onRefresh} />}
    </div>
  )
}
