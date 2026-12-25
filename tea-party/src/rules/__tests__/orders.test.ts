import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import { judge, setTable } from '../bell'
import { MIN_MAX } from '../level'
import { makeOrder, type Order } from '../orders'
import { COUNT_MAX, PLATE_MAX, availableTreats, totalOf, treatsIn } from '../treats'

/** Every place in the first 40 parties, with every limit, many times over. */
function everyOrder(check: (order: Order, at: { welcomed: number; max: number; lastCount: number }) => void) {
  const random = seeded(7)
  for (let welcomed = 0; welcomed < 120; welcomed++) {
    for (let max = MIN_MAX; max <= COUNT_MAX; max++) {
      for (let i = 0; i < 12; i++) {
        const lastCount = i % 6
        check(makeOrder({ welcomed, seat: welcomed % 3, max, lastCount, recent: ['rabbit', 'chick', 'bear', 'owl', 'lion', 'puppy'] }, random), { welcomed, max, lastCount })
      }
    }
  }
}

describe('makeOrder', () => {
  it('asks only for what is on the tray, and never for more than the limit', () => {
    everyOrder(({ kind, wants }, { welcomed, max }) => {
      expect(availableTreats(welcomed)).toEqual(expect.arrayContaining(treatsIn(wants)))
      expect(totalOf(wants)).toBeGreaterThan(0)
      // Twins may share 4 when 3 is the limit: each gets only 2.
      expect(totalOf(wants)).toBeLessThanOrEqual(kind === 'twins' ? 4 : max)
      if (kind === 'greedy') expect(treatsIn(wants)).toHaveLength(2)
      if (kind === 'twins') expect(totalOf(wants) % 2).toBe(0)
    })
  })

  it('does not repeat the number of the guest before', () => {
    everyOrder(({ kind, wants }, { welcomed, lastCount }) => {
      if (welcomed === 0 || kind === 'twins') return
      expect(totalOf(wants)).not.toBe(lastCount)
    })
  })

  it('asks for every number up to five from the second guest on, the large ones most', () => {
    const random = seeded(4)
    const seen = [0, 0, 0, 0, 0, 0]
    for (let i = 0, lastCount = 1; i < 1000; i++) seen[(lastCount = totalOf(makeOrder({ welcomed: 1, seat: 1, max: 5, lastCount, recent: [] }, random).wants))]++
    expect(seen.slice(1).every((n) => n > 50)).toBe(true)
    expect(seen[4] + seen[5]).toBeGreaterThan(550)
  })

  it('lets nobody come again soon, and shows a copycat somebody else', () => {
    everyOrder(({ kind, guests }) => {
      expect(['rabbit', 'chick', 'bear', 'owl', 'lion', 'puppy']).not.toContain(guests[0])
      if (kind === 'copycat') expect(guests[0]).not.toBe(guests[1])
      if (kind === 'twins') expect(guests[0]).toBe(guests[1])
    })
  })

  it('never has an order that a full plate fulfils', () => {
    everyOrder((order) => {
      if (order.kind === 'twins') return
      for (const treat of treatsIn(order.wants)) {
        const full = Array.from({ length: PLATE_MAX }, () => treat)
        expect(judge(order, { ...setTable(order), plates: [full, []] }).kind).not.toBe('exact')
      }
    })
  })

  it('starts with one strawberry, and brings an unusual guest to every party from the seventh guest on', () => {
    const kinds = (party: number) => [0, 1, 2].map((seat) => makeOrder({ welcomed: party * 3 + seat, seat, max: 5, lastCount: 0, recent: [] }, seeded(party)).kind)
    expect(makeOrder({ welcomed: 0, seat: 0, max: 3, lastCount: 0, recent: [] }, seeded(1)).wants).toEqual({ strawberry: 1 })
    expect(kinds(0).concat(kinds(1))).toEqual(Array(6).fill('plain'))
    const seen = Array.from({ length: 30 }, (_, i) => kinds(i + 2))
    for (const party of seen) expect(party.map((k) => k !== 'plain')).toEqual([false, true, false])
    expect(seen.slice(0, 10).map((p) => p[1])).toEqual(['greedy', 'greedy', 'copycat', 'greedy', 'twins', 'copycat', 'greedy', 'twins', 'copycat', 'greedy'])
  })
})
