import { FitAddon } from '@xterm/addon-fit'
import { Terminal } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { api } from '../../../api/client'
import { formatServerAddress } from '../../../domain/servers'
import { isShortcutKey } from '../../../hooks/useShortcuts'
import { useHighlightStore } from '../../../store/highlightStore'
import { useServersStore } from '../../../store/serversStore'
import type { Tab } from '../../../store/workspaceStore'
import { StatusDot } from '../../atoms/StatusDot/StatusDot'
import { ContextMenu } from '../../molecules/ContextMenu/ContextMenu'
import { TERMINAL_BACKGROUND, attachHighlights, type HighlightableTerminal } from './terminalHighlights'
import styles from './TerminalView.module.css'

const PING_INTERVAL_MS = 5000

const TERMINAL_THEME = {
  background: TERMINAL_BACKGROUND,
  foreground: '#d5d7db',
  cursor: '#d5d7db',
  cursorAccent: TERMINAL_BACKGROUND,
  selectionBackground: 'rgba(123,167,255,0.3)',
  black: '#1e1f23',
  red: '#f87171',
  green: '#7ee0a0',
  yellow: '#fbbf24',
  blue: '#7ba7ff',
  magenta: '#e879f9',
  cyan: '#6ec9e8',
  white: '#d5d7db',
  brightBlack: '#8e9098',
  brightRed: '#fca5a5',
  brightGreen: '#4ade80',
  brightYellow: '#fcd34d',
  brightBlue: '#a5c3ff',
  brightMagenta: '#f0abfc',
  brightCyan: '#5fd4e8',
  brightWhite: '#f6f6f8',
}

const SHORTCUT_HINTS = ['Ctrl+B servidores', 'Ctrl+J arquivos', 'Ctrl+Shift+F foco']

interface TerminalViewProps {
  tab: Tab
  isActive: boolean
}

export function TerminalView({ tab, isActive }: TerminalViewProps) {
  const server = useServersStore((state) => state.servers.find((item) => item.id === tab.serverId))
  const rules = useHighlightStore((state) => state.rules)
  const rulesRef = useRef(rules)
  rulesRef.current = rules
  const hostRef = useRef<HTMLDivElement>(null)
  const terminalRef = useRef<Terminal | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const [latency, setLatency] = useState<number | null>(null)
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number; hasSelection: boolean } | null>(null)
  const closeMenu = useCallback(() => setMenuPosition(null), [])
  const sessionId = tab.sessionId

  useEffect(() => {
    const host = hostRef.current
    if (!sessionId || !host) return
    const terminal = new Terminal({
      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      fontSize: 13,
      lineHeight: 1.65,
      cursorStyle: 'block',
      scrollback: 5000,
      allowProposedApi: true,
      theme: TERMINAL_THEME,
    })
    const fit = new FitAddon()
    terminal.loadAddon(fit)
    terminal.open(host)
    fit.fit()
    terminal.attachCustomKeyEventHandler((event) => !isShortcutKey(event))
    terminalRef.current = terminal
    fitRef.current = fit

    const highlights = attachHighlights(terminal as unknown as HighlightableTerminal, () => rulesRef.current)
    const input = terminal.onData((data) => void api.shellWrite(sessionId, data))
    const resize = terminal.onResize(({ cols, rows }) => void api.shellResize(sessionId, cols, rows))
    const observer = new ResizeObserver(() => fit.fit())
    observer.observe(host)
    void api.openShell(sessionId, terminal.cols, terminal.rows, (bytes) => terminal.write(bytes, highlights.scan))

    return () => {
      observer.disconnect()
      input.dispose()
      resize.dispose()
      highlights.dispose()
      terminal.dispose()
      terminalRef.current = null
      fitRef.current = null
    }
  }, [sessionId])

  useEffect(() => {
    if (tab.status === 'closed') terminalRef.current?.write('\r\n\x1b[90m[sessão encerrada]\x1b[0m\r\n')
  }, [tab.status])

  useEffect(() => {
    if (!isActive || !sessionId) return
    fitRef.current?.fit()
    terminalRef.current?.focus()
    const measure = () => void api.pingSession(sessionId).then(setLatency, () => setLatency(null))
    measure()
    const timer = setInterval(measure, PING_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [isActive, sessionId])

  const openMenu = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setMenuPosition({ x: event.clientX, y: event.clientY, hasSelection: terminalRef.current?.hasSelection() ?? false })
  }

  const copySelection = () => {
    const text = terminalRef.current?.getSelection()
    if (!text) return
    void navigator.clipboard.writeText(text).catch(() => undefined)
    terminalRef.current?.clearSelection()
  }

  const pasteClipboard = () => {
    const terminal = terminalRef.current
    void navigator.clipboard.readText().then((text) => {
      if (text) terminal?.paste(text)
      terminal?.focus()
    }, () => undefined)
  }

  const address = server ? formatServerAddress(server, true) : tab.title
  const isConnected = tab.status === 'connected'

  return (
    <div className={`${styles.view} ${isActive ? '' : styles.hidden}`}>
      <div className={styles.screen} onContextMenu={sessionId ? openMenu : undefined}>
        {sessionId ? (
          <div ref={hostRef} className={styles.host} />
        ) : (
          <div className={tab.status === 'error' ? styles.error : styles.notice}>{tab.status === 'error' ? tab.error : `Conectando a ${address}…`}</div>
        )}
      </div>
      <div className={styles.statusBar}>
        <span className={styles.connection}>
          <StatusDot state={isConnected ? 'online' : tab.status === 'connecting' ? 'connecting' : 'offline'} size={7} />
          {isConnected ? `Conectado a ${address}` : tab.status === 'closed' ? 'Sessão encerrada' : tab.status === 'error' ? 'Falha na conexão' : 'Conectando…'}
        </span>
        <span className={styles.spacer} />
        {SHORTCUT_HINTS.map((hint) => (
          <span key={hint}>{hint}</span>
        ))}
        {latency !== null && <span>{latency} ms</span>}
      </div>
      {menuPosition && (
        <ContextMenu
          x={menuPosition.x}
          y={menuPosition.y}
          onClose={closeMenu}
          items={[
            { label: 'Copiar', onSelect: copySelection, isDisabled: !menuPosition.hasSelection },
            { label: 'Colar', onSelect: pasteClipboard },
          ]}
        />
      )}
    </div>
  )
}
