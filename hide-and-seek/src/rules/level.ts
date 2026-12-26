/** docs/functional-design.md 3.5 */
export interface Level {
  level: number
  /** Rounds in a row guessed from the first clue (above zero) or not (below). */
  streak: number
}

interface Difficulty {
  choices: number
  /** Everybody in one colour, so that only the shape tells. */
  sameColor: boolean
  similar: boolean
}

export const DIFFICULTIES: Difficulty[] = [
  { choices: 2, sameColor: false, similar: false },
  { choices: 3, sameColor: false, similar: false },
  { choices: 3, sameColor: true, similar: false },
  { choices: 3, sameColor: true, similar: true },
  { choices: 4, sameColor: true, similar: true },
]
export const MAX_LEVEL = DIFFICULTIES.length - 1
export const UP_AFTER = 3
export const DOWN_AFTER = 2

export function adapt({ level, streak }: Level, atOnce: boolean): Level {
  const next = atOnce ? Math.max(0, streak) + 1 : Math.min(0, streak) - 1
  if (next >= UP_AFTER) return { level: Math.min(MAX_LEVEL, level + 1), streak: 0 }
  if (next <= -DOWN_AFTER) return { level: Math.max(0, level - 1), streak: 0 }
  return { level, streak: next }
}
