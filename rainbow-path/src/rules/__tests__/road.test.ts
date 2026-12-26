import { expect, it } from 'vitest'
import { DOWN, LEFT, RIGHT, UP, allRoads, follow, sidesOf, turnsTo, type Piece } from '../road'

const S = (turn: number): Piece => ({ shape: 'straight', turn })
const C = (turn: number): Piece => ({ shape: 'curve', turn })
const across = { from: 0, to: 1 }

it('turns a piece clockwise', () => {
  expect([0, 1, 2, 3, 4].map((turn) => sidesOf(C(turn)))).toEqual([[UP, RIGHT], [RIGHT, DOWN], [DOWN, LEFT], [LEFT, UP], [UP, RIGHT]])
  expect(sidesOf(S(1))).toEqual([RIGHT, LEFT])
  expect(turnsTo(S(3), { cell: 0, into: UP, out: DOWN })).toBe(1)
  expect(turnsTo(C(1), { cell: 0, into: UP, out: RIGHT })).toBe(3)
  expect(turnsTo(C(0), { cell: 0, into: UP, out: DOWN })).toBe(Infinity)
})

it('knows every road', () => {
  expect(allRoads({ cols: 2, rows: 2 }, across)).toHaveLength(2)
  expect(allRoads({ cols: 3, rows: 3 }, { from: 0, to: 2 })).toHaveLength(12)
  expect(allRoads({ cols: 3, rows: 4 }, { from: 0, to: 2 })).toHaveLength(38)
  expect(allRoads({ cols: 4, rows: 4 }, { from: 0, to: 3 })).toHaveLength(184)
})

it('follows the pieces to the castle, or as far as they lead', () => {
  const size = { cols: 2, rows: 2 }
  const cells = (pieces: (Piece | null)[]) => {
    const { steps, arrived } = follow(size, pieces, across)
    return [steps.map((step) => step.cell), arrived]
  }
  expect(cells([C(0), C(2), null, S(0)])).toEqual([[0, 1, 3], true])
  expect(cells([C(0), C(2), null, S(1)])).toEqual([[0, 1], false])
  expect(cells([C(0), C(1), null, S(0)])).toEqual([[0], false])
  expect(cells([C(1), C(2), null, S(0)])).toEqual([[], false])
  // Out at the bottom, but beside the castle.
  expect(cells([S(0), null, S(0), null])).toEqual([[0, 2], false])
  // Round and round in a ring comes to an end too.
  expect(cells([null, null, null, null])).toEqual([[], false])
})
