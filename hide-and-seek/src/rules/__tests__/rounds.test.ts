import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMALS, FRIENDS, SIMILAR, SPECIALS, isSpecial, lovesSnack } from '../friends'
import { DIFFICULTIES, MAX_LEVEL } from '../level'
import { ROUND_KINDS, isByPlace, makeRound, orderOf, type Round } from '../rounds'

const LEVELS = Array.from({ length: MAX_LEVEL + 1 }, (_, i) => i)
const many = (level: number, extra = {}): Round[] =>
  ROUND_KINDS.flatMap((kind) =>
    Array.from({ length: 80 }, (_, seed) => makeRound({ kind, games: 5, level, met: [], avoid: ['rabbit', 'angel'], ...extra }, seeded(seed * 7 + level))),
  )

describe.each(LEVELS)('rounds at level %i', (level) => {
  const rounds = many(level)

  it('have one answer among friends of the same sort', () => {
    for (const { kind, target, friends, covers } of rounds) {
      expect(friends.filter((f) => f === target)).toHaveLength(1)
      expect(new Set(friends).size).toBe(friends.length)
      expect(friends.every((f) => isSpecial(f) === isSpecial(target))).toBe(true)
      expect(friends.length).toBe(kind === 'remember' ? Math.min(3, DIFFICULTIES[level].choices) : DIFFICULTIES[level].choices)
      expect(covers).toHaveLength(isByPlace(kind) ? friends.length : 1)
      expect(new Set(covers).size).toBe(covers.length)
    }
  })

  it('leave out who was here lately', () => {
    for (const { target } of rounds) expect(['rabbit', 'angel']).not.toContain(target)
  })

  it('ask with a snack only about those who love one', () => {
    for (const { kind, friends } of rounds) if (kind === 'snack') expect(friends.every(lovesSnack)).toBe(true)
  })

  it('paint all the animals alike as soon as colour would give them away', () => {
    for (const { target, tint } of rounds) expect(tint !== null).toBe(DIFFICULTIES[level].sameColor && !isSpecial(target))
  })
})

it('mixes in similar friends only when it may be hard', () => {
  const alike = (level: number) => many(level).filter(({ target, friends }) => friends.some((f) => SIMILAR[target].includes(f))).length
  expect(alike(1)).toBeLessThan(many(1).length * 0.1)
  expect(alike(3)).toBe(many(3).length)
})

it('knows three similar friends of the same sort for everybody', () => {
  for (const friend of FRIENDS) {
    expect(new Set(SIMILAR[friend]).size).toBe(3)
    expect(SIMILAR[friend]).not.toContain(friend)
    expect(SIMILAR[friend].every((f) => isSpecial(f) === isSpecial(friend))).toBe(true)
  }
})

it('hides animals only in the first two games', () => {
  for (const games of [0, 1]) expect(many(1, { games }).every(({ target }) => !isSpecial(target))).toBe(true)
  expect(many(1).some(({ target }) => isSpecial(target))).toBe(true)
})

it('goes on when everybody has been met or was here lately', () => {
  expect(many(4, { met: FRIENDS, avoid: [...ANIMALS, ...SPECIALS] })).toHaveLength(400)
})

it('has all the kinds in every game from the fourth on, in changing order', () => {
  const orders = Array.from({ length: 30 }, (_, i) => orderOf(3 + i, seeded(i)))
  for (const order of orders) expect([...order].sort()).toEqual([...ROUND_KINDS].sort())
  expect(new Set(orders.map(String)).size).toBeGreaterThan(10)
})
