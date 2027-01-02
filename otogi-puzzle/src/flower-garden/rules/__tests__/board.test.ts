import { describe, expect, it } from 'vitest'
import { createBoard, playTurn, rescue, statusOf } from '../board'
import { FIELDS, FIELD_ORDER, MAX_PER_TWIST, TWIST_SETS, flowerGoal, pickTarget, pickTwists } from '../fields'
import { DIRECTIONS, canMove } from '../move'
import type { Board, FieldId, Twist } from '../types'
import { cellsOf, seeded, valuesOf } from './helpers'

const boardOf = (values: Parameters<typeof cellsOf>, over: Partial<Board> = {}): Board => ({
  field: 'ten',
  target: 10,
  twists: [],
  cells: cellsOf(...values),
  next: { id: 17, kind: 'fairy', value: 2 },
  bloomed: 0,
  golden: [],
  missed: false,
  helper: false,
  nextId: 18,
  ...over,
})

describe('playTurn', () => {
  it('ignores a swipe that moves nothing', () => {
    expect(playTurn(boardOf([6, 7, ...Array(14).fill(0)]), 'left', seeded(1))?.board).toBeUndefined()
  })

  it('brings in the piece that was announced', () => {
    const turn = playTurn(boardOf([0, 5, ...Array(14).fill(0)]), 'left', seeded(1))!
    expect(valuesOf(turn.board.cells).slice(0, 4)).toEqual([5, 0, 0, 2])
    expect(turn.board.next.id).toBe(18)
  })

  it('counts every flower of a double bloom', () => {
    const turn = playTurn(boardOf([4, 6, 0, 0, 3, 7, ...Array(10).fill(0)]), 'left', seeded(1))!
    expect(turn.blooms).toBe(2)
    expect(turn.board.bloomed).toBe(2)
  })
})

it('brings a butterfly with the third golden flower in a row, and keeps her until she has helped', () => {
  const bloom = (golden: boolean[], helper = false) => playTurn(boardOf([3, 7, ...Array(14).fill(0)], { bloomed: golden.length, golden, helper }), 'left', seeded(1))!.board.helper
  expect(bloom([true])).toBe(false)
  expect(bloom([true, true])).toBe(true)
  expect(bloom([true, true, false])).toBe(false)
  expect(bloom([false], true)).toBe(true)
})

describe('statusOf', () => {
  const stuck = Array(16).fill(6)
  it('ends when nothing can move, unless a butterfly is there to help', () => {
    expect(statusOf(boardOf(stuck))).toBe('stuck')
    expect(statusOf(boardOf(stuck, { helper: true }))).toBe('rescue')
    expect(statusOf(boardOf([4, ...stuck.slice(1)], { helper: true }))).toBe('playing')
  })
  it('is complete rather than stuck when both happen at once', () => {
    expect(statusOf(boardOf(stuck, { bloomed: 10 }))).toBe('complete')
  })
})

describe('rescue', () => {
  const stuck = boardOf(Array(16).fill(6))
  it('always leaves a move, whichever two are chosen', () => {
    for (let a = 0; a < 16; a++) {
      for (let b = a + 1; b < 16; b++) {
        const freed = rescue(stuck, [a, b])!
        expect(canMove(freed.cells, 10)).toBe(true)
      }
    }
  })
  it('leaves a move wherever two buds sleep', () => {
    for (let s = 0; s < 16; s++) {
      for (let t = s + 1; t < 16; t++) {
        const board = boardOf(stuck.cells.map((_, cell) => (cell === s || cell === t ? 'S' : 6)))
        for (let a = 0; a < 16; a++) {
          for (let b = a + 1; b < 16; b++) {
            const freed = rescue(board, [a, b])
            expect(freed === null).toBe([a, b].some((cell) => cell === s || cell === t))
            if (freed) expect(canMove(freed.cells, 10)).toBe(true)
          }
        }
      }
    }
  })
  it('sends the butterfly away again', () => {
    expect(rescue(boardOf(Array(16).fill(6), { helper: true }), [0, 1])!.helper).toBe(false)
  })
  it('refuses anything but two different pieces', () => {
    expect(rescue(stuck, [1])).toBeNull()
    expect(rescue(stuck, [1, 1])).toBeNull()
    expect(rescue(stuck, [1, 2, 3])).toBeNull()
  })
})

