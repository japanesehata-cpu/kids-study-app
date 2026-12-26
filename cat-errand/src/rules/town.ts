/* What the town gets (docs/functional-design.md 3.5). Everything follows from the number of
 * finished rounds alone. */

export const STREETS = ['flower', 'berry', 'star', 'sun', 'bubble', 'castle'] as const
export type Street = (typeof STREETS)[number]

export const ANIMALS = ['rabbit', 'chick', 'bear', 'puppy', 'squirrel', 'penguin', 'sheep', 'owl', 'lion', 'dragon', 'unicorn'] as const
export type Animal = (typeof ANIMALS)[number]
export const SPECIALS = [
  'flowerFairy', 'strawberryFairy', 'starWizard', 'grapeWitch', 'sunFairy', 'shoemaker', 'mermaid', 'bubbleFairy', 'ballerina',
  'angel', 'rainbowQueen', 'smallPrincess', 'coco',
] as const
export type Special = (typeof SPECIALS)[number]
export type Friend = Animal | Special
export const isSpecial = (friend: Friend): friend is Special => (SPECIALS as readonly Friend[]).includes(friend)

export const HOMES: Record<Street, readonly Friend[]> = {
  flower: ['rabbit', 'chick', 'flowerFairy', 'bear'],
  berry: ['puppy', 'squirrel', 'strawberryFairy', 'penguin'],
  star: ['sheep', 'owl', 'starWizard', 'grapeWitch'],
  sun: ['lion', 'dragon', 'sunFairy', 'shoemaker'],
  bubble: ['unicorn', 'mermaid', 'bubbleFairy', 'ballerina'],
  castle: ['angel', 'rainbowQueen', 'smallPrincess', 'coco'],
}
export const FRIENDS: readonly Friend[] = STREETS.flatMap((street) => HOMES[street])
export const PER_STREET = 4

const WISHES = {
  rabbit: 'carrot', chick: 'egg', flowerFairy: 'flower', bear: 'honey',
  puppy: 'bone', squirrel: 'acorn', strawberryFairy: 'strawberry', penguin: 'ice',
  sheep: 'yarn', owl: 'moon', starWizard: 'star', grapeWitch: 'grape',
  lion: 'meat', dragon: 'flame', sunFairy: 'lemon', shoemaker: 'shoes',
  unicorn: 'candy', mermaid: 'drop', bubbleFairy: 'bubble', ballerina: 'ribbon',
  angel: 'wings', rainbowQueen: 'rainbow', smallPrincess: 'crown', coco: 'ladle',
} as const satisfies Record<Friend, string>
export type Gift = (typeof WISHES)[Friend] | 'letter'
export const GIFTS: readonly Gift[] = [...Object.values(WISHES), 'letter']

/** Who asks for the next errand. */
export const friendAfter = (rounds: number): Friend => FRIENDS[rounds % FRIENDS.length]

/** What this friend wants, one for each thing in the field. */
export const giftsFor = (friend: Friend, items: number): Gift[] => ([WISHES[friend], 'letter'] as Gift[]).slice(0, items)

export const ORNAMENTS = ['lamp', 'flowerpot', 'mailbox', 'fountain'] as const
export type Ornament = (typeof ORNAMENTS)[number]
export const ORNAMENTS_MAX = STREETS.length * ORNAMENTS.length

const upTo = (max: number, n: number) => Math.min(max, Math.max(0, n))
const lit = (street: Street, rounds: number) => upTo(PER_STREET, rounds - STREETS.indexOf(street) * PER_STREET)

/** Those whose windows are lit. */
export const friendsOn = (street: Street, rounds: number): readonly Friend[] => HOMES[street].slice(0, lit(street, rounds))
export const ornamentsOn = (street: Street, rounds: number): readonly Ornament[] => ORNAMENTS.slice(0, lit(street, rounds - FRIENDS.length))

/** A street comes into sight when the one before is all lit. */
export const openStreets = (rounds: number): Street[] => STREETS.filter((_, i) => rounds >= i * PER_STREET)

export interface News {
  street: Street
  friend?: Friend
  ornament?: Ornament
}

/** What the last finished round has brought. */
export function newsAfter(rounds: number): News | null {
  if (rounds < 1) return null
  const friend = friendAfter(rounds - 1)
  const street = STREETS.find((s) => HOMES[s].includes(friend))!
  if (rounds <= FRIENDS.length) return { street, friend }
  return rounds <= FRIENDS.length + ORNAMENTS_MAX ? { street, ornament: ornamentsOn(street, rounds).at(-1) } : { street }
}
