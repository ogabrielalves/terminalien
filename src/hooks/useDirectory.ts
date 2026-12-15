import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import type { FileEntry } from '../api/types'
import { errorMessage } from '../domain/errors'
import { joinPath, parentPath } from '../domain/paths'
import { DEFAULT_SORT, nextSort, sortEntries, type SortKey, type SortState } from '../domain/sort'
import { useTransfersStore } from '../store/transfersStore'
import { useWorkspaceStore } from '../store/workspaceStore'

export interface DirectorySource {
  key: string
  sessionId: string | null
}

interface DirectoryState {
  entries: FileEntry[]
  isLoading: boolean
  error: string | null
}

const EMPTY: DirectoryState = { entries: [], isLoading: false, error: null }

export function useDirectory(source: DirectorySource | null, initialPath: string) {
  const key = source?.key ?? ''
  const sessionId = source?.sessionId ?? null
  const storedPath = useWorkspaceStore((state) => state.locations[key])
  const history = useWorkspaceStore((state) => state.history[key])
  const setLocation = useWorkspaceStore((state) => state.setLocation)
  const navigate = useWorkspaceStore((state) => state.navigate)
  const goBackTo = useWorkspaceStore((state) => state.goBack)
  const completedTransfers = useTransfersStore((state) => state.completedCount)
  const [state, setState] = useState<DirectoryState>(EMPTY)
  const [reloadToken, setReloadToken] = useState(0)
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT)
  const path = storedPath ?? initialPath
  const hasSource = source !== null

  useEffect(() => {
    if (!hasSource || !path) return
    let isStale = false
    setState((current) => ({ ...current, isLoading: true, error: null }))
    const request = sessionId ? api.remoteList(sessionId, path) : api.localList(path)
    request.then(
      (listing) => {
        if (isStale) return
        setState({ entries: listing.entries, isLoading: false, error: null })
        if (listing.path !== path) setLocation(key, listing.path)
      },
      (error) => {
        if (!isStale) setState({ entries: [], isLoading: false, error: errorMessage(error) })
      },
    )
    return () => {
      isStale = true
    }
  }, [hasSource, key, sessionId, path, completedTransfers, reloadToken, setLocation])

  const parent = path ? parentPath(path) : path
  const canGoUp = parent !== path
  const canGoBack = (history?.length ?? 0) > 0
  const entries = useMemo(() => sortEntries(state.entries, sort), [state.entries, sort])

  const openDirectory = useCallback((target: string) => navigate(key, path, target), [key, path, navigate])
  const goUp = useCallback(() => canGoUp && navigate(key, path, parent), [key, path, parent, canGoUp, navigate])
  const goBack = useCallback(() => goBackTo(key), [key, goBackTo])
  const toggleSort = useCallback((sortKey: SortKey) => setSort((current) => nextSort(current, sortKey)), [])
  const refresh = useCallback(() => setReloadToken((token) => token + 1), [])

  const createFolder = useCallback(
    async (name: string) => {
      const target = joinPath(path, name)
      try {
        await (sessionId ? api.remoteCreateDir(sessionId, target) : api.localCreateDir(target))
        setReloadToken((token) => token + 1)
      } catch (error) {
        setState((current) => ({ ...current, error: errorMessage(error) }))
      }
    },
    [path, sessionId],
  )

  const reportError = useCallback((message: string) => setState((current) => ({ ...current, error: message })), [])

  return { path, isLoading: state.isLoading, error: state.error, entries, sort, toggleSort, canGoUp, canGoBack, openDirectory, goUp, goBack, refresh, createFolder, reportError }
}
