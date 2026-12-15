import { useMemo, useRef, useState, useEffect, type ChangeEvent, type KeyboardEvent, type SyntheticEvent } from 'react'
import { api } from '../../../api/client'
import { analyzeText, MARK_BACKGROUNDS, MARK_DOTS, suggestSelection, type Mark } from '../../../domain/editorSearch'
import { errorMessage } from '../../../domain/errors'
import { useEditorStore, type EditorFile } from '../../../store/editorStore'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import { IconButton } from '../../atoms/IconButton/IconButton'
import { ActionDialog } from '../../molecules/ActionDialog/ActionDialog'
import styles from './TextEditorDialog.module.css'

const ROW_HEIGHT = 21

type LoadState = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready' }

interface FindState {
  isOpen: boolean
  query: string
  isCase: boolean
  isRegex: boolean
  isFilter: boolean
  isRepeats: boolean
  index: number
  marks: Mark[]
  smart: string
}

const INITIAL_FIND: FindState = { isOpen: false, query: '', isCase: false, isRegex: false, isFilter: false, isRepeats: false, index: 0, marks: [], smart: '' }

const FIND_TOGGLES = [
  { label: 'Aa', title: 'Diferenciar maiúsculas de minúsculas', field: 'isCase' },
  { label: '.*', title: 'Expressão regular', field: 'isRegex' },
  { label: 'Filtrar', title: 'Mostrar só as linhas encontradas', field: 'isFilter' },
  { label: 'Repetidas', title: 'Destacar linhas repetidas (ignora a data e hora)', field: 'isRepeats' },
] as const

export function TextEditorDialog() {
  const file = useEditorStore((state) => state.file)
  return file ? <TextEditor key={`${file.sessionId}:${file.path}`} file={file} /> : null
}

