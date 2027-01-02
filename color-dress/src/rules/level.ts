import { MAX_LEVEL } from './orders'

/** So many dresses in a row that were right at the first go lead up, and so many hard ones down. */
export const UP_AFTER = 3
export const DOWN_AFTER = 2
const HARD = 3

export interface Progress {
  level: number
  /** Right at the first go in a row; below zero, hard ones in a row. */
  streak: number
}

/** `tries`: how often the drops were used up and it was not right yet. */
export function adapt({ level, streak }: Progress, tries: number): Progress {
  // The very first dress only shows how it goes.
  if (level === 0) return { level: 1, streak: 0 }
  if (tries === 0) {
    const row = Math.max(0, streak) + 1
    return row < UP_AFTER ? { level, streak: row } : { level: Math.min(MAX_LEVEL, level + 1), streak: 0 }
  }
  if (tries < HARD) return { level, streak: 0 }
  const row = Math.min(0, streak) - 1
  return row > -DOWN_AFTER ? { level, streak: row } : { level: Math.max(1, level - 1), streak: 0 }
}
