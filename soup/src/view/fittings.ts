import type { Animal } from '../rules/friends'

export interface Fitting {
  /** Where the bottom of the crown sits. */
  crown: number
  /** The middle of the eyes. The patterns on the forehead stay above it. */
  eyes: number
  /** The knot of the ribbon, below the mouth. The patterns on the body start under it. */
  ribbon: number
  /** The soles, left and right of the middle. */
  feet: [number, number]
}

/** Where things go on each animal, in the units of FriendArt: 200 wide, soles at 213. All the
 * pictures have the middle of the face at 100. */
export const FITTINGS: Record<Animal, Fitting> = {
  rabbit: { crown: 51, eyes: 79, ribbon: 131, feet: [70, 126] },
  penguin: { crown: 22, eyes: 63, ribbon: 119, feet: [67, 133] },
  chick: { crown: 34, eyes: 70, ribbon: 127, feet: [76, 124] },
  bear: { crown: 23, eyes: 59, ribbon: 114, feet: [74, 122] },
  owl: { crown: 36, eyes: 72, ribbon: 127, feet: [76, 122] },
  squirrel: { crown: 41, eyes: 77, ribbon: 133, feet: [70, 126] },
  sheep: { crown: 11, eyes: 64, ribbon: 114, feet: [83, 117] },
  unicorn: { crown: 41, eyes: 66, ribbon: 123, feet: [80, 117] },
  lion: { crown: 21, eyes: 64, ribbon: 130, feet: [72, 126] },
  kitten: { crown: 23, eyes: 60, ribbon: 117, feet: [76, 126] },
  dragon: { crown: 25, eyes: 64, ribbon: 124, feet: [65, 135] },
  puppy: { crown: 23, eyes: 63, ribbon: 132, feet: [72, 133] },
}
