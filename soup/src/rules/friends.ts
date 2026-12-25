import type { Finery, Ingredient, Treat } from './ingredients'

export type Animal =
  | 'rabbit' | 'penguin' | 'chick' | 'bear'
  | 'owl' | 'squirrel' | 'sheep' | 'unicorn'
  | 'lion' | 'kitten' | 'dragon' | 'puppy'
export type Special =
  | 'strawberryFairy' | 'mermaid' | 'sunFairy' | 'grapeWitch'
  | 'starWizard' | 'flowerFairy' | 'bubbleFairy' | 'rainbowQueen'
  | 'smallPrincess' | 'ballerina' | 'angel' | 'shoemaker'
export type Species = Animal | Special

/** docs/functional-design.md 3.3: whom each treat calls. */
export const ANIMAL_OF: Record<Treat, Animal> = {
  carrot: 'rabbit',
  egg: 'chick',
  honey: 'bear',
  fish: 'kitten',
  bone: 'puppy',
  acorn: 'squirrel',
  ice: 'penguin',
  yarn: 'sheep',
  meat: 'lion',
  moon: 'owl',
  candy: 'unicorn',
  flame: 'dragon',
}

/** Who comes along when both pieces of finery are this one. */
export const SPECIAL_OF: Record<Finery, Special> = {
  strawberry: 'strawberryFairy',
  drop: 'mermaid',
  lemon: 'sunFairy',
  grape: 'grapeWitch',
  star: 'starWizard',
  flower: 'flowerFairy',
  bubble: 'bubbleFairy',
  rainbow: 'rainbowQueen',
  crown: 'smallPrincess',
  ribbon: 'ballerina',
  wings: 'angel',
  shoes: 'shoemaker',
}

export const ANIMALS: Animal[] = Object.values(ANIMAL_OF)
export const SPECIALS: Special[] = Object.values(SPECIAL_OF)

export const isSpecial = (species: Species): species is Special => SPECIALS.includes(species as Special)

/** A full pot: one treat and two pieces of finery. */
export type Soup = [Treat, Finery, Finery]

/** The animal first, and perhaps a special friend with it. */
export function guestsOf([treat, one, other]: Soup): Species[] {
  return one === other ? [ANIMAL_OF[treat], SPECIAL_OF[one]] : [ANIMAL_OF[treat]]
}

export interface Friend {
  /** Kept, although the soup decides it: friends from before these rules stay who they were. */
  species: Species
  /** In the order of adding. Friends from before there were treats have finery only. */
  ingredients: Ingredient[]
  /** Where in the room, 0–1 from the top left. */
  x: number
  y: number
}

export const ROOM_SIZE = 5
export const FRIENDS_MAX = 300

/** Where newcomers stand until the child moves them. */
const SPOTS = [
  { x: 0.5, y: 0.5 },
  { x: 0.2, y: 0.36 },
  { x: 0.8, y: 0.36 },
  { x: 0.24, y: 0.78 },
  { x: 0.76, y: 0.78 },
]

export type Random = () => number

export function pick<T>(from: T[], random: Random): T {
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

/** Once the castle is full, the oldest friends leave a whole room at a time, so that
 * everybody else stays together with the same roommates. */
export function moveIn(friends: Friend[], species: Species, ingredients: Ingredient[]): Friend[] {
  const kept = friends.length >= FRIENDS_MAX ? friends.slice(ROOM_SIZE) : friends
  return [...kept, { species, ingredients, ...SPOTS[kept.length % ROOM_SIZE] }]
}

export function roomCount(friends: Friend[]): number {
  return Math.max(1, Math.ceil(friends.length / ROOM_SIZE))
}
