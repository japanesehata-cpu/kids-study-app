import { expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { JOINING, companyAfter, newcomerAfter, placeOf } from '../company'
import { MAX_LEVEL, adapt } from '../level'
import { FRIENDS, INSTRUMENTS, SIZES } from '../members'
import { answerOf, castFor, levelOf, makeRound, modelOf, type Round } from '../rounds'

const LEVELS = Array.from({ length: MAX_LEVEL + 1 }, (_, i) => i)
/** Many rounds, for every level and every company there can be. */
function* rounds() {
  const random = seeded(7)
  for (const level of LEVELS) {
    for (let parades = 0; parades <= JOINING.length; parades++) {
      const company = companyAfter(parades)
      for (let i = 0; i < 40; i++) yield { level, company, round: makeRound({ level, company, last: null }, random) }
    }
  }
}

/** Found without looking at how the round was made: the shortest repeat that fits what is heard. */
function solve({ members, open }: Round): number[] {
  for (let period = 1; period < members.length; period++) {
    const same = (i: number, j: number) => (i - j) % period !== 0 || members[i].count === members[j].count
    const heard = members.map((_, i) => i).filter((i) => i !== open)
    if (heard.every((i) => heard.every((j) => same(i, j)))) return heard.filter((i) => (i - open) % period === 0).map((i) => members[i].count)
  }
  return []
}

it('has one answer, which follows from what is heard', () => {
  for (const { round } of rounds()) {
    const found = solve(round)
    expect(found.length).toBeGreaterThan(0)
    expect(new Set(found)).toEqual(new Set([answerOf(round).count]))
  }
})

it('never asks before the repeat is heard to come back', () => {
  for (const { round } of rounds()) {
    expect(round.members.length).toBeGreaterThanOrEqual(4)
    expect(round.unit).toBeGreaterThan(1)
    // Counted from what is heard alone, not with the game's own check.
    const heard = round.members.filter((_, i) => i !== round.open).map((m) => m.count)
    expect(new Set(heard).size).toBeLessThan(heard.length)
    expect(new Set(heard).size).toBeGreaterThan(1)
  }
})

it('lets a whole repeat be heard before the open place, with the model in it', () => {
  for (const { round } of rounds()) {
    expect(round.open).toBeGreaterThanOrEqual(round.unit)
    expect(modelOf(round)).toBeGreaterThanOrEqual(0)
    expect(round.members[modelOf(round)].count).toBe(answerOf(round).count)
  }
})

it('asks for one to three, and for four only at the last level', () => {
  const asked = LEVELS.map(() => new Set<number>())
  for (const { round, level } of rounds()) for (const { count } of round.members) asked[level].add(count)
  expect(asked.map((counts) => [...counts].sort())).toEqual([[1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3, 4]])
})

it('gives everybody the same instrument, and from the third level on nothing but the counts differs', () => {
  for (const { round, level, company } of rounds()) {
    const friends = new Set(round.members.map((m) => m.friend))
    expect(new Set(round.members.map((m) => m.instrument)).size).toBe(1)
    expect(friends.size).toBe(level >= 2 ? 1 : 2)
    expect(new Set(round.members.map((m) => m.count)).size).toBeGreaterThan(1)
    if (level < 2) expect(SIZES[round.members[0].friend]).not.toBe(SIZES[round.members[1].friend])
    for (const { friend, instrument } of round.members) {
      expect(company.friends).toContain(friend)
      expect(company.instruments).toContain(instrument)
    }
  }
})

it('never has the same answer or instrument twice in a row', () => {
  const random = seeded(11)
  let last = null
  for (let i = 0; i < 400; i++) {
    const answer = answerOf(makeRound({ level: i % 5, company: companyAfter(i % 12), last }, random))
    if (last) {
      expect(answer.count).not.toBe(last.count)
      expect(answer.instrument).not.toBe(last.instrument)
    }
    last = answer
  }
})

it('warms up with one level less', () => {
  expect([0, 1, 2].map((step) => levelOf(1, step))).toEqual([0, 1, 1])
  expect([0, 1, 2].map((step) => levelOf(0, step))).toEqual([0, 0, 0])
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
})

it('gives whoever joined last a part in the next parade of one\'s own', () => {
  const random = seeded(5)
  for (let parades = 0; parades <= JOINING.length + 2; parades++) {
    const company = companyAfter(parades)
    const newest = newcomerAfter(parades - 1)
    for (let i = 0; i < 30; i++) {
      const { friends, instrument } = castFor(company, newest, random)
      expect(friends).toHaveLength(2)
      expect(SIZES[friends[0]]).not.toBe(SIZES[friends[1]])
      for (const friend of friends) expect(company.friends).toContain(friend)
      expect(company.instruments).toContain(instrument)
      if (newest) expect([...friends, instrument]).toContain(newest)
    }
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
