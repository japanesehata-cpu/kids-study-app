export const MAX_LEVEL = 4
/** Not the easiest: the very first parade shows already what the game is about. */
export const FIRST_LEVEL = 1
export const UP_AFTER = 3
export const DOWN_AFTER = 2

/** One level up after three rounds in a row without a slip, one down after two with. */
export function adapt({ level, streak }: { level: number; streak: number }, clean: boolean): { level: number; streak: number } {
  const next = clean ? Math.max(0, streak) + 1 : Math.min(0, streak) - 1
  if (next >= UP_AFTER) return { level: Math.min(MAX_LEVEL, level + 1), streak: 0 }
  if (next <= -DOWN_AFTER) return { level: Math.max(0, level - 1), streak: 0 }
  return { level, streak: next }
}
