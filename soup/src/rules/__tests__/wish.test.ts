import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { speciesOf } from '../friends'
import { POT_SIZE, availableIngredients, shelfOf } from '../ingredients'
import { WISH_LEVELS, animalOf, cluesFor, isGranted, makeWish, type Wish } from '../wish'

describe('wishes', () => {
  it('can always be granted from the shelves, one ingredient per shelf', () => {
    const random = seeded(1)
    for (const friends of [0, 5, 12]) {
      const available = availableIngredients(friends)
      for (const level of WISH_LEVELS) {
        for (let i = 0; i < 300; i++) {
          const wish = makeWish(level, available, available, 'lion', random)
          expect(wish.wanted).toHaveLength(level)
          expect(wish.wanted.every((w) => available.includes(w))).toBe(true)
          expect(new Set(wish.wanted.map(shelfOf)).size).toBe(level)
          expect(animalOf(wish)).not.toBe('lion')
          const spare = available.find((w) => w !== wish.wanted[0])!
          expect(isGranted(wish, [...wish.wanted, spare, spare].slice(0, POT_SIZE))).toBe(true)
        }
      }
    }
  })

  it('ask for an animal that has come before, the last one only if there is no other', () => {
    const random = seeded(2)
    for (let i = 0; i < 50; i++) {
      expect(makeWish(3, ['star', 'drop'], ['star', 'drop', 'crown'], 'owl', random).wanted[0]).toBe('drop')
      expect(makeWish(1, ['star'], ['star', 'drop'], 'owl', random).wanted).toEqual(['star'])
    }
  })

  const wish: Wish = { wanted: ['strawberry', 'crown'], misses: 0 }

  it('need the right animal and everything asked for; more in the soup does no harm', () => {
    expect(isGranted(wish, ['strawberry', 'star', 'crown'])).toBe(true)
    expect(isGranted(wish, ['crown', 'star', 'strawberry'])).toBe(false)
    expect(isGranted(wish, ['strawberry', 'star', 'drop'])).toBe(false)
    // Three of a kind call somebody else.
    expect(speciesOf(['strawberry', 'strawberry', 'strawberry'])).not.toBe('rabbit')
    expect(isGranted({ ...wish, wanted: ['strawberry'] }, ['strawberry', 'strawberry', 'strawberry'])).toBe(false)
  })

  it('give more away with every miss, in the order that works', () => {
    expect(cluesFor(null, [])).toEqual([])
    expect(cluesFor(wish, [])).toEqual([])
    expect(cluesFor({ ...wish, misses: 1 }, [])).toEqual(['strawberry'])
    expect(cluesFor({ ...wish, misses: 1 }, ['strawberry'])).toEqual([])
    expect(cluesFor({ ...wish, misses: 2 }, [])).toEqual(['strawberry'])
    expect(cluesFor({ ...wish, misses: 2 }, ['strawberry'])).toEqual(['crown'])
    expect(cluesFor({ ...wish, misses: 5 }, ['strawberry', 'crown'])).toEqual([])
    // It cannot be granted any more, so nothing may suggest that it can.
    expect(cluesFor({ ...wish, misses: 5 }, ['crown'])).toEqual([])
  })
})
