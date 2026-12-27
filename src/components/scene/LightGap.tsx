import styles from './LightGap.module.css'

/**
 * Shown while a scene loads: a door that is open a crack, with the light of the
 * room behind it. It widens with --progress, which the scene sets on a parent.
 */
export function LightGap({ open }: { open: boolean }) {
  return (
    <>
      <noscript>
        <style>{'[data-gap]{display:none}'}</style>
      </noscript>
      <span className={styles.gap} data-gap={open ? 'open' : 'closed'} />
    </>
  )
}
