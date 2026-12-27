import { PlainPage } from '@/components/frame/PlainPage'
import { pageMetadata } from '@/config/metadata'
import { about } from '@/config/pages'

export const generateMetadata = () => pageMetadata(about)

export default function AboutPage() {
  return <PlainPage page={about} />
}
