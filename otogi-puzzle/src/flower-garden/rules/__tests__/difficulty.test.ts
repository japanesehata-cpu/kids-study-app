import { describe, expect, it } from 'vitest'
import { canBeRescued, createBoard, playTurn, rescue, statusOf } from '../board'
import { CELL_COUNT, FIELDS, FIELD_ORDER, SIZE, TWIST_SETS, drawPetals, maxPetals, pickTwists, targetsFor } from '../fields'
import { earnsDance } from '../golden'
import { scoreOf } from '../score'
import { DIRECTIONS, combine, flowersOf, planMove } from '../move'
import type { Board, Cells, Direction, FieldId, Rng, Twist } from '../types'
import { seeded } from './helpers'

/* Guards the difficulty of docs/functional-design.md 3.7: swiping without looking must not
 * be a way to finish, choosing partners must be. */

const GAMES = 300
const ORDER: Direction[] = ['left', 'down', 'right', 'up']

type Player = (board: Board, rng: Rng) => Direction

/** Keeps swiping one way and only tries another when nothing moves. */
const blind: Player = ({ cells, target }) => ORDER.find((dir) => planMove(cells, target, dir).moved)!

/** Room on the board, plus neighbours that could still meet. */
function outlook(cells: Cells, target: number): number {
  let score = 0
  for (let cell = 0; cell < CELL_COUNT; cell++) {
    const piece = cells[cell]
    if (!piece) {
      score += 1.5
      continue
    }
    const right = cell % SIZE < SIZE - 1 ? cells[cell + 1] : null
    for (const other of [right, cells[cell + SIZE]]) {
      const result = other && combine(piece, other, target)
      if (result) score += { bloom: 2, merge: 0.7, double: 0.7, eat: 0.4 }[result.kind]
    }
  }
  return score
}

/** Looks at what each swipe would do now — as the preview shows — but not a turn further. */
const choosing: Player = ({ cells, target }) => {
  const score = (dir: Direction) => {
    const plan = planMove(cells, target, dir)
    if (!plan.moved) return -Infinity
    return flowersOf(plan) * 10 + outlook(plan.cells, target)
  }
  return ORDER.reduce((best, dir) => (score(dir) > score(best) ? dir : best))
}

/** The share of games finished without a butterfly's help. */
function unaided(player: Player, field: FieldId, twists: Twist[], target: number): number {
  let finished = 0
  for (let seed = 1; seed <= GAMES; seed++) {
    const rng = seeded(seed)
    let board = createBoard(field, target, twists, rng)
    while (statusOf(board) === 'playing') board = playTurn(board, player(board, rng), rng)!.board
    if (statusOf(board) === 'complete') finished++
  }
  return finished / GAMES
}

/** One game by the real rules, to its end. */
function play(player: Player, field: FieldId, twists: Twist[], target: number, seed: number): Board {
  const rng = seeded(seed)
  let board = createBoard(field, target, twists, rng)
  for (;;) {
    const status = statusOf(board)
    if (status === 'playing') board = playTurn(board, player(board, rng), rng)!.board
    else if (status === 'rescue') board = rescue(board, board.cells.flatMap((piece, cell) => (canBeRescued(piece) ? [cell] : [])).slice(0, 2))!
    else return board
  }
}

/** Enough for an average: the differences looked for are large. */
const SCORED = 100
const averageScore = (player: Player, field: FieldId, twists: Twist[], target: number): number =>
  Array.from({ length: SCORED }, (_, i) => scoreOf(play(player, field, twists, target, i + 1))).reduce((a, b) => a + b) / SCORED

/** Swipes anywhere, whatever the board looks like. */
const random: Player = ({ cells, target }, rng) => {
  const possible = DIRECTIONS.filter((dir) => planMove(cells, target, dir).moved)
  return possible[Math.floor(rng() * possible.length)]
}

/** Takes every flower there is to take, and otherwise swipes anywhere. */
const noticing: Player = (board, rng) =>
  DIRECTIONS.find((dir) => flowersOf(planMove(board.cells, board.target, dir)) > 0) ?? random(board, rng)

/** The share of games that would end in the golden dance if help always came. */
function dances(player: Player, field: FieldId, twists: Twist[], target: number): number {
  let danced = 0
  for (let seed = 1; seed <= GAMES; seed++) {
    const rng = seeded(seed)
    let board = createBoard(field, target, twists, rng)
    while (statusOf(board) !== 'complete') {
      if (statusOf(board) === 'playing') board = playTurn(board, player(board, rng), rng)!.board
      else board = rescue(board, board.cells.flatMap((piece, cell) => (canBeRescued(piece) ? [cell] : [])).slice(0, 2))!
    }
    if (earnsDance(board)) danced++
  }
  return danced / GAMES
}

/** Every combination, with its smallest and largest magic number: the hardest and longest. */
const CASES = FIELD_ORDER.flatMap((field) =>
  (field === 'various' ? TWIST_SETS : [pickTwists(field, [], seeded(1))]).flatMap((twists) => {
    const targets = targetsFor(field, twists)
    return [...new Set([targets[0], targets.at(-1)!])].map((target) => [field, twists, target] as const)
  }),
)

describe.each(CASES)('%s with %j and magic number %i', (field, twists, target) => {
  it('rarely lets a child finish by swiping one way without looking', () => {
    expect(unaided(blind, field, [...twists], target)).toBeLessThan(0.45)
  })

  it('lets a child who picks partners finish without help', () => {
    expect(unaided(choosing, field, [...twists], target)).toBeGreaterThan(0.7)
  })

  it('is worth more than twice the points to a child who notices the flowers', () => {
    const noticed = averageScore(noticing, field, [...twists], target)
    expect(averageScore(random, field, [...twists], target)).toBeLessThan(noticed / 2)
    expect(averageScore(blind, field, [...twists], target)).toBeLessThan(noticed / 2)
    expect(averageScore(choosing, field, [...twists], target)).toBeGreaterThan(noticed * 0.95)
  })

  it('ends in the golden dance for a child who notices the flowers, seldom for one who does not look', () => {
    expect(dances(noticing, field, [...twists], target)).toBe(1)
    expect(dances(random, field, [...twists], target)).toBeLessThan(0.35)
    expect(dances(blind, field, [...twists], target)).toBeLessThan(0.35)
  })
})

it.each(FIELD_ORDER)('brings every number in %s, and ones as often as the field says', (field) => {
  const rng = seeded(1)
  const target = FIELDS[field].targets[0]
  const counts = Array<number>(maxPetals(field, target) + 1).fill(0)
  for (let i = 0; i < 20000; i++) counts[drawPetals(field, target, rng)]++
  const others = counts.slice(2)
  const usual = others.reduce((a, b) => a + b) / others.length
  expect(counts).toHaveLength(maxPetals(field, target) + 1)
  expect(Math.min(...others)).toBeGreaterThan(usual * 0.9)
  expect(counts[1] / usual).toBeCloseTo(FIELDS[field].oneWeight, 1)
})
