import { LegalNoticeText } from '@/components/legal/LegalNoticeText'
import { LegalPage } from '@/components/legal/LegalPage'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { legalNotice } from '@/config/pages'
import { texts } from '@/texts'

export const generateMetadata = () => pageMetadata(legalNotice)

export default async function LegalNoticePage() {
  const locale = await currentLocale()

  return (
    <LegalPage page={legalNotice} intro={texts[locale].legal.notice}>
      <LegalNoticeText locale={locale} />
    </LegalPage>
  )
}
