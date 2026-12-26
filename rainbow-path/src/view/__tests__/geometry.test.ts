import { expect, it } from 'vitest'
import { drawnSteps, type StarRound } from '../../rules/round'
import { facings, pieceOf, wayPoints } from '../geometry'

const round = (road: number[]): StarRound => ({ kind: 'stars', cols: 3, rows: 3, stars: Array(9).fill(0), target: 5, road, tries: 0 })

it('joins the cells of a drawn road', () => {
  const steps = drawnSteps(round([0, 1, 4, 3, 6, 7, 8]))
  expect(steps.map((step) => pieceOf(step, false))).toEqual([
    { shape: 'curve', turn: 0 }, { shape: 'curve', turn: 2 }, { shape: 'curve', turn: 3 }, { shape: 'curve', turn: 1 },
    { shape: 'curve', turn: 0 }, { shape: 'straight', turn: 3 }, { shape: 'curve', turn: 2 },
  ])
  expect(pieceOf(steps[1], true)).toEqual({ shape: 'end', turn: 3 })
})

it('leads the unicorn from edge to edge, and turns it round', () => {
  const steps = drawnSteps(round([0, 1, 4, 3]))
  const points = wayPoints({ cols: 3, rows: 3 }, { gate: { from: 0, to: 2 }, steps, reached: false })
  expect(points).toHaveLength(9)
  expect(points[2]).toEqual({ x: 1, y: 0.5 })
  expect(points[4]).toEqual({ x: 1.5, y: 1 })
  // It stops short of the last edge.
  expect(points[8].x).toBeCloseTo(0.15)
  expect(facings(points)).toEqual([1, 1, 1, 1, 1, -1, -1, -1, -1])
})
