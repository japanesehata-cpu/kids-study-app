import type { Guest } from './guests'

const ON_CAKE = ['cream', 'strawberry', 'blueberry', 'orange', 'macaron', 'cookie'] as const
const ON_TABLE = ['teacup', 'teapot', 'cupcake', 'vase'] as const
export const TOPPINGS = [...ON_CAKE, ...ON_TABLE] as const
export type ToppingId = (typeof TOPPINGS)[number]
export const CAKE_COLORS = ['white', 'pink', 'blue'] as const
export type CakeColor = (typeof CAKE_COLORS)[number]

export interface Place {
  /** Within the square of the cake and the table around it, 0–1 from the top left. */
  x: number
  y: number
}
export interface Topping extends Place {
  id: ToppingId
}

export interface Cake {
  guests: Guest[]
  color: CakeColor
  toppings: Topping[]
}

export const TOPPINGS_MAX = 30
export const CAKES_MAX = 60

/** The picture of the cake within that square. */
export const CAKE_BOX = { left: 0.13, top: 0, size: 0.74 }
export const fromCake = (x: number, y: number): Place => ({ x: CAKE_BOX.left + x * CAKE_BOX.size, y: CAKE_BOX.top + y * CAKE_BOX.size })
/** From here down, things stand on the table and not in front of the cake. */
const TABLE_FROM = 0.76

export const isForTable = (id: ToppingId) => (ON_TABLE as readonly ToppingId[]).includes(id)

/** Where tapped toppings go, one after the other: on the tiers of the picture. */
const CAKE_SPOTS = (
  [
    [0.5, 0.08], [0.36, 0.56], [0.64, 0.56], [0.5, 0.23], [0.21, 0.5], [0.79, 0.5], [0.5, 0.6], [0.35, 0.08],
    [0.65, 0.08], [0.33, 0.24], [0.67, 0.24], [0.27, 0.66], [0.73, 0.66], [0.5, 0.42], [0.15, 0.62], [0.85, 0.62],
  ] as const
).map(([x, y]) => fromCake(x, y))
const TABLE_SPOTS: Place[] = [
  { x: 0.13, y: 0.79 }, { x: 0.87, y: 0.79 }, { x: 0.34, y: 0.89 }, { x: 0.66, y: 0.89 }, { x: 0.11, y: 0.95 }, { x: 0.89, y: 0.95 },
]

export function freeSpot(id: ToppingId, toppings: Topping[]): Place {
  const [spots, near] = isForTable(id) ? [TABLE_SPOTS, 0.13] : [CAKE_SPOTS, 0.05]
  return spots.find((spot) => toppings.every(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) > near)) ?? spots[toppings.length % spots.length]
}

/** Null beside the table. What belongs on the table comes down to it from the cake. */
export function settle(id: ToppingId, { x, y }: Place): Place | null {
  if (x < 0 || x > 1 || y < 0 || y > 1) return null
  return isForTable(id) ? { x, y: Math.max(y, TABLE_FROM) } : { x, y }
}
