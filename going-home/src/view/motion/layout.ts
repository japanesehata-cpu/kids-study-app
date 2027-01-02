import type { Place } from '../../rules/tools'

/* Where everything stands, in units of which the cat is 100 tall. x grows to the right, y
 * upward from the lowest ground. */

export const CLIFF = 110
/** The water stands a little below the banks. */
export const WATER = -14
export const CLOUD = 176

/** Between two stops, where the trouble is. */
export interface Zone {
  place: Place
  left: number
  right: number
  /** Of the ground before and behind it. */
  from: number
  to: number
}

export interface Layout {
  width: number
  zones: Zone[]
  /** Where the cat stands: before the first place, between them, and behind the last. */
  stops: { x: number; y: number }[]
  /** Runs of even ground. The first and the last go on beyond the picture. */
  grounds: { left: number; right: number; y: number }[]
}

const WIDTH = [360, 580]
/** So much more of it is there on both sides, for wide screens. */
export const BEYOND = 700

/** Level ground all the way, in front of the house. */
export const MEADOW: Layout = { width: WIDTH[0], zones: [], stops: [{ x: 60, y: 0 }], grounds: [{ left: -BEYOND, right: WIDTH[0] + BEYOND, y: 0 }] }

const STEP: Record<Place, number> = { river: 0, cliff: CLIFF, rain: 0, drop: -CLIFF, hole: 0 }

export function layoutOf(places: readonly Place[]): Layout {
  const width = WIDTH[places.length - 1]
  const [edge, wide] = places.length === 1 ? [105, 150] : [92, 136]
  const middle = width - 2 * (edge + wide)
  const heights = places.reduce((ys, place) => [...ys, ys[ys.length - 1] + STEP[place]], [0])
  const lowest = Math.min(...heights)
  const zones = places.map((place, i): Zone => {
    const left = edge + i * (wide + middle)
    return { place, left, right: left + wide, from: heights[i] - lowest, to: heights[i + 1] - lowest }
  })
  const stops = heights.map((y, i) => {
    const left = i === 0 ? 0 : zones[i - 1].right
    const right = i === places.length ? width : zones[i].left
    return { x: (left + right) / 2, y: y - lowest }
  })

  const grounds = [{ left: -BEYOND, right: 0, y: stops[0].y }]
  for (const zone of zones) {
    const last = grounds[grounds.length - 1]
    if (zone.place === 'rain') continue
    // The high side of a cliff starts at its far edge, that of a drop ends at the near one.
    last.right = zone.place === 'cliff' ? zone.right : zone.left
    grounds.push({ left: zone.place === 'drop' ? zone.left : zone.right, right: 0, y: zone.to })
  }
  grounds[grounds.length - 1].right = width + BEYOND
  return { width, zones, stops, grounds }
}

export const widthOf = ({ zones }: Layout, at: number): number => zones[at].right - zones[at].left
