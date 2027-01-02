import { expect, it } from 'vitest'
import { pointsOf, roomPoints, scoreOf } from '../score'
import { cellsOf } from './helpers'

it('makes golden flowers worth more and more in a row, and starts again after an ordinary one', () => {
  expect(pointsOf([true, true, true, true, true, false, false, true, true])).toEqual([20, 30, 40, 50, 50, 10, 10, 20, 30])
  expect(pointsOf([])).toEqual([])
})

it('counts the empty cells only when the field is done', () => {
  const board = { field: 'first' as const, bloomed: 7, golden: [true, false], cells: cellsOf(3, 4, ...Array(14).fill(0)) }
  expect(roomPoints(board)).toBe(0)
  expect(scoreOf(board)).toBe(30)
  expect(scoreOf({ ...board, bloomed: 8 })).toBe(30 + 140)
})

it('gives round numbers only', () => {
  for (let i = 0; i < 1024; i++) expect(pointsOf([...i.toString(2)].map((c) => c === '1')).every((n) => n % 10 === 0)).toBe(true)
})
