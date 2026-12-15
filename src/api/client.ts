import { Channel, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { open } from '@tauri-apps/plugin-dialog'
import type { ConnectedSession, DirectoryListing, Server, ServerDraft, TransferProgress } from './types'

interface DownloadRequest {
  sessionId: string
  transferId: string
  remotePath: string
  localDir: string
}

interface UploadRequest {
  sessionId: string
  transferId: string
  localPath: string
  remoteDir: string
}

const progressChannel = (onProgress: (progress: TransferProgress) => void) => {
  const channel = new Channel<TransferProgress>()
  channel.onmessage = onProgress
  return channel
}

export const api = {
  listServers: () => invoke<Server[]>('list_servers'),
  saveServer: (server: ServerDraft, secret?: string) => invoke<Server>('save_server', { server, secret }),
  deleteServer: (id: string) => invoke<void>('delete_server', { id }),
  forgetServerSecret: (id: string) => invoke<void>('forget_server_secret', { id }),
  probeServer: (host: string, port: number) => invoke<number>('probe_server', { host, port }),
  testConnection: (server: ServerDraft, secret?: string) => invoke<number>('test_connection', { server, secret }),

  connectServer: (id: string) => invoke<ConnectedSession>('connect_server', { id }),
  disconnectSession: (sessionId: string) => invoke<void>('disconnect_session', { sessionId }),
  pingSession: (sessionId: string) => invoke<number>('ping_session', { sessionId }),

  openShell: async (sessionId: string, columns: number, rows: number, onData: (bytes: Uint8Array) => void) => {
    const onOutput = new Channel<ArrayBuffer | number[]>()
    onOutput.onmessage = (message) => onData(new Uint8Array(message))
    await invoke<void>('open_shell', { sessionId, columns, rows, onOutput })
  },
  shellWrite: (sessionId: string, data: string) => invoke<void>('shell_write', { sessionId, data }),
  shellResize: (sessionId: string, columns: number, rows: number) => invoke<void>('shell_resize', { sessionId, columns, rows }),
  onShellClosed: (handler: (sessionId: string) => void) => listen<string>('shell-closed', (event) => handler(event.payload)),

  remoteList: (sessionId: string, path: string) => invoke<DirectoryListing>('remote_list', { sessionId, path }),
  remoteCreateDir: (sessionId: string, path: string) => invoke<void>('remote_create_dir', { sessionId, path }),
  localList: (path: string) => invoke<DirectoryListing>('local_list', { path }),
  localCreateDir: (path: string) => invoke<void>('local_create_dir', { path }),
  remoteRename: (sessionId: string, path: string, newName: string) => invoke<void>('remote_rename', { sessionId, path, newName }),
  remoteDelete: (sessionId: string, path: string, isDir: boolean) => invoke<void>('remote_delete', { sessionId, path, isDir }),
  remoteCopy: (sessionId: string, path: string, destinationDir: string) => invoke<void>('remote_copy', { sessionId, path, destinationDir }),
  localRename: (path: string, newName: string) => invoke<void>('local_rename', { path, newName }),
  localDelete: (path: string, isDir: boolean) => invoke<void>('local_delete', { path, isDir }),
  localCopy: (path: string, destinationDir: string) => invoke<void>('local_copy', { path, destinationDir }),
  readTextFile: (sessionId: string | null, path: string) => invoke<string>('read_text_file', { sessionId, path }),
  writeTextFile: (sessionId: string | null, path: string, content: string) => invoke<void>('write_text_file', { sessionId, path, content }),
  localHome: () => invoke<string>('local_home'),

  downloadFile: (request: DownloadRequest, onProgress: (progress: TransferProgress) => void) =>
    invoke<void>('download_file', { ...request, onProgress: progressChannel(onProgress) }),
  uploadFile: (request: UploadRequest, onProgress: (progress: TransferProgress) => void) =>
    invoke<void>('upload_file', { ...request, onProgress: progressChannel(onProgress) }),
  cancelTransfer: (transferId: string) => invoke<void>('cancel_transfer', { transferId }),

  pickKeyFile: async () => {
    const home = await invoke<string>('local_home')
    const selected = await open({ multiple: false, directory: false, defaultPath: `${home}/.ssh` })
    return typeof selected === 'string' ? selected : null
  },

  closeWindow: () => getCurrentWindow().close(),
  minimizeWindow: () => getCurrentWindow().minimize(),
  toggleMaximizeWindow: () => getCurrentWindow().toggleMaximize(),
}
