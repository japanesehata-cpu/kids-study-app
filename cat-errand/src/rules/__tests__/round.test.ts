import { expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { kindAfter, planAfter, specialsBefore } from '../level'
import { hintOf, isGoodTable, makeRound, rightRows, rowsOf, runOf, type Round } from '../round'
import { pick } from '../random'
import { sameCard } from '../walk'

const random = seeded(7)
const ROUNDS = Array.from({ length: 60 }, (_, n) => n)
const rounds = ROUNDS.flatMap((n) => Array.from({ length: 12 }, () => ({ n, round: makeRound(n, random) })))
const table = (round: Round) => ({ ...round, slots: round.slots.map(() => null) })

it('mixes the kinds for ever', () => {
  expect(ROUNDS.slice(0, 12).map(kindAfter)).toEqual(['plain', 'plain', 'plain', 'plain', 'jump', 'plain', 'ring', 'plain', 'fix', 'plain', 'jump', 'plain'])
  for (let n = 4; n < 400; n += 6) expect([n, n + 2, n + 4].map(kindAfter)).toEqual(['jump', 'ring', 'fix'])
  expect([4, 6, 8, 10, 12, 16, 28].map(specialsBefore)).toEqual([0, 0, 0, 1, 1, 2, 4])
})

it('begins with two cards that cannot go wrong', () => {
  const first = makeRound(0, random)
  expect(first.hand).toHaveLength(2)
  expect(rightRows(first)).toHaveLength(2)
})

it('makes rounds that keep to the plan', () => {
  for (const { n, round } of rounds.filter(({ n }) => n > 0)) {
    const plan = planAfter(n)
    expect(round).toMatchObject({ kind: kindAfter(n), cols: plan.cols, rows: plan.rows, hand: { length: plan.hand }, slots: { length: plan.slots }, items: { length: plan.items } })
    expect(isGoodTable(table(round), plan)).toBe(true)
    const places = [round.start, round.goal, ...round.items, ...round.ponds, ...round.rocks]
    expect(new Set(places).size).toBe(places.length)
    expect(round.hand.every(({ steps, jump }) => steps >= 1 && steps <= (jump ? 2 : plan.steps))).toBe(true)
    expect(round.hand.filter(({ jump }) => jump).length).toBeGreaterThanOrEqual(plan.jumps)
    expect(Boolean(round.ring)).toBe(round.kind === 'ring')
    expect(runOf(round).arrived).toBe(false)
  }
})

/** Written from the functional design alone, not to repeat a mistake of walkOf. */
function reaches({ cols, rows: height, start, goal, items, ponds, rocks, hand, ring }: Round, row: number[]): boolean {
  let [x, y] = [start % cols, Math.floor(start / cols)]
  const missing = new Set(items)
  const laps = (place: number) => (ring && place >= ring.from && place < ring.from + ring.size ? ring.times : 1)
  const inside = ring ? row.slice(ring.from, ring.from + ring.size) : []
  const order = row.flatMap((i, place) => (laps(place) === 1 ? [i] : place === ring!.from ? Array.from({ length: ring!.times }, () => inside).flat() : []))
  for (const i of order) {
    const { side, steps, jump } = hand[i]
    for (let left = steps; left > 0; left--) {
      x += [0, 1, 0, -1][side]
      y += [-1, 0, 1, 0][side]
      if (jump && left === 2) continue
      const at = y * cols + x
      if (x < 0 || x >= cols || y < 0 || y >= height || ponds.includes(at) || rocks.includes(at)) return false
      missing.delete(at)
    }
    if (y * cols + x === goal && missing.size === 0) return true
  }
  return false
}

it('can always be finished, and tells so rightly', () => {
  for (const { round } of rounds) {
    const rows = rowsOf(round.hand.length, round.slots.length)
    const right = rows.filter((row) => reaches(round, row))
    expect(right.length).toBeGreaterThan(0)
    expect(rows.filter((slots) => runOf({ ...round, slots }).arrived)).toEqual(right)
  }
})

it('is not solved by chance', () => {
  for (const { n, round } of rounds.filter(({ n }) => n > 1)) {
    const all = rowsOf(round.hand.length, round.slots.length).length
    expect(rightRows(round).length / all).toBeLessThanOrEqual(n < 3 ? 1 / 5 : 1 / 6)
  }
})

it('puts one card wrong when there is something to put right', () => {
  const wrong = rounds.filter(({ round }) => round.kind === 'fix')
  expect(wrong.length).toBeGreaterThan(20)
  for (const { round } of wrong) {
    expect(round.slots).toEqual(round.given)
    const near = rightRows(round).some((row) => row.filter((i, place) => !sameCard(round.hand[i], round.hand[round.given![place]])).length === 1)
    expect(near).toBe(true)
  }
})

it('helps from any row to one that arrives', () => {
  for (const { round } of rounds) {
    const mess = pick(rowsOf(round.hand.length, round.slots.length), random).map((i) => (random() < 0.3 ? null : i))
    let now: Round = { ...round, slots: mess }
    for (let touches = 0; hintOf(now); touches++) {
      expect(touches).toBeLessThan(9)
      const hint = hintOf(now)!
      const at = 'slot' in hint ? hint.slot : now.slots.indexOf(null)
      now = { ...now, slots: now.slots.map((i, place) => (place !== at ? i : 'slot' in hint ? null : hint.card)) }
    }
    expect(runOf(now).arrived).toBe(true)
  }
})

it('is quick', () => {
  const start = performance.now()
  for (const n of ROUNDS) makeRound(n, random)
  expect((performance.now() - start) / ROUNDS.length).toBeLessThan(50)
})
