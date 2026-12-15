import type { ReactNode } from 'react'
import { ANIMATION_CLASSES, ruleChipStyle } from '../../../domain/highlight'
import { useHighlightStore } from '../../../store/highlightStore'
import styles from './HighlightPreview.module.css'

const Prompt = () => (
  <>
    <span className={styles.user}>gabriel@api-prod-01</span>:<span className={styles.dir}>~</span>${' '}
  </>
)

export function HighlightPreview() {
  const rules = useHighlightStore((state) => state.rules)

  const mark = (ruleId: string, text: string): ReactNode => {
    const rule = rules.find((item) => item.id === ruleId)
    if (!rule?.isEnabled) return text
    return (
      <span className={ANIMATION_CLASSES[rule.animation]} style={ruleChipStyle(rule)}>
        {text}
      </span>
    )
  }

  return (
    <section className={styles.card} aria-label="Pré-visualização ao vivo">
      <div className={styles.header}>
        <span className={styles.dot} />
        <span className={styles.title}>Pré-visualização ao vivo</span>
        <span>Respeita “reduzir movimento” do sistema</span>
      </div>
      <div className={styles.screen}>
        <div>
          <Prompt />
          {mark('superuser', 'sudo')} systemctl status nginx
        </div>
        <div>
          <span className={styles.red}>●</span> nginx.service - A high performance web server
        </div>
        <div>
          {'   '}Active: {mark('service-failed', 'failed')} (Result: exit-code) since 09:21:44
        </div>
        <div>
          <Prompt />
          {mark('superuser', 'sudo')} tail -n 1 {mark('path', '/var/log/auth.log')}
        </div>
        <div>
          sshd[2211]: {mark('ssh-failure', 'Failed password for invalid user')} admin from {mark('ip-address', '203.0.113.45')}
        </div>
        <div>
          <Prompt />
          tail -n 2 {mark('path', '/var/log/nginx/error.log')}
        </div>
        <div>
          09:21:44 {mark('error', '[emerg]')} bind() to {mark('ip-address', '0.0.0.0')}:80 {mark('service-failed', 'failed')}
        </div>
        <div>
          open() {mark('path', '/var/www/html/index.php')} failed ({mark('denied', 'Permission denied')})
        </div>
        <div>
          <Prompt />
          {mark('destructive', 'rm -rf')} /var/cache/app/*
        </div>
        <div>
          [ 8841.2] {mark('out-of-memory', 'Out of memory: Killed process')} 2841 (java)
        </div>
        <div>
          09:22:01 {mark('warning', 'WARN')} disk usage at 91% on /var
        </div>
        <div>
          <Prompt />
          {mark('superuser', 'sudo')} systemctl status pagamentos
        </div>
        <div>
          {'   '}Active: {mark('service-up', 'active (running)')} since 18:24:10
        </div>
        <div>
          <Prompt />
          <span className={styles.cursor} />
        </div>
      </div>
    </section>
  )
}
