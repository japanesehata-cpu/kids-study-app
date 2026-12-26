import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMAL_OF, SPECIALS, SPECIAL_OF, moveIn, type Friend } from '../friends'
import { FINERY, TREATS, availableIngredients, isFinery, isTreat, shelfOf, type Ingredient } from '../ingredients'
import { lookOf } from '../look'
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
          const [, loved, other] = wish.wanted
          expect(wish.wanted.every((w) => shelf.includes(w))).toBe(true)
          expect(loved === other || shelfOf(loved) !== shelfOf(other)).toBe(true)
          expect(isGranted(wish, wish.wanted)).toBe(true)
        }
      }
    }
  })

  it('are granted by the friend of the picture, and by no other', () => {
    for (const loved of FINERY) {
      for (const other of FINERY.filter((i) => i === loved || shelfOf(i) !== shelfOf(loved))) {
        const wish: Wish = { wanted: ['carrot', loved, other], misses: 0 }
        for (const one of FINERY) {
          for (const two of FINERY) {
            const alike = JSON.stringify(lookOf(['carrot', one, two])) === JSON.stringify(lookOf(wish.wanted))
            expect(isGranted(wish, ['carrot', one, two])).toBe(alike)
          }
        }
        expect(isGranted(wish, ['egg', loved, other])).toBe(false)
      }
    }
  })

  it('come from those who do not live in the castle yet, for what they love; then from the others, who want more', () => {
    const random = seeded(2)
    const without = castle('carrot', 'egg', ...FINERY.filter((i) => i !== 'crown'))
    for (let i = 0; i < 50; i++) {
      const wish = makeWish(without, [...TREATS, ...FINERY], random)!
      expect(customerOf(wish)).toBe('smallPrincess')
      expect(wish.wanted).toEqual([expect.anything(), 'crown', 'crown'])
    }
    const everybody = castle('carrot', 'egg', ...FINERY)
    const last = everybody.at(-1)!.species
    const customers = new Set(Array.from({ length: 300 }, () => {
      const wish = makeWish(everybody, [...TREATS, ...FINERY], random)!
      expect(wish.wanted[1]).not.toBe(wish.wanted[2])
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

  const blue: Wish = { wanted: ['carrot', 'drop', 'drop'], misses: 0 }
  const mixed: Wish = { wanted: ['carrot', 'crown', 'star'], misses: 0 }

  it('know which parts look just like the picture', () => {
    expect(matchedIn(blue, ['egg', 'drop', 'drop'])).toEqual(['color'])
    // Blue, but paler; or blue in the ears only.
    expect(matchedIn(blue, ['carrot', 'drop', 'star'])).toEqual([])
    expect(matchedIn(blue, ['carrot', 'strawberry', 'drop'])).toEqual([])
    expect(matchedIn(mixed, ['carrot', 'star', 'crown'])).toEqual(['pattern', 'accessory'])
    expect(matchedIn(mixed, ['carrot', 'crown', 'drop'])).toEqual(['accessory'])
    expect(matchedIn(mixed, ['carrot', 'crown', 'crown'])).toEqual([])
  })

  it('give more away with every miss, in the order that works', () => {
    expect(cluesFor(null, [])).toEqual([])
    expect(cluesFor(mixed, [])).toEqual([])
    expect(cluesFor({ ...mixed, misses: 1 }, [])).toEqual(['carrot'])
    expect(cluesFor({ ...mixed, misses: 1 }, ['carrot'])).toEqual([])
    expect(cluesFor({ ...mixed, misses: 2 }, [])).toEqual(['carrot'])
    expect(cluesFor({ ...mixed, misses: 2 }, ['carrot'])).toEqual(['crown', 'star'])
    expect(cluesFor({ ...mixed, misses: 2 }, ['carrot', 'star'])).toEqual(['crown'])
    expect(cluesFor({ ...mixed, misses: 5 }, ['carrot', 'crown', 'star'])).toEqual([])
    // The same once more.
    expect(cluesFor({ ...blue, misses: 2 }, ['carrot', 'drop'])).toEqual(['drop'])
    // It cannot be granted any more, so nothing may suggest that it can.
    expect(cluesFor({ ...mixed, misses: 5 }, ['egg'])).toEqual([])
    expect(cluesFor({ ...blue, misses: 5 }, ['carrot', 'star'])).toEqual([])
  })
})
