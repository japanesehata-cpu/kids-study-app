import { POT_SIZE, type Ingredient } from './ingredients'

export type Animal =
  | 'rabbit' | 'penguin' | 'chick' | 'bear'
  | 'owl' | 'squirrel' | 'sheep' | 'unicorn'
  | 'lion' | 'kitten' | 'dragon' | 'puppy'
export type Special =
  | 'strawberryFairy' | 'mermaid' | 'sunFairy' | 'grapeWitch'
  | 'starWizard' | 'flowerFairy' | 'bubbleFairy' | 'rainbowQueen'
  | 'smallPrincess' | 'ballerina' | 'angel' | 'shoemaker'
export type Species = Animal | Special

/** docs/functional-design.md 3.3: whom each ingredient calls, and who comes for three of it. */
export const CALLS: Record<Ingredient, { animal: Animal; special: Special }> = {
  strawberry: { animal: 'rabbit', special: 'strawberryFairy' },
  drop: { animal: 'penguin', special: 'mermaid' },
  lemon: { animal: 'chick', special: 'sunFairy' },
  grape: { animal: 'bear', special: 'grapeWitch' },
  star: { animal: 'owl', special: 'starWizard' },
  flower: { animal: 'squirrel', special: 'flowerFairy' },
  bubble: { animal: 'sheep', special: 'bubbleFairy' },
  rainbow: { animal: 'unicorn', special: 'rainbowQueen' },
  crown: { animal: 'lion', special: 'smallPrincess' },
  ribbon: { animal: 'kitten', special: 'ballerina' },
  wings: { animal: 'dragon', special: 'angel' },
  shoes: { animal: 'puppy', special: 'shoemaker' },
}

export const ANIMALS: Animal[] = Object.values(CALLS).map((c) => c.animal)
export const SPECIALS: Special[] = Object.values(CALLS).map((c) => c.special)

export const isSpecial = (species: Species): species is Special => SPECIALS.includes(species as Special)

/** The first ingredient decides who comes, unless all three are the same. */
export function speciesOf(soup: Ingredient[]): Species {
  const { animal, special } = CALLS[soup[0]]
  return soup.length === POT_SIZE && soup.every((i) => i === soup[0]) ? special : animal
}

export interface Friend {
  /** Kept, although the soup decides it: friends from before that rule stay who they were. */
  species: Species
  /** In the order of adding. */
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
export function moveIn(friends: Friend[], ingredients: Ingredient[]): Friend[] {
  const kept = friends.length >= FRIENDS_MAX ? friends.slice(ROOM_SIZE) : friends
  return [...kept, { species: speciesOf(ingredients), ingredients, ...SPOTS[kept.length % ROOM_SIZE] }]
}

export function roomCount(friends: Friend[]): number {
  return Math.max(1, Math.ceil(friends.length / ROOM_SIZE))
}
