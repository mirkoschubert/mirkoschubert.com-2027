import Link from 'next/link'
import type { CSSProperties } from 'react'
import styles from '@/components/about/About.module.css'
import { Lights } from '@/components/about/Lights'
import {
  lightsOf,
  loadAbout,
  loadTimeline
} from '@/components/about/load-about'
import { Timeline } from '@/components/about/Timeline'
import { Footer } from '@/components/frame/Footer'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { RichText } from '@/components/text/RichText'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { about } from '@/config/pages'
import { texts } from '@/texts'

export const generateMetadata = () => pageMetadata(about)

export default async function AboutPage() {
  const locale = await currentLocale()
  const t = texts[locale]
  const { intro, bio, roles, tools } = await loadAbout()
  const timeline = await loadTimeline(roles)
  const { label, portrait, all, one } = t.lights

  return (
    <Frame page={about}>
      <Header page={about} />
      <main id="content" tabIndex={-1}>
        <noscript>
          <style>{'[data-scripted]{display:none!important}'}</style>
        </noscript>
        <Lights
          title={about.name[locale]}
          intro={intro}
          roles={lightsOf(roles)}
          texts={{ label, portrait, all, one }}
        >
          <h1>{about.name[locale]}</h1>
        </Lights>

        {bio && (
          <section
            className={`${styles.section} ${styles.bio}`}
            aria-labelledby="bio"
          >
            <h2 id="bio">{t.about.bio}</h2>
            <div lang={bio.lang}>
              <RichText value={bio.value} />
            </div>
          </section>
        )}

        <section className={styles.section} aria-labelledby="timeline">
          <div className={styles.head}>
            <h2 id="timeline">{t.about.timeline}</h2>
            <p>{t.about.timelineHint}</p>
          </div>
          <Timeline {...timeline} />
        </section>

        <section className={styles.section} aria-labelledby="skills">
          <h2 id="skills">{t.about.skills}</h2>
          <ul className={styles.skills}>
            {roles.map(({ id, room, href, color, skills }) => (
              <li key={id} style={{ '--accent': color } as CSSProperties}>
                <h3>
                  <Link href={href}>{room}</Link>
                </h3>
                <ul>
                  {skills.map(({ id, value, lang }) => (
                    <li key={id} lang={lang}>
                      {value}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="tools">
          <h2 id="tools">{t.about.tools}</h2>
          <div className={styles.tools}>
            {tools.map(({ id, name, items }) => (
              <div key={id}>
                <h3 lang={name.lang}>{name.value}</h3>
                <ul>
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer page={about} />
    </Frame>
  )
}
