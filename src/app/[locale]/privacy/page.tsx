import { PlainPage } from '@/components/frame/PlainPage'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { privacy } from '@/config/pages'
import { texts } from '@/texts'

export const generateMetadata = () => pageMetadata(privacy)

export default async function PrivacyPage() {
  return (
    <PlainPage
      page={privacy}
      intro={texts[await currentLocale()].textPending}
      door={false}
    />
  )
}
