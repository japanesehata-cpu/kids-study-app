export type Random = () => number

export const pick = <T,>(from: readonly T[], random: Random): T => from[Math.min(from.length - 1, Math.floor(random() * from.length))]

export function shuffled<T>(from: readonly T[], random: Random): T[] {
  const list = [...from]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
