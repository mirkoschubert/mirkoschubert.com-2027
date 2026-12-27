import assert from 'node:assert/strict'
import { test } from 'node:test'
import { localize } from './localize.ts'

test('uses the language of the page', () => {
  assert.deepEqual(localize({ de: 'Anders', en: 'Different' }, 'en'), {
    value: 'Different'
  })
})

test('falls back to the other language and says so', () => {
  assert.deepEqual(localize({ de: 'Anders', en: '' }, 'en'), {
    value: 'Anders',
    lang: 'de'
  })
  assert.deepEqual(localize({ de: null, en: 'Different' }, 'de'), {
    value: 'Different',
    lang: 'en'
  })
})

test('returns nothing for an empty field', () => {
  assert.equal(localize({ de: null }, 'de'), undefined)
  assert.equal(localize(null, 'de'), undefined)
})
