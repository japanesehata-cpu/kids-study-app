import { beforeEach, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { kindAfter, type Kind } from '../../rules/level'
import { practiceOf } from '../../rules/practice'
import { hintOf, makeRound } from '../../rules/round'
import { SAVE_KEY, emptySave, eraseSave, loadSave, writeSave, type Save } from '../save'
import { launch, layCard, play, takeCard } from '../session'

let storage: Map<string, string>
beforeEach(() => {
  storage = stubStorage()
  // Node has no window.
  Object.assign(globalThis, { window: globalThis })
})

const ALL: Kind[] = ['jump', 'ring', 'fix']

const solved = (save: Save): Save => {
  const hint = hintOf(save.round!)
  return hint ? solved('slot' in hint ? takeCard(save, hint.slot) : layCard(save, hint.card)) : save
}

it('goes on from round to round, and comes back to every one as it was left', () => {
  const random = seeded(3)
  let save = emptySave()
  for (let n = 0; n < 60; n++) {
    save = play(save, random)
    expect(save.round!.kind).toBe(kindAfter(n))
    writeSave(save)
    expect(loadSave()).toEqual(save)
    expect(play(save, random)).toBe(save)
    save = solved(save)
    writeSave(save)
    expect(loadSave()).toEqual(save)
    const { run, save: next, arrival } = launch(save)!
    expect(run).toMatchObject({ arrived: true, first: true })
    expect(arrival!.score).toMatchObject({ row: n + 1, bonus: (n + 1) * 20 })
    expect(next).toEqual({ version: 1, rounds: n + 1, row: n + 1, best: Math.max(save.best, arrival!.score.total), round: null, practised: (['jump', 'ring', 'fix'] as const).filter((_, i) => n >= 4 + i * 2) })
    save = next
  }
})

it('gives a round of practice once for each kind, also to those who have played for long', () => {
  const random = seeded(6)
  const kinds: string[] = []
  let save: Save = { ...emptySave(), rounds: 40 }
  for (let n = 40; n < 60; n++) {
    save = play(save, random)
    if (save.round!.practice) kinds.push(save.round!.kind)
    save = launch(solved(save))!.save
  }
  expect(kinds.sort()).toEqual(['fix', 'jump', 'ring'])
})

it('puts the practice in the place of a round that was left, but only if it is not done', () => {
  const left: Save = { ...emptySave(), rounds: 12, round: makeRound(12, seeded(1)) }
  // As it was kept before there was any practice.
  const { practised, ...old } = left
  expect(practised).toEqual([])
  storage.set(SAVE_KEY, JSON.stringify(old))
  expect(loadSave()).toEqual(left)
  const begun = layCard(play(loadSave(), seeded(1)), 1)
  expect(begun).toEqual({ ...left, round: { ...practiceOf('ring'), slots: [1, null] } })
  expect(play(begun, seeded(1))).toBe(begun)
  const known: Save = { ...left, practised: ['ring'] }
  expect(play(known, seeded(1))).toBe(known)
  const plain: Save = { ...emptySave(), rounds: 7, round: makeRound(7, seeded(1)) }
  expect(play(plain, seeded(1))).toBe(plain)
})

it('lays cards from the left, and leaves a gap where one is taken out', () => {
  let save = play({ ...emptySave(), rounds: 7 }, seeded(2))
  const slots = () => save.round!.slots
  for (const card of [4, 2, 0]) save = layCard(save, card)
  expect(slots()).toEqual([4, 2, 0])
  expect(layCard(save, 1)).toBe(save)
  save = takeCard(save, 1)
  expect(slots()).toEqual([4, null, 0])
  expect(takeCard(save, 1)).toBe(save)
  expect(layCard(save, 0)).toBe(save)
  save = layCard(save, 3)
  expect(slots()).toEqual([4, 3, 0])
})

it('keeps the row and counts the try when the kitten does not arrive', () => {
  const start = play({ ...emptySave(), rounds: 2 }, seeded(1))
  expect(launch(start)).toBeNull()
  const save = layCard(start, 0)
  const { run, save: next } = launch(save)!
  expect(run.arrived).toBe(false)
  expect(next.round).toEqual({ ...save.round, tries: 1 })
  expect(launch(solved(next))!.run.first).toBe(false)
})

it('does not count a look at the row as it was given', () => {
  const save = play({ ...emptySave(), rounds: 8, row: 3, practised: ALL }, seeded(4))
  const { run, save: next } = launch(save)!
  expect(run.arrived).toBe(false)
  expect(next.round!.tries).toBe(0)
  expect(next.row).toBe(3)
  expect(launch(solved(next))!.run.first).toBe(true)
  expect(launch(takeCard(next, 0))!.save.round!.tries).toBe(1)
})

it('takes only the row away when the kitten does not arrive', () => {
  const save = { ...play(emptySave(), seeded(1)), row: 4, best: 180 }
  const straight = launch(solved(save))!.arrival!
  expect(straight).toMatchObject({ best: 180, score: { row: 5, bonus: 100 } })
  const tried = launch(layCard(save, 1))!
  expect(tried.arrival).toBeNull()
  expect(tried.save).toMatchObject({ row: 0, best: 180 })
  const { arrival, save: next } = launch(solved(tried.save))!
  expect(arrival!.score).toEqual({ way: straight.score.way, row: 0, bonus: 0, total: straight.score.way })
  expect(next).toMatchObject({ rounds: 1, row: 0, best: 180 })
})

it('reads a record from before there were points', () => {
  storage.set(SAVE_KEY, JSON.stringify({ version: 1, rounds: 9, round: null }))
  expect(loadSave()).toEqual({ ...emptySave(), rounds: 9 })
})

it('keeps the town when the round is damaged', () => {
  const save = play({ ...emptySave(), rounds: 8, practised: ALL }, seeded(5))
  const round = save.round!
  for (const bad of [
    null, 7, { ...round, cols: 9 }, { ...round, kind: 'maze' }, { ...round, goal: 99 }, { ...round, items: [] }, { ...round, hand: [{ side: 7, steps: 1 }] },
    { ...round, given: null }, { ...round, slots: [] }, { ...round, ring: { from: 9, size: 2, times: 2 } }, { ...round, rocks: Array.from({ length: 16 }, (_, i) => i) },
  ]) {
    storage.set(SAVE_KEY, JSON.stringify({ ...save, round: bad }))
    expect(loadSave()).toEqual({ ...emptySave(), rounds: 8, practised: ALL })
  }
  storage.set(SAVE_KEY, JSON.stringify({ ...save, round: { ...round, slots: [1, 1, 'x'] } }))
  expect(loadSave().round!.slots).toEqual([1, null, null])
  storage.set(SAVE_KEY, 'broken')
  expect(loadSave()).toEqual(emptySave())
})

it('forgets only its own record', () => {
  storage.set('letter-zoo:save:v1', 'theirs')
  storage.set('cat-errand:settings:v1', '{"sound":false}')
  writeSave({ ...emptySave(), rounds: 9 })
  eraseSave()
  expect(loadSave()).toEqual(emptySave())
  expect([...storage.keys()].sort()).toEqual(['cat-errand:settings:v1', 'letter-zoo:save:v1'])
})
