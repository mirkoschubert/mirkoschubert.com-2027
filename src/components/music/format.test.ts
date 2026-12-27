import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatTime, waveformShape } from './format.ts'

test('writes seconds as minutes and seconds', () => {
  assert.equal(formatTime(0), '0:00')
  assert.equal(formatTime(211.6), '3:32')
  assert.equal(formatTime(59.7), '1:00')
})

test('mirrors the waveform and keeps silence visible', () => {
  assert.equal(
    waveformShape('0z'),
    'polygon(0% 48.5%,100% 2%,100% 98%,0% 51.5%)'
  )
})
