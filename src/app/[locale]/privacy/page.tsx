import { LegalPage } from '@/components/legal/LegalPage'
import { PrivacyText } from '@/components/legal/PrivacyText'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { privacy } from '@/config/pages'
import { texts } from '@/texts'

export const generateMetadata = () => pageMetadata(privacy)

export default async function PrivacyPage() {
  const locale = await currentLocale()

  return (
    <LegalPage page={privacy} intro={texts[locale].legal.privacy} blinds>
      <PrivacyText locale={locale} />
    </LegalPage>
  )
}
