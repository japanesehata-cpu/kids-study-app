export const ANIMALS = ['rabbit', 'chick', 'bear', 'kitten', 'puppy', 'squirrel', 'penguin', 'sheep', 'lion', 'owl', 'unicorn', 'dragon'] as const
export const SPECIALS = [
  'strawberryFairy', 'mermaid', 'starWizard', 'flowerFairy', 'smallPrincess', 'ballerina',
  'sunFairy', 'bubbleFairy', 'angel', 'grapeWitch', 'rainbowQueen', 'shoemaker',
] as const
export type Animal = (typeof ANIMALS)[number]
export type Special = (typeof SPECIALS)[number]
export type Friend = Animal | Special
export const FRIENDS: readonly Friend[] = [...ANIMALS, ...SPECIALS]

export const isSpecial = (friend: Friend): friend is Special => (SPECIALS as readonly Friend[]).includes(friend)
export const kindOf = (friend: Friend): readonly Friend[] => (isSpecial(friend) ? SPECIALS : ANIMALS)

/** Whose ears, hats or crowns look much alike when nothing else can be seen. */
export const SIMILAR: Record<Friend, readonly Friend[]> = {
  rabbit: ['squirrel', 'kitten', 'unicorn'],
  chick: ['penguin', 'owl', 'puppy'],
  penguin: ['chick', 'owl', 'puppy'],
  owl: ['kitten', 'squirrel', 'penguin'],
  kitten: ['owl', 'squirrel', 'dragon'],
  squirrel: ['kitten', 'dragon', 'owl'],
  dragon: ['squirrel', 'unicorn', 'kitten'],
  unicorn: ['dragon', 'rabbit', 'squirrel'],
  bear: ['lion', 'puppy', 'sheep'],
  lion: ['bear', 'sheep', 'puppy'],
  sheep: ['puppy', 'lion', 'bear'],
  puppy: ['sheep', 'bear', 'chick'],
  grapeWitch: ['starWizard', 'shoemaker', 'smallPrincess'],
  starWizard: ['grapeWitch', 'shoemaker', 'rainbowQueen'],
  shoemaker: ['starWizard', 'grapeWitch', 'ballerina'],
  rainbowQueen: ['smallPrincess', 'mermaid', 'sunFairy'],
  smallPrincess: ['rainbowQueen', 'mermaid', 'sunFairy'],
  mermaid: ['smallPrincess', 'sunFairy', 'rainbowQueen'],
  sunFairy: ['mermaid', 'smallPrincess', 'angel'],
  strawberryFairy: ['flowerFairy', 'bubbleFairy', 'angel'],
  flowerFairy: ['strawberryFairy', 'bubbleFairy', 'ballerina'],
  bubbleFairy: ['flowerFairy', 'strawberryFairy', 'angel'],
  ballerina: ['flowerFairy', 'bubbleFairy', 'angel'],
  angel: ['ballerina', 'strawberryFairy', 'bubbleFairy'],
}

/** Their tails tell them apart on their own. */
export const TAILED = ['squirrel', 'lion'] as const
export type Tailed = (typeof TAILED)[number]
export const hasTail = (friend: Friend): friend is Tailed => (TAILED as readonly Friend[]).includes(friend)

/** What lies in front of the hiding place, and who loves it: only what a three-year-old knows. */
export const SNACK_OF = { rabbit: 'carrot', chick: 'egg', bear: 'honey', kitten: 'fish', puppy: 'bone', squirrel: 'acorn', lion: 'meat' } as const
export type Eater = keyof typeof SNACK_OF
export type Snack = (typeof SNACK_OF)[Eater]
export const EATERS = Object.keys(SNACK_OF) as Eater[]
export const lovesSnack = (friend: Friend): friend is Eater => friend in SNACK_OF

export type Random = () => number

export function pick<T>(from: readonly T[], random: Random): T {
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

export function shuffled<T>(from: readonly T[], random: Random): T[] {
  const rest = [...from]
  return from.map(() => rest.splice(Math.min(rest.length - 1, Math.floor(random() * rest.length)), 1)[0])
}
