export const PLANTED_MAX = 40
/** Total flowers at which each visitor first comes to the garden. */
export const VISITOR_AT = [5, 15, 30, 50, 80, 120]

export interface Garden {
  total: number
  /** Newest last. A flower is identified by its magic number. */
  recent: number[]
  /** For each of `recent`, whether it is a golden one. */
  golden: boolean[]
}

/** `gilded` holds one entry per flower: whether it is golden. */
export function plant(garden: Garden, flower: number, gilded: boolean[]): Garden {
  if (gilded.length === 0) return garden
  return {
    total: garden.total + gilded.length,
    recent: [...garden.recent, ...gilded.map(() => flower)].slice(-PLANTED_MAX),
    golden: [...garden.golden, ...gilded].slice(-PLANTED_MAX),
  }
}

export function visitorCount(total: number): number {
  return VISITOR_AT.filter((at) => total >= at).length
}
