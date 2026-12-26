import { beforeEach, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { hintOf, kindAfter, rightRoads, type StarRound } from '../../rules/round'
import { SAVE_KEY, emptySave, eraseSave, loadSave, writeSave, type Save } from '../save'
import { drawTo, launch, play, turnPiece } from '../session'

let storage: Map<string, string>
beforeEach(() => {
  storage = stubStorage()
  // Node has no window.
  Object.assign(globalThis, { window: globalThis })
})

const solved = (save: Save): Save => {
  let now = save
  if (now.round!.kind === 'stars') return rightRoads(now.round as StarRound)[0].reduce(drawTo, now)
  for (let cell = hintOf(now.round!); cell !== null; cell = hintOf(now.round!)) now = turnPiece(now, cell)
  return now
}

it('goes on from round to round, and comes back to every one as it was left', () => {
  const random = seeded(3)
  let save = emptySave()
  for (let n = 0; n < 40; n++) {
    save = play(save, random)
    expect(save.round!.kind).toBe(kindAfter(n))
    writeSave(save)
    expect(loadSave()).toEqual(save)
    expect(play(save, random)).toBe(save)
    save = solved(save)
    writeSave(save)
    expect(loadSave()).toEqual(save)
    const { run, save: next } = launch(save)!
    expect(run).toMatchObject({ arrived: true, first: true })
    expect(next).toEqual({ version: 1, rounds: n + 1, round: null })
    save = next
  }
})

it('keeps the road and counts the try when the unicorn does not arrive', () => {
  const save = play(emptySave(), seeded(1))
  const { run, save: next } = launch(save)!
  expect(run.arrived).toBe(false)
  expect(next.round).toEqual({ ...save.round, tries: 1 })
  expect(launch(solved(next))!.run.first).toBe(false)
})

it('keeps the islands when the round is damaged', () => {
  const save = { ...play({ ...emptySave(), rounds: 15 }, seeded(5)) }
  for (const round of [
    null, 7, { ...save.round, cols: 9 }, { ...save.round, stars: [1, 2] }, { ...save.round, target: 'x' }, { ...save.round, kind: 'maze' },
    { kind: 'plain', cols: 2, rows: 2, tries: 0, pieces: [null, null, null, null] }, { kind: 'plain', cols: 2, rows: 2, tries: 0, pieces: [{ shape: 'loop', turn: 0 }] },
  ]) {
    storage.set(SAVE_KEY, JSON.stringify({ ...save, round }))
    expect(loadSave()).toEqual({ version: 1, rounds: 15, round: null })
  }
  storage.set(SAVE_KEY, JSON.stringify({ ...save, round: { ...save.round, road: [0, 11, 'x', 1] } }))
  expect(loadSave().round).toMatchObject({ road: [0, 1] })
  storage.set(SAVE_KEY, 'broken')
  expect(loadSave()).toEqual(emptySave())
})

it('forgets only its own record', () => {
  storage.set('letter-zoo:save:v1', 'theirs')
  storage.set('rainbow-path:settings:v1', '{"sound":false}')
  writeSave({ ...emptySave(), rounds: 9 })
  eraseSave()
  expect(loadSave()).toEqual(emptySave())
  expect([...storage.keys()].sort()).toEqual(['letter-zoo:save:v1', 'rainbow-path:settings:v1'])
})
