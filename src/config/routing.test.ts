import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolvePath, urlInLocale } from './routing.ts'
import { about, pageAfter, privacy, subpages } from './pages.ts'
import { rooms } from './rooms.ts'
import { localeFromHost, locales } from './locales.ts'

test('language comes from the domain', () => {
  assert.equal(localeFromHost('mirkoschubert.de'), 'de')
  assert.equal(localeFromHost('www.mirkoschubert.com'), 'en')
  assert.equal(localeFromHost('en.localhost:3000'), 'en')
  assert.equal(localeFromHost('localhost:3000'), null)
  assert.equal(localeFromHost('mirkoschubert-com.vercel.app'), null)
  assert.equal(localeFromHost('notmirkoschubert.de'), null)
})

test('public addresses are rewritten to the shared folders', () => {
  assert.deepEqual(resolvePath('de', '/'), { type: 'rewrite', pathname: '/de' })
  assert.deepEqual(resolvePath('en', '/writing'), {
    type: 'rewrite',
    pathname: '/en/writing'
  })
  assert.deepEqual(resolvePath('de', '/musik'), {
    type: 'rewrite',
    pathname: '/de/music'
  })
  assert.deepEqual(resolvePath('de', '/sitemap.xml'), {
    type: 'rewrite',
    pathname: '/de/sitemap'
  })
  assert.deepEqual(resolvePath('en', '/manifest.webmanifest'), {
    type: 'rewrite',
    pathname: '/en/manifest'
  })
  assert.deepEqual(resolvePath('en', '/development/civitas-gaya'), {
    type: 'rewrite',
    pathname: '/en/development/civitas-gaya'
  })
})

test('addresses in the other language redirect and keep the slug', () => {
  assert.deepEqual(resolvePath('en', '/musik'), {
    type: 'redirect',
    pathname: '/music'
  })
  assert.deepEqual(resolvePath('de', '/development/civitas-gaya'), {
    type: 'redirect',
    pathname: '/entwicklung/civitas-gaya'
  })
})

test('internal addresses are not reachable from outside', () => {
  assert.deepEqual(resolvePath('de', '/de/musik'), {
    type: 'rewrite',
    pathname: '/de/de/musik'
  })
  assert.deepEqual(resolvePath('de', '/en'), {
    type: 'rewrite',
    pathname: '/de/en'
  })
})

test('public addresses are unique', () => {
  for (const locale of locales) {
    assert.equal(
      new Set(subpages.map(({ path }) => path[locale])).size,
      subpages.length
    )
  }
})

test('the language switch keeps environment and light', () => {
  const from = (href: string) => new URL(href)
  assert.equal(
    urlInLocale(from('https://mirkoschubert.de/musik'), 'en', '/music', 'on'),
    'https://mirkoschubert.com/music?light=on'
  )
  assert.equal(
    urlInLocale(from('http://en.localhost:3000/music'), 'de', '/musik', 'off'),
    'http://de.localhost:3000/musik?light=off'
  )
  assert.equal(
    urlInLocale(from('https://preview.vercel.app/musik'), 'en', '/music', 'on'),
    'https://preview.vercel.app/music?lang=en&light=on'
  )
})

test('the door leads through all rooms, to the about page and back', () => {
  assert.equal(pageAfter(rooms[0]!), rooms[1])
  assert.equal(pageAfter(rooms.at(-1)!), about)
  assert.equal(pageAfter(about), rooms[0])
  assert.equal(pageAfter(privacy), rooms[0])
})
