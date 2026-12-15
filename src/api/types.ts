export type AuthMethod =
  | { kind: 'password' }
  | { kind: 'privateKey'; keyPath: string }
  | { kind: 'agent' }

export interface Server {
  id: string
  name: string
  host: string
  port: number
  username: string
  group: string
  auth: AuthMethod
  initialDir: string
  pinnedDirs: string[]
  lastAccess: number | null
}

export type ServerDraft = Omit<Server, 'id' | 'pinnedDirs' | 'lastAccess'> & { id?: string; pinnedDirs?: string[]; lastAccess?: number | null }

export interface FileEntry {
  name: string
  path: string
  isDir: boolean
  isHidden: boolean
  size: number
  modified: number | null
  permissions: string
}

export interface DirectoryListing {
  path: string
  entries: FileEntry[]
}

export interface TransferProgress {
  transferred: number
  total: number
}

export interface ConnectedSession {
  sessionId: string
  home: string
}
