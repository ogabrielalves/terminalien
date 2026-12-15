import { useHighlightStore } from '../../../store/highlightStore'
import { Button } from '../../atoms/Button/Button'
import { HighlightEditor } from '../../organisms/HighlightEditor/HighlightEditor'
import { HighlightPreview } from '../../organisms/HighlightPreview/HighlightPreview'
import { HighlightRuleList } from '../../organisms/HighlightRuleList/HighlightRuleList'
import styles from './HighlightsPage.module.css'

export function HighlightsPage() {
  const add = useHighlightStore((state) => state.add)

  return (
    <>
      <header className={styles.header} data-tauri-drag-region>
        <div className={styles.titles}>
          <h1>Destaques do terminal</h1>
          <div className={styles.subtitle}>Palavras e padrões que ganham cor, estilo ou animação na saída do terminal.</div>
        </div>
        <Button variant="primary" icon="plus" onClick={add}>
          Novo destaque
        </Button>
      </header>
      <div className={styles.body}>
        <HighlightRuleList />
        <div className={styles.column}>
          <HighlightEditor />
          <HighlightPreview />
        </div>
      </div>
    </>
  )
}
