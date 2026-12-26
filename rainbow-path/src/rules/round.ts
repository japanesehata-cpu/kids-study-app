import { below, pick, shuffled, type Random } from './random'
import { DOWN, UP, allRoads, follow, opposite, shapeOf, sideTowards, turnsTo, type Gate, type Piece, type Size, type Step } from './road'

export const KINDS = ['plain', 'twins', 'stars'] as const
export type Kind = (typeof KINDS)[number]

export interface TurnRound extends Size {
  kind: 'plain' | 'twins'
  /** Null is a cloud. */
  pieces: (Piece | null)[]
  /** How often the unicorn has run and not arrived. */
  tries: number
}
export interface StarRound extends Size {
  kind: 'stars'
  /** 0: no star. */
  stars: number[]
  target: number
  /** The cells drawn so far. */
  road: number[]
  tries: number
}
export type Round = TurnRound | StarRound

/* The tables of docs/functional-design.md 3.7. */

interface TurnLevel extends Size { from: number; length: [number, number]; extra: number }
export const PLAIN_LEVELS: readonly TurnLevel[] = [
  { from: 0, cols: 2, rows: 2, length: [3, 3], extra: 0 },
  { from: 1, cols: 3, rows: 2, length: [4, 6], extra: 0 },
  { from: 3, cols: 3, rows: 3, length: [5, 9], extra: 9 },
  { from: 7, cols: 3, rows: 4, length: [6, 8], extra: 3 },
  { from: 12, cols: 3, rows: 4, length: [8, 12], extra: 12 },
  { from: 18, cols: 4, rows: 4, length: [9, 11], extra: 16 },
]
export const TWIN_LEVELS: readonly TurnLevel[] = [
  { from: 0, cols: 3, rows: 4, length: [8, 12], extra: 12 },
  { from: 21, cols: 4, rows: 4, length: [12, 12], extra: 2 },
]
interface StarLevel extends Size { from: number; targets: readonly number[]; count: number; most: number }
/** `from` counts the star rounds alone. The targets take turns, so that none comes twice running. */
export const STAR_LEVELS: readonly StarLevel[] = [
  { from: 0, cols: 3, rows: 3, targets: [5, 7], count: 3, most: 4 },
  { from: 2, cols: 3, rows: 3, targets: [8, 10], count: 4, most: 5 },
  { from: 4, cols: 3, rows: 4, targets: [9, 12], count: 5, most: 5 },
  { from: 6, cols: 4, rows: 4, targets: [11, 13, 10, 14, 12, 15], count: 6, most: 5 },
]
const FIRST_SPECIAL = 3
const SPECIAL_EVERY = 3
const FIRST_TWINS = 3
/** Of these many specials, one is for the twins. */
const TWINS_EVERY = 3
export const TURNS_MIN = 3
const TURNS_FIRST = 2
/** All the stars together stay within what the child can add up, and there is a voice for. */
export const STARS_MAX = 19
export const RIGHT_ROADS_MAX = 1 / 4

const levelAt = <T extends { from: number }>(levels: readonly T[], n: number): T => levels.findLast((level) => level.from <= n)!

/** Which special round comes after so many finished ones, or null. */
const specialAt = (rounds: number): number | null =>
  rounds >= FIRST_SPECIAL && (rounds - FIRST_SPECIAL) % SPECIAL_EVERY === 0 ? (rounds - FIRST_SPECIAL) / SPECIAL_EVERY : null

export function kindAfter(rounds: number): Kind {
  const special = specialAt(rounds)
  if (special === null) return 'plain'
  return special >= FIRST_TWINS && special % TWINS_EVERY === 0 ? 'twins' : 'stars'
}

export function starRoundsBefore(rounds: number): number {
  let count = 0
  for (let n = 0; n < rounds; n++) if (kindAfter(n) === 'stars') count++
  return count
}

/** Where the roads begin and end: one across the board, or one down each side. */
export function gatesOf({ kind, cols }: { kind: Kind; cols: number }): Gate[] {
  return kind === 'twins' ? [{ from: 0, to: 0 }, { from: cols - 1, to: cols - 1 }] : [{ from: 0, to: cols - 1 }]
}

const lastCell = ({ cols, rows }: Size) => cols * rows - 1