function TextEditor({ file }: { file: EditorFile }) {
  const closeEditor = useEditorStore((state) => state.close)
  const scrollRef = useRef<HTMLDivElement>(null)
  const findInputRef = useRef<HTMLInputElement>(null)
  const [load, setLoad] = useState<LoadState>({ kind: 'loading' })
  const [text, setText] = useState('')
  const [original, setOriginal] = useState('')
  const [justSaved, setJustSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [find, setFind] = useState<FindState>(INITIAL_FIND)
  const [isConfirmingClose, setIsConfirmingClose] = useState(false)
  const isDirty = text !== original

  useEffect(() => {
    let isStale = false
    api.readTextFile(file.sessionId, file.path).then(
      (content) => {
        if (isStale) return
        setText(content)
        setOriginal(content)
        setLoad({ kind: 'ready' })
      },
      (error) => !isStale && setLoad({ kind: 'error', message: errorMessage(error) }),
    )
    return () => {
      isStale = true
    }
  }, [file.sessionId, file.path])

  const analysis = useMemo(
    () => analyzeText(text, { query: find.query, isRegex: find.isRegex, isCase: find.isCase, isSearching: find.isOpen, marks: find.marks, smart: find.smart, showRepeats: find.isRepeats, currentIndex: find.index }),
    [text, find],
  )
  const isFilterView = find.isOpen && find.isFilter && find.query !== '' && !analysis.isInvalid
  const rows = isFilterView ? analysis.rows.filter((row) => row.hasMatch) : analysis.rows
  const matchCount = analysis.matches.length
  const currentIndex = matchCount === 0 ? 0 : find.index % matchCount

  const patchFind = (patch: Partial<FindState>) => setFind((current) => ({ ...current, ...patch }))
  const scrollToLine = (line: number) => {
    const position = isFilterView ? rows.findIndex((row) => row.number === line + 1) : line
    if (scrollRef.current && position >= 0) scrollRef.current.scrollTop = Math.max(0, position * ROW_HEIGHT - 90)
  }

  const goTo = (delta: number) => {
    if (matchCount === 0) return
    const next = (currentIndex + delta + matchCount) % matchCount
    patchFind({ index: next })
    scrollToLine(analysis.matches[next].line)
  }

  const openFind = () => {
    patchFind({ isOpen: true })
    setTimeout(() => {
      findInputRef.current?.focus()
      findInputRef.current?.select()
    }, 0)
  }

  const requestClose = () => (isDirty ? setIsConfirmingClose(true) : closeEditor())

  const save = async () => {
    if (!isDirty) return
    try {
      await api.writeTextFile(file.sessionId, file.path, text)
      setOriginal(text)
      setJustSaved(true)
      setSaveError(null)
    } catch (error) {
      setSaveError(errorMessage(error))
    }
  }

  const changeQuery = (event: ChangeEvent<HTMLInputElement>) => {
    patchFind({ query: event.target.value, index: 0 })
  }

  const markAll = () => {
    const markText = find.query || find.smart
    if (!markText) return
    const isRegex = find.query ? find.isRegex : false
    if (find.marks.some((mark) => mark.text === markText && mark.isRegex === isRegex)) return
    patchFind({ marks: [...find.marks, { text: markText, isRegex, isCase: find.isCase, color: find.marks.length % MARK_BACKGROUNDS.length }] })
  }

  const updateSelection = (event: SyntheticEvent<HTMLTextAreaElement>) => {
    const area = event.currentTarget
    const smart = suggestSelection(area.value.slice(area.selectionStart, area.selectionEnd))
    if (smart !== find.smart) patchFind({ smart })
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase()
    const hasModifier = event.ctrlKey || event.metaKey
    if (hasModifier && key === 'f') {
      event.preventDefault()
      openFind()
    } else if (hasModifier && key === 's') {
      event.preventDefault()
      void save()
    } else if (key === 'escape') {
      if (find.isOpen) patchFind({ isOpen: false })
      else requestClose()
    } else if (key === 'enter' && (event.target as HTMLElement).getAttribute('data-role') === 'find-input') {
      event.preventDefault()
      goTo(event.shiftKey ? -1 : 1)
    }
  }

  const findLabel = analysis.isInvalid ? 'Regex inválida' : find.query ? (matchCount === 0 ? 'Sem resultados' : `${currentIndex + 1} de ${matchCount}`) : ''

  return (
    <div role="dialog" aria-modal="true" aria-label="Editor de texto" className={styles.backdrop} onKeyDown={onKeyDown}>
      <div className={styles.dialog}>
        <div className={styles.header}>
          <span className={styles.fileIcon}>
            <Icon name="file" size={18} strokeWidth={1.6} color="#9a9ca4" />
          </span>
          <div className={styles.titles}>
            <div className={styles.name}>
              <span className={styles.nameText}>{file.name}</span>
              {isDirty && <span className={styles.dirtyDot} title="Alterações não salvas" aria-label="Alterações não salvas" />}
            </div>
            <div className={styles.place}>
              {file.placeLabel} · {file.dirLabel}
            </div>
          </div>
          <button type="button" className={styles.findButton} aria-label="Localizar (Ctrl+F)" title="Localizar (Ctrl+F)" onClick={openFind}>
            <Icon name="search" size={15} strokeWidth={1.8} />
            Localizar
          </button>
          <IconButton label="Fechar editor" icon="close" strokeWidth={2} onClick={requestClose} />
        </div>
        {find.isOpen && (
          <div className={styles.findBar}>
            <div className={styles.findRow}>
              <label className={`${styles.findField} ${analysis.isInvalid ? styles.invalid : ''}`}>
                <Icon name="search" size={15} strokeWidth={1.8} />
                <input ref={findInputRef} data-role="find-input" type="text" value={find.query} onChange={changeQuery} placeholder="Localizar no arquivo" aria-label="Localizar no arquivo" spellCheck={false} />
                <span className={styles.findLabel}>{findLabel}</span>
              </label>
              <button type="button" className={styles.squareButton} aria-label="Resultado anterior (Shift+Enter)" title="Anterior (Shift+Enter)" onClick={() => goTo(-1)}>
                <Icon name="chevronUp" size={15} strokeWidth={2} />
              </button>
              <button type="button" className={styles.squareButton} aria-label="Próximo resultado (Enter)" title="Próximo (Enter)" onClick={() => goTo(1)}>
                <Icon name="chevronDown" size={15} strokeWidth={2} />
              </button>
              {FIND_TOGGLES.map((toggle) => (
                <button
                  key={toggle.field}
                  type="button"
                  aria-pressed={find[toggle.field]}
                  title={toggle.title}
                  className={`${styles.toggle} ${find[toggle.field] ? styles.toggleOn : ''}`}
                  onClick={() => patchFind({ [toggle.field]: !find[toggle.field], index: 0 })}
                >
                  {toggle.label}
                </button>
              ))}
              <button type="button" className={styles.markAll} title="Marcar todas as ocorrências com uma cor" onClick={markAll}>
                Marcar tudo
              </button>
              <button type="button" className={`${styles.squareButton} ${styles.borderless}`} aria-label="Fechar busca (Esc)" title="Fechar busca (Esc)" onClick={() => patchFind({ isOpen: false })}>
                <Icon name="close" size={14} strokeWidth={2} />
              </button>
            </div>
            {find.marks.length > 0 && (
              <div className={styles.marks}>
                <span className={styles.marksLabel}>Marcações</span>
                {find.marks.map((mark, index) => (
                  <span key={`${mark.text}:${mark.isRegex}`} className={styles.markChip}>
                    <span className={styles.markDot} style={{ background: MARK_DOTS[mark.color % MARK_DOTS.length] }} />
                    <span className={styles.markText}>{mark.text}</span>
                    <span className={styles.markCount}>{analysis.markCounts[index]}</span>
                    <button type="button" aria-label="Remover marcação" className={styles.markRemove} onClick={() => patchFind({ marks: find.marks.filter((_, markIndex) => markIndex !== index) })}>
                      <Icon name="close" size={11} strokeWidth={2.4} />
                    </button>
                  </span>
                ))}
                <button type="button" className={styles.clearMarks} onClick={() => patchFind({ marks: [] })}>
                  Limpar marcações
                </button>
              </div>
            )}
          </div>
        )}
        <div ref={scrollRef} className={styles.scroll}>
          {load.kind === 'loading' && <div className={styles.notice}>Abrindo arquivo…</div>}
          {load.kind === 'error' && (
            <div className={styles.notice} role="alert">
              {load.message}
            </div>
          )}
          {load.kind === 'ready' && (
            <div className={styles.canvas}>
              <div className={styles.lines}>
                {rows.map((row) => (
                  <div key={row.number} className={styles.line} style={{ background: row.isRepeated ? 'rgba(251,191,36,0.13)' : 'transparent' }}>
                    <span className={styles.gutter} style={{ color: row.isRepeated ? '#fbbf24' : '#7a7c85' }}>
                      {row.number}
                    </span>
                    <span className={styles.content}>
                      {row.segments.map((segment, index) => (
                        <span key={index} style={{ background: segment.background, color: segment.color }}>
                          {segment.text}
                        </span>
                      ))}
                    </span>
                    {row.isRepeated && <span className={styles.badge}>×{row.repeatCount}</span>}
                  </div>
                ))}
              </div>
              {!isFilterView && (
                <textarea
                  className={styles.textarea}
                  aria-label="Conteúdo do arquivo"
                  spellCheck={false}
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value)
                    setJustSaved(false)
                  }}
                  onSelect={updateSelection}
                />
              )}
            </div>
          )}
        </div>
        <div className={styles.footer}>
          <span className={styles.stats}>
            {analysis.lineCount} linhas · {text.length} caracteres
          </span>
          {isFilterView && (
            <span className={styles.filterInfo}>
              {rows.length} de {analysis.lineCount} linhas · somente leitura
            </span>
          )}
          {find.smart && (
            <span className={styles.smartInfo}>
              “{find.smart}”: {analysis.smartTotal} ocorrências
            </span>
          )}
          {isDirty && <span className={styles.dirty}>Alterações não salvas</span>}
          {justSaved && !isDirty && <span className={styles.saved}>Salvo</span>}
          {saveError && (
            <span className={styles.saveError} role="alert">
              {saveError}
            </span>
          )}
          <span className={styles.spacer} />
          <span className={styles.hint}>Ctrl+F localizar · Ctrl+S salvar</span>
          <Button onClick={requestClose}>Fechar</Button>
          <Button variant="primary" onClick={() => void save()} disabled={!isDirty}>
            Salvar
          </Button>
        </div>
      </div>
      {isConfirmingClose && (
        <ActionDialog
          title="Descartar alterações?"
          message={`Você editou ${file.name} e não salvou. Fechar agora descarta as alterações.`}
          confirmLabel="Descartar"
          isDanger
          onConfirm={closeEditor}
          onCancel={() => setIsConfirmingClose(false)}
        />
      )}
    </div>
  )
}
