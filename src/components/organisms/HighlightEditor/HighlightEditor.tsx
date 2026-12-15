import { ANIMATION_CLASSES, HIGHLIGHT_COLORS, isValidPattern, ruleChipStyle, type HighlightAnimation, type HighlightBackground, type HighlightColorKey } from '../../../domain/highlight'
import { useHighlightStore } from '../../../store/highlightStore'
import { TextField } from '../../atoms/TextField/TextField'
import { FormField } from '../../molecules/FormField/FormField'
import { SegmentedControl } from '../../molecules/SegmentedControl/SegmentedControl'
import styles from './HighlightEditor.module.css'

const BACKGROUND_OPTIONS = [
  { value: 'none', label: 'Nenhum' },
  { value: 'soft', label: 'Suave' },
  { value: 'solid', label: 'Sólido' },
] as const

const ANIMATION_OPTIONS = [
  { value: 'none', label: 'Nenhuma' },
  { value: 'pulse', label: 'Pulsar' },
  { value: 'blink', label: 'Piscar' },
  { value: 'glow', label: 'Brilho' },
] as const

export function HighlightEditor() {
  const { rules, selectedId, patch } = useHighlightStore()
  const rule = rules.find((item) => item.id === selectedId)
  if (!rule) return null

  return (
    <section className={styles.card} aria-label="Editar regra">
      <div className={styles.top}>
        <h2 className={styles.name}>{rule.name}</h2>
        <span className={styles.sample}>
          <span className={ANIMATION_CLASSES[rule.animation]} style={ruleChipStyle(rule)}>
            {rule.sample}
          </span>
        </span>
      </div>
      <FormField label="Termos ou expressão regular">
        <TextField isMono value={rule.pattern} aria-invalid={!isValidPattern(rule.pattern)} onChange={(event) => patch(rule.id, { pattern: event.target.value })} />
      </FormField>
      <div className={styles.row}>
        <div className={styles.field}>
          <span className={styles.label}>Cor</span>
          <div role="group" aria-label="Cor do destaque" className={styles.swatches}>
            {(Object.keys(HIGHLIGHT_COLORS) as HighlightColorKey[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-label={`Cor ${HIGHLIGHT_COLORS[key].label}`}
                aria-pressed={rule.colorKey === key}
                className={styles.swatch}
                style={{ background: HIGHLIGHT_COLORS[key].hex, boxShadow: rule.colorKey === key ? `0 0 0 2px #1e1f23, 0 0 0 4px ${HIGHLIGHT_COLORS[key].hex}` : 'none' }}
                onClick={() => patch(rule.id, { colorKey: key })}
              />
            ))}
          </div>
        </div>
        <div className={styles.field}>
          <span className={styles.label}>Fundo</span>
          <SegmentedControl options={[...BACKGROUND_OPTIONS]} value={rule.background} onChange={(background: HighlightBackground) => patch(rule.id, { background })} ariaLabel="Fundo" size="sm" />
        </div>
      </div>
      <div className={styles.row}>
        <div className={styles.field}>
          <span className={styles.label}>Estilo</span>
          <div role="group" aria-label="Estilo do texto" className={styles.styles}>
            <button type="button" aria-pressed={rule.isBold} className={`${styles.styleToggle} ${rule.isBold ? styles.on : ''}`} style={{ fontWeight: 700 }} onClick={() => patch(rule.id, { isBold: !rule.isBold })}>
              Negrito
            </button>
            <button type="button" aria-pressed={rule.isUnderline} className={`${styles.styleToggle} ${rule.isUnderline ? styles.on : ''}`} style={{ textDecoration: 'underline' }} onClick={() => patch(rule.id, { isUnderline: !rule.isUnderline })}>
              Sublinhado
            </button>
          </div>
        </div>
        <div className={`${styles.field} ${styles.wide}`}>
          <span className={styles.label}>Animação</span>
          <SegmentedControl options={[...ANIMATION_OPTIONS]} value={rule.animation} onChange={(animation: HighlightAnimation) => patch(rule.id, { animation })} ariaLabel="Animação" size="sm" />
        </div>
      </div>
    </section>
  )
}