function pickRoads(kind: 'plain' | 'twins', level: TurnLevel, random: Random): Step[][] {
  const [min, max] = level.length
  if (kind === 'plain') {
    return [pick(allRoads(level, gatesOf({ kind, cols: level.cols })[0]).filter((road) => road.length >= min && road.length <= max), random)]
  }
  // Two bends at least on each, or a unicorn would only run straight down.
  const [left, right] = gatesOf({ kind, cols: level.cols }).map((gate) =>
    allRoads(level, gate).filter((road) => road.filter((step) => shapeOf(step) === 'curve').length >= (level.cols > 3 ? 2 : 0)),
  )
  const pairs = left.flatMap((a) => {
    const cells = new Set(a.map((step) => step.cell))
    return right.filter((b) => a.length + b.length >= min && a.length + b.length <= max && !b.some((step) => cells.has(step.cell))).map((b) => [a, b])
  })
  return pick(pairs, random)
}

const isJoined = (round: Pick<TurnRound, 'kind' | 'cols' | 'rows' | 'pieces'>) => gatesOf(round).every((gate) => follow(round, round.pieces, gate).arrived)

function makeTurnRound(kind: 'plain' | 'twins', rounds: number, random: Random): TurnRound {
  const level = levelAt(kind === 'twins' ? TWIN_LEVELS : PLAIN_LEVELS, rounds)
  const { cols, rows } = level
  const roads = pickRoads(kind, level, random)
  const pieces: (Piece | null)[] = Array(cols * rows).fill(null)
  for (const step of roads.flat()) pieces[step.cell] = { shape: shapeOf(step), turn: 0 }
  const spare = shuffled(pieces.flatMap((piece, cell) => (piece ? [] : [cell])), random).slice(0, level.extra)
  for (const cell of spare) pieces[cell] = { shape: random() < 0.5 ? 'straight' : 'curve', turn: 0 }
  for (;;) {
    const mixed = pieces.map((piece) => piece && { ...piece, turn: below(4, random) })
    const left = turnsLeft({ kind, cols, rows, pieces: mixed })
    if (rounds === 0 ? left === TURNS_FIRST : left >= TURNS_MIN) return { kind, cols, rows, pieces: mixed, tries: 0 }
  }
}

const sumOn = (stars: number[], cells: number[]) => cells.reduce((sum, cell) => sum + stars[cell], 0)

/** The roads that gather exactly as many stars as the castle wants. */
export function rightRoads(round: Pick<StarRound, 'cols' | 'rows' | 'stars' | 'target'>): number[][] {
  return allRoads(round, { from: 0, to: round.cols - 1 })
    .map((road) => road.map((step) => step.cell))
    .filter((cells) => sumOn(round.stars, cells) === round.target)
}

export function isGoodSky(round: Pick<StarRound, 'cols' | 'rows' | 'stars' | 'target'>): boolean {
  const total = sumOn(round.stars, round.stars.map((_, cell) => cell))
  if (total > STARS_MAX || total === round.target) return false
  const right = rightRoads(round)
  const shortest = round.cols + round.rows - 1
  return right.length > 0 && right.length <= allRoads(round, { from: 0, to: round.cols - 1 }).length * RIGHT_ROADS_MAX && right.every((cells) => cells.length > shortest)
}

function makeStarRound(rounds: number, random: Random): StarRound {
  const nth = starRoundsBefore(rounds)
  const { from, cols, rows, targets, count, most } = levelAt(STAR_LEVELS, nth)
  const target = targets[(nth - from) % targets.length]
  const inner = Array.from({ length: cols * rows - 2 }, (_, i) => i + 1)
  for (;;) {
    const stars: number[] = Array(cols * rows).fill(0)
    for (const cell of shuffled(inner, random).slice(0, count)) stars[cell] = 1 + below(most, random)
    if (isGoodSky({ cols, rows, stars, target })) return { kind: 'stars', cols, rows, stars, target, road: [], tries: 0 }
  }
}

export function makeRound(rounds: number, random: Random): Round {
  const kind = kindAfter(rounds)
  return kind === 'stars' ? makeStarRound(rounds, random) : makeTurnRound(kind, rounds, random)
}

/* Drawing a road. */

