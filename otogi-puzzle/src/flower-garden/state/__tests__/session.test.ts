// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { cellsOf, seeded, valuesOf } from '../../rules/__tests__/helpers'
import { PLANTED_MAX, plant } from '../../rules/garden'
import { stubStorage } from '../../../shared/__tests__/memoryStorage'
import { SAVE_KEY, emptySave, loadSave, writeSave } from '../save'
import { arrivesAt, residentCount } from '../../rules/residents'
import { scoreOf } from '../../rules/score'
import { arrivalsOf, openField, rescuePieces, swipe, type Session } from '../session'

beforeEach(() => void stubStorage())

function withBoard(session: Session, values: Parameters<typeof cellsOf>, bloomed = 0): Session {
  const board = { ...session.board, cells: cellsOf(...values), bloomed, nextId: 50 }
  return { ...session, board, save: { ...session.save, boards: { [board.field]: board } } }
}

describe('save', () => {
  it('restores the board, the next piece, the flower count and the garden', () => {
    const { save } = openField({ ...emptySave(), garden: { total: 9, recent: [7, 10], golden: [false, true] } }, 'caterpillar', seeded(4))
    writeSave(save)
    const back = loadSave()
    const [before, after] = [save.boards.caterpillar!, back.boards.caterpillar!]
    expect(valuesOf(after.cells)).toEqual(valuesOf(before.cells))
    expect(after.next).toMatchObject({ kind: before.next.kind, value: before.next.value })
    expect(after.bloomed).toBe(before.bloomed)
    expect(back.garden).toEqual({ total: 9, recent: [7, 10], golden: [false, true] })
    expect(back.lastField).toBe('caterpillar')
  })

  it('starts fresh from unreadable data', () => {
    localStorage.setItem(SAVE_KEY, '{oops')
    expect(loadSave()).toEqual(emptySave())
  })

  it('restores the twists, and gives older boards the ones their field starts with', () => {
    const { save } = openField({ ...emptySave(), lastTwists: ['caterpillar'] }, 'various', seeded(4))
    writeSave(save)
    expect(loadSave()).toMatchObject({ lastTwists: ['rainbow'], boards: { various: { twists: ['rainbow'] } } })
    expect(valuesOf(loadSave().boards.various!.cells)).toEqual(valuesOf(save.boards.various!.cells))

    const { lastTwists: _, ...old } = JSON.parse(localStorage.getItem(SAVE_KEY)!)
    delete old.boards.various.twists
    localStorage.setItem(SAVE_KEY, JSON.stringify(old))
    expect(loadSave()).toMatchObject({ lastTwists: ['caterpillar'], boards: { various: { twists: ['caterpillar'] } } })
  })

  it('drops only a damaged board and keeps the garden', () => {
    const { save } = openField({ ...emptySave(), garden: { total: 30, recent: [7], golden: [false] } }, 'ten', seeded(4))
    writeSave(save)
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY)!)
    raw.boards.ten.cells[0] = { kind: 'fairy', value: 99 }
    localStorage.setItem(SAVE_KEY, JSON.stringify(raw))
    const back = loadSave()
    expect(back.boards.ten).toBeUndefined()
    expect(back.garden.total).toBe(30)
  })
})

it('goes on from where a chance was missed, and reads saves from before golden flowers', () => {
  const start = withBoard(openField({ ...emptySave(), garden: { total: 2, recent: [7, 10], golden: [true, false] } }, 'ten', seeded(1)), [3, 7, ...Array(14).fill(0)])
  const { board, save } = swipe({ ...start, board: { ...start.board, bloomed: 2, golden: [true, false] } }, 'down', seeded(1))!.session
  expect(board.missed).toBe(true)
  writeSave(save)
  expect(loadSave()).toMatchObject({ boards: { ten: { bloomed: 2, golden: [true, false], missed: true } }, garden: { golden: [true, false] } })

  const old = JSON.parse(localStorage.getItem(SAVE_KEY)!)
  delete old.garden.golden
  delete old.boards.ten.golden
  delete old.boards.ten.missed
  localStorage.setItem(SAVE_KEY, JSON.stringify(old))
  expect(loadSave()).toMatchObject({ boards: { ten: { bloomed: 2, golden: [false, false], missed: false } }, garden: { total: 2, recent: [7, 10], golden: [false, false] } })
})

