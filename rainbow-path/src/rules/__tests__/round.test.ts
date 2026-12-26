import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { below } from '../random'
import { allRoads } from '../road'
import {
  RIGHT_ROADS_MAX, STARS_MAX, TURNS_MIN, draw, hintOf, isGoodSky, kindAfter, makeRound, rightRoads, runOf, starRoundsBefore, turnsLeft,
  type Kind, type Round, type StarRound, type TurnRound,
} from '../round'

const turned = (round: TurnRound, cell: number): TurnRound => ({ ...round, pieces: round.pieces.map((p, i) => (p && i === cell ? { ...p, turn: (p.turn + 1) % 4 } : p)) })
const many = (rounds: number, count: number): Round[] => {
  const random = seeded(rounds * 1000 + 7)
  return Array.from({ length: count }, () => makeRound(rounds, random))
}

it('brings a special round every third time, for ever', () => {
  const kinds = Array.from({ length: 22 }, (_, n) => kindAfter(n))
  const special = kinds.flatMap((kind, n) => (kind === 'plain' ? [] : [[n, kind]]))
  expect(special).toEqual([[3, 'stars'], [6, 'stars'], [9, 'stars'], [12, 'twins'], [15, 'stars'], [18, 'stars'], [21, 'twins']])
  for (const kind of ['plain', 'stars', 'twins'] satisfies Kind[]) expect(Array.from({ length: 9 }, (_, n) => kindAfter(3000 + n))).toContain(kind)
  expect(starRoundsBefore(16)).toBe(4)
})

it.each(Array.from({ length: 31 }, (_, n) => n))('after %i rounds, always leaves something to do and a way to do it', (rounds) => {
  for (const round of many(rounds, 25)) {
    expect(runOf(round).arrived).toBe(false)
    if (round.kind === 'stars') continue
    if (rounds === 0) expect(turnsLeft(round)).toBe(2)
    else expect(turnsLeft(round)).toBeGreaterThanOrEqual(TURNS_MIN)
  }
})

it.each([0, 1, 4, 8, 13, 19, 12, 21])('after %i rounds, putting right what the help points at leads to the castle', (rounds) => {
  for (let round of many(rounds, 25) as TurnRound[]) {
    const least = turnsLeft(round)
    let touches = 0
    for (let cell = hintOf(round); cell !== null; cell = hintOf(round)) {
      round = turned(round, cell)
      touches++
    }
    expect(touches).toBe(least)
    expect(runOf(round).arrived).toBe(true)
    expect(runOf(round).ways.every((way) => way.reached)).toBe(true)
  }
})

// From 3×3 on (docs/product-requirements.md 7).
it.each([4, 7, 13, 19, 12, 21])('after %i rounds, touching without looking hardly ever makes a road', (rounds) => {
  const random = seeded(rounds)
  const tried = many(rounds, 400) as TurnRound[]
  const lucky = tried.filter((first) => {
    let round = first
    const cells = round.pieces.flatMap((p, i) => (p ? [i] : []))
    for (let n = 0; n < 60; n++) {
      round = turned(round, cells[below(cells.length, random)])
      if (runOf(round).arrived) return true
    }
    return false
  })
  expect(lucky.length / tried.length).toBeLessThanOrEqual(0.1)
})

describe('with stars', () => {
  it.each([3, 6, 9, 15, 18, 24, 27, 60])('after %i rounds, few roads gather the right number, and not the shortest', (rounds) => {
    for (const round of many(rounds, 25) as StarRound[]) {
      const right = rightRoads(round)
      expect(isGoodSky(round)).toBe(true)
      expect(right.length).toBeGreaterThan(0)
      expect(right.length).toBeLessThanOrEqual(allRoads(round, { from: 0, to: round.cols - 1 }).length * RIGHT_ROADS_MAX)
      expect(round.stars.reduce((a, b) => a + b)).toBeLessThanOrEqual(STARS_MAX)
      expect([round.stars[0], round.stars.at(-1)]).toEqual([0, 0])
      const drawn = right[0].reduce(draw, round)
      expect(runOf(drawn).arrived).toBe(true)
      expect(runOf(drawn).sums.at(-1)).toBe(round.target)
    }
  })

  it('wants another number every time, and more as it goes on', () => {
    const targets = Array.from({ length: 60 }, (_, n) => n).filter((n) => kindAfter(n) === 'stars').map((n) => (many(n, 1)[0] as StarRound).target)
    expect(targets.slice(0, 13)).toEqual([5, 7, 8, 10, 9, 12, 11, 13, 10, 14, 12, 15, 11])
    expect(targets.every((target, i) => target !== targets[i - 1])).toBe(true)
  })

  const sky: StarRound = { kind: 'stars', cols: 3, rows: 3, stars: [0, 4, 0, 1, 0, 0, 0, 3, 0], target: 5, road: [], tries: 0 }
  const road = (...cells: number[]) => cells.reduce(draw, sky).road

  it('draws from the first cell to a neighbour, never twice through one', () => {
    expect(road(4)).toEqual([])
    expect(road(0, 4)).toEqual([0])
    expect(road(0, 1, 4, 3)).toEqual([0, 1, 4, 3])
    expect(road(0, 1, 4, 1)).toEqual([0, 1])
    expect(road(0, 1, 2, 5, 8, 7)).toEqual([0, 1, 2, 5, 8])
  })

  it('opens the castle only for the right number', () => {
    const run = (...cells: number[]) => runOf(cells.reduce(draw, sky))
    expect(run(0, 1, 2, 5, 8)).toMatchObject({ arrived: false, sums: [0, 4, 4, 4, 4], ways: [{ reached: true }] })
    expect(run(0, 1, 4)).toMatchObject({ arrived: false, ways: [{ reached: false }] })
    expect(run()).toMatchObject({ arrived: false, ways: [{ steps: [] }] })
  })

  it('points back to where the road went astray, or on to the next star', () => {
    for (const round of many(15, 25) as StarRound[]) {
      const right = rightRoads(round)
      const next = hintOf(round)!
      expect(round.stars[next]).toBeGreaterThan(0)
      expect(right.some((cells) => cells.includes(next))).toBe(true)
    }
    const [right] = rightRoads(many(15, 1)[0] as StarRound)
    const lost = [...right.slice(0, 1), right[1] === 1 ? 3 : 1].reduce(draw, many(15, 1)[0] as StarRound)
    expect(lost.road).toHaveLength(2)
    expect([0, null, ...right, ...lost.stars.flatMap((n, i) => (n ? [i] : []))]).toContain(hintOf(lost))
  })
})
