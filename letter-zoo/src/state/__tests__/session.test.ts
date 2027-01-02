import { beforeEach, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMALS, isKnown } from '../../rules/animals'
import { SAVE_KEY, emptySave, loadSave, writeSave, type Save } from '../save'
import { scoreOf } from '../../rules/score'
import { advance, boardOf, explore, findWord, nextArea } from '../session'

let storage: Map<string, string>
beforeEach(() => {
  storage = stubStorage()
  Object.assign(globalThis, { window: globalThis })
})

const findAll = (save: Save) => boardOf(save)!.words.reduce((s, _, i) => findWord(s, i, false), save)

it('fills the whole zoo, in both languages, by playing on and on', () => {
  for (let seed = 0; seed < 8; seed++) {
    const random = seeded(seed)
    let save = emptySave()
    let area: Parameters<typeof explore>[1]
    const kinds: string[] = []
    while (!ANIMALS.every((a) => isKnown(save.finds, a))) {
      expect(save.rounds).toBeLessThan(110)
      save = explore(save, area, random)
      kinds.push(save.round!.kind)
      for (;;) {
        const next = advance(findAll(save))
        save = next.save
        if (next.arrival) {
          area = nextArea(save.finds, next.arrival.area)
          break
        }
      }
    }
    for (const kind of ['secret', 'mixed']) expect(kinds.filter((k) => k === kind).length).toBeGreaterThan(2)
  }
})

it('stays on a board until everyone is found', () => {
  const save = explore(emptySave(), undefined, seeded(1))
  const one = findWord(save, 0, false)
  expect(advance(one).save).toBe(one)
  expect(findWord(one, 0, false)).toBe(one)
  expect(advance(findAll(save)).save.round!.at).toBe(1)
})

it('leaves a round only for another area that is open', () => {
  const home = { ja: 1, en: 1 }
  const save = explore({ ...emptySave(), finds: { cat: home, dog: home, bee: home } }, 'garden', seeded(1))
  expect(explore(save, undefined, seeded(2))).toBe(save)
  expect(explore(save, 'garden', seeded(2))).toBe(save)
  expect(explore(save, 'farm', seeded(2)).round!.area).toBe('farm')
})

it('comes back to the same board, with what was found', () => {
  const save = findWord(explore(emptySave(), undefined, seeded(2)), 1, false)
  writeSave(save)
  expect(loadSave()).toEqual(save)
})

it('keeps the zoo when the round is damaged', () => {
  const save = findWord(explore(emptySave(), undefined, seeded(3)), 0, true)
  const broken = [
    { ...save.round, boards: [] }, { ...save.round, at: 5 }, { ...save.round, area: 'moon' }, 'x',
    { ...save.round, boards: [{ ...save.round!.boards[0], cells: Array(9).fill('ね') }, save.round!.boards[1]] },
  ]
  for (const round of broken) {
    storage.set(SAVE_KEY, JSON.stringify({ ...save, round }))
    expect(loadSave()).toEqual({ ...save, round: null })
  }
  storage.set(SAVE_KEY, '{')
  expect(loadSave()).toEqual(emptySave())
  storage.set(SAVE_KEY, JSON.stringify({ finds: { cat: { ja: 2, en: 'x' }, dog: 3 }, rounds: -1 }))
  expect(loadSave()).toEqual({ ...emptySave(), finds: { cat: { ja: 2, en: 0 } } })
})

it('counts the points of a round, and keeps the highest', () => {
  const begin = explore(emptySave(), undefined, seeded(1))
  const japanese = advance(findAll(begin)).save
  expect(scoreOf(japanese.round!)).toBe(50)
  // The row goes on with the English names.
  const { save, arrival } = advance(findAll(japanese))
  expect(arrival).toMatchObject({ score: 140, best: 0 })
  expect(arrival!.words).toHaveLength(4)
  expect(arrival!.newcomers).toEqual(arrival!.animals)
  expect(save.best).toBe(140)

  const helped = (s: Save) => boardOf(s)!.words.reduce((now, _, i) => findWord(now, i, true), s)
  const again = advance(helped(advance(helped(explore({ ...save, rounds: 0 }, 'garden', seeded(2)))).save))
  expect(again.arrival!.score).toBe(10 * again.arrival!.words.length)
  expect(again.arrival!.best).toBe(140)
  expect(again.save.best).toBe(140)
})

it('welcomes as new only those who have never lived here', () => {
  const home = { ja: 1, en: 0 }
  const save = explore({ ...emptySave(), rounds: 5, finds: { dog: home, cat: home } }, undefined, seeded(4))
  const { arrival } = advance(findAll(advance(findAll(save)).save))
  const old = arrival!.animals.filter((a) => a in { dog: 1, cat: 1 })
  expect(old.length).toBeGreaterThan(0)
  expect(arrival!.newcomers.length).toBeGreaterThan(0)
  expect([...arrival!.newcomers, ...old].sort()).toEqual([...arrival!.animals].sort())
})

it('reads a record from before there were points', () => {
  const { best: _, ...old } = { ...emptySave(), rounds: 3, finds: { cat: { ja: 2, en: 1 } } }
  storage.set(SAVE_KEY, JSON.stringify(old))
  expect(loadSave()).toEqual({ ...old, best: 0 })
})