describe('points', () => {
  it('leave everybody in the garden who came for flowers before there were points', () => {
    for (const [total, here] of [[0, 0], [4, 0], [5, 1], [31, 3], [119, 5], [500, 6]]) {
      const { points: _points, best: _best, ...old } = { ...emptySave(), garden: { total, recent: [7] } }
      localStorage.setItem(SAVE_KEY, JSON.stringify(old))
      expect(residentCount(loadSave().points)).toBe(here)
    }
  })

  it('are restored with the records, and a board with its butterfly', () => {
    const open = openField({ ...emptySave(), points: 730, best: { first: 340, ten: 90 } }, 'ten', seeded(1))
    writeSave({ ...open.save, boards: { ten: { ...open.board, helper: true } } })
    expect(loadSave()).toMatchObject({ points: 730, best: { first: 340, ten: 90 }, boards: { ten: { helper: true } } })
  })
})

describe('session', () => {
  it('keeps each field where it was left', () => {
    const a = openField(emptySave(), 'ten', seeded(1))
    const b = openField(a.save, 'first', seeded(2))
    expect(openField(b.save, 'ten', seeded(3)).board).toBe(a.board)
  })

  it('plants the flower and moves on to the next field when complete', () => {
    const start = withBoard(openField(emptySave(), 'ten', seeded(1)), [3, 7, ...Array(14).fill(0)], 9)
    start.board.golden = Array(9).fill(false)
    const { session } = swipe(start, 'left', seeded(1))!
    // One golden flower, and fifteen cells left empty.
    expect(session.finished).toEqual({ field: 'ten', filled: true, score: 90 + 20 + 150, record: true, best: 0, pointsBefore: 0, guest: null })
    expect(session.save).toMatchObject({ points: 260, best: { ten: 260 } })
    expect(session.save.garden).toEqual({ total: 1, recent: [10], golden: [true] })
    expect(session.save).toMatchObject({ lastField: 'caterpillar', clearedFields: ['ten'] })
    expect(session.save.boards.ten).toBeUndefined()
    expect(swipe(session, 'left', seeded(1))).toBeNull()
  })

  it('plants the flower of a woken bud too, and brings new twists the next time', () => {
    const open = openField({ ...emptySave(), lastTwists: ['rainbow'] }, 'various', seeded(1))
    const { target } = open.board
    const start = withBoard(open, [target - 9, 9, 0, 0, 'S', ...Array<number>(11).fill(0)], 6)
    const { session, turn } = swipe(start, 'left', seeded(1))!
    expect(turn.blooms).toBe(2)
    expect(session.save.garden).toEqual({ total: 2, recent: [target, target], golden: [true, true] })
    expect(session.finished?.field).toBe('various')
    expect(openField(session.save, 'various', seeded(2)).board.twists).toHaveLength(2)
  })

  it('ends where nothing can move, keeps what was won, and begins the same field again', () => {
    // Only the 5 and the 6 in the last row can move, into the corner; then the board is full.
    const values = [9, 2, 9, 5, 8, 9, 8, 9, 9, 8, 9, 8, 8, 7, 8, 0]
    const open = openField({ ...emptySave(), points: 80, best: { ten: 200 } }, 'ten', seeded(1))
    const start = withBoard(open, values, 2)
    const next = { ...start.board.next, kind: 'fairy' as const, value: 9 }
    const { session } = swipe({ ...start, board: { ...start.board, golden: [true, true], next } }, 'right', seeded(1))!
    expect(session.finished).toEqual({ field: 'ten', filled: false, score: 50, record: false, best: 200, pointsBefore: 80, guest: null })
    expect(arrivalsOf(session.finished!)).toEqual([0])
    expect(session.save).toMatchObject({ lastField: 'ten', clearedFields: [], points: 130, best: { ten: 200 }, boards: {} })
    expect(openField(session.save, 'ten', seeded(2)).board.bloomed).toBe(0)
  })

  it('ends a board at once that was left stuck when help still came every time', () => {
    const open = openField(emptySave(), 'ten', seeded(1))
    const { save } = withBoard(open, Array(16).fill(6), 3)
    save.boards.ten!.golden = [false, true, false]
    writeSave(save)
    const { finished } = openField(loadSave(), 'ten', seeded(2))
    expect(finished).toMatchObject({ filled: false, score: 40, record: true })
  })

  it('invites a new guest to every golden dance, and remembers her', () => {
    let save = emptySave()
    for (let i = 1; i <= 4; i++) {
      const start = withBoard(openField(save, 'ten', seeded(i)), [3, 7, ...Array(14).fill(0)], 9)
      const { session } = swipe({ ...start, board: { ...start.board, golden: Array(9).fill(true) } }, 'left', seeded(i))!
      expect(session.save.metGuests).toHaveLength(i)
      expect(session.finished?.guest).toBe(session.save.metGuests.at(-1))
      writeSave(session.save)
      save = loadSave()
      expect(save.metGuests).toEqual(session.save.metGuests)
      expect(save.lastGuest).toBe(session.finished?.guest)
    }
  })

  it('reads saves from before guests came, and drops guests it does not know', () => {
    const { metGuests: _met, lastGuest: _last, ...old } = emptySave()
    localStorage.setItem(SAVE_KEY, JSON.stringify(old))
    expect(loadSave()).toEqual(emptySave())
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...old, metGuests: ['mermaid', 'nobody', 'mermaid'], lastGuest: 'nobody' }))
    expect(loadSave()).toMatchObject({ metGuests: ['mermaid'], lastGuest: null })
  })

  it('only rescues when stuck', () => {
    const open = openField(emptySave(), 'ten', seeded(1))
    expect(rescuePieces(open, [0, 1])).toBeNull()
    const stuck = withBoard(open, Array(16).fill(6))
    expect(swipe(stuck, 'left', seeded(1))).toBeNull()
    expect(rescuePieces(stuck, [0, 1])).toBeNull()
    const helped = rescuePieces({ ...stuck, board: { ...stuck.board, helper: true } }, [0, 1])!
    expect(helped.board.cells.filter(Boolean)).toHaveLength(14)
    expect(helped.save.boards.ten!.helper).toBe(false)
  })
})

it('the points on the board and at the end are the same but for the empty cells', () => {
  let session = openField(emptySave(), 'first', seeded(6))
  let shown = 0
  for (let i = 0; !session.finished; i++) {
    const next = swipe(session, (['left', 'down', 'right', 'up'] as const)[i % 4], seeded(i + 1))
    if (!next) continue
    session = next.session
    if (!session.finished) expect(scoreOf(session.board)).toBeGreaterThanOrEqual(shown)
    shown = scoreOf(session.board)
  }
  expect(session.finished.score).toBe(shown)
  expect(session.save.points).toBe(shown)
  expect(arrivalsOf({ pointsBefore: arrivesAt(0) - 10, score: 20 })).toEqual([0])
})

it('the garden keeps counting past what it can show', () => {
  const garden = plant({ total: 39, recent: Array(39).fill(7), golden: Array(39).fill(false) }, 10, [true, true, true])
  expect(garden.total).toBe(42)
  expect(garden.recent).toHaveLength(PLANTED_MAX)
  expect(garden.recent.at(-1)).toBe(10)
  expect(garden.golden).toHaveLength(PLANTED_MAX)
  expect(garden.golden.slice(-4)).toEqual([false, true, true, true])
})
