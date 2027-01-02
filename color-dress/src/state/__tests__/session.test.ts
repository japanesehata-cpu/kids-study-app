// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { DROPS, mixOf, sizeOf, type Mix } from '../../rules/colors'
import { nextTouch } from '../../rules/hint'
import { PARTS, noDishes, partsOf } from '../../rules/orders'
import { SET } from '../../rules/people'
import { plus } from '../../rules/splits'
import { SAVE_KEY, emptySave, eraseSave, loadSave, writeSave, type Round, type Save } from '../save'
import { add, begin, finishOwn, hasYellow, isOwnReady, nextSet, take } from '../session'

let storage: Map<string, string>
beforeEach(() => {
  storage = stubStorage()
})

const ROUND: Round = { kind: 'order', wearer: 'curls', wish: { ribbon: 'purple', skirt: 'orange' }, shelf: [3, 2, 1, 0], dishes: noDishes(), tries: 0 }
const at = (round: Partial<Round> = {}, save: Partial<Save> = {}): Save => ({ ...emptySave(), dressed: 7, level: 2, ...save, round: { ...ROUND, ...round } })
const all = (round: Round): Mix => PARTS.map((part) => mixOf(round.dishes[part])).reduce(plus, round.shelf)

describe('sharing out the drops', () => {
  it('says nothing before the last drop, and takes any right way', () => {
    let save = at()
    const steps = [['ribbon', 'red'], ['ribbon', 'blue'], ['ribbon', 'blue'], ['skirt', 'yellow'], ['skirt', 'red']] as const
    for (const [part, drop] of steps) {
      const step = add(save, part, drop)!
      expect(step.outcome).toBe('moved')
      expect(all(step.save.round!)).toEqual([3, 2, 1, 0])
      save = step.save
    }
    const last = add(save, 'ribbon', 'red')!
    expect(last).toMatchObject({ outcome: 'done', colors: { ribbon: 'purple', skirt: 'orange' }, news: ['purple', 'orange'] })
    expect(last.save).toMatchObject({ dressed: 8, phase: 'order', round: null, streak: 1, last: ROUND.wish, colors: { purple: [2, 2, 0, 0], orange: [1, 0, 1, 0] }, guests: [{ wearer: 'curls', colors: { ribbon: 'purple', skirt: 'orange' } }] })
  })

  it('keeps everything where it is when it is not right yet', () => {
    const before = at({ shelf: [0, 0, 0, 1], dishes: { ...noDishes(), ribbon: ['red', 'blue'], skirt: ['red', 'yellow'] } })
    const step = add(before, 'skirt', 'white')!
    expect(step.outcome).toBe('notYet')
    expect(step.save.round).toMatchObject({ tries: 1, dishes: { skirt: ['red', 'yellow', 'white'] } })
    const back = take(step.save, 'skirt', 0)!
    expect(back.round).toMatchObject({ shelf: [1, 0, 0, 0], dishes: { skirt: ['yellow', 'white'] } })
  })

  it('moves nothing that is not there or has no room', () => {
    const save = at({ dishes: { ...noDishes(), ribbon: ['red', 'red', 'red', 'red'] } })
    expect(add(save, 'ribbon', 'blue')).toEqual({ save, outcome: 'full' })
    expect(add(save, 'ribbon', 'white')).toBeNull()
    expect(add(save, 'sleeves', 'red')).toBeNull()
    expect(take(save, 'ribbon', 4)).toBeNull()
    expect(take(save, 'skirt', 0)).toBeNull()
  })

  it('remembers how a color was made the first time', () => {
    const save = at({ wish: { skirt: 'pink' }, shelf: [1, 0, 0, 0], dishes: { ...noDishes(), skirt: ['red', 'white', 'white'] } }, { colors: { pink: [1, 0, 0, 1] } })
    const step = add(save, 'skirt', 'red')!
    expect(step).toMatchObject({ outcome: 'done', news: [] })
    expect(step.save.colors).toEqual({ pink: [1, 0, 0, 1] })
  })

  it('takes whatever is left where there is a question mark', () => {
    const save = at({ kind: 'surprise', wish: { ribbon: 'purple', skirt: '?' }, shelf: [1, 1, 0, 2] })
    const done = [['ribbon', 'red'], ['ribbon', 'blue'], ['skirt', 'white'], ['skirt', 'white']] as const
    expect(done.reduce((now, [part, drop]) => add(now, part, drop)!.save, save)).toMatchObject({ round: null, dressed: 8 })
    // Everything in one part leaves the other one bare.
    const bare = [['ribbon', 'red'], ['ribbon', 'blue'], ['ribbon', 'white'], ['ribbon', 'white']] as const
    expect(bare.reduce((now, [part, drop]) => add(now, part, drop)!.save, save).round?.tries).toBe(1)
  })
})

