import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createScale, momentOf, nearest, spreadOverYears } from './moments.ts'

test('places a day within its year', () => {
  assert.equal(momentOf('2012-01-01'), 2012)
  assert.ok(Math.abs(momentOf('2011-07-02') - 2011.5) < 0.01)
  assert.ok(momentOf('2011-12-31') < 2012)
})

test('spreads entries of the same year', () => {
  assert.deepEqual(
    spreadOverYears([{ year: 2003 }, { year: 2004 }, { year: 2003 }]).map(
      ({ moment }) => moment
    ),
    [2003.25, 2004.5, 2003.75]
  )
})

test('labels every fifth year and keeps to the scale', () => {
  const { place, labels } = createScale(1997, 2007)
  assert.deepEqual(labels, [
    { year: 2000, place: 30 },
    { year: 2005, place: 80 }
  ])
  assert.equal(place(1990), 0)
  assert.equal(place(2010), 100)
})

test('finds the entry next to the pointer', () => {
  const entries = [{ place: 10 }, { place: 14 }, { place: 60 }]
  assert.equal(nearest(entries, 13, 3)?.place, 14)
  assert.equal(nearest(entries, 40, 3), undefined)
})
