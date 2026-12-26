import { isSpecial, type Friend, type Tailed } from '../rules/friends'
import type { Cover, Part } from '../rules/rounds'

/* How to hide a friend behind something (docs/architecture.md 4「隠し方」). Lengths are parts
 * of the width of the hiding place; heights begin at the ground. The friend is as high as the
 * place is wide, and all are drawn in the same frame of 460 x 575 points, standing alike. */

const FRAME = { width: 460, height: 575 }
const FRIEND_WIDTH = FRAME.width / FRAME.height

/** Measured by scripts/prepare_pictures.py: where the cover is lowest across the width of a
 * head, how high it mostly is in the middle, and how far it reaches to the right beside the
 * tails. */
export const COVER_SHAPE: Record<Cover, { top: number; brim: number; right: number }> = {
  bush: { top: 0.462, brim: 0.553, right: 0.979 },
  flowerbush: { top: 0.476, brim: 0.568, right: 0.982 },
  stump: { top: 0.552, brim: 0.591, right: 0.945 },
  log: { top: 0.429, brim: 0.43, right: 0.992 },
  rock: { top: 0.48, brim: 0.578, right: 0.977 },
  mushrooms: { top: 0.489, brim: 0.551, right: 0.985 },
}

/** Where the drawing begins at the top. */
const HEAD: Record<Friend, number> = {
  rabbit: 22, penguin: 156, chick: 148, bear: 144, owl: 173, squirrel: 135, sheep: 102, unicorn: 61, lion: 140, kitten: 163, dragon: 128, puppy: 114,
  strawberryFairy: 25, mermaid: 25, sunFairy: 25, grapeWitch: 25, starWizard: 25, flowerFairy: 25,
  bubbleFairy: 25, rainbowQueen: 25, smallPrincess: 25, ballerina: 25, angel: 25, shoemaker: 25,
}
/** Whose hats push the eyes further down. */
const HATS: readonly Friend[] = ['grapeWitch', 'starWizard', 'shoemaker']

/** Nothing, the ears or the hat, the eyes, the whole face. */
export type Shown = 0 | 1 | 2 | 3

/** Down to which point the friend can be seen. */
function cutOf(friend: Friend, shown: Shown): number {
  if (shown === 0) return HEAD[friend] - 16
  if (!isSpecial(friend)) return [225, 335, 400][shown - 1]
  return (HATS.includes(friend) ? [135, 305, 345] : [130, 255, 310])[shown - 1]
}

/** From this point to the right it is all tail, below this height (which leaves out the arm). */
const TAIL: Record<Tailed, { x: number; y: number }> = {
  squirrel: { x: 345, y: 0 },
  lion: { x: 305, y: 428 },
}

/** For the friend's own frame: moves in percent of its size, growing from the soles. */
export interface Pose {
  x: string
  y: string
  scale: number
  clipPath: string
}

const percent = (part: number) => `${(part * 100).toFixed(1)}%`
const WHOLE = 'inset(0% 0% 0% 0%)'

export function peek(friend: Friend, cover: Cover, shown: Shown): Pose {
  const { top, brim } = COVER_SHAPE[cover]
  return { x: '0%', y: percent(1 - cutOf(friend, shown) / FRAME.height - (shown === 0 ? top : brim)), scale: 1, clipPath: WHOLE }
}

/** Small enough to vanish behind the cover, and stepped aside until the tail looks out. */
export function peekTail(friend: Tailed, cover: Cover): Pose {
  const { top, right } = COVER_SHAPE[cover]
  const { x, y } = TAIL[friend]
  const scale = Math.min(1, top / (1 - (HEAD[friend] - 16) / FRAME.height))
  const tail = 0.5 + (x / FRAME.width - 0.5) * FRIEND_WIDTH * scale
  return { x: percent((right - tail) / FRIEND_WIDTH), y: '0%', scale, clipPath: `inset(${percent(y / FRAME.height)} 0% 0% 0%)` }
}

export const poseOf = (friend: Friend, cover: Cover, shown: Shown, part: Part): Pose =>
  part === 'tail' && shown === 1 ? peekTail(friend as Tailed, cover) : peek(friend, cover, shown)

/** In front of the cover, or high above it on the way there. */
export const IN_FRONT: Pose = { x: '0%', y: '4%', scale: 1, clipPath: WHOLE }
export const IN_THE_AIR: Pose = { x: '0%', y: '-62%', scale: 1, clipPath: WHOLE }

export interface Spot {
  /** The middle, and the ground, in percent of the scene. */
  x: number
  y: number
}
/** Where the hiding places stand; further back first, so that those in front cover them. */
export const SPOTS: Record<number, Spot[]> = {
  1: [{ x: 50, y: 12 }],
  2: [{ x: 26, y: 18 }, { x: 74, y: 18 }],
  3: [{ x: 50, y: 49 }, { x: 26, y: 9 }, { x: 74, y: 9 }],
  4: [{ x: 26, y: 49 }, { x: 74, y: 49 }, { x: 26, y: 7 }, { x: 74, y: 7 }],
  5: [{ x: 23, y: 56 }, { x: 77, y: 56 }, { x: 50, y: 32 }, { x: 23, y: 7 }, { x: 77, y: 7 }],
}
