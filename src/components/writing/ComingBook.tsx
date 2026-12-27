import styles from './ComingBook.module.css'

/** A book without a title, as a promise */
export function ComingBook({ title, text }: { title: string; text: string }) {
  return (
    <section className={styles.section} aria-labelledby="books">
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.book}>
          <span className={styles.shadow} />
          <span className={styles.spine} />
          <span className={styles.pages} />
          <span className={styles.cover} />
        </div>
      </div>
      <div className={styles.text}>
        <h2 id="books">{title}</h2>
        <p>{text}</p>
      </div>
    </section>
  )
}
