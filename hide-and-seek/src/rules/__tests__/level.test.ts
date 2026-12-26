import { expect, it } from 'vitest'
import { MAX_LEVEL, adapt, type Level } from '../level'

const after = (from: Level, ...guesses: boolean[]) => guesses.reduce(adapt, from)

it('climbs after three in a row and falls after two misses', () => {
  expect(after({ level: 1, streak: 0 }, true, true)).toEqual({ level: 1, streak: 2 })
  expect(after({ level: 1, streak: 0 }, true, true, true)).toEqual({ level: 2, streak: 0 })
  expect(after({ level: 1, streak: 2 }, false, false)).toEqual({ level: 0, streak: 0 })
  expect(after({ level: 1, streak: 2 }, false, true)).toEqual({ level: 1, streak: 1 })
})

it('stays within the table', () => {
  expect(after({ level: MAX_LEVEL, streak: 2 }, true).level).toBe(MAX_LEVEL)
  expect(after({ level: 0, streak: -1 }, false).level).toBe(0)
})
