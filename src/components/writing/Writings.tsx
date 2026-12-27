import { RichText } from '@/components/text/RichText'
import { currentLocale } from '@/config/current-locale'
import { texts } from '@/texts'
import type { Category, Writing } from './load-writings'
import { Reader } from './Reader'
import styles from './Reader.module.css'

const categories: Category[] = ['flash-fiction', 'poem', 'essay', 'note']

/** All texts, sorted by what they are, prepared for the reader in the browser */
export async function Writings({ writings }: { writings: Writing[] }) {
  const t = texts[await currentLocale()].reader
  const sorted = categories.map((category) => ({
    category,
    members: writings.filter((writing) => writing.category === category)
  }))
  const inOrder = sorted.flatMap(({ members }) => members)

  return (
    <Reader
      label={t.label}
      groups={sorted.flatMap(({ category, members }) => {
        if (!members.length) return []
        const [one, several] = t.kinds[category]
        return [
          {
            heading: `${members.length} ${members.length === 1 ? one : several}`,
            entries: members.map((writing) => {
              const { id, title, year, body } = writing
              const next =
                inOrder[(inOrder.indexOf(writing) + 1) % inOrder.length] ??
                writing
              return {
                id,
                title: title.value,
                lang: title.lang,
                year,
                details: [one, year].filter(Boolean).join(', '),
                body: (
                  <div
                    className={category === 'poem' ? styles.poem : styles.prose}
                    lang={body.lang}
                  >
                    <RichText value={body.value} />
                  </div>
                ),
                next: { id: next.id, label: t.next(next.title.value) }
              }
            })
          }
        ]
      })}
    />
  )
}
