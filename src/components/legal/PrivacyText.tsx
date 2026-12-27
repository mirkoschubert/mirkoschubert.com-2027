import { ExternalLink } from '@/components/text/ExternalLink'
import { contact } from '@/config/pages'
import type { Locale } from '@/config/locales'
import { Address } from './LegalNoticeText'
import { Section } from './LegalPage'

const mail = <a href={`mailto:${contact.email}`}>{contact.email}</a>
const vercel = (
  <ExternalLink href="https://vercel.com/legal/privacy-notice">
    vercel.com/legal/privacy-notice
  </ExternalLink>
)
const databricks = (
  <ExternalLink href="https://www.databricks.com/legal/privacynotice">
    databricks.com/legal/privacynotice
  </ExternalLink>
)
const sanity = (
  <ExternalLink href="https://www.sanity.io/legal/privacy">
    sanity.io/legal/privacy
  </ExternalLink>
)
const authority = (
  <ExternalLink href="https://datenschutz-hamburg.de">
    datenschutz-hamburg.de
  </ExternalLink>
)

const German = () => (
  <>
    <Section title="Kurz gesagt">
      <ul>
        <li>Diese Website setzt keine Cookies und zeigt keine Werbung.</li>
        <li>
          Schriften, Bilder und Musik kommen von dieser Website selbst, nicht
          von Google oder anderen Diensten.
        </li>
        <li>
          Ich zähle mit einer eigenen Statistik, welche Seiten aufgerufen
          werden. Deine IP-Adresse speichert sie nicht.
        </li>
        <li>Es gibt kein Formular, kein Konto und keinen Newsletter.</li>
      </ul>
    </Section>
    <Section title="Verantwortlicher">
      <Address country="Deutschland" />
      <p>E-Mail: {mail}</p>
    </Section>
    <Section title="Aufruf der Website">
      <p>
        Die Website liegt bei Vercel Inc., 440 N Barranca Avenue #4133, Covina,
        CA 91723, USA. Damit eine Seite bei dir ankommt, verarbeitet Vercel in
        meinem Auftrag deine IP-Adresse, die aufgerufene Adresse, den Zeitpunkt
        und die Kennung deines Browsers.
      </p>
      <p>
        Ein Teil davon landet in Protokollen. Sie helfen mir, Fehler zu finden
        und Angriffe abzuwehren. Ich kann sie höchstens 30 Tage lang einsehen.
        Mehr zu Vercel steht unter {vercel}.
      </p>
      <p>
        Rechtsgrundlage ist Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;f DSGVO. Mein
        berechtigtes Interesse ist eine Website, die zuverlässig und sicher
        läuft.
      </p>
    </Section>
    <Section title="Statistik mit Umami">
      <p>
        Mit Umami sehe ich, welche Seiten wie oft aufgerufen werden. Ich
        betreibe das Programm selbst. Es läuft ebenfalls bei Vercel. Die
        Datenbank liegt bei Neon in Frankfurt am Main. Neon gehört zu
        Databricks, Inc., One Sansome Street, Suite 2900, San Francisco, CA
        94104, USA. Beide verarbeiten die Daten nur in meinem Auftrag. Mehr zu
        Neon steht unter {databricks}.
      </p>
      <p>Gespeichert werden:</p>
      <ul>
        <li>die aufgerufene Seite, ihr Titel und der Zeitpunkt</li>
        <li>die Seite, von der du kommst</li>
        <li>Browser, Betriebssystem, Art des Geräts und Bildschirmgröße</li>
        <li>die Sprache deines Browsers und dein ungefährer Standort</li>
      </ul>
      <p>
        Umami setzt keine Cookies und legt nichts auf deinem Gerät ab. Damit
        mehrere Aufrufe als ein Besuch zählen, berechnet es aus deiner
        IP-Adresse, der Kennung deines Browsers und einem wechselnden
        Zufallswert eine Kennung. Auch der ungefähre Standort wird aus der
        IP-Adresse abgeleitet. Die IP-Adresse selbst wird dabei nicht in der
        Statistik gespeichert. Der Zufallswert wechselt jeden Monat, danach
        erkennt Umami dich nicht wieder.
      </p>
      <p>
        Rechtsgrundlage ist Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;f DSGVO. Mein
        berechtigtes Interesse ist zu wissen, was auf der Website gelesen und
        gehört wird. Ich speichere die Zahlen, solange ich die Statistik für
        diese Website führe. Bietet dein Browser die Einstellung &quot;Do Not
        Track&quot; an und du schaltest sie ein, zählt Umami dich nicht mit.
      </p>
    </Section>
    <Section title="Inhalte aus Sanity">
      <p>
        Texte, Bilder und Musik verwalte ich mit Sanity, einem Redaktionssystem
        von Sanity AS, Trondheimsveien 2K, 0560 Oslo, Norwegen, und Sanity US
        Inc., 351 California Street, Suite 650, San Francisco, CA 94104, USA.
        Mehr zu Sanity steht unter {sanity}.
      </p>
      <p>
        <strong>Daten von Besuchern gehen nicht an Sanity.</strong> Mein Server
        holt die Inhalte dort ab und gibt sie an dich weiter, auch jedes Bild
        und jeden Titel. Dein Browser spricht nicht mit Sanity, und Sanity
        erfährt deine IP-Adresse nicht.
      </p>
      <p>
        Einzige Ausnahme ist mein Arbeitsbereich unter <code>/studio</code>.
        Dort pflege ich die Inhalte, für Besucher ist er nicht gedacht. Rufst du
        ihn trotzdem auf, verbindet sich dein Browser direkt mit Sanity.
      </p>
    </Section>
    <Section title="Schriften">
      <p>
        Alle Schriften liegen auf dem Server dieser Website. Es gibt keine
        Verbindung zu Google Fonts.
      </p>
    </Section>
    <Section title="Speicher in deinem Browser">
      <p>
        Benutzt du den Lichtschalter, merkt sich dein Browser im Local Storage,
        ob das Licht an oder aus ist. Dort steht nur <code>on</code> oder{' '}
        <code>off</code>. Wechselst du die Sprache, reicht die Website die Wahl
        an die andere Domain weiter.
      </p>
      <p>
        Das ist nötig, damit der Schalter tut, was du von ihm erwartest (§25
        Abs.&nbsp;2 Nr.&nbsp;2 TDDDG). Du kannst den Eintrag jederzeit in deinem
        Browser löschen.
      </p>
    </Section>
    <Section title="E-Mail und Telefon">
      <p>
        Schreibst du mir oder rufst du mich an, verwende ich deine Angaben, um
        dir zu antworten. Geht es um einen Auftrag, ist die Rechtsgrundlage
        Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;b DSGVO, sonst Art.&nbsp;6 Abs.&nbsp;1
        lit.&nbsp;f DSGVO. Mein berechtigtes Interesse ist dann, deine Anfrage
        zu beantworten.
      </p>
      <p>
        Ich lösche die Nachrichten, wenn ich sie nicht mehr brauche und kein
        Gesetz verlangt, dass ich sie aufbewahre.
      </p>
    </Section>
    <Section title="Links zu anderen Websites">
      <p>
        Links zu Streaming-Diensten, Artikeln oder Projekten sind einfache
        Links. Erst wenn du einen anklickst, erfährt die andere Website von dir.
        Ab da gilt deren Datenschutzerklärung.
      </p>
    </Section>
    <Section title="Daten in den USA">
      <p>
        Vercel und Databricks sitzen in den USA. Beide sind nach dem EU-U.S.
        Data Privacy Framework zertifiziert. Dafür hat die EU-Kommission ein
        angemessenes Schutzniveau festgestellt (Art.&nbsp;45 DSGVO). Zusätzlich
        gelten Standardvertragsklauseln der EU (Art.&nbsp;46 DSGVO).
      </p>
      <p>
        Die Statistik selbst ist in Frankfurt gespeichert. Weil beide Firmen aus
        den USA kommen, kann US-Recht wie der CLOUD Act trotzdem für sie gelten.
      </p>
    </Section>
    <Section title="Deine Rechte">
      <p>Du hast das Recht auf:</p>
      <ul>
        <li>Auskunft über deine Daten (Art.&nbsp;15 DSGVO)</li>
        <li>Berichtigung (Art.&nbsp;16 DSGVO)</li>
        <li>Löschung (Art.&nbsp;17 DSGVO)</li>
        <li>Einschränkung der Verarbeitung (Art.&nbsp;18 DSGVO)</li>
        <li>Übertragbarkeit deiner Daten (Art.&nbsp;20 DSGVO)</li>
      </ul>
      <p>
        <strong>
          Du kannst außerdem jederzeit widersprechen, wenn ich Daten auf
          Grundlage von Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;f DSGVO verarbeite und
          du Gründe hast, die sich aus deiner besonderen Situation ergeben
          (Art.&nbsp;21 DSGVO).
        </strong>
      </p>
      <p>
        Eine Nachricht an {mail} genügt. Du bist nicht verpflichtet, mir Daten
        zu geben. Entscheidungen über dich trifft hier kein Automat.
      </p>
    </Section>
    <Section title="Beschwerde">
      <p>
        Du kannst dich bei einer Datenschutzbehörde beschweren. Für mich
        zuständig ist:
      </p>
      <address>
        Der Hamburgische Beauftragte für Datenschutz und Informationsfreiheit
        <br />
        Ludwig-Erhard-Str. 22
        <br />
        20459 Hamburg
        <br />
        {authority}
      </address>
    </Section>
    <Section title="Stand">
      <p>
        Dezember 2026. Ändert sich an der Website etwas, passe ich diese
        Erklärung an.
      </p>
    </Section>
  </>
)