/** Plays with the help alone. */
function play(save: Save, random: () => number): Save {
  let now = begin(save, random)
  const start = all(now.round!)
  for (let touches = 0; now.round; touches++) {
    expect(touches).toBeLessThan(60)
    if (isOwnReady(now.round)) return finishOwn(now)!.save
    const chosen = partsOf(now.round.wish).find((part) => nextTouch(now.round!, part)?.on !== 'part')!
    const touch = nextTouch(now.round, chosen)!
    if (touch.on === 'bottle') now = add(now, chosen, touch.drop)!.save
    else if (touch.on === 'dish') now = take(now, chosen, touch.index)!
    if (now.round) expect(all(now.round)).toEqual(start)
  }
  return now
}

describe('set after set', () => {
  it('goes from five guests to her own dress, to the ball and on', () => {
    const random = seeded(4)
    let save = emptySave()
    for (let set = 0; set < 4; set++) {
      for (let i = 0; i < SET; i++) {
        expect(save).toMatchObject({ phase: 'order', dressed: set * SET + i })
        const { round } = begin(save, random)
        // The yellow bottle is a present of the first ball.
        if (set === 0) expect(all(round!)[DROPS.indexOf('yellow')]).toBe(0)
        expect(round!.kind).toBe(i === 2 ? (set % 2 ? 'surprise' : 'fix') : 'order')
        save = play(save, random)
      }
      expect(save.phase).toBe('own')
      const own = begin(save, random).round!
      expect(own).toMatchObject({ kind: 'own', wearer: 'coco' })
      expect(all(own)[DROPS.indexOf('yellow')] > 0).toBe(set > 0)
      save = play(save, random)
      expect(save).toMatchObject({ phase: 'ball', round: null })
      expect(save.guests.map(({ wearer }) => wearer)).toHaveLength(SET + 1)
      expect(new Set(save.guests.map(({ wearer }) => wearer)).size).toBe(SET + 1)
      expect(save.closet).toHaveLength(set + 1)
      expect(hasYellow(save)).toBe(set > 0)
      expect(begin(save, random)).toBe(save)
      save = nextSet(save)
      expect(hasYellow(save)).toBe(true)
      expect(save.guests).toEqual([])
    }
    // Nothing ever went wrong, so it got harder.
    expect(save.level).toBeGreaterThanOrEqual(3)
  })

  it('finishes her own dress only when every part has some color', () => {
    const own: Round = { kind: 'own', wearer: 'coco', wish: { ribbon: '?', sleeves: '?', skirt: '?' }, shelf: [0, 0, 0, 1], dishes: { ribbon: ['red', 'red', 'red', 'red'], sleeves: ['blue', 'blue', 'blue'], skirt: [] }, tries: 0 }
    const save: Save = { ...emptySave(), dressed: 5, phase: 'own', round: own }
    expect(finishOwn(save)).toBeNull()
    expect(finishOwn(add(save, 'sleeves', 'white')!.save)).toBeNull()
    expect(finishOwn(add(save, 'skirt', 'white')!.save)!.save.closet).toEqual([{ ribbon: 'red', sleeves: 'blue', skirt: 'white' }])
  })
})

