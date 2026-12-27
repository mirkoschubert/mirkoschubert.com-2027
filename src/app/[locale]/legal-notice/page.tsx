import { PlainPage } from '@/components/frame/PlainPage'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { legalNotice } from '@/config/pages'
import { texts } from '@/texts'

export const generateMetadata = () => pageMetadata(legalNotice)

export default async function LegalNoticePage() {
  return (
    <PlainPage
      page={legalNotice}
      intro={texts[await currentLocale()].textPending}
      door={false}
    />
  )
}
