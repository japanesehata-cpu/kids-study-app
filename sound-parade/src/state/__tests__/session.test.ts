// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { companyAfter } from '../../rules/company'
import type { Member } from '../../rules/members'
import { answerOf, type Round } from '../../rules/rounds'
import { SAVE_KEY, SONGS_MAX, emptySave, loadSave, writeSave, type Save } from '../save'
import { answer, begin, isMaking, march, nextParade } from '../session'

const bear: Member = { friend: 'bear', instrument: 'drum', count: 1 }
const chick: Member = { friend: 'chick', instrument: 'bell', count: 3 }
const rabbit: Member = { friend: 'rabbit', instrument: 'bell', count: 2 }
const round: Round = { members: [bear, chick, bear, chick], unit: 2, open: 3, misses: 0 }
const free: Save = { ...emptySave(), step: 3 }

it('takes nothing but the very count', () => {
  for (const count of [0, 1, 2, 4, 5, 6]) expect(answer({ ...emptySave(), round }, count)).toMatchObject({ right: false, save: { step: 0, round: { misses: 1 } } })
  expect(answer({ ...emptySave(), round }, 3)).toMatchObject({ right: true, save: { step: 1, round: null, last: chick, streak: 1 } })
})

it('lets one try again until it fits', () => {
  const missed = answer(answer({ ...emptySave(), round }, 5).save, 1)
  expect(missed.save.round).toMatchObject({ misses: 2 })
  expect(answer(missed.save, 3)).toMatchObject({ right: true, save: { round: null, step: 1, streak: -1 } })
})

it('plays parade after parade until everybody is here, and on', () => {
  const random = seeded(3)
  let save = emptySave()
  for (let parade = 0; parade < 16; parade++) {
    for (let i = 0; i < 3; i++) {
      save = begin(save, random)
      expect(begin(save, random)).toBe(save)
      save = answer(save, answerOf(save.round!).count).save
    }
    expect(isMaking(save)).toBe(true)
    expect(begin(save, random).round).toBeNull()
    expect(nextParade(save)).toBe(save)
    save = nextParade(march(save, [bear, chick]))
    expect(save).toMatchObject({ parades: parade + 1, step: 0, marched: false })
  }
  expect(companyAfter(save.parades).friends).toHaveLength(12)
  expect(save.level).toBe(4)
})

describe("one's own parade", () => {
  it('marches only when both are decided about, and only after the rounds', () => {
    expect(march(free, [])).toBe(free)
    expect(march(free, [bear])).toBe(free)
    const early = emptySave()
    expect(march(early, [bear, chick])).toBe(early)
    expect(march(free, [bear, chick])).toMatchObject({ marched: true, step: 3, parades: 0 })
  })

  it('keeps the six newest songs as they marched, and the same one only once', () => {
    let save = march(march(free, [bear, chick]), [bear, chick])
    expect(save.songs).toEqual([[bear, chick, bear, chick, bear, chick]])
    // Another count is another song.
    for (let n = 1; n <= 8; n++) save = march(save, [{ ...bear, count: (n % 6) + 1 }, chick])
    expect(save.songs).toHaveLength(SONGS_MAX)
    expect(save.songs[0].map((m) => m.count)).toEqual([3, 3, 3, 3, 3, 3])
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
    { ...begin({ ...emptySave(), parades: 7, step: 1, level: 4 }, seeded(2)), streak: 2, songs: [[bear], [chick, bear]], last: bear },
    { ...free, parades: 4, marched: true, songs: [[chick]] },
  ] as Save[])('comes back as it was', (save) => {
    writeSave(save)
    expect(loadSave()).toEqual(save)
  })

  it('keeps the friends and songs of version 1, which sound as they did', () => {
    const old = (friend: string, instrument: string) => ({ friend, instrument })
    expect(load({
      version: 1, parades: 9, step: 1, kinds: ['next', 'copy', 'hold'], level: 3, streak: 2, last: old('bear', 'drum'), row: [], marched: false,
      round: { kind: 'copy', members: [old('bear', 'drum')], open: [0], options: [old('bear', 'drum')], filled: 0, misses: 0, clean: true },
      songs: [[old('bear', 'drum'), old('squirrel', 'harp')]],
    })).toEqual({
      ...emptySave(), parades: 9, step: 1, songs: [[bear, { friend: 'squirrel', instrument: 'harp', count: 4 }]],
    })
    // Whoever had marched already may still go on.
    expect(load({ version: 1, parades: 2, step: 3, row: [old('bear', 'drum')], marched: true })).toEqual({ ...emptySave(), parades: 2, step: 3, marched: true })
    // A row was once kept, too.
    expect(load({ ...free, row: [bear, chick, rabbit] })).toEqual(free)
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
    { ...round, members: [bear, { ...chick, friend: 'nobody' }, bear, chick] },
    { ...round, members: [bear, chick, bear, { ...chick, count: 0 }] },
    { ...round, members: [bear, chick, bear, { ...chick, count: 2 }] },
    { ...round, open: 9 },
    { ...round, open: 1 },
    { ...round, unit: 0 },
    // Two friends: nothing repeats before the answer.
    { ...round, members: [bear, { ...chick, count: 1 }], unit: 1, open: 1 },
    { ...round, members: [bear, bear, bear], unit: 1, open: 2 },
  ])('drops a round that cannot be played, but keeps the friends and songs', (broken) => {
    const songs = [[bear, chick], [{ ...bear, instrument: 'nothing' }], [{ ...bear, count: 7 }], 'x', []]
    expect(load({ ...emptySave(), parades: 5, round: broken, songs, level: 99, streak: 'x', step: -1 })).toMatchObject({
      round: null, parades: 5, songs: [[bear, chick]], level: 1, streak: 0, step: 0,
    })
  })
})
