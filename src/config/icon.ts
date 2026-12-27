import { rooms, type SitePage } from './rooms.ts'
import { home } from './pages.ts'

const lights: Record<string, string> = {
  start: home.light,
  ...Object.fromEntries(rooms.map(({ path, light }) => [path.en, light]))
}

export const iconNames = Object.keys(lights).map((name) => `${name}.svg`)

export const iconOf = (page: SitePage) =>
  `/icons/${page.path.en in lights ? page.path.en : 'start'}.svg`

/** The door left ajar from the end of every page, lit in the colour of the room. */
export function drawIcon(name: string): string {
  const light = lights[name.replace(/\.svg$/, '')]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
<linearGradient id="floor" x2="0" y2="1"><stop stop-color="${light}" stop-opacity=".75"/><stop offset="1" stop-color="${light}" stop-opacity=".12"/></linearGradient>
<rect width="32" height="32" rx="6" fill="#0b0b0d"/>
<path d="M14 20h4l10 10H4z" fill="url(#floor)"/>
<path d="M14 4h4v16h-4z" fill="${light}"/>
</svg>`
}
