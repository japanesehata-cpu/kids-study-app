export const PLANTED_MAX = 40
/** Total flowers at which each visitor first comes to the garden. */
export const VISITOR_AT = [5, 15, 30, 50, 80, 120]

export interface Garden {
  total: number
  /** Newest last. A flower is identified by its magic number. */
  recent: number[]
}

export function plant(garden: Garden, flower: number, count: number): Garden {
  if (count === 0) return garden
  return {
    total: garden.total + count,
    recent: [...garden.recent, ...Array<number>(count).fill(flower)].slice(-PLANTED_MAX),
  }
}

export function visitorCount(total: number): number {
  return VISITOR_AT.filter((at) => total >= at).length
}
