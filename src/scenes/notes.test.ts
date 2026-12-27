import assert from 'node:assert/strict'
import { test } from 'node:test'
import { latestTrack } from './latest-track.ts'
import { readNotes } from './notes.ts'

test('reads distance, length and key of every note', () => {
  // Digits: space is 0, "!" is 1, "#" is 2
  assert.deepEqual(readNotes(' #!!!#'), [
    { start: 0, end: 0.04, key: 1 },
    { start: 0.02, end: 0.04, key: 2 }
  ])
})

test('the latest track fits the piano and its loop', () => {
  const notes = readNotes(latestTrack)
  assert.ok(notes.length > 100)
  for (const { start, end, key } of notes) {
    assert.ok(start >= 0 && end > start && end < 30)
    assert.ok(key >= 0 && key < 88)
  }
})