it('sends an extra fairy when nobody left on the board could ever move', () => {
  const sleeper = { id: 17, kind: 'sleeper', value: 1 } as const
  const alone = playTurn(boardOf([3, 7, 'S', ...Array<number>(13).fill(0)], { next: { ...sleeper } }), 'left', seeded(1))!
  expect(statusOf(alone.board)).toBe('playing')
  // A 6 shut in the corner by two buds.
  const shut = playTurn(boardOf([6, 'S', 3, 7, 'S', ...Array<number>(11).fill(0)], { next: { ...sleeper, kind: 'fairy', value: 2 } }), 'right', seeded(1))!
  expect(statusOf(shut.board)).toBe('playing')
})

it('brings each twist alone first, then ever-changing pairs', () => {
  const rng = seeded(5)
  let last: Twist[] = []
  const seen = Array.from({ length: 40 }, () => (last = pickTwists('various', last, rng)))
  expect(seen.slice(0, 3)).toEqual([['caterpillar'], ['rainbow'], ['sleeper']])
  expect(seen.slice(3).every((set, i) => set.length === 2 && set !== seen[i + 2])).toBe(true)
  expect(new Set(seen.slice(3).map((set) => set.join())).size).toBe(3)
})

it('never repeats the magic number of the last field', () => {
  const rng = seeded(3)
  let last: number | null = null
  for (let i = 0; i < 300; i++) {
    const twists = TWIST_SETS[i % TWIST_SETS.length]
    const target = pickTarget('various', twists, last, rng)
    expect(target).not.toBe(last)
    if (twists.includes('rainbow')) expect(target % 2).toBe(0)
    expect(target).toBeGreaterThanOrEqual(11)
    expect(target).toBeLessThanOrEqual(18)
    last = target
  }
})

const PLAYED: [FieldId, Twist[]][] = FIELD_ORDER.flatMap((field) =>
  field === 'various' ? TWIST_SETS.map((twists): [FieldId, Twist[]] => [field, twists]) : [[field, pickTwists(field, [], seeded(1))]],
)

describe.each(PLAYED)('random play in %s with %j', (field, twists) => {
  it('always finishes and never leaves the sums the child knows', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = seeded(seed)
      let board = createBoard(field, pickTarget(field, twists, null, rng), twists, rng)
      expect(board.cells.filter((p) => p?.kind === 'fairy').length).toBeGreaterThanOrEqual(FIELDS[field].startFairies)
      for (const twist of twists) expect(board.cells.filter((p) => p?.kind === twist)).toHaveLength(1)
      let turns = 0
      while (statusOf(board) !== 'complete') {
        expect(++turns).toBeLessThan(1000)
        if (statusOf(board) !== 'playing') {
          expect(board.cells.every(Boolean)).toBe(true)
          board = rescue(board, [Math.floor(rng() * 16), Math.floor(rng() * 16)]) ?? board
          continue
        }
        const turn = playTurn(board, DIRECTIONS[Math.floor(rng() * 4)], rng)
        if (!turn) continue
        for (const { stayed, moved, kind } of turn.plan.merges) {
          const doubled = [stayed, moved].some((p) => p.kind === 'rainbow')
          if (doubled) expect(2 * Math.max(...[stayed, moved].filter((p) => p.kind === 'fairy').map((p) => p.value))).toBeLessThanOrEqual(19)
          else if (kind === 'eat') expect(Math.max(stayed.value, moved.value)).toBeLessThanOrEqual(9)
          else expect(stayed.value + moved.value).toBeLessThanOrEqual(19)
        }
        board = turn.board
        const pieces = board.cells.filter((p) => p !== null)
        expect(new Set(pieces.map((p) => p.id)).size).toBe(pieces.length)
        expect(pieces.every((p) => p.kind !== 'fairy' || (p.value >= 1 && p.value < board.target))).toBe(true)
        for (const kind of ['caterpillar', 'rainbow', 'sleeper'] as const) {
          expect(pieces.filter((p) => p.kind === kind).length).toBeLessThanOrEqual(twists.includes(kind) ? MAX_PER_TWIST : 0)
        }
      }
      expect(board.bloomed).toBeGreaterThanOrEqual(flowerGoal(field))
    }
  })
})
