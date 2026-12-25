import { describe, expect, it } from 'vitest'
import { createBoard, playTurn, rescue, statusOf } from '../board'
import { FIELDS, FIELD_ORDER, MAX_CATERPILLARS, flowerGoal, pickTarget } from '../fields'
import { DIRECTIONS, canMove } from '../move'
import type { Board } from '../types'
import { cellsOf, seeded, valuesOf } from './helpers'

const boardOf = (values: number[], over: Partial<Board> = {}): Board => ({
  field: 'ten',
  target: 10,
  cells: cellsOf(...values),
  next: { id: 17, kind: 'fairy', value: 2 },
  bloomed: 0,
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

describe('statusOf', () => {
  const stuck = Array(16).fill(6)
  it('asks for a rescue only when nothing can move', () => {
    expect(statusOf(boardOf(stuck))).toBe('rescue')
    expect(statusOf(boardOf([4, ...stuck.slice(1)]))).toBe('playing')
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
  it('refuses anything but two different pieces', () => {
    expect(rescue(stuck, [1])).toBeNull()
    expect(rescue(stuck, [1, 1])).toBeNull()
    expect(rescue(stuck, [1, 2, 3])).toBeNull()
  })
})

it('never repeats the magic number of the last field', () => {
  const rng = seeded(3)
  let last: number | null = null
  for (let i = 0; i < 300; i++) {
    const target = pickTarget('various', last, rng)
    expect(target).not.toBe(last)
    expect(target).toBeGreaterThanOrEqual(11)
    expect(target).toBeLessThanOrEqual(18)
    last = target
  }
})

describe.each(FIELD_ORDER)('random play in %s', (field) => {
  it('always finishes and never leaves the sums the child knows', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = seeded(seed)
      let board = createBoard(field, pickTarget(field, null, rng), rng)
      expect(board.cells.filter(Boolean)).toHaveLength(FIELDS[field].startFairies)
      let turns = 0
      while (statusOf(board) !== 'complete') {
        expect(++turns).toBeLessThan(1000)
        if (statusOf(board) === 'rescue') {
          board = rescue(board, [0, 1 + Math.floor(rng() * 15)])!
          continue
        }
        const turn = playTurn(board, DIRECTIONS[Math.floor(rng() * 4)], rng)
        if (!turn) continue
        for (const { stayed, moved, kind } of turn.plan.merges) {
          if (kind === 'eat') expect(Math.max(stayed.value, moved.value)).toBeLessThanOrEqual(9)
          else expect(stayed.value + moved.value).toBeLessThanOrEqual(19)
        }
        board = turn.board
        const pieces = board.cells.filter((p) => p !== null)
        expect(new Set(pieces.map((p) => p.id)).size).toBe(pieces.length)
        expect(pieces.every((p) => p.kind === 'caterpillar' || (p.value >= 1 && p.value < board.target))).toBe(true)
        const caterpillars = pieces.filter((p) => p.kind === 'caterpillar').length
        expect(caterpillars).toBeLessThanOrEqual(field === 'caterpillar' ? MAX_CATERPILLARS : 0)
      }
      expect(board.bloomed).toBeGreaterThanOrEqual(flowerGoal(field))
    }
  })
})
