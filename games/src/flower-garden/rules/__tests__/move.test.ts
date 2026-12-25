import { describe, expect, it } from 'vitest'
import { canMove, planMove } from '../move'
import { cellsOf, valuesOf } from './helpers'

/** Swipes a single row to the left on an otherwise empty board. */
function left(row: number[], target = 10) {
  const plan = planMove(cellsOf(...row, ...Array(12).fill(0)), target, 'left')
  return { ...plan, row: valuesOf(plan.cells).slice(0, 4) }
}

describe('planMove', () => {
  it('moves every piece one cell, not all the way', () => {
    expect(left([0, 0, 0, 3]).row).toEqual([0, 0, 3, 0])
    expect(left([0, 3, 0, 4]).row).toEqual([3, 0, 4, 0])
  })

  it('merges below, blooms at, and blocks above the magic number', () => {
    expect(left([3, 4, 0, 0])).toMatchObject({ row: [7, 0, 0, 0], merges: [{ kind: 'merge' }] })
    expect(left([3, 7, 0, 0])).toMatchObject({ row: [0, 0, 0, 0], merges: [{ kind: 'bloom', at: 0 }] })
    expect(left([6, 7, 0, 0])).toMatchObject({ row: [6, 7, 0, 0], moved: false, merges: [] })
  })

  it('merges once per line, nearest the edge first, and the rest step forward', () => {
    expect(left([1, 2, 3, 4]).row).toEqual([3, 3, 4, 0])
    expect(left([6, 7, 3, 1]).row).toEqual([6, 0, 1, 0])
  })

  it('does not merge pieces that are both sliding into a gap', () => {
    expect(left([0, 2, 2, 0]).row).toEqual([2, 2, 0, 0])
  })

  it('subtracts the same whichever of the two moves', () => {
    expect(left([8, -3, 0, 0])).toMatchObject({ row: [5, 0, 0, 0], merges: [{ kind: 'eat' }] })
    expect(left([-3, 8, 0, 0]).row).toEqual([5, 0, 0, 0])
  })

  it('blocks a caterpillar that would eat every petal, and two caterpillars', () => {
    expect(left([2, -3, 0, 0]).moved).toBe(false)
    expect(left([3, -3, 0, 0]).moved).toBe(false)
    expect(left([-1, -2, 0, 0]).moved).toBe(false)
  })

  it('works in all four directions and lets the next piece in from the far side', () => {
    const cells = cellsOf(0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    const at = (dir: 'up' | 'down' | 'left' | 'right') => {
      const plan = planMove(cells, 10, dir)
      return [valuesOf(plan.cells).indexOf(5), plan.entries]
    }
    expect(at('up')).toEqual([1, [13]])
    expect(at('down')).toEqual([9, [1]])
    expect(at('left')).toEqual([4, [7]])
    expect(at('right')).toEqual([6, [4]])
  })

  it('leaves the original board alone', () => {
    const cells = cellsOf(3, 4, 0, 0, ...Array(12).fill(0))
    planMove(cells, 10, 'left')
    expect(valuesOf(cells).slice(0, 2)).toEqual([3, 4])
  })
})

it('canMove is false only when the board is full and every neighbour blocks', () => {
  expect(canMove(cellsOf(...Array(16).fill(6)), 10)).toBe(false)
  expect(canMove(cellsOf(4, ...Array(15).fill(6)), 10)).toBe(true)
})
