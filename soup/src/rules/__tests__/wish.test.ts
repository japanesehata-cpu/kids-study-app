import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { availableIngredients, shelfOf } from '../ingredients'
import { WISH_LEVELS, cluesFor, isGranted, makeWish, type Wish } from '../wish'

describe('wishes', () => {
  it('can always be granted from the shelves, one ingredient per shelf', () => {
    const random = seeded(1)
    for (const friends of [5, 12]) {
      const available = availableIngredients(friends)
      for (const level of WISH_LEVELS) {
        for (let i = 0; i < 300; i++) {
          const wish = makeWish(level, available, 'bear', random)
          expect(wish.wanted).toHaveLength(level)
          expect(wish.wanted.every((w) => available.includes(w))).toBe(true)
          expect(new Set(wish.wanted.map(shelfOf)).size).toBe(level)
          expect(wish.species).not.toBe('bear')
        }
      }
    }
  })

  const wish: Wish = { species: 'rabbit', wanted: ['strawberry', 'crown'], misses: 0 }

  it('allows other ingredients in the soup', () => {
    expect(isGranted(wish, ['crown', 'star', 'strawberry'])).toBe(true)
    expect(isGranted(wish, ['crown', 'star', 'drop'])).toBe(false)
  })

  it('gives more away with every miss, and never what is already in the pot', () => {
    expect(cluesFor(null, [])).toEqual([])
    expect(cluesFor(wish, [])).toEqual([])
    expect(cluesFor({ ...wish, misses: 1 }, [])).toEqual(['strawberry'])
    expect(cluesFor({ ...wish, misses: 1 }, ['strawberry'])).toEqual(['crown'])
    expect(cluesFor({ ...wish, misses: 2 }, [])).toEqual(['strawberry', 'crown'])
    expect(cluesFor({ ...wish, misses: 5 }, ['strawberry', 'crown'])).toEqual([])
  })
})