describe('the points', () => {
  const right = (save: Save) => add(add(save, 'skirt', 'red')!.save, 'skirt', 'yellow')!
  const fresh = (more: Partial<Save> = {}) => at({ wish: { ribbon: 'purple', skirt: 'orange' }, shelf: [1, 0, 1, 0], dishes: { ...noDishes(), ribbon: ['red', 'blue'] } }, more)

  it('give more the more dresses in a row are right at the first go', () => {
    const first = right(fresh())
    expect(first.score).toEqual({ row: 1, points: 40 + 20 })
    expect(first.save).toMatchObject({ row: 1, guests: [{ points: 60 }] })
    expect(right(fresh({ row: 6 })).score).toEqual({ row: 7, points: 40 + 140 })
  })

  it('begin the row again after "not yet", but count the drops all the same', () => {
    const save = fresh({ row: 6 })
    const wrong = add(add(save, 'ribbon', 'red')!.save, 'skirt', 'yellow')!
    expect(wrong.outcome).toBe('notYet')
    const back = take(wrong.save, 'ribbon', 2)!
    const done = add(back, 'skirt', 'red')!
    expect(done).toMatchObject({ outcome: 'done', score: { row: 0, points: 40 }, save: { row: 0 } })
  })

  it('leave the highest score of five dresses, and remember what it was before', () => {
    const own: Round = { kind: 'own', wearer: 'coco', wish: { ribbon: '?', sleeves: '?', skirt: '?' }, shelf: [0, 0, 0, 0], dishes: { ribbon: ['red'], sleeves: ['blue'], skirt: ['white'] }, tries: 0 }
    const guests = ([90, 120] as const).map((points, i) => ({ wearer: (['bob', 'buns'] as const)[i], colors: { skirt: 'pink' as const }, points }))
    const at = (best: number): Save => finishOwn({ ...emptySave(), dressed: 5, phase: 'own', round: own, guests, best })!.save
    expect(at(150)).toMatchObject({ best: 210, beaten: 150 })
    expect(at(300)).toMatchObject({ best: 300, beaten: 300 })
    expect(at(150).guests.at(-1)).toMatchObject({ wearer: 'coco', points: 0 })
  })
})

describe('the record', () => {
  const KEPT = { dressed: 12, colors: { pink: [1, 0, 0, 1] as const }, closet: [{ ribbon: 'red', sleeves: 'sky', skirt: 'lemon' }] as const }

  it('comes back as it was', () => {
    const save = at({ tries: 2, shelf: [2, 2, 1, 0], dishes: { ...noDishes(), ribbon: ['red'] } }, { ...KEPT, level: 3, streak: -1, last: { skirt: '?', ribbon: 'teal' }, guests: [{ wearer: 'bob', colors: { skirt: 'pink' }, points: 90 }], row: 4, best: 540, beaten: 300 })
    writeSave(save)
    expect(loadSave()).toEqual(save)
    eraseSave()
    expect(loadSave()).toEqual(emptySave())
  })

  it.each([
    ['a round without parts', { round: { ...ROUND, wish: {} } }],
    ['an unknown color', { round: { ...ROUND, wish: { skirt: 'glitter' } } }],
    ['an unknown drop', { round: { ...ROUND, dishes: { ...noDishes(), skirt: ['black'] } } }],
    ['a dish that runs over', { round: { ...ROUND, dishes: { ...noDishes(), skirt: Array(5).fill('red') } } }],
    ['drops that lead nowhere', { round: { ...ROUND, shelf: [1, 0, 0, 0] } }],
    ['far too many drops', { round: { ...ROUND, shelf: [900000, 2, 1, 0] } }],
    ['a round of another phase', { round: { ...ROUND, kind: 'own' } }],
    ['nobody to wear it', { round: { ...ROUND, wearer: 'ghost' } }],
    ['broken numbers', { level: 99, streak: 7, last: 'pink', guests: 'all', round: 7, row: -1, best: 'many' }],
  ])('keeps the book and her dresses in spite of %s', (_, damage) => {
    storage.set(SAVE_KEY, JSON.stringify({ ...at({}, KEPT), ...damage }))
    const save = loadSave()
    expect(save).toMatchObject({ ...KEPT, round: null })
    expect(sizeOf(begin(save, seeded(1)).round!.shelf) + Object.values(begin(save, seeded(1)).round!.dishes).flat().length).toBeGreaterThan(3)
  })

  it('throws out only what is broken', () => {
    storage.set(SAVE_KEY, JSON.stringify({ dressed: 3, colors: { pink: [1, 0, 0, 1], white: [0, 0, 0, 1], toString: [1, 1, 1, 1], red: 'x' }, closet: [{ skirt: 'red' }, null, { hat: 'red' }, { skirt: 'nope' }] }))
    expect(loadSave()).toMatchObject({ colors: { pink: [1, 0, 0, 1] }, closet: [{ skirt: 'red' }], level: 1 })
    expect(Object.keys(loadSave().colors)).toEqual(['pink'])
  })

  it('survives nonsense', () => {
    for (const raw of ['', '{', 'null', '[]', '7', '{"dressed":-1,"closet":{},"colors":[]}']) {
      storage.set(SAVE_KEY, raw)
      expect(loadSave()).toEqual(emptySave())
    }
  })
})
