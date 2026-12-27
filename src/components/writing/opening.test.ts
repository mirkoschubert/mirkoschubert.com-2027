import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openingOf } from './opening.ts'

test('takes the first sentence, or two if it is short', () => {
  assert.equal(
    openingOf(
      'Darkness lay on the monitors when Daniel entered Mission Control. He thought.',
      false
    ),
    'Darkness lay on the monitors when Daniel entered Mission Control.'
  )
  assert.equal(
    openingOf('Spring-like. White walls sway gently in the wind. More.', false),
    'Spring-like. White walls sway gently in the wind.'
  )
})

test('stops long sentences at a comma', () => {
  assert.equal(
    openingOf(
      '"Some things are different", muttered the vampire, bared his crooked teeth and swayed the glass that held a red liquid.',
      false
    ),
    '"Some things are different", muttered the vampire'
  )
})

test('takes two lines of a poem', () => {
  assert.equal(
    openingOf('A bit set out\nto seek its purpose,\ngoes on', true),
    'A bit set out\nto seek its purpose'
  )
})
