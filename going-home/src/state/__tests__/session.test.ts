// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { ROUNDS_PER_TRIP, goodChoices, type Round } from '../../rules/rounds'
import { SAVE_KEY, emptySave, eraseSave, loadSave, writeSave, type Save } from '../save'
import { begin, isHome, nextTrip, use } from '../session'

let storage: Map<string, string>
beforeEach(() => {
  storage = stubStorage()
})

const ROUND: Round = { places: ['river', 'rain'], shelf: ['stairs', 'umbrella', 'boat'], used: [], slips: 0, here: 0, returns: 0 }
const at = (round: Partial<Round> = {}, save: Partial<Save> = {}): Save => ({ ...emptySave(), trips: 6, ...save, round: { ...ROUND, ...round } })

describe('using a tool', () => {
  it('keeps her where she is when it does not help', () => {
    const { save, outcome, found } = use(at(), 'stairs')!
    expect({ outcome, found }).toEqual({ outcome: 'slipped', found: null })
    expect(save.round).toEqual({ ...ROUND, slips: 1, here: 1 })
  })

  it('takes her to the next place and stays behind', () => {
    const { save, outcome, found } = use(at({ slips: 1, here: 1 }), 'boat')!
    expect({ outcome, found }).toEqual({ outcome: 'crossed', found: 'river:boat' })
    expect(save.round).toEqual({ ...ROUND, used: ['boat'], slips: 1, here: 0 })
    expect(save.album).toEqual(['river:boat'])
    expect(use(save, 'boat')).toBeNull()
  })

  it('takes her back to the beginning when nothing else would help', () => {
    const crossed = use(at(), 'umbrella')!
    expect(crossed.outcome).toBe('crossed')
    const { save, outcome } = use(crossed.save, 'boat')!
    expect(outcome).toBe('returned')
    expect(save.round).toEqual({ ...ROUND, slips: 1, returns: 1 })
    // What she found on the way stays found.
    expect(save.album).toEqual(['river:umbrella'])
  })

  it('does not go back while there is still a tool that helps', () => {
    expect(use(at({ used: ['boat'] }), 'stairs')!.outcome).toBe('slipped')
  })

  it('ends the round at the last place', () => {
    const { save, outcome } = use(at({ used: ['boat'] }, { step: 1, streak: 2 }), 'umbrella')!
    expect(outcome).toBe('crossed')
    expect(save).toMatchObject({ round: null, step: 2, last: ['river', 'rain'], level: 2, streak: 0 })
  })

  it('finds every way only once', () => {
    const { save, found } = use(at({}, { album: ['river:boat'] }), 'boat')!
    expect(found).toBeNull()
    expect(save.album).toEqual(['river:boat'])
  })
})

it('comes home after three rounds, and sets out again with something new', () => {
  const random = seeded(5)
  let save = begin(emptySave(), random)
  for (let i = 0; i < ROUNDS_PER_TRIP; i++) {
    expect(isHome(save)).toBe(false)
    while (save.round && save.step === i) save = use(save, goodChoices(save.round)[0])!.save
    save = begin(save, random)
  }
  expect(isHome(save)).toBe(true)
  expect(save.round).toBeNull()
  const next = begin(nextTrip(save), random)
  expect(next).toMatchObject({ trips: 1, step: 0 })
  expect(next.round!.shelf).toContain('slide')
  expect(nextTrip(next)).toBe(next)
  // One that is already there stays.
  expect(begin(next, random)).toBe(next)
})

describe('the record', () => {
  it('comes back as it was', () => {
    const save = at({ used: ['boat'], slips: 3, here: 1, returns: 1 }, { album: ['river:boat', 'cliff:stairs'], level: 3, streak: -1, last: ['cliff'], step: 2 })
    writeSave(save)
    expect(loadSave()).toEqual(save)
    eraseSave()
    expect(loadSave()).toEqual(emptySave())
  })

  it.each([
    ['a round without places', { round: { ...ROUND, places: [] } }],
    ['a round with more places than there are', { round: { ...ROUND, places: ['river', 'rain', 'drop'] } }],
    ['an unknown tool', { round: { ...ROUND, shelf: ['boat', 'rocket'] } }],
    ['a tool twice', { round: { ...ROUND, shelf: ['boat', 'boat'] } }],
    ['a finished round', { round: { ...ROUND, used: ['boat', 'umbrella'] } }],
    ['a crossing that cannot be', { round: { ...ROUND, used: ['stairs'] } }],
    ['a broken level', { level: 99, streak: 77, last: 'river', round: 'x', step: 9 }],
  ])('keeps the tools and the album in spite of %s', (_, damage) => {
    storage.set(SAVE_KEY, JSON.stringify({ ...at({}, { trips: 4, album: ['river:boat'] }), ...damage }))
    const save = loadSave()
    expect(save).toMatchObject({ trips: 4, album: ['river:boat'], round: null })
    expect(begin(save, seeded(1)).round).not.toBeNull()
  })

  it('survives nonsense', () => {
    for (const raw of ['', '{', 'null', '[]', '7', '{"trips":-1,"album":["a","river:boat","river:stairs"]}']) {
      storage.set(SAVE_KEY, raw)
      expect(loadSave()).toMatchObject({ trips: 0, step: 0 })
    }
    expect(loadSave().album).toEqual(['river:boat'])
  })
})
