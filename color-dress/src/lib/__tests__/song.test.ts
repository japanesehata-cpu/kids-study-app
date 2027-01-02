import { expect, it } from 'vitest'
import { BEATS_PER_BAR, WALTZ, WORKSHOP, notesOf } from '../song'

it.each([['the workshop', WORKSHOP], ['the ball', WALTZ]])('fills every bar of the song for %s', (_, song) => {
  for (const [, ...melody] of song.bars) expect(melody.reduce((sum, [, beats]) => sum + beats, 0)).toBe(BEATS_PER_BAR)
  const notes = notesOf(song)
  expect(notes.map(({ beat }) => beat)).toEqual(notes.map(({ beat }) => beat).sort((a, b) => a - b))
  expect(notes.every(({ freq }) => freq > 120 && freq < 1800)).toBe(true)
})
