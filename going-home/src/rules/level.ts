export const MAX_LEVEL = 4
export const FIRST_LEVEL = 1
export const UP_AFTER = 3
export const DOWN_AFTER = 2
/** So many slips in one round mean that it was too hard. */
export const MANY_SLIPS = 2

/** One level up after three rounds in a row without a slip, one down after two with many. */
export function adapt({ level, streak }: { level: number; streak: number }, slips: number): { level: number; streak: number } {
  if (slips > 0 && slips < MANY_SLIPS) return { level, streak: 0 }
  const next = slips === 0 ? Math.max(0, streak) + 1 : Math.min(0, streak) - 1
  if (next >= UP_AFTER) return { level: Math.min(MAX_LEVEL, level + 1), streak: 0 }
  if (next <= -DOWN_AFTER) return { level: Math.max(0, level - 1), streak: 0 }
  return { level, streak: next }
}
