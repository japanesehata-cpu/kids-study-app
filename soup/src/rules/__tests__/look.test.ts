import { describe, expect, it } from 'vitest'
import { FINERY, availableIngredients, isTreat, type Ingredient } from '../ingredients'
import { lookOf } from '../look'

/** Friends from before there were treats have three pieces of finery. */
const soups: Ingredient[][] = FINERY.flatMap((a, i) =>
  FINERY.slice(i).flatMap((b, j) => FINERY.slice(i + j).map((c) => [a, b, c])),
)

describe('lookOf', () => {
  it('gives each of the 364 soups a look of its own', () => {
    expect(soups).toHaveLength(364)
    expect(new Set(soups.map((s) => JSON.stringify(lookOf(s)))).size).toBe(364)
  })

  it('does not care about the order of adding', () => {
    for (const [a, b, c] of soups) {
      const look = lookOf([a, b, c])
      for (const order of [[a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]) expect(lookOf(order)).toEqual(look)
    }
  })

  it('puts the colour there is most of on the body', () => {
    expect(lookOf(['strawberry', 'lemon', 'lemon'])).toMatchObject({ body: 'lemon', limbs: 'strawberry', belly: null, deep: true })
    expect(lookOf(['grape', 'drop', 'strawberry'])).toMatchObject({ body: 'strawberry', limbs: 'drop', belly: 'grape', deep: false })
  })

  it('leaves a friend white and plain where nothing was added', () => {
    expect(lookOf(['crown', 'ribbon', 'wings'])).toMatchObject({ body: null, limbs: null, belly: null, patterns: [], sparkle: false })
  })

  it('sparkles only for three of a kind', () => {
    expect(lookOf(['star', 'star', 'star'])).toMatchObject({ patterns: [{ id: 'star', amount: 3 }], sparkle: true })
    expect(lookOf(['star']).sparkle).toBe(false)
  })
})

it('both shelves grow from 6 to 9 to 12', () => {
  const counts = [6, 6, 9, 9, 12, 12]
  const shelves = [0, 4, 5, 11, 12, 500].map(availableIngredients)
  expect(shelves.map((s) => s.filter(isTreat).length)).toEqual(counts)
  expect(shelves.map((s) => s.length)).toEqual(counts.map((n) => n * 2))
})
