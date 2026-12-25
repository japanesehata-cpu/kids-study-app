export const TREATS = ['strawberry', 'lemon', 'cookie', 'jelly', 'ice'] as const
export type Treat = (typeof TREATS)[number]
export type Counts = Partial<Record<Treat, number>>

/** Two more than any order, so that filling the plate never happens to be right. */
export const PLATE_MAX = 7
/** The highest number the game says or asks for. */
export const COUNT_MAX = 5

/** docs/functional-design.md 3.10: how many guests have come before a treat joins the tray. */
const JOINS_AFTER: Record<Treat, number> = { strawberry: 0, lemon: 0, cookie: 0, jelly: 3, ice: 6 }

export const availableTreats = (welcomed: number): Treat[] => TREATS.filter((t) => JOINS_AFTER[t] <= welcomed)
export const countOf = (plate: Treat[], treat: Treat): number => plate.filter((t) => t === treat).length
export const totalOf = (counts: Counts): number => TREATS.reduce((sum, t) => sum + (counts[t] ?? 0), 0)
export const treatsIn = (counts: Counts): Treat[] => TREATS.filter((t) => (counts[t] ?? 0) > 0)
