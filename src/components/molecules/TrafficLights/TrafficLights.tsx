import { api } from '../../../api/client'
import styles from './TrafficLights.module.css'

export function TrafficLights() {
  return (
    <div className={styles.group}>
      <button type="button" aria-label="Fechar janela" className={`${styles.light} ${styles.close}`} onClick={() => void api.closeWindow()} />
      <button type="button" aria-label="Minimizar janela" className={`${styles.light} ${styles.minimize}`} onClick={() => void api.minimizeWindow()} />
      <button type="button" aria-label="Maximizar janela" className={`${styles.light} ${styles.maximize}`} onClick={() => void api.toggleMaximizeWindow()} />
    </div>
  )
}
