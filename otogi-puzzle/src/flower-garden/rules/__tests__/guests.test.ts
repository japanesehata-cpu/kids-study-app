import { expect, it } from 'vitest'
import { GUESTS, pickGuest, type GuestId } from '../guests'
import { seeded } from './helpers'

it('brings everyone once in the first four dances, then never the same one twice running', () => {
  const firsts = new Set<GuestId>()
  for (let seed = 1; seed <= 60; seed++) {
    const rng = seeded(seed)
    const came: GuestId[] = []
    for (let i = 0; i < 24; i++) came.push(pickGuest(came, came.at(-1) ?? null, rng))
    firsts.add(came[0])
    expect(new Set(came.slice(0, GUESTS.length)).size).toBe(GUESTS.length)
    expect(new Set(came.slice(GUESTS.length)).size).toBe(GUESTS.length)
    expect(came.slice(1).every((guest, i) => guest !== came[i])).toBe(true)
  }
  expect(firsts.size).toBe(GUESTS.length)
})
