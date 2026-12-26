import { beforeEach, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { ANIMALS, isKnown } from '../../rules/animals'
import { SAVE_KEY, emptySave, loadSave, writeSave, type Save } from '../save'
import { advance, boardOf, explore, findWord, nextArea } from '../session'

let storage: Map<string, string>
beforeEach(() => {
  storage = stubStorage()
  Object.assign(globalThis, { window: globalThis })
})

const findAll = (save: Save) => boardOf(save)!.words.reduce((s, _, i) => findWord(s, i), save)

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
  const one = findWord(save, 0)
  expect(advance(one).save).toBe(one)
  expect(findWord(one, 0)).toBe(one)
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
  const save = findWord(explore(emptySave(), undefined, seeded(2)), 1)
  writeSave(save)
  expect(loadSave()).toEqual(save)
})

it('keeps the zoo when the round is damaged', () => {
  const save = findWord(explore(emptySave(), undefined, seeded(3)), 0)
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
