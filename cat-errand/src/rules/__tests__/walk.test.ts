import { expect, it } from 'vitest'
import { DOWN, LEFT, RIGHT, UP, orderOf, walkOf, type Card, type Field, type Side } from '../walk'

const go = (side: Side, steps = 1): Card => ({ side, steps })
const leap = (side: Side): Card => ({ side, steps: 2, jump: true })
/* K i .
 * ~ # F
 * . . . */
const field: Field = { cols: 3, rows: 3, start: 0, goal: 5, items: [1], ponds: [3], rocks: [4] }
const end = (cards: (Card | null)[], over: Partial<Field> = {}) => walkOf({ ...field, ...over }, cards, null).end

it('arrives with everything, exactly at the end of a card', () => {
  expect(end([go(RIGHT, 2), go(DOWN)])).toBe('arrived')
  // The cards left over are not used.
  expect(walkOf(field, [go(RIGHT, 2), go(DOWN), go(DOWN)], null)).toMatchObject({ end: 'arrived', steps: { length: 3 } })
  // Past the friend is not with the friend.
  expect(end([go(RIGHT, 2), go(DOWN, 2)])).toBe('passed')
  expect(end([go(RIGHT, 2), null, go(DOWN)])).toBe('arrived')
})

it('tells every way of not arriving', () => {
  expect(end([go(DOWN)])).toBe('pond')
  expect(end([go(RIGHT), go(DOWN)])).toBe('rock')
  expect(end([go(UP)])).toBe('edge')
  expect(end([go(RIGHT, 3)])).toBe('edge')
  expect(end([go(RIGHT)])).toBe('lost')
  expect(end([])).toBe('lost')
  expect(end([go(RIGHT, 2), go(DOWN)], { items: [1, 8] })).toBe('missing')
})

it('stops with the card that goes past the friend, unless the walk comes back to stay', () => {
  const past = [go(RIGHT, 2), go(DOWN, 2)]
  const walk = walkOf(field, [...past, go(LEFT, 2), go(UP)], null)
  expect(walk.end).toBe('passed')
  expect(walk.steps.map((step) => step.slot)).toEqual([0, 0, 1, 1])
  expect(end([...past, go(UP)])).toBe('arrived')
  // The same card runs into something: that is what is seen.
  expect(end([go(RIGHT, 2), go(DOWN, 3)])).toBe('edge')
  // Without everything the friend has nothing to call for.
  expect(end([go(RIGHT, 2), go(DOWN, 2)], { items: [1, 6] })).toBe('lost')
  expect(walkOf({ ...field, goal: 2, start: 1, items: [0] }, [go(LEFT), leap(RIGHT)], null).end).toBe('arrived')
  expect(end([go(RIGHT), go(LEFT), leap(RIGHT)], { goal: 1, items: [1] })).toBe('arrived')
  expect(end([go(RIGHT), leap(DOWN)], { start: 1, goal: 5, items: [2] })).toBe('passed')
})

it('jumps over ponds, rocks and things, but not into them', () => {
  const jump = walkOf(field, [leap(DOWN), go(RIGHT, 2), go(UP)], null)
  expect(jump).toMatchObject({ end: 'missing', steps: [{ from: 0, to: 6, jump: true, count: 1 }, {}, {}, { to: 5 }] })
  expect(jump.steps.some((step) => step.takes)).toBe(false)
  expect(end([leap(RIGHT), go(DOWN)])).toBe('missing')
  expect(end([leap(DOWN)], { ponds: [6] })).toBe('pond')
  expect(end([leap(LEFT)])).toBe('edge')
})

it('picks a thing up once', () => {
  expect(walkOf(field, [go(RIGHT), go(LEFT), go(RIGHT)], null).steps.map((step) => step.takes)).toEqual([true, false, false])
})

it('goes round the ring as often as it says', () => {
  expect(orderOf(4, { from: 1, size: 2, times: 3 })).toEqual([0, 1, 2, 1, 2, 1, 2, 3])
  const open: Field = { ...field, goal: 8, items: [4], ponds: [], rocks: [] }
  const walk = walkOf(open, [go(RIGHT), go(DOWN)], { from: 0, size: 2, times: 2 })
  expect(walk.end).toBe('arrived')
  expect(walk.steps.map((step) => [step.slot, step.lap])).toEqual([[0, 1], [1, 1], [0, 2], [1, 2]])
  expect(walkOf(open, [go(RIGHT), go(DOWN), go(RIGHT)], { from: 1, size: 2, times: 2 }).steps.map((step) => step.lap)).toEqual([0, 1, 1, 2])
})
