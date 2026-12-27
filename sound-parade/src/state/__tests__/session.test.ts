// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import type { Member } from '../../rules/members'
import { ROUND_KINDS, answerOf, type Round } from '../../rules/rounds'
import { SAVE_KEY, SONGS_MAX, emptySave, loadSave, writeSave, type Save } from '../save'
import { begin, choose, companyOf, enter, isFree, march, nextParade, take } from '../session'

const bear: Member = { friend: 'bear', instrument: 'drum' }
const chick: Member = { friend: 'chick', instrument: 'bell' }
const rabbit: Member = { friend: 'rabbit', instrument: 'bell' }
const round: Round = { kind: 'next', members: [bear, chick, bear, chick], open: [3], options: [chick, bear], filled: 0, misses: 0, clean: true }
const free: Save = { ...emptySave(), step: 3 }

it('lets one try again until it fits', () => {
  const missed = choose(choose({ ...emptySave(), round }, bear).save, bear)
  expect(missed.right).toBe(false)
  expect(missed.save.round).toMatchObject({ misses: 2, filled: 0, clean: false })
  const { right, save, round: over } = choose(missed.save, chick)
  expect(right).toBe(true)
  expect(over?.filled).toBe(1)
  expect(save).toMatchObject({ round: null, step: 1, streak: -1, last: chick })
})

it('fills a copied row in its order', () => {
  const copy: Round = { kind: 'copy', members: [bear, chick], open: [0, 1], options: [chick, bear], filled: 0, misses: 0, clean: true }
  const first = choose({ ...emptySave(), round: copy }, chick)
  expect(first.right).toBe(false)
  const second = choose(first.save, bear)
  expect(second).toMatchObject({ right: true, save: { round: { filled: 1, misses: 0, clean: false } } })
  expect(choose(second.save, chick).save).toMatchObject({ round: null, step: 1 })
})

it('plays parade after parade until everybody is here, and on', () => {
  const random = seeded(3)
  let save = emptySave()
  const kinds = new Set<string>()
  for (let parade = 0; parade < 16; parade++) {
    for (let i = 0; i < 3; i++) {
      save = begin(save, random)
      expect(begin(save, random)).toBe(save)
      kinds.add(save.round!.kind)
      while (save.round) save = choose(save, answerOf(save.round)).save
    }
    expect(isFree(save)).toBe(true)
    expect(begin(save, random).round).toBeNull()
    expect(nextParade(save, random)).toBe(save)
    save = enter(save, companyOf(save).friends[parade % 4], 0).save
    save = nextParade(march(save), random)
    expect(save).toMatchObject({ parades: parade + 1, step: 0, row: [], marched: false })
  }
  expect(kinds.size).toBe(ROUND_KINDS.length)
  expect(companyOf(save).friends).toHaveLength(12)
  expect(save.level).toBe(4)
})

describe("one's own parade", () => {
  it('takes friends in at the end, and when full in the place of the chosen one', () => {
    let save = free
    for (const friend of ['bear', 'chick', 'chick', 'rabbit'] as const) {
      const next = enter(save, friend, 0)
      expect(next.place).toBe(save.row.length)
      save = next.save
    }
    expect(save.row).toEqual([bear, chick, chick, rabbit])
    const { save: changed, place } = enter(save, 'kitten', 1)
    expect(place).toBe(1)
    // The instrument stays in the row.
    expect(changed.row).toEqual([bear, { friend: 'kitten', instrument: 'bell' }, chick, rabbit])
  })

  it('has room for six from the fourth parade on', () => {
    let save: Save = { ...free, parades: 3 }
    for (let i = 0; i < 8; i++) save = enter(save, 'bear', 0).save
    expect(save.row).toHaveLength(6)
  })

  it('changes the instrument of the chosen one only', () => {
    const save = { ...free, row: [bear, bear] }
    expect(take(save, 'bell', 1).row).toEqual([bear, { friend: 'bear', instrument: 'bell' }])
    expect(take(save, 'bell', 5)).toBe(save)
  })

  it('brings one newcomer, however often it marches', () => {
    expect(march(free)).toBe(free)
    const once = march({ ...free, row: [bear] })
    expect(companyOf(once).instruments).toContain('marimba')
    expect(companyOf(march({ ...once, row: [chick] }))).toEqual(companyOf(once))
  })

  it('keeps the six newest songs, and the same one only once', () => {
    let save = march(march({ ...free, row: [bear] }))
    expect(save.songs).toEqual([[bear]])
    for (let n = 1; n <= 8; n++) save = march({ ...save, row: n % 2 ? [chick, bear] : [bear, chick] })
    expect(save.songs).toHaveLength(SONGS_MAX)
    expect(save.songs[0]).toEqual([bear, chick])
    expect(save.songs[1]).toEqual([chick, bear])
  })
})

describe('the save', () => {
  let stored: Map<string, string>
  beforeEach(() => {
    stored = stubStorage()
  })
  const load = (raw: object) => {
    stored.set(SAVE_KEY, JSON.stringify(raw))
    return loadSave()
  }

  it.each([
    begin(emptySave(), seeded(1)),
    { ...begin({ ...emptySave(), parades: 7, step: 1, kinds: ['copy', 'hold', 'next'] }, seeded(2)), level: 3, streak: 2, songs: [[bear], [chick, bear]], last: bear },
    { ...free, parades: 4, row: [bear, chick, chick, rabbit, bear], marched: true, songs: [[chick]] },
  ] as Save[])('comes back as it was', (save) => {
    writeSave(save)
    expect(loadSave()).toEqual(save)
  })

  it.each([null, 7, 'x', [], {}])('starts afresh from %j', (raw) => {
    stored.set(SAVE_KEY, JSON.stringify(raw))
    expect(loadSave()).toEqual(emptySave())
  })

  it('starts afresh from broken text', () => {
    stored.set(SAVE_KEY, '{oops')
    expect(loadSave()).toEqual(emptySave())
  })

  it.each([
    { ...round, kind: 'nothing' },
    { ...round, members: [bear, { friend: 'nobody', instrument: 'drum' }] },
    { ...round, open: [9] },
    { ...round, open: [] },
    { ...round, options: [bear] },
    { ...round, filled: 1 },
  ])('drops a round that cannot be played, but keeps the friends and songs', (broken) => {
    const songs = [[bear, chick], [{ friend: 'bear', instrument: 'nothing' }], 'x', []]
    expect(load({ ...emptySave(), parades: 5, round: broken, songs, level: 99, streak: 'x', step: -1, kinds: ['next'] })).toMatchObject({
      round: null, parades: 5, songs: [[bear, chick]], level: 0, streak: 0, step: 0,
    })
  })
})
