import { expect, it } from 'vitest'
import { FRIENDS, ISLANDS, ORNAMENTS_MAX, colourOf, friendsOn, giftAfter, openIslands, ornamentsOn } from '../islands'

it('brings one new thing with every round', () => {
  const things = (rounds: number) => ISLANDS.flatMap((island) => [...friendsOn(island, rounds), ...ornamentsOn(island, rounds)]).length
  for (let rounds = 1; rounds <= FRIENDS.length + ORNAMENTS_MAX; rounds++) {
    expect(things(rounds)).toBe(things(rounds - 1) + 1)
    const { island, friend, ornament } = giftAfter(rounds)!
    expect(openIslands(rounds)).toContain(island)
    if (friend) expect(friendsOn(island, rounds).at(-1)).toBe(friend)
    else expect(ornamentsOn(island, rounds)).toHaveLength(ornamentsOn(island, rounds - 1).length + 1)
    expect(Boolean(friend) !== Boolean(ornament)).toBe(true)
  }
  expect(things(1000)).toBe(FRIENDS.length + ORNAMENTS_MAX)
  expect(giftAfter(1000)).toEqual({ island: expect.any(String) })
  expect(giftAfter(0)).toBeNull()
})

it('gives an island its colours in four steps, then shows the next', () => {
  expect([0, 1, 2, 3, 4, 5].map((n) => colourOf('flower', n))).toEqual([0, 0.25, 0.5, 0.75, 1, 1])
  expect(openIslands(3)).toEqual(['flower'])
  expect(openIslands(4)).toEqual(['flower', 'spring'])
  expect(openIslands(99)).toEqual([...ISLANDS])
})
