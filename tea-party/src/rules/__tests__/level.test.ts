import { expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { FIRST_MAX, adapt } from '../level'

const after = (results: boolean[], from = { max: FIRST_MAX, streak: 0 }) => results.reduce(adapt, from)

it('goes up after three right in a row and down after two that were not', () => {
  expect(after([true, true]).max).toBe(3)
  expect(after([true, true, true])).toEqual({ max: 4, streak: 0 })
  expect(after([true, true, false, true, true]).max).toBe(3)
  expect(after([false]).max).toBe(3)
  expect(after([false, false])).toEqual({ max: 2, streak: 0 })
})

it('stays between two and five', () => {
  expect(after(Array(40).fill(true)).max).toBe(5)
  expect(after(Array(40).fill(false)).max).toBe(2)
  const random = seeded(3)
  let level = { max: FIRST_MAX, streak: 0 }
  for (let i = 0; i < 500; i++) {
    level = adapt(level, random() < 0.6)
    expect(level.max).toBeGreaterThanOrEqual(2)
    expect(level.max).toBeLessThanOrEqual(5)
  }
})
