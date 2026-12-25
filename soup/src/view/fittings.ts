import type { Animal } from '../rules/friends'

interface Fitting {
  /** Where the bottom of the crown sits. */
  crown: number
  /** The knot of the ribbon, below the mouth. */
  ribbon: number
  /** The soles, left and right of the middle. */
  feet: [number, number]
}

/** Where things go on each animal, in the units of FriendArt: 200 wide, soles at 213. All the
 * pictures have their middle at 100 and heads of the same width. */
export const FITTINGS: Record<Animal, Fitting> = {
  rabbit: { crown: 52, ribbon: 143, feet: [80, 120] },
  penguin: { crown: 52, ribbon: 143, feet: [73, 127] },
  chick: { crown: 52, ribbon: 143, feet: [80, 120] },
  bear: { crown: 52, ribbon: 143, feet: [80, 120] },
  owl: { crown: 52, ribbon: 143, feet: [80, 120] },
  squirrel: { crown: 52, ribbon: 143, feet: [80, 120] },
  sheep: { crown: 52, ribbon: 143, feet: [80, 120] },
  unicorn: { crown: 58, ribbon: 143, feet: [80, 120] },
  lion: { crown: 52, ribbon: 143, feet: [80, 120] },
  kitten: { crown: 52, ribbon: 143, feet: [80, 120] },
  dragon: { crown: 52, ribbon: 143, feet: [80, 120] },
  puppy: { crown: 52, ribbon: 143, feet: [80, 120] },
}
