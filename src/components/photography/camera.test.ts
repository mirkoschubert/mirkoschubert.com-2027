import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeSettings, shapeOf } from './camera.ts'

test('describes how a photo was taken', () => {
  const settings = {
    lens: 'EF-S18-55mm f/3.5-5.6 IS II',
    aperture: 'f/4.5',
    shutter: '1/50',
    iso: 1000
  }
  assert.equal(
    describeSettings(settings, false),
    '18-55\u00a0mm, f/4.5, 1/50\u00a0s, ISO\u00a01000'
  )
  assert.equal(
    describeSettings(settings, true),
    '18-55\u00a0mm, f/4,5, 1/50\u00a0s, ISO\u00a01000'
  )
  assert.equal(describeSettings({ lens: null, iso: 100 }, true), 'ISO\u00a0100')
})

test('counts the crop into the shape of a photo', () => {
  assert.equal(shapeOf({ width: 1920, height: 1280 }, null), 1.5)
  assert.equal(shapeOf({ width: 2000, height: 1000 }, { left: 0.5 }), 1)
  assert.equal(shapeOf(null, null), 1.5)
})
