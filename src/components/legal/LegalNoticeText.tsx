import { contact } from '@/config/pages'
import type { Locale } from '@/config/locales'
import { Section } from './LegalPage'

const mail = <a href={`mailto:${contact.email}`}>{contact.email}</a>
const phone = (
  <a href={`tel:${contact.phone.replaceAll(' ', '')}`}>{contact.phone}</a>
)
const [recipient, careOf, street, city] = contact.address
const oneLine = contact.address.join(', ')

export function Address({ country }: { country: string }) {
  return (
    <address>
      {recipient}
      <br />
      {careOf}
      <br />
      {street}
      <br />
      {city}
      <br />
      {country}
    </address>
  )
}

const German = () => (
  <>
    <Section title="Verantwortlich">
      <Address country="Deutschland" />
    </Section>
    <Section title="Kontakt">
      <p>
        Telefon: {phone}
        <br />
        E-Mail: {mail}
      </p>
      <p>
        Für verschlüsselte Kommunikation steht ein PGP/GPG-Schlüssel zur
        Verfügung.
        <br />
        Fingerprint: <code>{contact.pgp}</code>
      </p>
    </Section>
    <Section title="Umsatzsteuer">
      <p>
        Ich bin Kleinunternehmer im Sinne von §19 UStG. Es wird daher keine
        Umsatzsteuer ausgewiesen.
      </p>
    </Section>
    <Section title="Inhaltlich Verantwortlicher">
      <p>
        Inhaltlich verantwortlich gemäß §18 Abs.&nbsp;2 MStV:
        <br />
        {oneLine}
      </p>
    </Section>
    <Section title="Urheberrecht">
      <p>
        Die durch mich erstellten Inhalte und Werke auf diesen Seiten
        unterliegen dem deutschen Urheberrecht. Alle Rechte vorbehalten.
        Abweichende Lizenzen stehen beim jeweiligen Werk.
      </p>
    </Section>
  </>
)

const English = () => (
  <>
    <Section title="Responsible">
      <Address country="Germany" />
    </Section>
    <Section title="Contact">
      <p>
        Phone: {phone}
        <br />
        Email: {mail}
      </p>
      <p>
        A PGP/GPG key is available for encrypted communication.
        <br />
        Fingerprint: <code>{contact.pgp}</code>
      </p>
    </Section>
    <Section title="VAT">
      <p>
        I am a small business owner under §19 of the German VAT Act (UStG), so
        no VAT is charged.
      </p>
    </Section>
    <Section title="Responsible for content">
      <p>
        Responsible for content under §18&nbsp;(2) of the German Interstate
        Media Treaty (MStV):
        <br />
        {oneLine}, Germany
      </p>
    </Section>
    <Section title="Copyright">
      <p>
        The content and works I have created on these pages are subject to
        German copyright law. All rights reserved. Where a different licence
        applies, it is stated next to the work.
      </p>
    </Section>
  </>
)

export const LegalNoticeText = ({ locale }: { locale: Locale }) =>
  locale === 'de' ? <German /> : <English />
