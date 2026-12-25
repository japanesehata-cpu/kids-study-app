import { describe, expect, it } from 'vitest'
import { isServed, judge, setTable } from '../bell'
import type { Order } from '../orders'
import type { Counts, Treat } from '../treats'

const order = (kind: Order['kind'], wants: Counts): Order => ({ kind, guests: ['rabbit', 'bear'].slice(0, kind === 'plain' || kind === 'greedy' ? 1 : 2) as Order['guests'], wants, asked: wants })
const ring = (o: Order, plate: Treat[]) => judge(o, { ...setTable(o), plates: [plate, []] })

describe('judge', () => {
  const three = order('plain', { strawberry: 3 })

  it('tells right, too many, too few and none apart', () => {
    expect(ring(three, ['strawberry', 'strawberry', 'strawberry'])).toMatchObject({ kind: 'exact', spare: [], remaining: {} })
    expect(ring(three, ['strawberry', 'strawberry', 'strawberry', 'strawberry', 'strawberry'])).toMatchObject({ kind: 'more', spare: [3, 4], remaining: { strawberry: 3 } })
    expect(ring(three, ['strawberry', 'strawberry'])).toMatchObject({ kind: 'fewer', spare: [], remaining: { strawberry: 1 } })
    expect(ring(three, [])).toMatchObject({ kind: 'empty', remaining: { strawberry: 3 } })
  })

  it('serves nobody while there is something nobody asked for', () => {
    for (const plate of [['lemon'], ['strawberry', 'lemon'], ['strawberry', 'lemon', 'strawberry', 'strawberry']] as Treat[][]) {
      const verdict = ring(three, plate)
      expect(verdict).toMatchObject({ kind: 'more', spare: [plate.indexOf('lemon')] })
      expect(isServed(verdict)).toBe(false)
    }
  })

  it('wants both numbers of a greedy guest', () => {
    const greedy = order('greedy', { strawberry: 2, ice: 1 })
    expect(ring(greedy, ['ice', 'strawberry', 'strawberry']).kind).toBe('exact')
    // The right total is not enough.
    expect(ring(greedy, ['ice', 'ice', 'strawberry'])).toMatchObject({ kind: 'more', spare: [1] })
  })

  it('lets a copycat compare instead of eating', () => {
    const copycat = order('copycat', { lemon: 3 })
    expect(ring(copycat, ['lemon'])).toMatchObject({ kind: 'look', sway: { place: 'neighbour', count: 2 } })
    expect(ring(copycat, [])).toMatchObject({ kind: 'look', sway: { place: 'neighbour', count: 3 } })
    expect(ring(copycat, ['lemon', 'lemon', 'lemon']).kind).toBe('exact')
    expect(ring(copycat, ['lemon', 'lemon', 'lemon', 'lemon'])).toMatchObject({ kind: 'more', spare: [3] })
  })

  it('wants twins to have the same, with nothing left between them', () => {
    const twins = order('twins', { ice: 4 })
    expect(setTable(twins).pile).toBe(4)
    expect(judge(twins, { plates: [['ice'], ['ice']], pile: 2, last: 0 })).toMatchObject({ kind: 'look', sway: { place: 'pile' } })
    expect(judge(twins, { plates: [['ice'], ['ice', 'ice', 'ice']], pile: 0, last: 0 })).toMatchObject({ kind: 'look', sway: { place: 'plate1' } })
    expect(judge(twins, { plates: [['ice', 'ice'], ['ice', 'ice']], pile: 0, last: 0 }).kind).toBe('exact')
  })
})
