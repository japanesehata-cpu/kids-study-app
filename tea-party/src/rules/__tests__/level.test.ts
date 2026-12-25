import { expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { FIRST_MAX, adapt } from '../level'

const after = (results: boolean[], from = { max: FIRST_MAX, streak: 0 }) => results.reduce(adapt, from)

it('goes up after three right in a row and down after two that were not', () => {
  const low = { max: 3, streak: 0 }
  expect(after([true, true], low).max).toBe(3)
  expect(after([true, true, true], low)).toEqual({ max: 4, streak: 0 })
  expect(after([true, true, false, true, true], low).max).toBe(3)
  expect(after([false]).max).toBe(5)
  expect(after([false, false])).toEqual({ max: 4, streak: 0 })
})

it('begins at five and stays between three and five', () => {
  expect(FIRST_MAX).toBe(5)
  expect(after(Array(40).fill(true)).max).toBe(5)
  expect(after(Array(40).fill(false)).max).toBe(3)
  const random = seeded(3)
  let level = { max: FIRST_MAX, streak: 0 }
  for (let i = 0; i < 500; i++) {
    level = adapt(level, random() < 0.6)
    expect(level.max).toBeGreaterThanOrEqual(3)
    expect(level.max).toBeLessThanOrEqual(5)
  }
})
