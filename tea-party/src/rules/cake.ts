import type { Guest } from './guests'

export const TOPPINGS = ['strawberry', 'grape', 'star', 'flower', 'heart', 'ribbon', 'crown', 'rainbow'] as const
export type ToppingId = (typeof TOPPINGS)[number]
export const CAKE_COLORS = ['white', 'pink', 'blue'] as const
export type CakeColor = (typeof CAKE_COLORS)[number]

export interface Topping {
  id: ToppingId
  /** Within the picture of the cake, 0–1 from the top left. */
  x: number
  y: number
}

export interface Cake {
  guests: Guest[]
  color: CakeColor
  toppings: Topping[]
}

export const TOPPINGS_MAX = 30
export const CAKES_MAX = 60

/** Where tapped toppings go, one after the other: on the tiers of the picture. */
const SPOTS: [number, number][] = [
  [0.5, 0.08], [0.36, 0.56], [0.64, 0.56], [0.5, 0.23], [0.21, 0.5], [0.79, 0.5], [0.5, 0.6], [0.35, 0.08],
  [0.65, 0.08], [0.33, 0.24], [0.67, 0.24], [0.27, 0.66], [0.73, 0.66], [0.5, 0.42], [0.15, 0.62], [0.85, 0.62],
]
const NEAR = 0.07

export function freeSpot(toppings: Topping[]): { x: number; y: number } {
  const free = SPOTS.find(([sx, sy]) => toppings.every(({ x, y }) => Math.hypot(x - sx, y - sy) > NEAR))
  const [x, y] = free ?? SPOTS[toppings.length % SPOTS.length]
  return { x, y }
}

export const isOnCake = (x: number, y: number) => x >= 0.04 && x <= 0.96 && y >= 0.04 && y <= 0.96