const English = () => (
  <>
    <Section title="In short">
      <ul>
        <li>This website sets no cookies and shows no ads.</li>
        <li>
          Fonts, pictures and music come from this website itself, not from
          Google or other services.
        </li>
        <li>
          I count which pages are visited with statistics I run myself. They do
          not store your IP address.
        </li>
        <li>There is no form, no account and no newsletter.</li>
      </ul>
    </Section>
    <Section title="Controller">
      <Address country="Germany" />
      <p>Email: {mail}</p>
    </Section>
    <Section title="Visiting the website">
      <p>
        The website is hosted by Vercel Inc., 440 N Barranca Avenue #4133,
        Covina, CA 91723, USA. To deliver a page to you, Vercel processes your
        IP address, the address you requested, the time and the identifier of
        your browser on my behalf.
      </p>
      <p>
        Some of this ends up in logs. They help me find errors and fend off
        attacks. I can view them for 30 days at most. You can read more about
        Vercel at {vercel}.
      </p>
      <p>
        The legal basis is Art.&nbsp;6&nbsp;(1) (f) GDPR. My legitimate interest
        is a website that runs reliably and securely.
      </p>
    </Section>
    <Section title="Statistics with Umami">
      <p>
        Umami shows me which pages are visited and how often. I run the software
        myself. It is hosted by Vercel, too. Its database is with Neon in
        Frankfurt, Germany. Neon belongs to Databricks, Inc., One Sansome
        Street, Suite 2900, San Francisco, CA 94104, USA. Both process the data
        only on my behalf. You can read more about Neon at {databricks}.
      </p>
      <p>What is stored:</p>
      <ul>
        <li>the page you visited, its title and the time</li>
        <li>the page you came from</li>
        <li>browser, operating system, type of device and screen size</li>
        <li>the language of your browser and your approximate location</li>
      </ul>
      <p>
        Umami sets no cookies and leaves nothing on your device. To count
        several page views as one visit, it calculates an identifier from your
        IP address, the identifier of your browser and a changing random value.
        The approximate location is derived from the IP address as well. The IP
        address itself is not stored in the statistics. The random value changes
        every month, after which Umami does not recognise you again.
      </p>
      <p>
        The legal basis is Art.&nbsp;6&nbsp;(1) (f) GDPR. My legitimate interest
        is knowing what people read and listen to on this website. I keep the
        numbers for as long as I run statistics for it. If your browser offers a
        &quot;Do Not Track&quot; setting and you switch it on, Umami does not
        count you.
      </p>
    </Section>
    <Section title="Content from Sanity">
      <p>
        I manage texts, pictures and music with Sanity, a content management
        system by Sanity AS, Trondheimsveien 2K, 0560 Oslo, Norway, and Sanity
        US Inc., 351 California Street, Suite 650, San Francisco, CA 94104, USA.
        You can read more about Sanity at {sanity}.
      </p>
      <p>
        <strong>No data about visitors is sent to Sanity.</strong> My server
        fetches the content there and passes it on to you, including every
        picture and every track. Your browser does not talk to Sanity, and
        Sanity does not learn your IP address.
      </p>
      <p>
        The only exception is my workspace at <code>/studio</code>. That is
        where I edit the content, it is not meant for visitors. If you open it
        anyway, your browser connects to Sanity directly.
      </p>
    </Section>
    <Section title="Fonts">
      <p>
        All fonts are stored on the server of this website. There is no
        connection to Google Fonts.
      </p>
    </Section>
    <Section title="Storage in your browser">
      <p>
        When you use the light switch, your browser remembers in its local
        storage whether the lights are on or off. All it holds is{' '}
        <code>on</code> or <code>off</code>. When you change the language, the
        website passes your choice on to the other domain.
      </p>
      <p>
        This is necessary for the switch to do what you expect of it
        (§25&nbsp;(2) no.&nbsp;2 of the German TDDDG). You can delete the entry
        in your browser at any time.
      </p>
    </Section>
    <Section title="Email and phone">
      <p>
        If you write to me or call me, I use your details to answer you. If it
        is about a commission, the legal basis is Art.&nbsp;6&nbsp;(1) (b) GDPR,
        otherwise Art.&nbsp;6&nbsp;(1) (f) GDPR. My legitimate interest is then
        to answer your enquiry.
      </p>
      <p>
        I delete messages once I no longer need them and no law requires me to
        keep them.
      </p>
    </Section>
    <Section title="Links to other websites">
      <p>
        Links to streaming services, articles or projects are plain links. The
        other website only learns about you when you click one. From then on,
        its own privacy policy applies.
      </p>
    </Section>
    <Section title="Data in the USA">
      <p>
        Vercel and Databricks are based in the USA. Both are certified under the
        EU-U.S. Data Privacy Framework, for which the European Commission has
        found an adequate level of protection (Art.&nbsp;45 GDPR). The EU
        standard contractual clauses apply as well (Art.&nbsp;46 GDPR).
      </p>
      <p>
        The statistics themselves are stored in Frankfurt. As both companies are
        from the USA, US law such as the CLOUD Act may still apply to them.
      </p>
    </Section>
    <Section title="Your rights">
      <p>You have the right to:</p>
      <ul>
        <li>access your data (Art.&nbsp;15 GDPR)</li>
        <li>have it corrected (Art.&nbsp;16 GDPR)</li>
        <li>have it erased (Art.&nbsp;17 GDPR)</li>
        <li>have its processing restricted (Art.&nbsp;18 GDPR)</li>
        <li>receive it in a portable form (Art.&nbsp;20 GDPR)</li>
      </ul>
      <p>
        <strong>
          You can also object at any time, on grounds relating to your
          particular situation, when I process data on the basis of
          Art.&nbsp;6&nbsp;(1) (f) GDPR (Art.&nbsp;21 GDPR).
        </strong>
      </p>
      <p>
        A message to {mail} is enough. You are not obliged to give me any data.
        No decisions about you are made automatically here.
      </p>
    </Section>
    <Section title="Complaints">
      <p>
        You can lodge a complaint with a data protection authority. The one
        responsible for me is:
      </p>
      <address lang="de">
        Der Hamburgische Beauftragte für Datenschutz und Informationsfreiheit
        <br />
        Ludwig-Erhard-Str. 22
        <br />
        20459 Hamburg
        <br />
        {authority}
      </address>
    </Section>
    <Section title="Last updated">
      <p>
        December 2026. I will adapt this policy when the website changes. This
        is a translation, the German version on mirkoschubert.de is the
        authoritative one.
      </p>
    </Section>
  </>
)

export const PrivacyText = ({ locale }: { locale: Locale }) =>
  locale === 'de' ? <German /> : <English />
