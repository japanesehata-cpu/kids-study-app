import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { MIXES, colorOf, mixOf, sizeOf } from '../colors'
import { nextTouch } from '../hint'
import { adapt } from '../level'
import { MAX_LEVEL, OWN_DROPS, SPARES, isFair, makeOrder, makeOwn, noDishes, partsOf, wantedOf, wrongParts, type Order, type Wish } from '../orders'
import { GUESTS, SET, guestOf, kindOf } from '../people'
import { countSolutions, countSplits, countTraps, plus, solutions } from '../splits'

const allDrops = ({ wish, shelf, dishes }: Order) => partsOf(wish).map((part) => mixOf(dishes[part])).reduce(plus, shelf)
const LEVELS = [1, 2, 3, 4]
const KINDS = ['order', 'fix', 'surprise'] as const

it('counts without making every way the same as by making them', () => {
  for (const wanted of [['purple', 'pink'], ['?', 'orange', 'rose'], ['?', '?']] as const) {
    expect(countSolutions([3, 2, 1, 2], wanted)).toBe(solutions([3, 2, 1, 2], wanted).length)
  }
  // Two drops in two parts: one each, and either way round.
  expect(countSplits([1, 1, 0, 0], 2)).toBe(2)
})

it('sees what is taken away from the others', () => {
  // All of red and blue makes purple too, but then nothing is left for the orange (PRD 5).
  const { good, bad } = countTraps([3, 2, 1, 0], ['purple', 'orange'])
  expect(good).toBeGreaterThan(0)
  expect(bad).toBeGreaterThan(0)
  expect(solutions([3, 2, 1, 0], ['purple', 'orange'])).toEqual([[[2, 2, 0, 0], [1, 0, 1, 0]]])
})

describe('a dress for a guest', () => {
  it('begins with one that cannot go wrong', () => {
    const order = makeOrder({ level: 0, kind: 'order', yellow: false, last: {}, known: [] }, seeded(1))
    expect(order).toMatchObject({ wish: { skirt: 'pink' }, shelf: [1, 0, 0, 1] })
    expect(countSolutions(order.shelf, ['pink'])).toBe(countSplits(order.shelf, 1))
  })

  it.each(LEVELS.flatMap((level) => KINDS.flatMap((kind) => [false, true].map((yellow) => [level, kind, yellow] as const))))('keeps its promises on level %i, %s, yellow %s', (level, kind, yellow) => {
    const random = seeded(level * 7 + KINDS.indexOf(kind))
    let last: Wish = {}
    let spares = 0
    const seen = new Set<string>()
    for (let i = 0; i < 150; i++) {
      const order = makeOrder({ level, kind, yellow, last, known: i % 2 ? [] : ['pink', 'purple', 'rose', 'orange', 'aqua'] }, random)
      if (order.kind !== kind || (kind === 'order' && JSON.stringify(order) === JSON.stringify(SPARES[level - 1]))) spares++
      const drops = allDrops(order)
      expect(isFair(level, { wish: order.wish, shelf: drops })).toBe(true)
      if (!yellow) expect(drops[2]).toBe(0)
      if (order.kind === 'order' || order.kind === 'surprise') expect(order.dishes).toEqual(noDishes())
      if (order.kind === 'surprise') expect(wantedOf(order.wish).filter((color) => color === '?')).toHaveLength(1)
      if (order.kind === 'fix') {
        expect(order.shelf).toEqual([0, 0, 0, 0])
        expect(wrongParts(order)).toHaveLength(2)
      }
      const wanted = [...wantedOf(order.wish)].sort().join()
      if (order.kind === kind) expect(wanted).not.toBe([...wantedOf(last)].sort().join())
      if (partsOf(order.wish).length < 3 && order.kind === kind) expect(partsOf(order.wish)).not.toEqual(partsOf(last))
      seen.add(wanted)
      last = order.wish
    }
    // Luck must hardly ever run out, and there must be something new again and again.
    // (A spare can also come up in the usual way, when there are few dresses of a kind.)
    expect(spares).toBeLessThanOrEqual(kind === 'order' ? 10 : 0)
    expect(seen.size).toBeGreaterThanOrEqual(5)
  })

  it('has fair ones to spare', () => {
    SPARES.forEach((spare, i) => expect([i, isFair(i + 1, spare)]).toEqual([i, true]))
    expect(SPARES.every(({ shelf }) => shelf[2] === 0)).toBe(true)
  })

  it('leaves as good as no dress to luck', () => {
    const random = seeded(5)
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const { wish, shelf } = makeOrder({ level, kind: 'order', yellow: true, last: {}, known: [] }, random)
        expect(countSolutions(shelf, wantedOf(wish)) / countSplits(shelf, wantedOf(wish).length)).toBeLessThanOrEqual(0.2)
      }
    }
  })
})

