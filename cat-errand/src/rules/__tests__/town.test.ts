import { expect, it } from 'vitest'
import { FRIENDS, GIFTS, HOMES, ORNAMENTS_MAX, STREETS, friendAfter, friendsOn, giftsFor, newsAfter, openStreets, ornamentsOn } from '../town'

const ALL = FRIENDS.length + ORNAMENTS_MAX

it('has a home for everybody, and a wish of their own', () => {
  expect(FRIENDS).toHaveLength(24)
  expect(new Set(FRIENDS).size).toBe(24)
  expect(new Set(GIFTS).size).toBe(25)
  expect(giftsFor('rabbit', 2)).toEqual(['carrot', 'letter'])
})

it('brings one new thing with every round, where the friend lives who asked for it', () => {
  const things = (rounds: number) => STREETS.flatMap((street) => [...friendsOn(street, rounds), ...ornamentsOn(street, rounds)]).length
  for (let rounds = 1; rounds <= ALL; rounds++) {
    expect(things(rounds)).toBe(things(rounds - 1) + 1)
    const { street, friend, ornament } = newsAfter(rounds)!
    expect(HOMES[street]).toContain(friendAfter(rounds - 1))
    expect(openStreets(rounds)).toContain(street)
    if (friend) expect(friendsOn(street, rounds).at(-1)).toBe(friend)
    else expect(ornamentsOn(street, rounds).at(-1)).toBe(ornament)
    expect(Boolean(friend) !== Boolean(ornament)).toBe(true)
  }
  expect(things(1000)).toBe(ALL)
  expect(newsAfter(1000)).toEqual({ street: expect.any(String) })
  expect(newsAfter(0)).toBeNull()
})

it('shows the next street when one is all lit', () => {
  expect(openStreets(3)).toEqual(['flower'])
  expect(openStreets(4)).toEqual(['flower', 'berry'])
  expect(openStreets(99)).toEqual([...STREETS])
})
