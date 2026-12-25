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

/** docs/functional-design.md 3.6: which customer loves this finery. */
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

export interface Friend {
  /** The soup does not tell it for customers, nor for friends from before there were treats. */
  species: Species
  /** In the order of adding; for a customer, the soup that granted the wish. Friends from before there were treats have finery only. */
  ingredients: Ingredient[]
  /** Where in the room, 0–1 from the top left. */
  x: number
  y: number
}

export type Random = () => number

export function pick<T>(from: T[], random: Random): T {
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

/** docs/functional-design.md 3.5: everybody has a seat of their own. Who can come first lives in front. */
export const ROOMS: Species[][] = [
  ['rabbit', 'chick', 'bear', 'kitten'],
  ['puppy', 'squirrel', 'penguin', 'sheep'],
  ['lion', 'owl', 'unicorn', 'dragon'],
  ['strawberryFairy', 'mermaid', 'starWizard', 'flowerFairy'],
  ['smallPrincess', 'ballerina', 'sunFairy', 'bubbleFairy'],
  ['angel', 'grapeWitch', 'rainbowQueen', 'shoemaker'],
]

const SEATS = [
  { x: 0.2, y: 0.44 },
  { x: 0.8, y: 0.44 },
  { x: 0.2, y: 0.88 },
  { x: 0.8, y: 0.88 },
]

export const roomOf = (species: Species): number => ROOMS.findIndex((room) => room.includes(species))
export const seatOf = (species: Species) => SEATS[ROOMS[roomOf(species)].indexOf(species)]

const LOVES = Object.fromEntries([...Object.entries(ANIMAL_OF), ...Object.entries(SPECIAL_OF)].map(([id, species]) => [species, id])) as Record<Species, Ingredient>

/** What to put on the empty seat: the treat of an animal, the finery of a customer. */
export const lovedBy = (species: Species): Ingredient => LOVES[species]

/** One of each species lives in the castle. Who comes again changes clothes and keeps its place;
 * the last one is always who came last. */
export function moveIn(friends: Friend[], species: Species, ingredients: Ingredient[]): Friend[] {
  const { x, y } = friends.find((f) => f.species === species) ?? seatOf(species)
  return [...friends.filter((f) => f.species !== species), { species, ingredients, x, y }]
}