/** A touch or the finger on a cell: goes on to a neighbour, or back to a cell already drawn. */
export function draw(round: StarRound, cell: number): StarRound {
  const { road } = round
  const at = road.indexOf(cell)
  if (at >= 0) return at === road.length - 1 ? round : { ...round, road: road.slice(0, at + 1) }
  if (road.length === 0) return cell === 0 ? { ...round, road: [0] } : round
  const end = road[road.length - 1]
  if (end === lastCell(round) || sideTowards(round, end, cell) === null) return round
  return { ...round, road: [...road, cell] }
}

/** The drawn cells as steps. The last leads on to nowhere, except to the castle. */
export function drawnSteps(round: StarRound): Step[] {
  return round.road.map((cell, i) => {
    const into = i === 0 ? UP : sideTowards(round, cell, round.road[i - 1])!
    const next = round.road[i + 1]
    return { cell, into, out: next === undefined ? (cell === lastCell(round) ? DOWN : opposite(into)) : sideTowards(round, cell, next)! }
  })
}

/* Running. */

export interface Way {
  gate: Gate
  steps: Step[]
  /** Came to the castle, whether or not it opens. */
  reached: boolean
}
export interface Run {
  ways: Way[]
  /** The castle opens. */
  arrived: boolean
  /** The very first run of this round. */
  first: boolean
  /** How many stars have been gathered after each step of the way. */
  sums: number[]
}

/** What will happen when the unicorn starts now. */
export function runOf(round: Round): Run {
  const first = round.tries === 0
  const gates = gatesOf(round)
  if (round.kind !== 'stars') {
    const ways = gates.map((gate) => {
      const { steps, arrived } = follow(round, round.pieces, gate)
      return { gate, steps, reached: arrived }
    })
    return { ways, arrived: ways.every((way) => way.reached), first, sums: [] }
  }
  const steps = drawnSteps(round)
  const reached = round.road[round.road.length - 1] === lastCell(round)
  let sum = 0
  const sums = round.road.map((cell) => (sum += round.stars[cell]))
  return { ways: [{ gate: gates[0], steps, reached }], arrived: reached && sum === round.target, first, sums }
}

/* Help. */

type Turnable = Pick<TurnRound, 'kind' | 'cols' | 'rows' | 'pieces'>

/** The sets of roads these pieces could make, each with the turns still needed. */
function plansOf(round: Turnable): { roads: Step[][]; turns: number }[] {
  const each = gatesOf(round).map((gate) =>
    allRoads(round, gate).flatMap((road) => {
      const turns = road.reduce((sum, step) => {
        const piece = round.pieces[step.cell]
        return sum + (piece ? turnsTo(piece, step) : Infinity)
      }, 0)
      return turns === Infinity ? [] : [{ road, turns }]
    }),
  )
  const [left, right] = each
  if (!right) return left.map(({ road, turns }) => ({ roads: [road], turns }))
  return left.flatMap((a) => {
    const cells = new Set(a.road.map((step) => step.cell))
    return right.filter((b) => !b.road.some((step) => cells.has(step.cell))).map((b) => ({ roads: [a.road, b.road], turns: a.turns + b.turns }))
  })
}

const closest = (round: Turnable) => plansOf(round).reduce((best, plan) => (plan.turns < best.turns ? plan : best))

/** The fewest touches that finish the road. */
export const turnsLeft = (round: Turnable): number => (isJoined(round) ? 0 : closest(round).turns)

export const isSolvable = (round: Turnable): boolean => plansOf(round).length > 0

/** The one place to look at next, or null when there is nothing left to put right. */
export function hintOf(round: Round): number | null {
  if (round.kind !== 'stars') {
    if (isJoined(round)) return null
    return closest(round).roads.flat().find((step) => turnsTo(round.pieces[step.cell]!, step) > 0)?.cell ?? null
  }
  const { road, stars } = round
  const right = rightRoads(round)
  const shared = (cells: number[]) => {
    let n = 0
    while (n < road.length && cells[n] === road[n]) n++
    return n
  }
  const best = right.reduce((a, b) => (shared(b) > shared(a) ? b : a))
  const kept = shared(best)
  // Nothing drawn after this place leads there: back to it first.
  if (kept < road.length) return kept === 0 ? 0 : road[kept - 1]
  return best.slice(kept).find((cell) => stars[cell] > 0) ?? null
}
