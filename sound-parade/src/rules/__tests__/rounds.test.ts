import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { JOINING, companyAfter, newcomerAfter, placeOf, rowSizeOf } from '../company'
import { MAX_LEVEL, adapt } from '../level'
import { FRIENDS, INSTRUMENTS, MANNERS, favouriteOf, sameMember, type Member } from '../members'
import { ROUND_KINDS, clueOf, kindsOf, makeRound, type Round, type RoundKind } from '../rounds'

const LEVELS = Array.from({ length: MAX_LEVEL + 1 }, (_, i) => i)
/** Many rounds of a kind, for every level and every company there can be. */
function* rounds(kind: RoundKind) {
  const random = seeded(7)
  for (const level of LEVELS) {
    for (let parades = 0; parades <= JOINING.length; parades++) {
      const company = companyAfter(parades)
      for (let i = 0; i < 25; i++) yield { level, company, round: makeRound({ kind, level, company, last: null }, random) }
    }
  }
}

describe.each(ROUND_KINDS)('every round of %s', (kind) => {
  it('offers the answer exactly once, and nobody who has not come yet', () => {
    for (const { round, company } of rounds(kind)) {
      expect(round.options.length).toBeGreaterThanOrEqual(2)
      for (const place of round.open) expect(round.options.filter((o) => sameMember(o, round.members[place]))).toHaveLength(1)
      for (const { friend, instrument } of [...round.members, ...round.options]) {
        expect(company.friends).toContain(friend)
        expect(company.instruments).toContain(instrument)
      }
      const shown = round.options.map((o) => (kind === 'hold' ? o.instrument : o.friend))
      expect(new Set(shown).size).toBe(shown.length)
    }
  })
})

/** Found without looking at how the round was made: the shortest repeat that fits all but the open place. */
function solve({ members, open: [open] }: Round, same: (a: Member, b: Member) => boolean): Member[] {
  for (let period = 1; period <= open; period++) {
    const fits = members.every((m, i) => i === open || members.every((n, j) => j === open || (i - j) % period !== 0 || same(m, n)))
    if (fits) return members.filter((_, i) => i !== open && (i - open) % period === 0)
  }
  return []
}

it.each(['next', 'hold'] as const)('%s follows a repeat that is seen in full before the open place', (kind) => {
  const same = kind === 'hold' ? (a: Member, b: Member) => a.instrument === b.instrument : sameMember
  for (const { round } of rounds(kind)) {
    expect(round.open).toHaveLength(1)
    const found = solve(round, same)
    expect(found.length).toBeGreaterThan(0)
    expect(same(found[0], round.members[round.open[0]])).toBe(true)
    // The first repeat stands complete before it.
    const before = round.members.slice(0, round.open[0])
    for (const member of round.members) expect(before.some((b) => same(b, member))).toBe(true)
  }
})

it('holds instruments with friends who are all different, so that only the instruments repeat', () => {
  for (const { round } of rounds('hold')) expect(new Set(round.members.map((m) => m.friend)).size).toBe(round.members.length)
})

it('copies friends who are all different', () => {
  for (const { round } of rounds('copy')) {
    expect(new Set(round.members.map((m) => m.friend)).size).toBe(round.members.length)
    expect(round.open).toEqual(round.members.map((_, i) => i))
  }
})

it('takes friends of different sizes for the first patterns', () => {
  for (const { round, level } of rounds('next')) {
    if (level < 2) expect(MANNERS[round.members[0].friend].size).not.toBe(MANNERS[round.members[1].friend].size)
  }
})

it('does not ask for the same answer twice in a row', () => {
  const random = seeded(11)
  for (const kind of ROUND_KINDS) {
    let last: Member | null = null
    for (let i = 0; i < 200; i++) {
      const round: Round = makeRound({ kind, level: i % 5, company: companyAfter(11), last }, random)
      const answer = round.members[round.open[0]]
      if (last) expect(kind === 'hold' ? answer.instrument !== last.instrument : answer.friend !== last.friend).toBe(true)
      last = answer
    }
  }
})

it('shows after two wrong tries where the same one stands already', () => {
  for (const { round } of rounds('next')) {
    expect(clueOf({ ...round, misses: 1 })).toEqual([])
    const clues = clueOf({ ...round, misses: 2 })
    expect(clues.length).toBeGreaterThan(0)
    for (const i of clues) expect(sameMember(round.members[i], round.members[round.open[0]])).toBe(true)
  }
})

it('has all three kinds in every parade from the fourth on', () => {
  const random = seeded(5)
  expect(kindsOf(0, random)).toEqual(['next', 'next', 'next'])
  for (let parades = 3; parades < 60; parades++) expect(kindsOf(parades, random).sort()).toEqual([...ROUND_KINDS].sort())
})

it('brings everybody along, one after each parade, and then goes on without an end', () => {
  const start = companyAfter(0)
  expect(start).toEqual({ friends: ['rabbit', 'chick', 'bear', 'kitten'], instruments: ['drum', 'bell'] })
  for (let parades = 0; parades < JOINING.length; parades++) {
    const now = companyAfter(parades)
    const then = companyAfter(parades + 1)
    expect(then.friends.length + then.instruments.length).toBe(now.friends.length + now.instruments.length + 1)
    expect([...then.friends, ...then.instruments]).toContain(newcomerAfter(parades))
  }
  const all = companyAfter(500)
  expect([...all.friends].sort()).toEqual([...FRIENDS].sort())
  expect([...all.instruments].sort()).toEqual([...INSTRUMENTS].sort())
  expect(newcomerAfter(500)).toBeNull()
  expect([0, 1, 2, 3].map(placeOf)).toEqual(['town', 'seaside', 'castle', 'town'])
  expect([0, 2, 3, 99].map(rowSizeOf)).toEqual([4, 4, 6, 6])
})

it('gives nobody an instrument that has not come yet', () => {
  for (let parades = 0; parades <= JOINING.length; parades++) {
    const { instruments } = companyAfter(parades)
    for (const friend of FRIENDS) expect(instruments).toContain(favouriteOf(friend, instruments))
  }
})

it('gets harder after three rounds without a slip and easier after two with one', () => {
  let level = { level: 0, streak: 0 }
  for (const clean of [true, true, true]) level = adapt(level, clean)
  expect(level).toEqual({ level: 1, streak: 0 })
  level = adapt(adapt(level, true), false)
  expect(level).toEqual({ level: 1, streak: -1 })
  expect(adapt(level, false)).toEqual({ level: 0, streak: 0 })
  expect(adapt({ level: 0, streak: -1 }, false).level).toBe(0)
  expect(adapt({ level: MAX_LEVEL, streak: 2 }, true).level).toBe(MAX_LEVEL)
})
