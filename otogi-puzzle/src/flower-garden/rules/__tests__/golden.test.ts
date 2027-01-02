import { describe, expect, it } from 'vitest'
import { playTurn, rescue } from '../board'
import { completesLap, earnsDance } from '../golden'
import { canBloom } from '../move'
import type { Board } from '../types'
import { cellsOf, seeded } from './helpers'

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
const rest = (n: number) => Array<number>(n).fill(0)
const play = (board: Board, dir: Parameters<typeof playTurn>[1]) => playTurn(board, dir, seeded(1))!

describe('canBloom', () => {
  it('sees a flower in any direction, and none where there is none', () => {
    expect(canBloom(cellsOf(3, 7, ...rest(14)), 10)).toBe(true)
    expect(canBloom(cellsOf(3, 0, 0, 0, 7, ...rest(11)), 10)).toBe(true)
    expect(canBloom(cellsOf(3, 6, ...rest(14)), 10)).toBe(false)
  })
  it('counts doubling to the magic number', () => {
    expect(canBloom(cellsOf(5, 'R', ...rest(14)), 10)).toBe(true)
    expect(canBloom(cellsOf(4, 'R', ...rest(14)), 10)).toBe(false)
  })
})

describe('golden flowers', () => {
  it('come when no chance was passed over', () => {
    const turn = play(boardOf([3, 7, ...rest(14)]), 'left')
    expect(turn.gilded).toEqual([true])
    expect(turn.board).toMatchObject({ golden: [true], missed: false })
  })

  it('do not come after swiping elsewhere, until the next flower', () => {
    const away = play(boardOf([3, 7, ...rest(14)]), 'down')
    expect(away.gilded).toEqual([])
    expect(away.board).toMatchObject({ golden: [], missed: true })
    const plain = play(boardOf([3, 7, ...rest(14)], { missed: true }), 'left')
    expect(plain.board).toMatchObject({ golden: [false], missed: false })
  })

  it('are not lost by a swipe when there was nothing to find, or by one that moved nothing', () => {
    expect(play(boardOf([0, 4, ...rest(14)]), 'left').board.missed).toBe(false)
    expect(playTurn(boardOf([3, 7, ...rest(14)]), 'up', seeded(1))).toBeNull()
  })

  it('always come when two pairs open at once, and from a woken bud', () => {
    expect(play(boardOf([3, 7, 0, 0, 4, 6, ...rest(10)], { missed: true }), 'left').board.golden).toEqual([true, true])
    expect(play(boardOf([3, 7, 0, 0, 'S', ...rest(11)], { missed: true }), 'left').board.golden).toEqual([false, true])
    expect(play(boardOf([3, 7, 0, 0, 'S', ...rest(11)]), 'left').board.golden).toEqual([true, true])
  })

  it('can be tried for again after the butterflies helped', () => {
    expect(rescue(boardOf(Array<number>(16).fill(6), { missed: true }), [0, 1])!.missed).toBe(false)
  })
})

it('stars run at every third golden flower in a row', () => {
  const [g, p] = [true, false]
  expect(completesLap([g, g], [g, g, g])).toBe(true)
  expect(completesLap([p, g], [p, g, g])).toBe(false)
  expect(completesLap([g, g, p], [g, g, p, g])).toBe(false)
  expect(completesLap([g, g, g, g], [g, g, g, g, g, g])).toBe(true)
  expect(completesLap([g, g, g], [g, g, g, p])).toBe(false)
})

it('the dance takes eight golden flowers of ten, or seven of eight', () => {
  const golden = (n: number, of: number) => Array.from({ length: of }, (_, i) => i < n)
  expect(earnsDance(boardOf([], { golden: golden(8, 10) }))).toBe(true)
  expect(earnsDance(boardOf([], { golden: golden(7, 10) }))).toBe(false)
  expect(earnsDance(boardOf([], { field: 'first', golden: golden(7, 8) }))).toBe(true)
  expect(earnsDance(boardOf([], { field: 'first', golden: golden(6, 8) }))).toBe(false)
})