it('gives nine drops for her own dress, with every bottle', () => {
  const random = seeded(8)
  const seen = new Set<string>()
  for (let i = 0; i < 60; i++) {
    const yellow = i % 2 === 1
    const { shelf } = makeOwn(yellow, random)
    expect(sizeOf(shelf)).toBe(OWN_DROPS)
    expect(shelf.map((n) => n > 0)).toEqual([true, true, yellow, true])
    seen.add(shelf.join())
  }
  expect(seen.size).toBeGreaterThan(10)
})

it('leads to the end from anywhere, one touch at a time', () => {
  const random = seeded(11)
  for (let i = 0; i < 300; i++) {
    const level = 1 + (i % MAX_LEVEL)
    const order = i % 10 === 9 ? makeOwn(true, random) : makeOrder({ level, kind: KINDS[i % 3], yellow: i % 2 === 0, last: {}, known: [] }, random)
    const parts = partsOf(order.wish)
    let { shelf } = order
    const { dishes } = order
    // First she puts some drops just anywhere.
    for (const part of parts) {
      for (let n = Math.floor(random() * 4); n > 0; n--) {
        const kind = shelf.findIndex((left, k) => left > 0 && random() < 0.5 + k / 6)
        if (kind < 0 || dishes[part].length >= 4) continue
        shelf = shelf.map((left, k) => (k === kind ? left - 1 : left)) as unknown as typeof shelf
        dishes[part].push((['red', 'blue', 'yellow', 'white'] as const)[kind])
      }
    }
    let chosen = parts[0]
    let touches = 0
    while (sizeOf(shelf) > 0 || wrongParts({ wish: order.wish, dishes }).length > 0) {
      const touch = nextTouch({ wish: order.wish, shelf, dishes }, chosen)!
      expect(touches++).toBeLessThan(40)
      if (touch.on === 'part') {
        expect(touch.part).not.toBe(chosen)
        chosen = touch.part
      } else if (touch.on === 'dish') {
        expect(touch.part).toBe(chosen)
        const [drop] = dishes[chosen].splice(touch.index, 1)
        shelf = plus(shelf, mixOf([drop]))
      } else {
        const kind = ['red', 'blue', 'yellow', 'white'].indexOf(touch.drop)
        expect(shelf[kind]).toBeGreaterThan(0)
        expect(dishes[chosen].length).toBeLessThan(4)
        shelf = shelf.map((left, k) => (k === kind ? left - 1 : left)) as unknown as typeof shelf
        dishes[chosen].push(touch.drop)
      }
    }
    expect(nextTouch({ wish: order.wish, shelf, dishes }, chosen)).toBeNull()
  }
})

it('goes up after three right at once, and down after two hard ones', () => {
  const play = (...tries: number[]) => tries.reduce(adapt, { level: 2, streak: 0 })
  expect(adapt({ level: 0, streak: 0 }, 0)).toEqual({ level: 1, streak: 0 })
  expect(play(0, 0).level).toBe(2)
  expect(play(0, 0, 0)).toEqual({ level: 3, streak: 0 })
  expect(play(0, 0, 1, 0, 0).level).toBe(2)
  expect(play(3).level).toBe(2)
  expect(play(3, 5)).toEqual({ level: 1, streak: 0 })
  expect(play(3, 1, 3).level).toBe(2)
  expect(play(3, 3, 3, 3, 3).level).toBe(1)
  expect(play(...Array<number>(20).fill(0)).level).toBe(MAX_LEVEL)
})

it('brings everyone once in every set, and the odd ones by turns', () => {
  for (const set of [0, 1, 2, 5]) {
    const dresses = Array.from({ length: SET }, (_, i) => set * SET + i)
    expect(new Set(dresses.map(guestOf)).size).toBe(GUESTS.length)
    expect(dresses.map(kindOf)).toEqual(['order', 'order', set % 2 ? 'surprise' : 'fix', 'order', 'order'])
  }
  expect(guestOf(0)).not.toBe(guestOf(SET))
})

it('knows a mix for every color', () => {
  for (const mix of MIXES) expect(solutions(mix, [colorOf(mix)])).toContainEqual([mix])
})
