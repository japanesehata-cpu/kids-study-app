import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { giftOf, placesAfter, toolsAfter } from '../gifts'
import { MAX_LEVEL, adapt } from '../level'
import { ROUNDS_PER_TRIP, goodChoices, isSaving, isStuck, levelOf, makeRound, needsHelp, type Round } from '../rounds'
import { PLACES, TOOLS, WAYS, fits, type Place, type Way } from '../tools'

const fresh = { used: [], slips: 0, here: 0, returns: 0 }
const levels = Array.from({ length: MAX_LEVEL + 1 }, (_, i) => i)
const TRIPS = [0, 1, 2, 3, 4, 5, 6, 20]

/** Every kind of round that can come, many times over. */
const MANY = TRIPS.flatMap((trips) =>
  levels.flatMap((level) =>
    Array.from({ length: ROUNDS_PER_TRIP }, (_, step) => {
      const random = seeded(trips * 100 + level * 10 + step + 1)
      let last: readonly Place[] = []
      return Array.from({ length: 40 }, () => {
        const round = makeRound({ trips, level, step, album: [], last }, random)
        const before = last
        last = round.places
        return { trips, level, step, round, before }
      })
    }).flat(),
  ),
)

describe('a round', () => {
  it('can always be finished, but never with just any tool', () => {
    for (const { round } of MANY) {
      expect(goodChoices(round).length).toBeGreaterThan(0)
      for (const place of round.places) expect(round.shelf.some((tool) => !fits(tool, place))).toBe(true)
      expect(new Set(round.shelf).size).toBe(round.shelf.length)
    }
  })

  it('brings only tools and places that are there already', () => {
    for (const { trips, round } of MANY) {
      for (const tool of round.shelf) expect(toolsAfter(trips)).toContain(tool)
      for (const place of round.places) expect(placesAfter(trips)).toContain(place)
    }
  })

  it('never has the same place twice, nor the same places as before', () => {
    for (const { trips, step, round, before } of MANY) {
      expect(new Set(round.places).size).toBe(round.places.length)
      if (trips > 0 && !(step === 0 && giftOf(trips))) expect(round.places).not.toEqual(before)
    }
  })

  it('gets harder with the level', () => {
    for (const { trips, level, step, round } of MANY.filter(({ trips }) => trips >= 5)) {
      if (step === 0 && giftOf(trips)) continue
      const at = levelOf(level, step)
      expect(round.places).toHaveLength(at < 2 ? 1 : 2)
      expect(round.shelf).toHaveLength([2, 3, 3, 3, 4][at])
      if (at === 2) expect(isSaving(round)).toBe(false)
    }
    const hard = MANY.filter(({ trips, level, step }) => trips >= 6 && level === MAX_LEVEL && step > 0)
    const saving = hard.filter(({ round }) => isSaving(round)).length / hard.length
    expect(saving).toBeGreaterThan(0.6)
    expect(saving).toBeLessThan(0.9)
  })

  it('has a dead end and a way around it when something must be saved', () => {
    const saving = MANY.map(({ round }) => round).filter(isSaving)
    expect(saving.length).toBeGreaterThan(50)
    for (const round of saving) {
      const first = round.shelf.filter((tool) => fits(tool, round.places[0]))
      const stuck = first.filter((tool) => isStuck({ ...round, used: [tool] }))
      expect(stuck.length).toBeGreaterThan(0)
      expect(stuck.length).toBeLessThan(first.length)
    }
  })

  it('keeps the balloon out of single places once it is known there', () => {
    const album = WAYS.map(({ way }) => way)
    const random = seeded(7)
    for (let i = 0; i < 200; i++) expect(makeRound({ trips: 9, level: 1, step: 1, album, last: [] }, random).shelf).not.toContain('balloon')
  })

  it('likes to show ways that are not in the album yet', () => {
    const album = WAYS.map(({ way }) => way).filter((way) => way !== 'cliff:sprout')
    const share = (known: Way[]) => {
      const random = seeded(3)
      return Array.from({ length: 600 }, () => makeRound({ trips: 9, level: 1, step: 1, album: known, last: [] }, random)).filter((r) => r.places[0] === 'cliff' && r.shelf.includes('sprout')).length
    }
    expect(share(album)).toBeGreaterThan(share([...album, 'cliff:sprout']) * 1.5)
  })
})

it('starts the same way for everybody, each tool good at one place and bad at another', () => {
  const trip = [0, 1, 2].map((step) => makeRound({ trips: 0, level: 1, step, album: [], last: [] }, Math.random))
  expect(trip.map(({ places }) => places[0])).toEqual(['river', 'cliff', 'rain'])
  for (const round of trip) expect(goodChoices(round)).toHaveLength(1)
})

it('tries a new tool at once, at one place where it works', () => {
  for (const { trips, step, round } of MANY) {
    const gift = giftOf(trips)
    if (step > 0 || !gift) continue
    expect(round.places).toHaveLength(1)
    expect(round.shelf).toContain(gift)
    expect(fits(gift, round.places[0])).toBe(true)
  }
})

it('brings all the tools and places in the end', () => {
  expect([...toolsAfter(5)].sort()).toEqual([...TOOLS].sort())
  expect([...placesAfter(2)].sort()).toEqual([...PLACES].sort())
  for (let trips = 1; trips <= 5; trips++) expect(toolsAfter(trips)).toEqual([...toolsAfter(trips - 1), giftOf(trips)])
  expect(giftOf(0)).toBeNull()
  expect(giftOf(6)).toBeNull()
})

describe('help', () => {
  const round: Round = { places: ['river', 'rain'], shelf: ['boat', 'umbrella', 'stairs'], ...fresh }
  it('comes after two slips at one place', () => {
    expect(needsHelp({ ...round, here: 1 })).toBe(false)
    expect(needsHelp({ ...round, here: 2 })).toBe(true)
  })
  it('waits when she had to go back for the first time', () => {
    expect(needsHelp({ ...round, returns: 1 })).toBe(false)
    expect(needsHelp({ ...round, returns: 2 })).toBe(true)
    expect(needsHelp({ ...round, returns: 2, used: ['boat'] })).toBe(false)
  })
  it('points to what leads all the way, not to the trap', () => {
    expect(goodChoices(round)).toEqual(['boat'])
    expect(goodChoices({ ...round, used: ['boat'] })).toEqual(['umbrella'])
    expect(isStuck({ ...round, used: ['umbrella'] })).toBe(true)
  })
})

it('follows how it goes', () => {
  const after = (slips: number[], level = 1) => slips.reduce((now, n) => adapt(now, n), { level, streak: 0 })
  expect(after([0, 0]).level).toBe(1)
  expect(after([0, 0, 0]).level).toBe(2)
  expect(after([0, 0, 1, 0, 0]).level).toBe(1)
  expect(after([2, 3]).level).toBe(0)
  expect(after([2, 1, 2]).level).toBe(1)
  expect(after([0, 0, 0], MAX_LEVEL).level).toBe(MAX_LEVEL)
  expect(after([5, 5], 0).level).toBe(0)
})
