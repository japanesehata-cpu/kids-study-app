import { expect, it } from 'vitest'
import { PLACES, RESIDENTS, arrivesAt, placeOf, residentCount, residentsOf, towardsNext } from '../residents'

it('brings everybody one after another, never further apart than one good field', () => {
  const gaps = RESIDENTS.map((_, i) => arrivesAt(i) - (i > 0 ? arrivesAt(i - 1) : 0))
  expect(Math.min(...gaps)).toBeGreaterThan(0)
  expect(Math.max(...gaps)).toBeLessThanOrEqual(250)
  RESIDENTS.forEach((_, i) => {
    expect(residentCount(arrivesAt(i) - 10)).toBe(i)
    expect(residentCount(arrivesAt(i))).toBe(i + 1)
  })
  expect(residentCount(1e6)).toBe(RESIDENTS.length)
})

it('tells how far the next one is, until nobody is left', () => {
  expect(towardsNext(0)).toEqual({ index: 0, have: 0, need: 100 })
  expect(towardsNext(300)).toEqual({ index: 2, have: 50, need: 200 })
  expect(towardsNext(arrivesAt(RESIDENTS.length - 1))).toBeNull()
})

it('gives everybody a place, one place after the other', () => {
  const places = RESIDENTS.map((_, i) => placeOf(i))
  expect(places).toEqual([...places].sort((a, b) => a - b))
  expect(new Set(places).size).toBe(PLACES.length)
  expect(PLACES.flatMap((_, i) => residentsOf(i))).toEqual(RESIDENTS.map((_, i) => i))
})
