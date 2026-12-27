import { drawIcon, iconNames } from '@/config/icon'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => iconNames.map((name) => ({ name }))

export async function GET(
  _request: Request,
  { params }: RouteContext<'/icons/[name]'>
) {
  return new Response(drawIcon((await params).name), {
    headers: { 'Content-Type': 'image/svg+xml' }
  })
}
