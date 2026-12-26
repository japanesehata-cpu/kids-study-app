export type Random = () => number

export const below = (n: number, random: Random): number => Math.min(n - 1, Math.floor(random() * n))
export const pick = <T,>(from: readonly T[], random: Random): T => from[below(from.length, random)]

export function shuffled<T>(from: readonly T[], random: Random): T[] {
  const all = [...from]
  for (let i = all.length - 1; i > 0; i--) {
    const j = below(i + 1, random)
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all
}
