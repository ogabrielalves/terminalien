import { ANIMATION_LABELS, ruleChipStyle, ANIMATION_CLASSES } from '../../../domain/highlight'
import { useHighlightStore } from '../../../store/highlightStore'
import { Switch } from '../../atoms/Switch/Switch'
import styles from './HighlightRuleList.module.css'

export function HighlightRuleList() {
  const { rules, selectedId, select, toggle } = useHighlightStore()
  const activeCount = rules.filter((rule) => rule.isEnabled).length

  return (
    <section className={styles.card} aria-label="Regras de destaque">
      <div className={styles.header}>
        <span className={styles.title}>Regras</span>
        <span className={styles.count}>{activeCount} ativas</span>
      </div>
      <div className={styles.list}>
        {rules.map((rule, index) => (
          <div key={rule.id}>
            {rules[index - 1]?.group !== rule.group && <div className={styles.group}>{rule.group}</div>}
            <div className={`${styles.rule} ${rule.id === selectedId ? styles.selected : ''}`}>
              <button type="button" className={styles.select} aria-pressed={rule.id === selectedId} onClick={() => select(rule.id)}>
                <span className={styles.sample} style={{ opacity: rule.isEnabled ? 1 : 0.4 }}>
                  <span className={ANIMATION_CLASSES[rule.animation]} style={ruleChipStyle(rule)}>
                    {rule.sample}
                  </span>
                </span>
                <span className={styles.texts}>
                  <span className={styles.name}>{rule.name}</span>
                  <span className={styles.animation}>{ANIMATION_LABELS[rule.animation]}</span>
                </span>
              </button>
              <Switch checked={rule.isEnabled} label={`Ativar ${rule.name}`} onChange={() => toggle(rule.id)} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
