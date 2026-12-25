import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMAL_OF, SPECIALS, SPECIAL_OF, moveIn, type Friend } from '../friends'
import { FINERY, POT_SIZE, TREATS, availableIngredients, isFinery, isTreat, shelfOf, type Ingredient } from '../ingredients'
import { animalOf, cluesFor, customerOf, isGranted, makeWish, matchedIn, type Wish } from '../wish'

const castle = (...ingredients: Ingredient[]) =>
  ingredients.reduce<Friend[]>((all, i) => moveIn(all, isTreat(i) ? ANIMAL_OF[i] : isFinery(i) ? SPECIAL_OF[i] : 'bear', [isTreat(i) ? i : 'carrot', 'star', 'drop']), [])

describe('wishes', () => {
  it('can always be granted from the shelves', () => {
    const random = seeded(1)
    for (const count of [0, 5, 12]) {
      const shelf = availableIngredients(count)
      for (const friends of [castle(...shelf.filter(isTreat)), castle(...shelf)]) {
        for (let i = 0; i < 300; i++) {
          const wish = makeWish(friends, shelf, random)!
          const [, ...finery] = wish.wanted
          expect(wish.wanted.every((w) => shelf.includes(w))).toBe(true)
          expect(new Set(finery.map(shelfOf)).size).toBe(finery.length)
          const spare = shelf.find(isFinery)!
          expect(isGranted(wish, [...wish.wanted, spare].slice(0, POT_SIZE))).toBe(true)
        }
      }
    }
  })

  it('come from those who do not live in the castle yet, for what they love; then from the others, who want more', () => {
    const random = seeded(2)
    const without = castle('carrot', 'egg', ...FINERY.filter((i) => i !== 'crown'))
    for (let i = 0; i < 50; i++) {
      const wish = makeWish(without, [...TREATS, ...FINERY], random)!
      expect(customerOf(wish)).toBe('smallPrincess')
      expect(wish.wanted).toEqual([expect.anything(), 'crown'])
    }
    const everybody = castle('carrot', 'egg', ...FINERY)
    const last = everybody.at(-1)!.species
    const customers = new Set(Array.from({ length: 300 }, () => {
      const wish = makeWish(everybody, [...TREATS, ...FINERY], random)!
      expect(wish.wanted).toHaveLength(3)
      return customerOf(wish)
    }))
    expect(customers).toEqual(new Set(SPECIALS.filter((s) => s !== last)))
  })

  it('are for an animal that its treat has brought before, the last one only if there is no other', () => {
    const random = seeded(3)
    const shelf = [...TREATS, ...FINERY]
    for (let i = 0; i < 50; i++) {
      expect(animalOf(makeWish(castle('ice', 'moon'), shelf, random)!)).toBe('penguin')
      expect(animalOf(makeWish(castle('moon'), shelf, random)!)).toBe('owl')
    }
    const before: Friend = { species: 'bear', ingredients: ['star', 'drop', 'crown'], x: 0.5, y: 0.5 }
    expect(makeWish([before], shelf, random)).toBeNull()
    expect(makeWish(castle('crown'), shelf, random)).toBeNull()
  })

  const wish: Wish = { wanted: ['carrot', 'crown'], misses: 0 }

  it('need the right animal and everything asked for; more in the soup does no harm', () => {
    expect(isGranted(wish, ['carrot', 'star', 'crown'])).toBe(true)
    expect(isGranted(wish, ['carrot', 'crown', 'crown'])).toBe(true)
    expect(isGranted(wish, ['egg', 'star', 'crown'])).toBe(false)
    expect(isGranted(wish, ['carrot', 'star', 'drop'])).toBe(false)
  })

  it('know which finery was right', () => {
    expect(matchedIn(wish, ['egg', 'star', 'crown'])).toEqual(['crown'])
    expect(matchedIn(wish, ['carrot', 'star', 'drop'])).toEqual([])
  })

  it('give more away with every miss, in the order that works', () => {
    expect(cluesFor(null, [])).toEqual([])
    expect(cluesFor(wish, [])).toEqual([])
    expect(cluesFor({ ...wish, misses: 1 }, [])).toEqual(['carrot'])
    expect(cluesFor({ ...wish, misses: 1 }, ['carrot'])).toEqual([])
    expect(cluesFor({ ...wish, misses: 2 }, [])).toEqual(['carrot'])
    expect(cluesFor({ ...wish, misses: 2 }, ['carrot'])).toEqual(['crown'])
    expect(cluesFor({ ...wish, misses: 5 }, ['carrot', 'crown'])).toEqual([])
    // It cannot be granted any more, so nothing may suggest that it can.
    expect(cluesFor({ ...wish, misses: 5 }, ['egg'])).toEqual([])
  })
})
