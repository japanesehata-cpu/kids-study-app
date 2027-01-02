import type { PlaceId, ResidentId } from '../rules/residents'

/** Shown instead when a picture cannot be loaded. */
export const RESIDENT_EMOJI: Record<ResidentId, string> = {
  rabbit: '🐰', bird: '🐦', kitten: '🐱', squirrel: '🐿️', fawn: '🦌', unicorn: '🦄',
  strawberryFairy: '🍓', puppy: '🐶', flowerFairy: '🌸', chick: '🐥',
  bear: '🐻', shoemaker: '👢', lion: '🦁', grapeWitch: '🍇',
  bubbleFairy: '🫧', penguin: '🐧', sunFairy: '🌞', sheep: '🐑',
  owl: '🦉', starWizard: '🌟', dragon: '🐲', angel: '👼',
}

/** Where somebody stands: across the screen, and how far down the ground, both in hundredths. */
export interface Spot {
  left: number
  down: number
}

/** Two at the back and two in front, so that nobody covers anybody's face. */
const IN_FOUR: Spot[] = [
  { left: 38, down: 24 },
  { left: 82, down: 28 },
  { left: 18, down: 88 },
  { left: 62, down: 94 },
]
/** In the garden they stand behind and in front of the flowers. */
export const SPOTS: Record<PlaceId, Spot[]> = {
  garden: [
    { left: 20, down: 100 },
    { left: 77, down: 8 },
    { left: 50, down: 102 },
    { left: 23, down: 8 },
    { left: 80, down: 100 },
    { left: 50, down: 4 },
  ],
  arch: IN_FOUR,
  orchard: IN_FOUR,
  spring: IN_FOUR,
  stars: IN_FOUR,
}
