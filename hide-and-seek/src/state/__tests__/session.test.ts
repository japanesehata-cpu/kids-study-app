// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { ROUND_KINDS, type Round } from '../../rules/rounds'
import { SAVE_KEY, emptySave, loadSave, writeSave } from '../save'
import { finishGame, guess, hide, isFinale, newcomers } from '../session'

const round: Round = { kind: 'who', target: 'bear', friends: ['bear', 'lion', 'chick'], covers: ['bush'], part: 'top', tint: null, step: 0 }

it('shows more after every wrong guess and still takes the right one', () => {
  let save = { ...emptySave(), round }
  for (const step of [1, 2, 2]) {
    const next = guess(save, 'lion')
    expect(next.right).toBe(false)
    expect(next.save.round?.step).toBe(step)
    save = next.save as typeof save
  }
  const { right, save: found } = guess(save, 'bear')
  expect(right).toBe(true)
  expect(found).toMatchObject({ round: null, party: ['bear'], met: ['bear'], recent: ['bear'] })
})

it('judges the level by the first guess alone', () => {
  const missed = guess({ ...emptySave(), round, level: 2 }, 'lion').save
  expect(missed.streak).toBe(-1)
  expect(guess(missed, 'chick').save).toMatchObject({ level: 2, streak: -1 })
  expect(guess(missed, 'bear').save).toMatchObject({ level: 2, streak: -1 })
})

it('tells who of this game had never been met before', () => {
  expect(newcomers({ ...emptySave(), met: ['owl', 'bear', 'lion', 'chick'], party: ['lion', 'owl', 'chick'] })).toEqual(['lion', 'chick'])
  expect(newcomers({ ...emptySave(), met: ['bear', 'lion'], party: ['bear'] })).toEqual([])
  expect(newcomers({ ...emptySave(), met: ['bear', 'lion'], party: ['bear', 'lion'] })).toEqual(['bear', 'lion'])
})

it('plays game after game, finding five different friends in each', () => {
  const random = seeded(3)
  let save = emptySave()
  const kinds = new Set<string>()
  for (let game = 0; game < 12; game++) {
    for (let i = 0; i < 5; i++) {
      save = hide(save, random)
      expect(hide(save, random)).toBe(save)
      kinds.add(save.round!.kind)
      save = guess(save, save.round!.target).save
    }
    expect(isFinale(save)).toBe(true)
    expect(new Set(save.party).size).toBe(5)
    expect(hide(save, random).round).toBeNull()
    save = finishGame(save, random)
    expect(save).toMatchObject({ games: game + 1, party: [] })
  }
  expect(kinds.size).toBe(ROUND_KINDS.length)
  expect(save.met.length).toBeGreaterThan(18)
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

  it('comes back as it was', () => {
    const save = { ...guess(hide(emptySave(), seeded(1)), 'angel').save, met: ['owl' as const], games: 4, level: 3 }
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
    { ...round, target: 'nobody' },
    { ...round, friends: ['lion', 'chick'] },
    { ...round, friends: ['bear', 'angel'] },
    { ...round, covers: [] },
    { ...round, kind: 'where' },
    { ...round, kind: 'snack', target: 'owl', friends: ['owl', 'bear'] },
  ])('drops a round that cannot be played, but keeps the friends', (broken) => {
    expect(load({ ...emptySave(), met: ['owl', 'nobody', 'owl'], round: broken, level: 99, streak: 'x', order: ['who'] })).toMatchObject({
      round: null, met: ['owl'], level: 0, streak: 0, order: emptySave().order,
    })
  })

  it('has no round once all have been found', () => {
    expect(load({ ...emptySave(), party: ['bear', 'owl', 'lion', 'chick', 'puppy'], round }).round).toBeNull()
  })
})
