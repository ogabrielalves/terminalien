import type { HighlightRule } from './highlight'

type RuleInput = Omit<HighlightRule, 'isEnabled'> & { isEnabled?: boolean }

const rule = (input: RuleInput): HighlightRule => ({ isEnabled: true, ...input })

export const DEFAULT_HIGHLIGHT_RULES: HighlightRule[] = [
  rule({ id: 'error', group: 'Erros e alertas', name: 'Erros', pattern: 'ERROR|FATAL|CRITICAL|\\[emerg\\]', sample: 'ERROR', colorKey: 'red', background: 'soft', isBold: true, isUnderline: false, animation: 'pulse' }),
  rule({ id: 'warning', group: 'Erros e alertas', name: 'Avisos', pattern: 'WARN(ING)?', sample: 'WARN', colorKey: 'amber', background: 'none', isBold: true, isUnderline: false, animation: 'none' }),
  rule({ id: 'out-of-memory', group: 'Erros e alertas', name: 'Falta de memória', pattern: 'Out of memory|Killed process|OOM', sample: 'Out of memory', colorKey: 'red', background: 'solid', isBold: true, isUnderline: false, animation: 'blink' }),
  rule({ id: 'denied', group: 'Segurança', name: 'Acesso negado', pattern: 'Permission denied|Operation not permitted', sample: 'Permission denied', colorKey: 'red', background: 'none', isBold: false, isUnderline: true, animation: 'glow' }),
  rule({ id: 'ssh-failure', group: 'Segurança', name: 'Falha de login SSH', pattern: 'Failed password|Invalid user|authentication failure', sample: 'Failed password', colorKey: 'magenta', background: 'soft', isBold: true, isUnderline: false, animation: 'pulse' }),
  rule({ id: 'superuser', group: 'Segurança', name: 'Superusuário', pattern: 'sudo|root', sample: 'sudo', colorKey: 'orange', background: 'none', isBold: true, isUnderline: false, animation: 'none' }),
  rule({ id: 'destructive', group: 'Comandos perigosos', name: 'Comandos destrutivos', pattern: 'rm -rf|dd if=|mkfs|chmod -R 777', sample: 'rm -rf', colorKey: 'red', background: 'solid', isBold: true, isUnderline: false, animation: 'pulse' }),
  rule({ id: 'service-up', group: 'Sistema e rede', name: 'Serviço ativo', pattern: 'active \\(running\\)', sample: 'active (running)', colorKey: 'green', background: 'none', isBold: true, isUnderline: false, animation: 'none' }),
  rule({ id: 'service-failed', group: 'Sistema e rede', name: 'Serviço com falha', pattern: 'failed|inactive \\(dead\\)', sample: 'failed', colorKey: 'red', background: 'none', isBold: true, isUnderline: false, animation: 'none' }),
  rule({ id: 'ip-address', group: 'Sistema e rede', name: 'Endereços IP', pattern: '\\b\\d{1,3}(\\.\\d{1,3}){3}\\b', sample: '203.0.113.45', colorKey: 'cyan', background: 'none', isBold: false, isUnderline: true, animation: 'none' }),
  rule({ id: 'path', group: 'Sistema e rede', name: 'Caminhos', pattern: '/(etc|var|home|usr)/[\\w./-]+', sample: '/var/log', colorKey: 'blue', background: 'none', isBold: false, isUnderline: false, animation: 'none', isEnabled: false }),
]
