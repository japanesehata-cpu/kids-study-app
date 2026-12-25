import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { POT_SIZE, availableIngredients, isFinery, isTreat, shelfOf } from '../ingredients'
import { WISH_LEVELS, animalOf, cluesFor, isGranted, makeWish, type Wish } from '../wish'

describe('wishes', () => {
  it('can always be granted from the shelves, one piece of finery per shelf', () => {
    const random = seeded(1)
    for (const friends of [0, 5, 12]) {
      const available = availableIngredients(friends)
      for (const level of WISH_LEVELS) {
        for (let i = 0; i < 300; i++) {
          const wish = makeWish(level, available.filter(isTreat), available.filter(isFinery), 'bear', random)
          expect(wish.wanted).toHaveLength(level)
          expect(wish.wanted.every((w) => available.includes(w))).toBe(true)
          const [, ...finery] = wish.wanted
          expect(new Set(finery.map(shelfOf)).size).toBe(level - 1)
          expect(animalOf(wish)).not.toBe('bear')
          const spare = available.find(isFinery)!
          expect(isGranted(wish, [...wish.wanted, spare, spare].slice(0, POT_SIZE))).toBe(true)
        }
      }
    }
  })

  it('ask for an animal that has come before, the last one only if there is no other', () => {
    const random = seeded(2)
    for (let i = 0; i < 50; i++) {
      expect(makeWish(3, ['moon', 'ice'], ['star', 'drop', 'crown'], 'owl', random).wanted[0]).toBe('ice')
      expect(makeWish(1, ['moon'], ['star', 'drop'], 'owl', random).wanted).toEqual(['moon'])
    }
  })

  const wish: Wish = { wanted: ['carrot', 'crown'], misses: 0 }

  it('need the right animal and everything asked for; more in the soup does no harm', () => {
    expect(isGranted(wish, ['carrot', 'star', 'crown'])).toBe(true)
    expect(isGranted(wish, ['carrot', 'crown', 'crown'])).toBe(true)
    expect(isGranted(wish, ['egg', 'star', 'crown'])).toBe(false)
    expect(isGranted(wish, ['carrot', 'star', 'drop'])).toBe(false)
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
