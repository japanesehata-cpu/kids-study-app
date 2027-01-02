import { describe, expect, it } from 'vitest'
import { PLACES, TOOLS, fits, type Place } from '../../../rules/tools'
import { actFor, enterAct, leaveAct, returnAct } from '../acts'
import { layoutOf } from '../layout'
import { stateAt, type State, type Track } from '../track'

const SHELF = { x: 180, y: -160 }
const ALL = PLACES.flatMap((place) => TOOLS.map((tool) => ({ place, tool })))
const FRAME = 1 / 60

/** The farthest anything moves from one frame to the next. */
function leap(track: Track): number {
  let last: State | null = null
  let most = 0
  for (let t = 0; t <= track.end + FRAME; t += FRAME) {
    const now = stateAt(track, t, SHELF)
    if (last) most = Math.max(most, Math.hypot(now.x - last.x, now.y - last.y))
    last = now
  }
  return most
}

describe.each(ALL)('$tool at the $place', ({ place, tool }) => {
  const layout = layoutOf([place])
  const act = actFor(layout, 0, tool)
  const good = fits(tool, place)

  it('ends on the other side only if it helps', () => {
    const { x, y, turn, seen } = stateAt(act.cat, act.seconds)
    expect({ x, y }).toEqual(layout.stops[good ? 1 : 0])
    expect({ turn, seen }).toEqual({ turn: 0, seen: 1 })
  })

  it('leaves the tool where it was used, or puts it back on the shelf', () => {
    const last = act.tool.keys.at(-1)!
    expect(last.shelf).toBe(!good)
    expect(act.tool.keys[0].shelf).toBe(true)
  })

  it('does not jump from one point to another', () => {
    // A fall is fast, but even that is seen.
    expect(leap(act.cat)).toBeLessThan(28)
    expect(leap(act.tool)).toBeLessThan(40)
  })

  it('is over before it gets long', () => {
    expect(act.seconds).toBeLessThanOrEqual(4.2)
    for (const { at } of act.cues) expect(at).toBeLessThanOrEqual(act.seconds)
    for (const track of [act.cat, act.tool]) for (const [i, key] of track.keys.entries()) expect(key.at).toBeGreaterThanOrEqual(track.keys[i - 1]?.at ?? 0)
  })

  it('has a good moment for the photo', () => {
    if (!good) return
    expect(act.photo).toBeGreaterThan(0.5)
    expect(act.photo).toBeLessThan(act.seconds)
    const { x } = stateAt(act.cat, act.photo)
    expect(x).toBeGreaterThan(layout.zones[0].left - 40)
    expect(x).toBeLessThan(layout.zones[0].right + 20)
  })
})

it('keeps her dry on the water, and above the ground', () => {
  for (const { place, tool } of ALL.filter(({ place, tool }) => fits(tool, place))) {
    const layout = layoutOf([place])
    const { cat, seconds } = actFor(layout, 0, tool)
    const lowest = Math.min(layout.stops[0].y, layout.stops[1].y)
    for (let t = 0; t < seconds; t += FRAME) expect(stateAt(cat, t).y).toBeGreaterThan(lowest - 16)
  }
})

describe('two places at once', () => {
  const pairs = PLACES.flatMap((a) => PLACES.filter((b) => b !== a).map((b): [Place, Place] => [a, b]))
  it.each(pairs)('%s and %s: goes on from where the first one ended', (a, b) => {
    const layout = layoutOf([a, b])
    expect(layout.stops).toHaveLength(3)
    for (const tool of TOOLS.filter((t) => fits(t, a))) expect(stateAt(actFor(layout, 0, tool).cat, 99)).toMatchObject(layout.stops[1])
    for (const tool of TOOLS) expect(stateAt(actFor(layout, 1, tool).cat, 99)).toMatchObject(layout.stops[fits(tool, b) ? 2 : 1])
  })

  it('goes back to the very beginning, and so does the tool', () => {
    for (const [a, b] of pairs) {
      const layout = layoutOf([a, b])
      for (const tool of TOOLS.filter((t) => fits(t, a))) {
        const act = returnAct(layout, tool)
        expect(stateAt(act.cat, 0)).toMatchObject(layout.stops[1])
        expect(stateAt(act.cat, 99)).toMatchObject(layout.stops[0])
        expect(act.tool.keys.at(-1)!.shelf).toBe(true)
        expect(act.seconds).toBeLessThan(3)
      }
    }
  })
})

it('comes in and goes out', () => {
  for (const place of PLACES) {
    const layout = layoutOf([place])
    expect(stateAt(enterAct(layout).cat, 0).x).toBeLessThan(-60)
    expect(stateAt(enterAct(layout).cat, 9)).toMatchObject(layout.stops[0])
    expect(stateAt(leaveAct(layout).cat, 0)).toMatchObject(layout.stops[1])
    expect(stateAt(leaveAct(layout).cat, 9).x).toBeGreaterThan(layout.width + 60)
  }
})
