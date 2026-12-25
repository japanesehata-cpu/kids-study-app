import { describe, expect, it } from 'vitest'
import { TOPPINGS, freeSpot, isForTable, settle, type Topping } from '../cake'

describe('laying the table', () => {
  it('has only what a tea party has', () => {
    expect(TOPPINGS.filter(isForTable)).toEqual(['teacup', 'teapot', 'cupcake', 'vase'])
    expect(TOPPINGS.filter((id) => !isForTable(id))).toEqual(['cream', 'strawberry', 'blueberry', 'orange', 'macaron', 'cookie'])
  })

  it('never leaves a teacup on the cake, and lets sweets lie anywhere', () => {
    expect(settle('teacup', { x: 0.5, y: 0.1 })).toEqual({ x: 0.5, y: 0.76 })
    expect(settle('teacup', { x: 0.2, y: 0.9 })).toEqual({ x: 0.2, y: 0.9 })
    expect(settle('cream', { x: 0.5, y: 0.1 })).toEqual({ x: 0.5, y: 0.1 })
    expect(settle('cream', { x: 0.2, y: 0.9 })).toEqual({ x: 0.2, y: 0.9 })
    for (const off of [{ x: -0.1, y: 0.5 }, { x: 0.5, y: 1.1 }]) expect(settle('vase', off)).toBeNull()
  })

  it('finds a free spot of the right sort for what is tapped', () => {
    const laid: Topping[] = []
    for (const id of ['teacup', 'teapot', 'cream', 'vase', 'strawberry', 'cupcake'] as const) laid.push({ id, ...freeSpot(id, laid) })
    for (const { id, x, y } of laid) {
      expect(settle(id, { x, y })).toEqual({ x, y })
      expect(y > 0.76).toBe(isForTable(id))
    }
    expect(new Set(laid.map(({ x, y }) => `${x} ${y}`)).size).toBe(6)
  })
})
