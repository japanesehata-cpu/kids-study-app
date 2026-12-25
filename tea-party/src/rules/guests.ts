export const ANIMALS = ['rabbit', 'penguin', 'chick', 'bear', 'owl', 'squirrel', 'sheep', 'unicorn', 'lion', 'kitten', 'dragon', 'puppy'] as const
export const SPECIALS = [
  'strawberryFairy', 'mermaid', 'sunFairy', 'grapeWitch', 'starWizard', 'flowerFairy',
  'bubbleFairy', 'rainbowQueen', 'smallPrincess', 'ballerina', 'angel', 'shoemaker',
] as const
export type Animal = (typeof ANIMALS)[number]
export type Special = (typeof SPECIALS)[number]
export type Guest = Animal | Special
export const GUESTS: readonly Guest[] = [...ANIMALS, ...SPECIALS]

export const isSpecial = (guest: Guest): guest is Special => (SPECIALS as readonly Guest[]).includes(guest)

/** Nobody comes again before this many others have. */
export const RECENT_MAX = 6

export type Random = () => number

export function pick<T>(from: readonly T[], random: Random): T {
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

export const pickGuest = (from: readonly Guest[], recent: Guest[], random: Random): Guest =>
  pick(from.filter((g) => !recent.includes(g)), random)
