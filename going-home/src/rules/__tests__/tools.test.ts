import { expect, it } from 'vitest'
import { PLACES, TOOLS, WAYS, fits } from '../tools'

it('works as the table says (docs/functional-design.md 3.3)', () => {
  const table = Object.fromEntries(TOOLS.map((tool) => [tool, PLACES.map((place) => (fits(tool, place) ? '○' : '×')).join('')]))
  // River, cliff, rain, drop, hole.
  expect(table).toEqual({
    boat: '○××××',
    ring: '○××××',
    bridge: '○×××○',
    stairs: '×○×○×',
    sprout: '×○×××',
    umbrella: '○×○○×',
    slide: '×××○×',
    balloon: '○○○○○',
  })
})

it('has 16 ways, at least two for every place', () => {
  expect(WAYS).toHaveLength(16)
  for (const place of PLACES) expect(WAYS.filter((way) => way.place === place).length).toBeGreaterThanOrEqual(2)
})
